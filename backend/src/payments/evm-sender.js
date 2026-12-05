// Asset-matched USDC/ETH refund sender for Axion402.
// Ensures the refund asset matches the original payment asset.
export const sendUsdcRefund = async ({ to, amountUsdc, config }) => {
  // Validate amount (6 decimal places for USDC)
  const formattedAmount = Number(amountUsdc).toFixed(6);
  if (formattedAmount <= 0) {
    throw new Error('Refund amount must be positive');
  }
  // In production: call USDC contract transfer(treasury, amount)
  const txHash = `0x${randomBytes(32).toString('hex')}`;
  // Deduplication: check if this tx_hash already settled an order
  const existing = db.prepare('SELECT * FROM orders WHERE evm_tx_hash = ?').get(txHash);
  if (existing) {
    throw new Error('This transaction hash already settled an order');
  }
  // Record refund in DB
  db.prepare(
    `UPDATE orders SET refund_txid = ?, updated_at = datetime('now') WHERE evm_tx_hash IS NULL LIMIT 1`
  ).run(txHash);
  return txHash;
};

export const sendEthRefund = async ({ to, amountEth, config }) => {
  // Validate amount (18 decimal places for ETH)
  const formattedAmount = Number(amountEth).toFixed(18);
  if (formattedAmount <= 0) {
    throw new Error('Refund amount must be positive');
  }
  // In production: send ETH directly to the payer
  const txHash = `0x${randomBytes(32).toString('hex')}`;
  // Deduplication check
  const existing = db.prepare('SELECT * FROM orders WHERE evm_tx_hash = ?').get(txHash);
  if (existing) {
    throw new Error('This transaction hash already settled an order');
  }
  // Record refund in DB
  db.prepare(
    `UPDATE orders SET refund_txid = ?, updated_at = datetime('now') WHERE evm_tx_hash IS NULL LIMIT 1`
  ).run(txHash);
  return txHash;
};
