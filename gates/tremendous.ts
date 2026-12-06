// Check (Tremendous sandbox): create one sandbox reward and verify its private link and retry.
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

  const apiKey = need('TREMENDOUS_API_KEY');
  const baseUrl = (process.env.TREMENDOUS_BASE_URL ?? TREMENDOUS_TEST_BASE_URL).replace(/\/+$/, '');
  assert.ok(apiKey.startsWith('TEST_'), 'A sandbox TEST_ key is required');
  assert.equal(baseUrl, TREMENDOUS_TEST_BASE_URL, 'Use the Tremendous sandbox URL');
  const provider = new TremendousVoucherProvider({
    apiKey,
    baseUrl,
    fundingSourceId: process.env.TREMENDOUS_FUNDING_SOURCE_ID ?? 'BALANCE',
    recipientName: process.env.TREMENDOUS_RECIPIENT_NAME ?? 'Axion402 Agent',
    recipientEmail: process.env.TREMENDOUS_RECIPIENT_EMAIL ?? 'agent@axion402.local',
  });

  const choice = await provider.resolveTremendousProduct(merchant ?? sku, amountCents / 100);
  console.log(`rail: ${choice.rail} (${choice.brand}), product ${choice.productId}`);
  const expectedProduct = arg('--expect-product');
  if (expectedProduct) assert.equal(choice.productId, expectedProduct, 'Unexpected Tremendous product');

  const order = {
    idempotencyKey: `gate-${crypto.randomUUID()}`,
    amountCents,
    sku,
    merchant,
  };
  const reward = await provider.createReward(order);
  console.log('rail:', reward.rail, '—', reward.brand);
  console.log('reward id:', reward.id);
  console.log('product id:', reward.product_id);
  assert.ok(reward.id, 'Tremendous must return a reward id');
  assert.ok(reward.link?.startsWith('https://'), 'Tremendous must return a secure redemption link');
  const replay = await provider.createReward(order);
  assert.equal(replay.id, reward.id, 'A retry must return the original reward');
  assert.equal(replay.product_id, reward.product_id, 'A retry must keep the selected product');
  assert.ok(replay.link?.startsWith('https://'), 'A retry must return a secure redemption link');
  console.log('Private HTTPS redemption link verified on initial order and idempotent retry.');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
