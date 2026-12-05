// Frontend API client for Axion402.
// Provides helpers for order creation, polling, and SSE streaming.
export const config = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000',
  apiKey: process.env.NEXT_PUBLIC_API_KEY || '',
};

export async function createOrder(body: { amount_usdc?: string; product_id?: string }) {
  const res = await fetch(`${config.apiBaseUrl}/v1/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': config.apiKey,
      'Idempotency-Key': crypto.randomUUID(),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export async function getOrder(orderId: string) {
  const res = await fetch(`${config.apiBaseUrl}/v1/orders/${orderId}`, {
    headers: { 'X-Api-Key': config.apiKey },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export function subscribeToOrderUpdates(orderId: string, onUpdate: (data: any) => void) {
  const evtSource = new EventSource(
    `${config.apiBaseUrl}/v1/orders/stream?apiKey=${config.apiKey}`
  );
  evtSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    if (data.order_id === orderId) onUpdate(data);
  };
  return evtSource;
}
