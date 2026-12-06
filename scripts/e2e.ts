// End-to-end run on Sepolia against the deployed service, with the agent set up by `axion init` + `axion link`.
//   tsx scripts/e2e.ts            approved order + checkout, over-cap refusal, second payment rejected
//   tsx scripts/e2e.ts --pause    also: owner pauses in ENS (refusal), and pause between quote and payment (refund).
//   tsx scripts/e2e.ts --lower-cap  also: a paid quote is refunded after the owner lowers the ENS card cap.
//   tsx scripts/e2e.ts --expect-issuer lithic-sandbox  verify the deployed issuer before payment and at checkout.
//   tsx scripts/e2e.ts --expect-swap  require the checkout to fund a USDC shortfall through Uniswap.
//   tsx scripts/e2e.ts --resume-checkout <key>  continue an existing SDK purchase without paying twice.
//                                 Needs OWNER_PRIVATE_KEY and SEPOLIA_RPC_URL in .env.local.
import { AxionError, RECORD_KEYS, parseUsd, type PaymentInstructions } from '@axion402/core';
import { buy, checkout, openAgent, swapForUsdc } from '@axion402/sdk';
import type { Hex } from 'viem';
import { arg, has, need, needKey } from './lib/env';
import { ensClients, setText } from './lib/ens';

const results: Array<{ name: string; ok: boolean; detail: string }> = [];
const check = (name: string, ok: boolean, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
};
const tx = (h: string | null) => (h ? `https://sepolia.etherscan.io/tx/${h}` : '-');
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function retryChainRead<T>(read: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await read();
    } catch (error) {
      if (!(error instanceof AxionError) || !['ens_unavailable', 'chain_unavailable'].includes(error.code) || attempt >= 4) throw error;
      await wait(6000);
    }
  }
}

async function verifyLoweredCap(a: Awaited<ReturnType<typeof openAgent>>, merchant: string, expectSwap: boolean) {
  const owner = ensClients(need('SEPOLIA_RPC_URL'), needKey('OWNER_PRIVATE_KEY'));
  const name = a.config.agent!;
  const key = RECORD_KEYS.cardCap;
  const originalCap = await owner.pub.getEnsText({ name, key });
  if (originalCap === null || parseUsd(originalCap) < 50) {
    throw new Error('The demo agent needs an explicit ENS card cap of at least $0.50');
  }

  const amount = 500_000n;
  const balance = await a.payer.usdcBalance();
  if (balance < amount && expectSwap) {
    const swap = await swapForUsdc(a.client, a.payer, amount - balance, {
      maxWei: BigInt(a.config.max_swap_wei),
      onBroadcast: (hash) => console.log(`      refund-order funding ${tx(hash)}`),
    });
    check('Uniswap funded the refund order', (await a.payer.txStatus(swap)) === 'success', tx(swap));
  }
  if ((await a.payer.allowance()) < amount) await a.payer.approveEscrow();
  const balanceBefore = await a.payer.usdcBalance();
  const { order } = await a.client.createOrder({ amount_usd: '0.50', product: 'card', merchant, sku: 'sticker-pack' }, crypto.randomUUID());
  if (!order.payment) throw new Error('The refund demo needs a payable quote before lowering the cap');
  await a.payer.checkQuote(order.payment, amount);
  console.log(`      refund order ${order.order_id}`);

  try {
    const capWrite = await setText(owner, name, key, '0.01');
    console.log(`      owner lowers cap (${originalCap} → 0.01): ${tx(capWrite)}`);
    const payment = await a.payer.pay(order.order_id, order.payment);
    await a.payer.waitFor(payment);
    console.log(`      pay ${tx(payment)}`);

    let result = await retryChainRead(() => a.client.confirm(order.order_id, payment));
    for (let i = 0; i < 40 && (result.phase === 'awaiting_payment' || result.phase === 'paid'); i++) {
      await wait(6000);
      result = await retryChainRead(() => a.client.getOrder(order.order_id));
    }

    check('new ENS cap blocks the quoted order', result.decision?.rule === 'card_cap' && result.decision.decision === 'blocked',
      `ENS block ${result.decision?.block_number ?? '-'}; ${result.error ?? '-'}`);
    check('payment refunded before issuance', result.phase === 'refunded' && result.card === null && !result.tx.settle && Boolean(result.tx.refund),
      tx(result.tx.refund));
    check('agent recovered the full USDC payment', (await a.payer.usdcBalance()) === balanceBefore);
  } finally {
    console.log(`      owner restores cap (${originalCap}): ${tx(await setText(owner, name, key, originalCap))}`);
  }
}

