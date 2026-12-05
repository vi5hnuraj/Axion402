// End-to-end run on Sepolia against the deployed service, with the agent set up by `axion init` + `axion link`.
//   tsx scripts/e2e.ts            approved order + checkout, over-cap refusal, second payment rejected
//   tsx scripts/e2e.ts --pause    also: owner pauses in ENS (refusal), and pause between quote and payment (refund).
//                                 Needs OWNER_PRIVATE_KEY and SEPOLIA_RPC_URL in .env.local.
import { AxionError, RECORD_KEYS, parseUsd, type PaymentInstructions } from '@axion402/core';
import { buy, checkout, openAgent } from '@axion402/sdk';
import type { Hex } from 'viem';
import { has, need, needKey } from './lib/env';
import { ensClients, setText } from './lib/ens';

const results: Array<{ name: string; ok: boolean; detail: string }> = [];
const check = (name: string, ok: boolean, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const tx = (h: string | null) => (h ? `https://sepolia.etherscan.io/tx/${h}` : '-');

async function main() {
  const a = await openAgent();
  const log = (m: string) => console.log(`      · ${m}`);
  const merchant = new URL(a.apiUrl).host;
  const checkoutUrl = new URL('/api/shop/checkout', a.apiUrl).toString();
  const budget = await a.client.budget();
  console.log(`agent ${a.config.agent} (${a.account.address}) via ${a.apiUrl}; caps ${budget.card_cap_usd}/${budget.daily_cap_usd}, block ${budget.block_number}\n`);

  // 1. Approved order for the $0.50 sticker pack, paid and checked out.
  const t0 = Date.now();
  const { order } = await buy(a, { amountUsd: '0.50', merchant, sku: 'sticker-pack' }, log);
  check('order reaches ready', order.phase === 'ready', `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  console.log(`      pay ${tx(order.tx.pay)}\n      settle ${tx(order.tx.settle)}`);
  const first = await checkout(a.client, { orderId: order.order_id, checkoutUrl, sku: 'sticker-pack' });
  check('checkout approved', first.approved, first.reason);
  const second = await checkout(a.client, { orderId: order.order_id, checkoutUrl, sku: 'sticker-pack' });
  check('same card declined the second time', !second.approved, second.reason);

  // 2. The escrow refuses a second payment of the same order (simulated; costs no gas).
  const replay: PaymentInstructions = { ...(order.payment as PaymentInstructions), amount: '500000', expiry: Math.floor(Date.now() / 1000) + 300, signature: '0x00' as Hex };
  const again = await a.payer.pay(order.order_id, replay).catch((e: Error) => e);
  check('escrow rejects paying the same order twice', again instanceof Error && /OrderExists/.test(again.message));

  // 3. Over the per-card cap.
  const over = (parseUsd(budget.card_cap_usd) + 100) / 100;
  const blocked = await a.client.createOrder({ amount_usd: over.toFixed(2), product: 'card', merchant }, crypto.randomUUID()).catch((e) => e);
  check('over-cap order refused by ENS rule', blocked instanceof AxionError && blocked.rule === 'card_cap', blocked?.message);

  if (has('--pause')) {
    const owner = ensClients(need('SEPOLIA_RPC_URL'), needKey('OWNER_PRIVATE_KEY'));
    const agentName = a.config.agent!;
    try {
      // 4. Pause between quote and payment: paid, then refunded on-chain.
      const { order: o } = await a.client.createOrder({ amount_usd: '0.50', product: 'card', merchant }, crypto.randomUUID());
      await a.payer.checkQuote(o.payment!, 500_000n);
      if ((await a.payer.allowance()) < 500_000n) await a.payer.approveEscrow();
      await a.payer.waitFor(await a.payer.pay(o.order_id, o.payment!));
      console.log(`      owner pauses: ${tx(await setText(owner, agentName, RECORD_KEYS.status, 'paused'))}`);
      let v = await a.client.confirm(o.order_id);
      for (let i = 0; i < 40 && v.phase !== 'refunded'; i++) {
        await new Promise((r) => setTimeout(r, 6_000));
        v = await a.client.getOrder(o.order_id);
      }
      check('pause after quote ends in an on-chain refund', v.phase === 'refunded', `${v.error ?? ''} ${tx(v.tx.refund)}`);

      // 5. Paused agent is refused.
      const refused = await a.client.createOrder({ amount_usd: '0.50', product: 'card' }, crypto.randomUUID()).catch((e) => e);
      check('paused agent refused', refused instanceof AxionError && refused.rule === 'agent_paused', refused?.message);
    } finally {
      console.log(`      owner resumes: ${tx(await setText(owner, agentName, RECORD_KEYS.status, 'active'))}`);
    }
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof AxionError ? `${e.code}: ${e.message}` : e);
  process.exitCode = 1;
});
