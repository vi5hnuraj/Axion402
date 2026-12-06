// Check 4 (Lithic sandbox): verify the total spend ceiling and optionally probe single use.
//   tsx gates/lithic.ts
//   tsx gates/lithic.ts --probe-partial
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { LithicIssuer } from '@axion402/backend';
import { has, need } from '../scripts/lib/env';

async function main() {
  const issuer = new LithicIssuer({ apiKey: need('LITHIC_API_KEY'), baseUrl: process.env.LITHIC_BASE_URL ?? 'https://sandbox.lithic.com/v1' });
  const probePartial = has('--probe-partial');
  const card = await issuer.createCard({ idempotencyKey: `gate-${Date.now()}`, amountCents: 1200, memo: 'axion402 gate' });
  try {
    const d = await issuer.getCardDetails(card.token);
    const charge = (amountCents: number) =>
      issuer.simulateCharge({ pan: d.pan, cvv: d.cvv, expMonth: d.exp_month, expYear: d.exp_year, amountCents, descriptor: 'AXION402 GATE' });
    const overLimit = await charge(1300);
    console.log('$13.00 (over limit):', overLimit);
    assert.equal(overLimit.approved, false, 'A charge over the $12 limit must be declined');

    await delay(1100); // The simulator allows one sandbox write per second.
    const first = await charge(probePartial ? 500 : 700);
    console.log(probePartial ? '$5.00 (first charge):' : '$7.00 (first charge):', first);
    assert.equal(first.approved, true, 'The first charge within the limit must be approved');

    await delay(1100);
    const second = await charge(probePartial ? 500 : 600);
    console.log(probePartial ? '$5.00 (second charge, $10 combined):' : '$6.00 (second charge, $13 combined):', second);
    assert.equal(second.approved, false, probePartial
      ? 'A second $5 charge was authorized on a $12 SINGLE_USE card'
      : 'A second charge that exceeds the $12 lifetime cap must be declined');
  } finally {
    await issuer.closeCard(card.token);
    console.log('card closed');
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
