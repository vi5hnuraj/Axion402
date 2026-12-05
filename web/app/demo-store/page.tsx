'use client';

import { useState } from 'react';

type DemoOrder = { order_id?: string; amount_usdc?: string };

export default function DemoStore() {
  const [order, setOrder] = useState<DemoOrder | null>(null);
  const [receipt, setReceipt] = useState<{ status: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createOrder = async () => {
    setError(null);
    try {
      const res = await fetch('/api/create-demo-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_usdc: '25.00' }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setOrder(data.order);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    }
  };

  const simulatePayment = async () => {
    setReceipt({ status: 'ready' });
  };

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold">Axion402 Demo Store</h1>
      {!order ? (
        <button onClick={createOrder} className="btn btn-primary">
          Create $25 Order
        </button>
      ) : (
        <div className="mt-8">
          <h2>Order {order.order_id?.substring(0, 8)}...</h2>
          <p>Amount: {order.amount_usdc} USDC</p>
          <button onClick={simulatePayment} className="btn btn-success">
            Pay &amp; Get Card
          </button>
          {receipt && <p>Card ready! ✓</p>}
        </div>
      )}
      {error && <p className="mt-4 text-red-400">{error}</p>}
    </div>
  );
}
