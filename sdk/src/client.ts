// Core HTTP client for Axion402 SDK.
// Handles SSE order state polling, webhook delivery, and idempotent request patterns.
import { config } from './env.js';

export interface OrderResponse {
  order_id: string;
  status: string;
  phase: string;
  payment: {
    type: string;
    usdc: { amount: string; asset: string } | null;
    eth: { amount: string; asset: string } | null;
  };
  poll_url: string;
  budget: {
    spent_usdc: string;
    limit_usdc: string;
    remaining_usdc: string;
  };
}

export const createOrder = async (body) => {
  const res = await fetch(`${config.apiBaseUrl}/v1/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': config.apiKey,
      'Idempotency-Key': body.idempotencyKey || crypto.randomBytes(8).toString('hex'),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<OrderResponse>;
};

export const pollOrderStatus = async (orderId, onUpdate) => {
  let attempts = 0;
  const maxAttempts = 60; // 5 minutes at 5s intervals
  while (attempts < maxAttempts) {
    const res = await fetch(`${config.apiBaseUrl}/v1/orders/${orderId}`, {
      headers: { 'X-Api-Key': config.apiKey },
    });
    const data = await res.json();
    if (onUpdate) onUpdate(data);
    if (['ready', 'failed', 'refunded', 'rejected', 'expired'].includes(data.phase)) {
      return data;
    }
    attempts++;
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error('Poll timeout exceeded');
};
