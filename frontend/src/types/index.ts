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

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  id: number;
  order_id: number;
  item_id: number;
  item_name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: number;
  user_id: number;
  user_name: string;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
  items: OrderItem[];
}

export type PaymentMethod = 'card' | 'upi' | 'cod';
export type PaymentStatus = 'pending' | 'completed' | 'failed';

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: PaymentMethod;
  card_number: string;
  status: PaymentStatus;
  order_status: string;
  order_total: number;
  created_at: string;
}

export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export interface SupportTicket {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  order_id: number | null;
  order_status: string | null;
  subject: string;
  description: string;
  status: TicketStatus;
  created_at: string;
}
