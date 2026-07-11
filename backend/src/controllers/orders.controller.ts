import db from '../db/index';
import { Order, OrderItem, OrderWithDetails, OrderStatus } from '../types/index';

/**
 * Fetches order items with item name for a given order ID.
 * @param orderId - The order's numeric ID.
 * @returns Array of order items enriched with item name.
 */
const getOrderItems = (orderId: number): (OrderItem & { item_name: string })[] => {
  return db
    .prepare(
      `SELECT oi.*, i.name as item_name
       FROM order_items oi
       JOIN items i ON oi.item_id = i.id
       WHERE oi.order_id = ?`
    )
    .all(orderId) as (OrderItem & { item_name: string })[];
};

/**
 * Retrieves all orders with customer name and line items.
 * @returns Array of enriched order records.
 */
export const getAllOrders = async (): Promise<OrderWithDetails[]> => {
  const orders = db
    .prepare(
      `SELECT o.*, u.name as user_name
       FROM orders o
       JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    )
    .all() as (Order & { user_name: string })[];

  return orders.map((order) => ({
    ...order,
    items: getOrderItems(order.id),
  }));
};

/**
 * Retrieves a single order by ID with customer name and line items.
 * @param id - The order's numeric ID.
 * @returns The enriched order record.
 * @throws {Error} If no order with the given ID exists.
 */
export const getOrderById = async (id: number): Promise<OrderWithDetails> => {
  const order = db
    .prepare(
      `SELECT o.*, u.name as user_name
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`
    )
    .get(id) as (Order & { user_name: string }) | undefined;

  if (!order) throw new Error('Order not found');
  return { ...order, items: getOrderItems(id) };
};

/**
 * Creates a new order and its associated line items within a transaction.
 * Calculates total_amount from current item prices.
 * @param data - The user ID and list of items with quantities.
 * @returns The newly created enriched order.
 * @throws {Error} If the user does not exist or any item ID is invalid.
 */
export const createOrder = async (data: {
  user_id: number;
  items: { item_id: number; quantity: number }[];
}): Promise<OrderWithDetails> => {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(data.user_id);
  if (!user) throw new Error('User not found');

  const itemRows = data.items.map(({ item_id, quantity }) => {
    const item = db.prepare('SELECT id, price FROM items WHERE id = ?').get(item_id) as
      | { id: number; price: number }
      | undefined;
    if (!item) throw new Error(`Item not found: ${item_id}`);
    return { item_id, quantity, price: item.price };
  });

  const total_amount = itemRows.reduce((sum, r) => sum + r.price * r.quantity, 0);

  const createOrderTx = db.transaction(() => {
    const orderResult = db
      .prepare('INSERT INTO orders (user_id, status, total_amount) VALUES (?, ?, ?)')
      .run(data.user_id, 'pending', total_amount);

    const orderId = orderResult.lastInsertRowid as number;

    const insertOrderItem = db.prepare(
      'INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)'
    );
    for (const row of itemRows) {
      insertOrderItem.run(orderId, row.item_id, row.quantity, row.price);
    }

    return orderId;
  });

  const orderId = createOrderTx();
  return getOrderById(orderId);
};

/**
 * Updates the status of an existing order.
 * @param id - The order's numeric ID.
 * @param status - The new order status.
 * @returns The updated enriched order record.
 * @throws {Error} If no order with the given ID exists.
 */
export const updateOrderStatus = async (id: number, status: OrderStatus): Promise<OrderWithDetails> => {
  const result = db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id);
  if (result.changes === 0) throw new Error('Order not found');
  return getOrderById(id);
};

/**
 * Deletes an order and all its line items within a transaction.
 * @param id - The order's numeric ID.
 * @returns Success confirmation.
 * @throws {Error} If no order with the given ID exists.
 */
export const deleteOrder = async (id: number): Promise<{ success: boolean }> => {
  const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(id);
  if (!order) throw new Error('Order not found');

  const deleteOrderTx = db.transaction(() => {
    db.prepare('DELETE FROM order_items WHERE order_id = ?').run(id);
    db.prepare('DELETE FROM orders WHERE id = ?').run(id);
  });

  deleteOrderTx();
  return { success: true };
};
