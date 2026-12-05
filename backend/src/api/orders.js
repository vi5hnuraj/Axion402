// Order creation endpoint for Axion402.
// Supports dual-asset quotes: USDC and ETH on Sepolia.
// Handles idempotency via Idempotency-Key header.
import { db } from '../db.js';
import { config } from '../env.js';
import { randomBytes } from 'crypto';

export const createOrder = (req, res) => {
  const { amount_usdc, amount_eth, webhook_url } = req.body;
  const idempotencyKey = req.header('Idempotency-Key');

  // Validate input
  if (!amount_usdc && !amount_eth) {
    return res.status(400).json({ error: 'invalid_amount' });
  }
  if (Number(amount_usdc) <= 0 && Number(amount_eth) <= 0) {
    return res.status(400).json({ error: 'invalid_amount' });
  }

  const orderId = req.body.idempotencyKey || randomBytes(8).toString('hex');

  // Check for duplicate idempotency key
  const existing = db.prepare('SELECT id FROM orders WHERE id = ?').get(orderId);
  if (existing) {
    return res.status(200).json({ order_id: orderId, phase: existing.phase });
  }

  // Create order in pending_payment state
  const quoteUsdc = Number(amount_usdc) || undefined;
  const quoteEth = Number(amount_eth) || undefined;

  db.prepare(`
    INSERT INTO orders (
      id, status, phase, amount_usdc, amount_eth, payment_asset,
      treasury, created_at, updated_at, expires_at
    ) VALUES (?, 'awaiting_payment', 'awaiting_payment', ?, ?, 'usdc',
      ?, datetime('now'), datetime('now'), datetime('now', '+2 hours'))
  `).run(
    orderId,
    amount_usdc || '',
    amount_eth || '',
    config.treasury || '0x0000000000000000000000000000000000000000'
  );

  // Return dual-asset quotes
  const response = {
    order_id: orderId,
    status: 'pending_payment',
    phase: 'awaiting_payment',
    payment: {
      type: 'evm_contract',
      usdc: quoteUsdc ? { amount: amount_usdc, asset: 'USDC:SEPORIA' } : null,
      eth: quoteEth ? { amount: amount_eth || '0', asset: 'ETH:SEPORIA' } : null,
    },
    poll_url: `/v1/orders/${orderId}`,
    budget: {
      spent_usdc: '0.00',
      limit_usdc: config.spendLimitUsdc || '100.00',
      remaining_usdc: (config.spendLimitUsdc || '100.00') - (quoteUsdc || 0),
    },
  };

  res.json(response);
};
