import { useEffect, useState } from 'react';
import client from '../../api/client';
import { Order, OrderStatus } from '../../types';

const statusColors: Record<OrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

const statuses: OrderStatus[] = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export default function OrdersTab() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const fetchOrders = () => {
    setLoading(true);
    client.get<Order[]>('/orders')
      .then(res => setOrders(res.data))
      .catch(() => setError('Failed to load orders.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchOrders(); }, []);

  const handleStatusChange = async (id: number, status: OrderStatus) => {
    await client.put(`/orders/${id}`, { status });
    setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o));
  };

  if (loading) return <p className="p-4 text-gray-500">Loading...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;
  if (!orders.length) return <p className="p-4 text-gray-500">No orders found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-100 text-gray-700">
          <tr>
            {['ID', 'Customer', 'Status', 'Total (₹)', 'Created At', 'Actions'].map(h => (
              <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {orders.map(order => (
            <>
              <tr key={order.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setExpanded(expanded === order.id ? null : order.id)}>
                <td className="px-4 py-2 text-gray-500">{order.id}</td>
                <td className="px-4 py-2 font-medium">{order.user_name}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[order.status]}`}>
                    {order.status}
                  </span>
                </td>
                <td className="px-4 py-2">₹{order.total_amount.toLocaleString()}</td>
                <td className="px-4 py-2 text-gray-500">{new Date(order.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-2" onClick={e => e.stopPropagation()}>
                  <select
                    value={order.status}
                    onChange={e => handleStatusChange(order.id, e.target.value as OrderStatus)}
                    className="border border-gray-300 rounded px-2 py-1 text-xs"
                  >
                    {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
              {expanded === order.id && (
                <tr key={`${order.id}-details`}>
                  <td colSpan={6} className="bg-gray-50 px-6 py-3">
                    <p className="font-medium text-gray-700 mb-2 text-xs uppercase tracking-wide">Order Items</p>
                    <table className="text-xs w-full">
                      <thead>
                        <tr className="text-gray-500">
                          <th className="text-left pb-1">Item</th>
                          <th className="text-left pb-1">Qty</th>
                          <th className="text-left pb-1">Price (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {order.items.map(i => (
                          <tr key={i.id}>
                            <td className="pr-6">{i.item_name}</td>
                            <td className="pr-6">{i.quantity}</td>
                            <td>₹{i.price.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </td>
                </tr>
              )}
            </>
          ))}
        </tbody>
      </table>
    </div>
  );
}
