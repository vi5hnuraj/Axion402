import { Metadata } from 'next';
import { useState } from 'react';

export const metadata: Metadata = {
  title: 'Axion402 — Demo Store',
  description: 'Interactive single-use card checkout simulator',
};

export default function DemoStore() {
  const [order, setOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const createOrder = async () => {
    const res = await fetch('/api/create-demo-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_usdc: '25.00' }),
    });
    const data = await res.json();
    setOrder(data.order);
  };

  const simulatePayment = async () => {
    // Simulate EVM payment and wait for order to be ready
    setReceipt({ status: 'ready', order });
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Axion402 Demo Store</h1>
      {!order ? (
        <button onClick={createOrder} className="btn btn-primary">
          Create $25 Order
        </button> ) : (
          <div className="mt-8">
            <h2>Order {order.order_id?.substring(0, 8)}...</h2>
            <p>Amount: {order.amount_usdc} USDC</p>
            <button onClick={simulatePayment} className="btn btn-success">
              Pay & Get Card
            </button>
            {receipt && <p>Card ready! ✓</p>}
          </div>
        )}
      </div>
    </div>
  );
}
