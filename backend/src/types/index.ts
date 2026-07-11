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

export type PaymentMethod = 'card' | 'upi' | 'cod';
export type PaymentStatus = 'pending' | 'completed' | 'failed';

export interface Payment {
  id: number;
  order_id: number;
  amount: number;
  method: PaymentMethod;
  card_number: string;
  status: PaymentStatus;
  created_at: string;
}

export type TicketStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

export interface SupportTicket {
  id: number;
  user_id: number;
  order_id: number | null;
  subject: string;
  description: string;
  status: TicketStatus;
  created_at: string;
}
