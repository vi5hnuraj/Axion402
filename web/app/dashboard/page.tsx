import { KpiTile, OrderStatusPill, SpendChart } from '@/app/dashboard/_ui';
import { useEffect, useState } from 'react';
import { config } from '@/app/lib/api';

export const metadata: Metadata = {
  title: 'Axion402 Dashboard',
  description: 'Operator dashboard with live SSE order status and Etherscan links',
};

export default function Dashboard() {
  const [orders, setOrders] = useState<Array<{
    orderId: string;
    phase: string;
    amountUsdc: string;
    amountEth: string;
    txHash: string | null;
  }>>([]);

  useEffect(() => {
    // SSE connection for live order status
    const evtSource = new EventSource(`${config.apiBaseUrl}/v1/orders/stream?apiKey=${config.apiKey}`);
    
    evtSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setOrders(prev => {
        const idx = prev.findIndex(o => o.orderId === data.order_id);
        if (idx >= 0) prev[idx] = data;
        else prev.push(data);
        return prev;
      });
    };

    evtSource.onerror = () => evtSource.close();

    // Initial load
    fetch(`${config.apiBaseUrl}/v1/orders?apiKey=${config.apiKey}`)
      .then(r => r.json())
      .then(setOrders);

    return () => evtSource.close();
  }, [config.apiBaseUrl]);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Axion402 Operator Dashboard</h1>
      <SpendChart data={orders} />
      <div className="grid grid-cols-2 gap-4 mt-6">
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
