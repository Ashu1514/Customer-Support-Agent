import db from '../db/index';
import { Payment, PaymentMethod, PaymentStatus } from '../types/index';

interface PaymentWithOrder extends Payment {
  order_status: string;
  order_total: number;
}

/**
 * Retrieves all payments joined with their associated order info.
 * @returns Array of payments enriched with order data.
 */
export const getAllPayments = async (): Promise<PaymentWithOrder[]> => {
  return db
    .prepare(
      `SELECT p.*, o.status as order_status, o.total_amount as order_total
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       ORDER BY p.created_at DESC`
    )
    .all() as PaymentWithOrder[];
};

/**
 * Retrieves a single payment by ID with order info.
 * @param id - The payment's numeric ID.
 * @returns The enriched payment record.
 * @throws {Error} If no payment with the given ID exists.
 */
export const getPaymentById = async (id: number): Promise<PaymentWithOrder> => {
  const payment = db
    .prepare(
      `SELECT p.*, o.status as order_status, o.total_amount as order_total
       FROM payments p
       JOIN orders o ON p.order_id = o.id
       WHERE p.id = ?`
    )
    .get(id) as PaymentWithOrder | undefined;

  if (!payment) throw new Error('Payment not found');
  return payment;
};

/**
 * Creates a new payment record for an order.
 * @param data - Payment details including order ID, amount, method, and optional card number.
 * @returns The newly created payment record.
 * @throws {Error} If the referenced order does not exist.
 */
export const createPayment = async (data: {
  order_id: number;
  amount: number;
  method: PaymentMethod;
  card_number?: string;
}): Promise<Payment> => {
  const order = db.prepare('SELECT id FROM orders WHERE id = ?').get(data.order_id);
  if (!order) throw new Error('Order not found');

  const result = db
    .prepare(
      'INSERT INTO payments (order_id, amount, method, card_number, status) VALUES (?, ?, ?, ?, ?)'
    )
    .run(data.order_id, data.amount, data.method, data.card_number ?? null, 'pending');

  return db.prepare('SELECT * FROM payments WHERE id = ?').get(result.lastInsertRowid) as Payment;
};

/**
 * Updates the status of an existing payment.
 * @param id - The payment's numeric ID.
 * @param status - The new payment status.
 * @returns The updated enriched payment record.
 * @throws {Error} If no payment with the given ID exists.
 */
export const updatePaymentStatus = async (
  id: number,
  status: PaymentStatus
): Promise<PaymentWithOrder> => {
  const result = db.prepare('UPDATE payments SET status=? WHERE id=?').run(status, id);
  if (result.changes === 0) throw new Error('Payment not found');
  return getPaymentById(id);
};
