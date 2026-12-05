'use client';

import { useState } from 'react';
import OrderStatusPill from '@/app/components/OrderStatusPill';
import SpendChart from '@/app/components/SpendChart';

type DashboardOrder = {
  orderId: string;
  phase: string;
  amountUsdc: string;
  amountEth: string;
  txHash: string | null;
  date: string;
};

// Orders arrive here once the owner API and wallet sign-in are wired up.
// The agent API is signed by agent wallets, so this page never holds a key.
export default function Dashboard() {
  const [orders] = useState<DashboardOrder[]>([]);

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold">Axion402 Operator Dashboard</h1>
      <SpendChart data={orders} />
      {orders.length === 0 && <p className="mt-6 text-gray-400">No orders yet.</p>}
      <div className="mt-6 grid grid-cols-2 gap-4">
        {orders.map((o) => (
          <OrderStatusPill
            key={o.orderId}
            orderId={o.orderId}
            phase={o.phase}
            amountUsdc={o.amountUsdc}
            amountEth={o.amountEth}
            txHash={o.txHash}
          />
        ))}
      </div>
    </div>
  );
}
