// Background reconcilers for Axion402 orders.
// Polls Sepolia for event indexes, settles refunds, and manages outage state.
import { indexEvents } from './payments/evm-watcher.js';
import { sendUsdcRefund, sendEthRefund } from './payments/evm-sender.js';
import { db } from './db.js';
import { config } from './env.js';

export const reconcilerLoop = async () => {
  try {
    const events = await indexEvents();
    for (const event of events) {
      // Process PaymentUsdc events
      if (event.type === 'PaymentUsdc') {
        const orderId = event.orderId;
        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
        if (!order) continue; // Orphaned event - skip

        // If order is still pending_payment and not yet refunded
        if (order.phase === 'awaiting_payment && !order.refund_txid) {
          // Send USDC refund matching the original payment asset
          const refundTx = await sendUsdcRefund({
            to: order.treasury,
            amountUsdc: order.amount_usdc,
            config,
          });
          // Mark order as refunded
          db.prepare('UPDATE orders SET phase = ?, refund_txid = ?, updated_at = datetime("now") WHERE id = ?')
            .run('refunded', refundTx, orderId);
        }
      }
      // Process PaymentEth events
      if (event.type === 'PaymentEth') {
        const orderId = event.orderId;
        const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
        if (!order) continue;

        if (order.phase === 'awaiting_payment && !order.refund_txid) {
          const refundTx = await sendEthRefund({
            to: order.treasury,
            amountEth: order.amount_eth,
            config,
          });
          db.prepare('UPDATE orders SET phase = ?, refund_txid = ?, updated_at = datetime("now") WHERE id = ?')
            .run('refunded', refundTx, orderId);
        }
      }
    }
  } catch (error) {
    console.error('[jobs] reconcilerLoop error:', error.message);
  }
};

// Funding outage state reset
export const resetFundingOutageState = async () => {
  db.prepare('UPDATE system_state SET value = ? WHERE key = ?').run(
    'false',
    'funding_outage'
  );
};
