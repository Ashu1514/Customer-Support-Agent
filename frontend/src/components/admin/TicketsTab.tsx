import { useEffect, useState } from 'react';
import client from '../../api/client';
import { SupportTicket, TicketStatus } from '../../types';

const statusColors: Record<TicketStatus, string> = {
  'open': 'bg-blue-100 text-blue-800',
  'in-progress': 'bg-yellow-100 text-yellow-800',
  'resolved': 'bg-green-100 text-green-800',
  'closed': 'bg-gray-100 text-gray-600',
};

const statuses: TicketStatus[] = ['open', 'in-progress', 'resolved', 'closed'];

export default function TicketsTab() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const fetchTickets = () => {
    setLoading(true);
    client.get<SupportTicket[]>('/tickets')
      .then(res => setTickets(res.data))
      .catch(() => setError('Failed to load tickets.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleStatusChange = async (id: number, status: TicketStatus) => {
    await client.put(`/tickets/${id}`, { status });
    setTickets(prev => prev.map(t => t.id === id ? { ...t, status } : t));
  };

  if (loading) return <p className="p-4 text-gray-500">Loading...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;
  if (!tickets.length) return <p className="p-4 text-gray-500">No tickets found.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-100 text-gray-700">
          <tr>
            {['ID', 'Customer', 'Order', 'Subject', 'Status', 'Created At', 'Actions'].map(h => (
              <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {tickets.map(t => (
            <>
              <tr key={t.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => setExpanded(expanded === t.id ? null : t.id)}>
                <td className="px-4 py-2 text-gray-500">{t.id}</td>
                <td className="px-4 py-2">
                  <p className="font-medium">{t.user_name}</p>
                  <p className="text-xs text-gray-500">{t.user_email}</p>
                </td>
                <td className="px-4 py-2 text-gray-500">{t.order_id ? `#${t.order_id}` : '—'}</td>
                <td className="px-4 py-2 font-medium">{t.subject}</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[t.status]}`}>
                    {t.status}
                  </span>
                </td>
                <td className="px-4 py-2 text-gray-500">{new Date(t.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-2" onClick={e => e.stopPropagation()}>
                  <select
                    value={t.status}
                    onChange={e => handleStatusChange(t.id, e.target.value as TicketStatus)}
                    className="border border-gray-300 rounded px-2 py-1 text-xs"
                  >
                    {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
              {expanded === t.id && (
                <tr key={`${t.id}-desc`}>
                  <td colSpan={7} className="bg-gray-50 px-6 py-3 text-sm text-gray-700">
                    <span className="font-medium">Description: </span>{t.description}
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
