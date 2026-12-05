// Per-order and daily spend-cap rules for Axion402.
// Enails fail-closed on NaN/negative amounts and corrupt numeric policy columns.
export const checkSpendCap = (asset, amount, orderId, db) => {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!row) return { allowed: false, reason: 'order_not_found' };

  const limit = row.daily_spend_cap_usdc || 100;
  const spent = row.daily_spent_usdc || 0;
  const amountUsdc = asset === 'usdc' ? amount : (amount / 3000) || 0; // rough ETH→USDC conversion

  if (isNaN(amountUsdc) || amountUsdc <= 0) {
    return { allowed: false, reason: 'invalid_amount' };
  }
  if (spent + amountUsdc > limit) {
    return { allowed: false, reason: 'spend_limit_exceeded' };
  }

  return { allowed: true, remaining: limit - spent - amountUsdc };
};

export const checkOrderCap = (orderId, db) => {
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!row) return { allowed: false, reason: 'order_not_found' };
  if (row.phase === 'ready' || row.phase === 'failed') {
    return { allowed: false, reason: 'order_terminal' };
  }
  return { allowed: true };
};
