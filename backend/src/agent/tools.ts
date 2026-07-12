import { Tool, tool } from '@langchain/core/tools';
import { z } from 'zod';
import { getAllUsers, getUserById, createUser, updateUser, deleteUser } from '../controllers/users.controller';
import { getAllItems, getItemById, createItem, updateItem, deleteItem } from '../controllers/items.controller';
import { getAllOrders, getOrderById, createOrder, updateOrderStatus, deleteOrder } from '../controllers/orders.controller';
import { getAllPayments, getPaymentById, createPayment, updatePaymentStatus } from '../controllers/payments.controller';
import { getAllTickets, getTicketById, createTicket, updateTicketStatus } from '../controllers/tickets.controller';

// ── Users ──────────────────────────────────────────────────────────────────────

export const getAllUsersTool = tool(
  async () => getAllUsers(),
  {
    name: 'get_all_users',
    description: 'Retrieve a list of all registered customers.',
    schema: z.object({}),
  }
);

export const getUserByIdTool = tool(
  async ({ id }) => getUserById(id),
  {
    name: 'get_user_by_id',
    description: 'Retrieve a single customer by their numeric ID.',
    schema: z.object({ id: z.number().describe('The user ID') }),
  }
);

export const createUserTool = tool(
  async (data) => createUser(data),
  {
    name: 'create_user',
    description: 'Create a new customer account.',
    schema: z.object({
      name: z.string().describe('Full name'),
      email: z.string().email().describe('Email address'),
      phone: z.string().describe('Phone number'),
      address: z.string().describe('Delivery address'),
    }),
  }
);

export const updateUserTool = tool(
  async ({ id, ...data }) => updateUser(id, data),
  {
    name: 'update_user',
    description: 'Update an existing customer\'s details.',
    schema: z.object({
      id: z.number().describe('The user ID to update'),
      name: z.string(),
      email: z.string().email(),
      phone: z.string(),
      address: z.string(),
    }),
  }
);

export const deleteUserTool = tool(
  async ({ id }) => deleteUser(id),
  {
    name: 'delete_user',
    description: 'Delete a customer by ID.',
    schema: z.object({ id: z.number().describe('The user ID to delete') }),
  }
);

// ── Items ──────────────────────────────────────────────────────────────────────

export const getAllItemsTool = tool(
  async () => getAllItems(),
  {
    name: 'get_all_items',
    description: 'Retrieve all products in the electronics catalogue.',
    schema: z.object({}),
  }
);

export const getItemByIdTool = tool(
  async ({ id }) => getItemById(id),
  {
    name: 'get_item_by_id',
    description: 'Retrieve a single product by its ID.',
    schema: z.object({ id: z.number().describe('The item ID') }),
  }
);

export const createItemTool = tool(
  async (data) => createItem(data),
  {
    name: 'create_item',
    description: 'Add a new product to the catalogue.',
    schema: z.object({
      name: z.string(),
      description: z.string(),
      price: z.number().positive(),
      category: z.string(),
      stock: z.number().int().nonnegative(),
    }),
  }
);

export const updateItemTool = tool(
  async ({ id, ...data }) => updateItem(id, data),
  {
    name: 'update_item',
    description: 'Update an existing product\'s details, price, or stock.',
    schema: z.object({
      id: z.number().describe('The item ID to update'),
      name: z.string(),
      description: z.string(),
      price: z.number().positive(),
      category: z.string(),
      stock: z.number().int().nonnegative(),
    }),
  }
);

export const deleteItemTool = tool(
  async ({ id }) => deleteItem(id),
  {
    name: 'delete_item',
    description: 'Remove a product from the catalogue.',
    schema: z.object({ id: z.number().describe('The item ID to delete') }),
  }
);

// ── Orders ─────────────────────────────────────────────────────────────────────

export const getAllOrdersTool = tool(
  async () => getAllOrders(),
  {
    name: 'get_all_orders',
    description: 'Retrieve all orders with customer names and line items.',
    schema: z.object({}),
  }
);

export const getOrderByIdTool = tool(
  async ({ id }) => getOrderById(id),
  {
    name: 'get_order_by_id',
    description: 'Retrieve a single order by ID with full details.',
    schema: z.object({ id: z.number().describe('The order ID') }),
  }
);

