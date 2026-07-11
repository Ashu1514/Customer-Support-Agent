import { useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { User, Order } from '../types';

export default function CustomerPage() {
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [successId, setSuccessId] = useState<number | null>(null);
  const [lookingUp, setLookingUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleLookup = async () => {
    if (!email.trim()) return;
    setLookingUp(true);
    setLookupError('');
    setUser(null);
    setOrders([]);
    setSelectedOrderId('');
    try {
      const [usersRes, ordersRes] = await Promise.all([
        client.get<User[]>('/users'),
        client.get<Order[]>('/orders'),
      ]);
      const found = usersRes.data.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (!found) {
        setLookupError('No account found with this email address.');
        return;
      }
      setUser(found);
      setOrders(ordersRes.data.filter(o => o.user_id === found.id));
    } catch {
      setLookupError('Failed to look up account. Please try again.');
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await client.post('/tickets', {
        user_id: user.id,
        order_id: selectedOrderId ? Number(selectedOrderId) : null,
        subject,
        description,
      });
      setSuccessId(res.data.id);
      setSubject('');
      setDescription('');
      setSelectedOrderId('');
    } catch {
      setSubmitError('Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">ElectroShop — Customer Support</h1>
        <Link to="/admin" className="text-sm text-blue-600 hover:underline">← Admin Panel</Link>
      </header>

      <div className="max-w-lg mx-auto px-6 py-10">
        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-800 mb-1">Raise a Support Ticket</h2>
            <p className="text-sm text-gray-500">Enter your email to get started.</p>
          </div>

          {/* Email lookup */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Your Email</label>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLookup()}
                placeholder="you@example.com"
                className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                onClick={handleLookup}
                disabled={lookingUp}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {lookingUp ? 'Looking up...' : 'Find Account'}
              </button>
            </div>
            {lookupError && <p className="text-red-500 text-sm mt-1">{lookupError}</p>}
          </div>

          {/* Ticket form — shown only after user found */}
          {user && (
            <>
              <div className="bg-blue-50 border border-blue-200 rounded px-4 py-2 text-sm text-blue-800">
                Found account: <strong>{user.name}</strong>
              </div>

              {successId && (
                <div className="bg-green-50 border border-green-200 rounded px-4 py-3 text-sm text-green-800">
                  Ticket submitted successfully! Your ticket ID is <strong>#{successId}</strong>.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Related Order (optional)</label>
                  <select
                    value={selectedOrderId}
                    onChange={e => setSelectedOrderId(e.target.value)}
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  >
                    <option value="">Not related to a specific order</option>
                    {orders.map(o => (
                      <option key={o.id} value={o.id}>
                        Order #{o.id} — ₹{o.total_amount.toLocaleString()} ({o.status})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Brief description of your issue"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-red-500">*</span></label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Please describe your issue in detail..."
                    className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                {submitError && <p className="text-red-500 text-sm">{submitError}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 text-white py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50 font-medium"
                >
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
