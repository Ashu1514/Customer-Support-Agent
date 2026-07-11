import { useState } from 'react';
import { Link } from 'react-router-dom';
import UsersTab from '../components/admin/UsersTab';
import ItemsTab from '../components/admin/ItemsTab';
import OrdersTab from '../components/admin/OrdersTab';
import PaymentsTab from '../components/admin/PaymentsTab';
import TicketsTab from '../components/admin/TicketsTab';

type Tab = 'users' | 'items' | 'orders' | 'payments' | 'tickets';

const tabs: { id: Tab; label: string }[] = [
  { id: 'users', label: 'Users' },
  { id: 'items', label: 'Items' },
  { id: 'orders', label: 'Orders' },
  { id: 'payments', label: 'Payments' },
  { id: 'tickets', label: 'Support Tickets' },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>('users');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">ElectroShop Admin</h1>
        <div className="flex items-center gap-4">
          <Link to="/chat" className="text-sm text-blue-600 hover:underline">AI Agent →</Link>
          <Link to="/support" className="text-sm text-blue-600 hover:underline">Customer Support →</Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200 flex">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {activeTab === 'users' && <UsersTab />}
            {activeTab === 'items' && <ItemsTab />}
            {activeTab === 'orders' && <OrdersTab />}
            {activeTab === 'payments' && <PaymentsTab />}
            {activeTab === 'tickets' && <TicketsTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
