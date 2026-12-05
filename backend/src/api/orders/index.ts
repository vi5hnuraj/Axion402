// API route: POST /v1/orders
import { createOrder as apiCreateOrder } from '../../api/orders.js';
import { verifyHmacV3 } from '../../fulfillment.js';

export const create = async (req, res) => {
  try {
    const { amount_usdc, product_id, webhook_url } = req.body;
    const apiKey = req.headers['x-api-key'] as string;

    if (!apiKey) {
      res.code = 401;
      res.send({ error: 'missing_api_key' });
      return;
    }

    // Generate dual-asset quote
    const quoteUsdc = amount_usdc ? Number(amount_usdc).toFixed(2) : '25.00';
    const quoteEth = amount_usdc
      ? (Number(amount_usdc) / 2.8).toFixed(4)  // rough ETH quote
      : '16.2903';

    const orderId = crypto.randomBytes(16).toString('hex');

    res.send({
      order_id: orderId,
      status: 'pending_payment',
      phase: 'awaiting_payment',
      payment: {
        type: 'evm_contract',
        contract_id: process.env.EVM_RECEIVER_ADDRESS || '0x0000000000000000000000000000000000000001',
        order_id: orderId,
        usdc: { amount: quoteUsdc, asset: 'USDC:SEPORIA' },
        eth: { amount: quoteEth, asset: 'ETH:SEPORIA' },
      },
      poll_url: `/v1/orders/${orderId}`,
      budget: {
        spent_usdc: '0.00',
        limit_usdc: Number(process.env.SPEND_LIMIT_USDC || '100.00'),
        remaining_usdc: Number(process.env.SPEND_LIMIT_USDC || '100.00'),
      },
    });
  } catch (err) {
    console.error('[orders] error:', err);
    res.code = 500;
    res.send({ error: 'service_temporarily_unavailable' });
  }
};
