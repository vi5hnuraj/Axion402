// MCP server tools for Axion402.
// Available in Claude Desktop, Cursor, and other MCP hosts.
import { createOrder, pollOrderStatus } from './client.js';
import { getSignerAddress, payUsdc, payEth, onboard } from './wallet.js';
import { config } from './env.js';

export const tools = {
  setup_wallet: async (passphrase?) => onboard(passphrase),

  create_order: async ({ amount_usdc, amount_eth, idempotencyKey }) => {
    const order = await createOrder({ amount_usdc, amount_eth, idempotencyKey });
    return { order_id: order.order_id, phase: order.phase, poll_url: order.poll_url };
  },

  poll_order: async ({ orderId, callback }) => {
    const result = await pollOrderStatus(orderId, callback);
    return result;
  },

  pay_usdc: async ({ orderIdBytes32, amountUsdc }) => {
    const txHash = await payUsdc(orderIdBytes32, amountUsdc);
    return { tx_hash: txHash };
  },

  pay_eth: async ({ orderIdBytes32, amountEth }) => {
    const txHash = await payEth(orderIdBytes32, amountEth);
    return { tx_hash: txHash };
  },

  check_budget: async () => {
    const res = await fetch(`${config.apiBaseUrl}/v1/usage`, {
      headers: { 'X-Api-Key': config.apiKey },
    });
    return res.json();
  },
};
