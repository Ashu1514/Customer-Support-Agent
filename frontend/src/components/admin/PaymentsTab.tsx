import { useEffect, useState } from 'react';
import client from '../../api/client';
import { Payment, PaymentStatus } from '../../types';

const statusColors: Record<PaymentStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
};

const statuses: PaymentStatus[] = ['pending', 'completed', 'failed'];

export default function PaymentsTab() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPayments = () => {
    setLoading(true);
    client.get<Payment[]>('/payments')
      .then(res => setPayments(res.data))
      .catch(() => setError('Failed to load payments.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchPayments(); }, []);

  const handleStatusChange = async (id: number, status: PaymentStatus) => {
    await client.put(`/payments/${id}`, { status });
    setPayments(prev => prev.map(p => p.id === id ? { ...p, status } : p));
  };

  if (loading) return <p className="p-4 text-gray-500">Loading...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;
  if (!payments.length) return <p className="p-4 text-gray-500">No payments found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-100 text-gray-700">
          <tr>
            {['ID', 'Order ID', 'Amount (₹)', 'Method', 'Card Number', 'Status', 'Created At', 'Actions'].map(h => (
              <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {payments.map(p => (
            <tr key={p.id} className="hover:bg-gray-50">
              <td className="px-4 py-2 text-gray-500">{p.id}</td>
              <td className="px-4 py-2">#{p.order_id}</td>
              <td className="px-4 py-2">₹{p.amount.toLocaleString()}</td>
              <td className="px-4 py-2 capitalize">{p.method}</td>
              <td className="px-4 py-2 font-mono text-xs">{p.card_number || '—'}</td>
              <td className="px-4 py-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[p.status]}`}>
                  {p.status}
                </span>
              </td>
              <td className="px-4 py-2 text-gray-500">{new Date(p.created_at).toLocaleDateString()}</td>
              <td className="px-4 py-2">
                <select
                  value={p.status}
                  onChange={e => handleStatusChange(p.id, e.target.value as PaymentStatus)}
                  className="border border-gray-300 rounded px-2 py-1 text-xs"
                >
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
