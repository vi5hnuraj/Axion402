// Check 4 (Lithic sandbox): create a single-use $12 card, then one approved and one declined charge.
//   tsx gates/lithic.ts
import { LithicIssuer } from '@axion402/backend';
import { need } from '../scripts/lib/env';

async function main() {
  const issuer = new LithicIssuer({ apiKey: need('LITHIC_API_KEY'), baseUrl: process.env.LITHIC_BASE_URL ?? 'https://sandbox.lithic.com/v1' });
  const card = await issuer.createCard({ idempotencyKey: `gate-${Date.now()}`, amountCents: 1200, memo: 'axion402 gate' });
  console.log(`card ${card.token}: ${card.brand} •••• ${card.last4}, exp ${card.exp_month}/${card.exp_year}`);
  const d = await issuer.getCardDetails(card.token);
  const charge = (amountCents: number) =>
    issuer.simulateCharge({ pan: d.pan, cvv: d.cvv, expMonth: d.exp_month, expYear: d.exp_year, amountCents, descriptor: 'AXION402 GATE' });
  console.log('$13.00 (over limit):', await charge(1300));
  console.log('$12.00:', await charge(1200));
  console.log('$12.00 again:', await charge(1200));
  await issuer.closeCard(card.token);
  console.log('card closed');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