async function main() {
  const a = await openAgent();
  const log = (m: string) => console.log(`      · ${m}`);
  const merchant = new URL(a.apiUrl).host;
  const checkoutUrl = new URL('/api/shop/checkout', a.apiUrl).toString();
  const expectedIssuer = arg('--expect-issuer');
  const expectSwap = has('--expect-swap');
  const resumeKey = arg('--resume-checkout');
  if (expectedIssuer || expectSwap) {
    const response = await fetch(new URL('/v1/health', a.apiUrl), { signal: AbortSignal.timeout(15_000) });
    const health = (await response.json()) as { issuer?: string; swap?: boolean };
    if (!response.ok) throw new Error(`Worker health returned HTTP ${response.status}`);
    if (expectedIssuer && health.issuer !== expectedIssuer) {
      throw new Error(`Expected ${expectedIssuer} on the Worker; received ${health.issuer ?? `HTTP ${response.status}`}`);
    }
    if (expectSwap && !health.swap) throw new Error('Uniswap is disabled on the Worker');
    if (expectedIssuer) check('Worker is configured for the expected issuer', true, expectedIssuer);
  }
  if (expectSwap && resumeKey && !a.store.load(resumeKey)?.swap_tx) {
    throw new Error('The saved checkout has no Uniswap funding to verify');
  }
  if (expectSwap && !resumeKey && (await a.payer.usdcBalance()) >= 500_000n) {
    throw new Error('Use a dedicated funded Sepolia agent that holds less than 0.50 USDC to exercise Uniswap');
  }
  const budget = await retryChainRead(() => a.client.budget());
  console.log(`agent ${a.config.agent} (${a.account.address}) via ${a.apiUrl}; caps ${budget.card_cap_usd}/${budget.daily_cap_usd}, block ${budget.block_number}\n`);

  // 1. Approved order for the $0.50 sticker pack, paid and checked out.
  const t0 = Date.now();
  const { order, record } = resumeKey
    ? await retryChainRead(() => buy(a, { resumeKey }, log))
    : await buy(a, { amountUsd: '0.50', merchant, sku: 'sticker-pack' }, log);
  check('order reaches ready', order.phase === 'ready', `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  if (expectSwap) {
    check('Uniswap funded the USDC shortfall', Boolean(record.swap_tx && (await a.payer.txStatus(record.swap_tx)) === 'success'), tx(record.swap_tx));
  }
  console.log(`      checkout order ${order.order_id}\n      pay ${tx(order.tx.pay)}\n      settle ${tx(order.tx.settle)}`);
  const first = await retryChainRead(() => checkout(a.client, { orderId: order.order_id, checkoutUrl, sku: 'sticker-pack' }));
  check('checkout approved', first.approved, first.reason);
  if (expectedIssuer) {
    check('checkout and card show the expected sandbox issuer',
      first.issuer === expectedIssuer && first.test_mode && order.card?.issuer === expectedIssuer && order.card.test_mode,
      `${first.issuer}; card ending ${order.card?.last4 ?? 'unknown'}`);
  }
  const second = await retryChainRead(() => checkout(a.client, { orderId: order.order_id, checkoutUrl, sku: 'sticker-pack' }));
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

  if (has('--lower-cap')) await verifyLoweredCap(a, merchant, expectSwap);

  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  if (failed) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e instanceof AxionError ? `${e.code}: ${e.message}` : e);
  process.exitCode = 1;
});
