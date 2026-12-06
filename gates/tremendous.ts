// Check (Tremendous sandbox): create one real sandbox reward order and print its redemption link.
// Picks the same rail as the server: merchant gift card first, else exact-amount Virtual Visa.
//   tsx gates/tremendous.ts
//   tsx gates/tremendous.ts --merchant uber --amount 2500
//   tsx gates/tremendous.ts --sku amazon-us-25 --amount 2500
import assert from 'node:assert/strict';
import { TremendousVoucherProvider, TREMENDOUS_TEST_BASE_URL } from '@axion402/backend';
import { arg, need } from '../scripts/lib/env';

async function main() {
  const sku = arg('--sku') ?? null;
  const merchant = arg('--merchant') ?? (sku ? null : 'amazon');
  const amountCents = Number(arg('--amount') ?? 2500);
  assert.ok(Number.isInteger(amountCents) && amountCents > 0, '--amount is in US cents');

  const provider = new TremendousVoucherProvider({
    apiKey: need('TREMENDOUS_API_KEY'),
    baseUrl: process.env.TREMENDOUS_BASE_URL ?? TREMENDOUS_TEST_BASE_URL,
    fundingSourceId: process.env.TREMENDOUS_FUNDING_SOURCE_ID ?? 'BALANCE',
    recipientName: process.env.TREMENDOUS_RECIPIENT_NAME ?? 'Axion402 Agent',
    recipientEmail: process.env.TREMENDOUS_RECIPIENT_EMAIL ?? 'agent@axion402.local',
  });

  const products = await provider.listProducts();
  console.log(`Tremendous sandbox products: ${products.length}`);
  for (const p of products.slice(0, 10)) console.log(`  ${p.id}  ${p.name ?? '(unnamed)'}`);

  const choice = await provider.resolveTremendousProduct(merchant ?? sku, amountCents / 100);
  console.log(`rail: ${choice.rail} (${choice.brand}), product ${choice.productId}`);

  const reward = await provider.createReward({
    idempotencyKey: `gate-${Date.now()}`,
    amountCents,
    sku,
    merchant,
  });
  console.log('rail:', reward.rail, '—', reward.brand);
  console.log('reward id:', reward.id);
  console.log('product id:', reward.product_id);
  console.log('redemption link:', reward.link ?? '(none returned)');
  assert.ok(reward.id, 'Tremendous must return a reward id');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
