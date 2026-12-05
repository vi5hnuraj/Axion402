// Approval gating endpoints for Axion402 orders.
// Human-in-the-loop approval for spend-limit exceeded and frozen-state recovery.
import { db } from '../db.js';
import { config } from '../env.js';

export const approveOrder = (req, res) => {
  const { orderId } = req.body;
  const { approved } = req.body;

  if (!orderId || approved === undefined) {
    return res.status(400).json({ error: 'invalid_request' });
  }

  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'order_not_found' });
  }

  if (approved) {
    // Transition from awaiting_approval → awaiting_payment
    db.prepare('UPDATE orders SET status = ?, updated_at = datetime("now") WHERE id = ?')
      .run('awaiting_payment', orderId);
    return res.json({ order_id: orderId, phase: 'awaiting_payment', status: 'awaiting_payment' });
  } else {
    // Mark as rejected
    db.prepare('UPDATE orders SET status = ?, error = "owner_rejected", updated_at = datetime("now") WHERE id = ?')
      .run('rejected', orderId);
    return res.json({ order_id: orderId, phase: 'rejected', status: 'rejected' });
  }
};

export const freezeSystem = (req, res) => {
  const { reason } = req.body;
  if (!config.ownerId || req.header('X-Owner-Key') !== config.ownerSecret) {
    return res.status(403).json({ error: 'unauthorized' });
  }
  // In a real system, this would set a global flag
  return res.json({ status: 'frozen', reason });
};

export const unfreezeSystem = (req, res) => {
  if (!config.ownerId || req.header('X-Owner-Key') !== config.ownerSecret) {
    return res.status(403).json({ error: 'unauthorized' });
  }
  // In a real system, this would clear the global flag
  return res.json({ status: 'unfrozen' });
};
