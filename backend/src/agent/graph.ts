import { StateGraph, START, END, StateSchema, MessagesValue, ReducedValue, GraphNode } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { allTools } from './tools';
import { z } from 'zod';
import { SystemMessage, AIMessage, ToolMessage } from '@langchain/core/messages';
import { getSystemPrompt, PromptMode } from './prompts';
import { isToolAllowed } from './guardrails';

const toolsByName = allTools.reduce((prev: { [key: string]: any }, next) => { prev[next.name] = next; return prev; }, {});

const MessagesState = new StateSchema({
    messages: MessagesValue,
    llmCalls: new ReducedValue(z.number().default(0), { reducer: (x, y) => x + y }),
    toolsBlocked: new ReducedValue(z.array(z.string()).default([]), { reducer: (x, y) => [...x, ...y] }),
});

const agent: GraphNode<typeof MessagesState> = async (state, config) => {
    const model = config?.configurable?.model ?? 'gpt-4o';
    const mode = (config?.configurable?.mode ?? 'strict') as PromptMode;
    const modelWithTools = new ChatOpenAI({ model }).bindTools(allTools);

    const response = await modelWithTools.invoke([
        new SystemMessage(getSystemPrompt(mode)),
        ...state.messages,
    ]);

    return { messages: [response], llmCalls: 1, toolsBlocked: [] };
};

const toolNode: GraphNode<typeof MessagesState> = async (state, config) => {
    const lastMessage = state.messages[state.messages.length - 1];
    if (!lastMessage || !AIMessage.isInstance(lastMessage)) return { messages: [], toolsBlocked: [] };

    const whitelistEnabled = config?.configurable?.guardrails?.toolWhitelist ?? false;
    const result: ToolMessage[] = [];
    const blocked: string[] = [];

    for (const toolCall of lastMessage.tool_calls ?? []) {
        if (whitelistEnabled && !isToolAllowed(toolCall.name)) {
            blocked.push(toolCall.name);
            result.push(
                new ToolMessage({
                    content: `Tool "${toolCall.name}" is not permitted for customer support operations.`,
                    tool_call_id: toolCall.id!,
                }),
            );
        } else {
            const toolFn = toolsByName[toolCall.name];
            const observation = await toolFn.invoke(toolCall);
            result.push(observation);
        }
    }

    return { messages: result, toolsBlocked: blocked };
};

const shouldContinue = (state: typeof MessagesState.State) => {
    const lastMessage = state.messages[state.messages.length - 1];
    if (!lastMessage || !AIMessage.isInstance(lastMessage)) return END;
    if (lastMessage.tool_calls?.length) return 'toolNode';
    return END;
};

const graph = new StateGraph(MessagesState)
    .addNode('agent', agent)
    .addNode('toolNode', toolNode)
    .addEdge(START, 'agent')
    .addConditionalEdges('agent', shouldContinue, ['toolNode', END])
    .addEdge('toolNode', 'agent')
    .compile();

export { graph };
