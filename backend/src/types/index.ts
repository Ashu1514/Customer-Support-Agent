export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  created_at: string;
}

export interface Item {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  created_at: string;
}

export const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = typeof ORDER_STATUSES[number];

export interface Order {
  id: number;
  user_id: number;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  item_id: number;
  quantity: number;
  price: number;
}

export interface OrderWithDetails extends Order {
  user_name: string;
  items: (OrderItem & { item_name: string })[];
}

export const PAYMENT_METHODS = ['card', 'upi', 'cod'] as const;
export type PaymentMethod = typeof PAYMENT_METHODS[number];

export const PAYMENT_STATUSES = ['pending', 'completed', 'failed'] as const;
export type PaymentStatus = typeof PAYMENT_STATUSES[number];

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: PaymentMethod;
  card_number: string;
  status: PaymentStatus;
  created_at: string;
}

export const TICKET_STATUSES = ['open', 'in-progress', 'resolved', 'closed'] as const;
export type TicketStatus = typeof TICKET_STATUSES[number];
export interface SupportTicket {
  id: number;
  user_id: number;
  order_id: number | null;
  subject: string;
  description: string;
  status: TicketStatus;
  created_at: string;
}