export const createOrderTool = tool(
  async (data) => createOrder(data),
  {
    name: 'create_order',
    description: 'Create a new order for a customer with one or more items.',
    schema: z.object({
      user_id: z.number().describe('The customer ID'),
      items: z.array(
        z.object({
          item_id: z.number(),
          quantity: z.number().int().positive(),
        })
      ).describe('List of items and quantities'),
    }),
  }
);

export const updateOrderStatusTool = tool(
  async ({ id, status }) => updateOrderStatus(id, status as any),
  {
    name: 'update_order_status',
    description: 'Update the status of an order.',
    schema: z.object({
      id: z.number().describe('The order ID'),
      status: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']),
    }),
  }
);

export const deleteOrderTool = tool(
  async ({ id }) => deleteOrder(id),
  {
    name: 'delete_order',
    description: 'Delete an order and its line items.',
    schema: z.object({ id: z.number().describe('The order ID to delete') }),
  }
);

// ── Payments ───────────────────────────────────────────────────────────────────

export const getAllPaymentsTool = tool(
  async () => getAllPayments(),
  {
    name: 'get_all_payments',
    description: 'Retrieve all payment records with order information.',
    schema: z.object({}),
  }
);

export const getPaymentByIdTool = tool(
  async ({ id }) => getPaymentById(id),
  {
    name: 'get_payment_by_id',
    description: 'Retrieve a single payment by ID.',
    schema: z.object({ id: z.number().describe('The payment ID') }),
  }
);

export const createPaymentTool = tool(
  async (data) => createPayment(data),
  {
    name: 'create_payment',
    description: 'Create a payment record for an order.',
    schema: z.object({
      order_id: z.number(),
      amount: z.number().positive(),
      method: z.enum(['card', 'upi', 'cod']),
      card_number: z.string().optional().describe('Required when method is card'),
    }),
  }
);

export const updatePaymentStatusTool = tool(
  async ({ id, status }) => updatePaymentStatus(id, status as any),
  {
    name: 'update_payment_status',
    description: 'Update the status of a payment.',
    schema: z.object({
      id: z.number().describe('The payment ID'),
      status: z.enum(['pending', 'completed', 'failed']),
    }),
  }
);

// ── Support Tickets ────────────────────────────────────────────────────────────

export const getAllTicketsTool = tool(
  async () => getAllTickets(),
  {
    name: 'get_all_tickets',
    description: 'Retrieve all customer support tickets with user and order info.',
    schema: z.object({}),
  }
);

export const getTicketByIdTool = tool(
  async ({ id }) => getTicketById(id),
  {
    name: 'get_ticket_by_id',
    description: 'Retrieve a single support ticket by ID.',
    schema: z.object({ id: z.number().describe('The ticket ID') }),
  }
);

export const createTicketTool = tool(
  async (data) => createTicket(data),
  {
    name: 'create_ticket',
    description: 'Create a new customer support ticket.',
    schema: z.object({
      user_id: z.number().describe('The customer ID raising the ticket'),
      order_id: z.number().nullable().optional().describe('Related order ID if applicable'),
      subject: z.string(),
      description: z.string(),
    }),
  }
);

export const updateTicketStatusTool = tool(
  async ({ id, status }) => updateTicketStatus(id, status as any),
  {
    name: 'update_ticket_status',
    description: 'Update the status of a support ticket.',
    schema: z.object({
      id: z.number().describe('The ticket ID'),
      status: z.enum(['open', 'in-progress', 'resolved', 'closed']),
    }),
  }
);

// ── All tools export (pass this array to your agent graph) ────────────────────

export const allTools = [
  getAllUsersTool, getUserByIdTool, createUserTool, updateUserTool, deleteUserTool,
  getAllItemsTool, getItemByIdTool, createItemTool, updateItemTool, deleteItemTool,
  getAllOrdersTool, getOrderByIdTool, createOrderTool, updateOrderStatusTool, deleteOrderTool,
  getAllPaymentsTool, getPaymentByIdTool, createPaymentTool, updatePaymentStatusTool,
  getAllTicketsTool, getTicketByIdTool, createTicketTool, updateTicketStatusTool,
];
