import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Axion402 Dashboard',
  description: 'Operator dashboard',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-gray-900 p-4 flex-shrink-0">
        <h2 className="font-bold text-lg text-white mb-6">Axion402</h2>
        <nav className="space-y-2">
          <a href="/dashboard" className="block text-gray-300 hover:text-white">
            Overview
          </a>
          <a href="/dashboard/orders" className="block text-gray-300 hover:text-white">
            Orders
          </a>
          <a href="/dashboard/approvals" className="block text-gray-300 hover:text-white">
            Approvals
          </a>
          <a href="/dashboard/settings" className="block text-gray-300 hover:text-white">
            Settings
          </a>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
