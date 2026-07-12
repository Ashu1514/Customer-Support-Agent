import { HumanMessage, AIMessage, BaseMessage } from '@langchain/core/messages';
import { graph } from './graph';

export const runAgent = async (input: {
        message: string;
        model: string;
        mode: string;
        history: { role: 'user' | 'assistant'; content: string }[];
}): Promise<{ response: string; model: string; mode: string }> => {
    const historyMessages: BaseMessage[] = input.history.map(m =>
        m.role === 'user' ? new HumanMessage(m.content) : new AIMessage(m.content)
    );
    const result = await graph.invoke(
        { messages: [...historyMessages, new HumanMessage(input.message)] },
        { configurable: { model: input.model, mode: input.mode } }
    );

    const last = result.messages[result.messages.length - 1];
    return { response: last.content.toString(), model: input.model, mode: input.mode };
};
