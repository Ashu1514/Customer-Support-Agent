/**
 * Agent controller — orchestrates the LangGraph agent for a single chat turn.
 *
 * TODO: Implement this function.
 *
 * It receives a user message, conversation history, and chosen model name.
 * It should:
 *   1. Import the compiled graph from './graph'
 *   2. Build a new ChatOpenAI instance with the requested model (passed in at runtime)
 *      so the frontend model switcher controls which model runs
 *   3. Invoke the graph with the full message history (HumanMessage + prior AIMessages)
 *   4. Extract and return the final text response from the graph output
 *
 * API contract (what the route expects this to return):
 *   { response: string; model: string }
 *
 * Example signature:
 *
 * import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
 *
 * export const runAgent = async (input: {
 *   message: string;
 *   model: string;
 *   history: { role: 'user' | 'assistant'; content: string }[];
 * }): Promise<{ response: string; model: string }> => {
 *   // TODO: your implementation here
 * };
 */

import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { graph } from './graph';

export const runAgent = async (input: {
        message: string;
        model: string;
        history: { role: 'user' | 'assistant'; content: string } [];
}): Promise<{ response: string; model: string }> => {
    const historyMessages: BaseMessage[] = input.history.map(m =>
        m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content)
    );
    const result = await graph.invoke({
        messages: [...historyMessages, new HumanMessage(input.message)],
    });

    const last = result.messages[result.messages.length - 1];
    return { response: last.content.toString(), model: input.model };
};
