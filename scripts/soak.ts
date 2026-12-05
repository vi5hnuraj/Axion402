// Soak run: many small orders in a row against the deployed service, with the agent from `axion link`.
//   tsx scripts/soak.ts --count 10
// Prints success count, median seconds from order to readable card, refunds and refusals, as a
// Markdown table for the README. The daily cap must allow count x $0.50.
import { AxionError } from '@axion402/core';
import { buy, openAgent } from '@axion402/sdk';
import { arg } from './lib/env';

async function main() {
  const count = Number(arg('--count') ?? 10);
  const a = await openAgent();
  const merchant = new URL(a.apiUrl).host;
  const tally = { ready: 0, refunded: 0, refused: 0, other: 0, errors: 0 };
  const seconds: number[] = [];

  for (let i = 1; i <= count; i++) {
    const t0 = Date.now();
    try {
      const { order } = await buy(a, { amountUsd: '0.50', merchant, sku: 'sticker-pack', note: `soak ${i}/${count}` });
      const s = (Date.now() - t0) / 1000;
      if (order.phase === 'ready') {
        tally.ready++;
        seconds.push(s);
      } else if (order.phase === 'refunded') tally.refunded++;
      else tally.other++;
      console.log(`${i}/${count} ${order.phase} in ${s.toFixed(0)}s ${order.order_id}`);
    } catch (e) {
      if (e instanceof AxionError && e.code === 'policy_blocked') tally.refused++;
      else tally.errors++;
      console.log(`${i}/${count} error: ${e instanceof Error ? e.message : e}`);
    }
  }

  seconds.sort((x, y) => x - y);
  const median = seconds.length ? seconds[Math.floor((seconds.length - 1) / 2)]! : NaN;
  console.log(`
| Orders | Cards issued | Median order-to-card | Refunded | Refused | Errors |
|---|---|---|---|---|---|
| ${count} | ${tally.ready} | ${median.toFixed(0)} s | ${tally.refunded} | ${tally.refused} | ${tally.errors + tally.other} |

Sepolia, $0.50 each, ${new Date().toISOString().slice(0, 16)}Z`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
