import db from '../db/index';
import { SupportTicket, TicketStatus } from '../types/index';

interface TicketWithDetails extends SupportTicket {
  user_name: string;
  user_email: string;
  order_status: string | null;
}

/**
 * Retrieves all support tickets enriched with user and order info.
 * @returns Array of enriched ticket records ordered by creation date descending.
 */
export const getAllTickets = async (): Promise<TicketWithDetails[]> => {
  return db
    .prepare(
      `SELECT t.*, u.name as user_name, u.email as user_email, o.status as order_status
       FROM support_tickets t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN orders o ON t.order_id = o.id
       ORDER BY t.created_at DESC`
    )
    .all() as TicketWithDetails[];
};

/**
 * Retrieves a single support ticket by ID with user and order info.
 * @param id - The ticket's numeric ID.
 * @returns The enriched ticket record.
 * @throws {Error} If no ticket with the given ID exists.
 */
export const getTicketById = async (id: number): Promise<TicketWithDetails> => {
  const ticket = db
    .prepare(
      `SELECT t.*, u.name as user_name, u.email as user_email, o.status as order_status
       FROM support_tickets t
       JOIN users u ON t.user_id = u.id
       LEFT JOIN orders o ON t.order_id = o.id
       WHERE t.id = ?`
    )
    .get(id) as TicketWithDetails | undefined;

  if (!ticket) throw new Error('Ticket not found');
  return ticket;
};

/**
 * Creates a new support ticket.
 * @param data - Ticket details including user ID, optional order ID, subject, and description.
 * @returns The newly created enriched ticket record.
 * @throws {Error} If the referenced user does not exist.
 */
export const createTicket = async (data: {
  user_id: number;
  order_id?: number | null;
  subject: string;
  description: string;
}): Promise<TicketWithDetails> => {
  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(data.user_id);
  if (!user) throw new Error('User not found');

  const result = db
    .prepare(
      'INSERT INTO support_tickets (user_id, order_id, subject, description, status) VALUES (?, ?, ?, ?, ?)'
    )
    .run(data.user_id, data.order_id ?? null, data.subject, data.description, 'open');

  return getTicketById(result.lastInsertRowid as number);
};

/**
 * Updates the status of an existing support ticket.
 * @param id - The ticket's numeric ID.
 * @param status - The new ticket status.
 * @returns The updated enriched ticket record.
 * @throws {Error} If no ticket with the given ID exists.
 */
export const updateTicketStatus = async (
  id: number,
  status: TicketStatus
): Promise<TicketWithDetails> => {
  const result = db.prepare('UPDATE support_tickets SET status=? WHERE id=?').run(status, id);
  if (result.changes === 0) throw new Error('Ticket not found');
  return getTicketById(id);
};
