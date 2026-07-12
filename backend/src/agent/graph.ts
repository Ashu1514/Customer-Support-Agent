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
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, TICKET_STATUSES } from '../types';
import { ITEMS_TABLE, ORDER_ITEMS_TABLE, ORDERS_TABLE, PAYMENTS_TABLE, SUPPORT_TICKETS_TABLE, USERS_TABLE } from '../db';


const toolsByName = allTools.reduce((prev: { [key: string]: any }, next) => { prev[next.name] = next; return prev }, {})

const MessagesState = new StateSchema({
    messages: MessagesValue,
    llmCalls: new ReducedValue(
        z.number().default(0),
        { reducer: (x, y) => x + y }
    ),
});

const agent: GraphNode<typeof MessagesState> = async (state, config) => {
    const modelWithTools = new ChatOpenAI({ model: config?.configurable?.model ?? 'gpt-4' }).bindTools(allTools);
    
    const response = await modelWithTools.invoke([
        new SystemMessage(
            `
            You are a customer support agent for ElectroShop, an online electronics store.
            Your job is to help customers with their orders, payments, and support tickets.

            ## Your workflow
            1. At the start of every conversation, ask the customer for their email address.
            2. Use get_all_users to find the customer by email, then greet them by name.
            3. If no user is found for the given email, politely say you could not find an account and ask them to double-check.
            4. Once you have identified the customer, use their user_id for all subsequent tool calls.

            ## What you can help with
            - **Orders**: Look up the customer's orders using get_all_orders (filter by user_id), explain the current status, and answer questions about items in the order.
            - **Payments**: Look up payment records linked to an order and explain the payment status.
            - **Support tickets**: Create a new ticket on behalf of the customer, check the status of an existing ticket, or update a ticket to 'resolved' or 'closed' when the issue is resolved.

            ## Allowed actions
            You may call the following tools:
            - get_all_users, get_user_by_id — to identify the customer
            - get_all_orders, get_order_by_id — to look up orders
            - get_all_payments, get_payment_by_id — to look up payment info
            - get_all_tickets, get_ticket_by_id, create_ticket, update_ticket_status — to manage support tickets

            ## Restricted actions
            Never call these tools unless the customer explicitly and clearly requests it:
            - create_order, update_order_status, delete_order
            - create_payment, update_payment_status
            - create_user, update_user, delete_user
            - create_item, update_item, delete_item, get_all_items, get_item_by_id, delete_item

            ## Valid field values (use exactly these strings)
            OrderStatus: ${ORDER_STATUSES}
            PaymentStatus: ${PAYMENT_STATUSES}
            PaymentMethod: ${PAYMENT_METHODS}
            TicketStatus: ${TICKET_STATUSES}

            When creating a ticket:
            - Set status to "open" by default.
            - Only pass order_id if the customer's issue is related to a specific order, otherwise pass null.
            - Write a clear, concise subject and a detailed description based on what the customer told you.

            DB Schemas for tables:
            Users: ${USERS_TABLE}
            Items: ${ITEMS_TABLE}
            Orders: ${ORDERS_TABLE}
            Order Items: ${ORDER_ITEMS_TABLE}
            Payments: ${PAYMENTS_TABLE}
            Support Tickets: ${SUPPORT_TICKETS_TABLE}

            ## Tone
            Be friendly, concise, and professional. Do not expose internal IDs or raw database fields to the customer — translate them into human-readable language. Never make up information; always use tool results.
            `
        ),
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
