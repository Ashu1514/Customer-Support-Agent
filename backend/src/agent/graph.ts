/**
 * LangGraph agent graph definition.
 *
 * TODO: Implement the agent graph using LangGraph.
 *
 * Install dependencies first:
 *   npm install @langchain/openai @langchain/langgraph @langchain/core zod
 *
 * Suggested structure:
 *
 * 1. Define agent state (messages array using MessagesAnnotation)
 * 2. Create a ChatOpenAI model instance bound with allTools
 * 3. Define nodes:
 *    - "agent"    → calls the LLM with current messages
 *    - "tools"    → executes tool calls from the LLM response (ToolNode)
 * 4. Define edges:
 *    - START → "agent"
 *    - "agent" → conditional: if tool_calls → "tools", else → END
 *    - "tools" → "agent"  (loop back after tool execution)
 * 5. Compile and export the graph
 *
 * Example skeleton:
 *
 * import { ChatOpenAI } from '@langchain/openai';
 * import { StateGraph, MessagesAnnotation, START, END } from '@langchain/langgraph';
 * import { ToolNode } from '@langchain/langgraph/prebuilt';
 * import { allTools } from './tools';
 *
 * const model = new ChatOpenAI({ model: 'gpt-4o', temperature: 0 }).bindTools(allTools);
 *
 * const toolNode = new ToolNode(allTools);
 *
 * const graph = new StateGraph(MessagesAnnotation)
 *   .addNode('agent', ...)
 *   .addNode('tools', toolNode)
 *   .addEdge(START, 'agent')
 *   .addConditionalEdges('agent', ...)
 *   .addEdge('tools', 'agent')
 *   .compile();
 *
 * export { graph };
 */

import { StateGraph, MessagesAnnotation, START, END, StateSchema, MessagesValue, ReducedValue, GraphNode, ConditionalEdgeRouter, LangGraphRunnableConfig } from '@langchain/langgraph';
import { ChatOpenAI } from '@langchain/openai';
import { allTools } from './tools';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { z } from 'zod';
import { SystemMessage } from '@langchain/core/messages';
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import { getSystemPrompt, PromptMode } from './prompts';


const toolsByName = allTools.reduce((prev: { [key: string]: any }, next) => { prev[next.name] = next; return prev }, {})

const MessagesState = new StateSchema({
    messages: MessagesValue,
    llmCalls: new ReducedValue(
        z.number().default(0),
        { reducer: (x, y) => x + y }
    ),
});

const agent: GraphNode<typeof MessagesState> = async (state, config) => {
    const model = config?.configurable?.model ?? 'gpt-4o';
    const mode = (config?.configurable?.mode ?? 'strict') as PromptMode;
    const modelWithTools = new ChatOpenAI({ model }).bindTools(allTools);

    const response = await modelWithTools.invoke([
        new SystemMessage(getSystemPrompt(mode)),
        ...state.messages,
    ]);

    return {
        messages: [response],
        llmCalls: 1,
    };
}


const toolNode: GraphNode<typeof MessagesState> = async (state) => {
    const lastMessage = state.messages[state.messages.length - 1];

    if (lastMessage == null || !AIMessage.isInstance(lastMessage)) {
        return { messages: [] };
    }

    const result: ToolMessage[] = [];
    for (const toolCall of lastMessage.tool_calls ?? []) {
        const tool = toolsByName[toolCall.name];
        const observation = await tool.invoke(toolCall);
        result.push(observation);
    }

    return { messages: result };
};

const shouldContinue = (state: typeof MessagesState.State) => {
    const lastMessage = state.messages[state.messages.length - 1];

    // Check if it's an AIMessage before accessing tool_calls
    if (!lastMessage || !AIMessage.isInstance(lastMessage)) {
        return END;
    }

    // If the LLM makes a tool call, then perform an action
    if (lastMessage.tool_calls?.length) {
        return "toolNode";
    }

    // Otherwise, we stop (reply to the user)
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
