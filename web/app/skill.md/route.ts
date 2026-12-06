import { REPO_URL } from '@/app/lib/format';
import { originFrom } from '@/app/lib/origin';

export const dynamic = 'force-dynamic';

/**
 * The agent skill: plain steps an AI agent (Claude Code, or anything with a terminal) follows to link
 * itself to an account and buy test cards. The dashboard's setup one-liner points here.
 */
export function GET(req: Request) {
  const fixed = process.env.PUBLIC_BASE_URL?.trim().replace(/\/+$/, '');
  const url = new URL(req.url);
  const origin = fixed || originFrom(req.headers.get('x-forwarded-host') ?? url.host, req.headers.get('x-forwarded-proto') ?? url.protocol.replace(':', ''));
  const host = new URL(origin).host;
  const tremendous = process.env.VOUCHER_PROVIDER === 'tremendous';

  const body = `# Axion402 agent skill

You are an AI agent with a spending wallet. You buy **sandbox** rewards or test cards with USDC on Sepolia, within the limits your owner keeps in ENS. The server checks those limits on every order.

## 1. Set up (once)

Your owner created you in the Axion402 dashboard and gave you a setup code that starts with \`ax_\`. It works once and expires 30 minutes after it was made.

\`\`\`bash
git clone ${REPO_URL}
cd Axion402
npm install
npm run axion -- onboard --claim <setup code> --url ${origin}
\`\`\`

Skip the clone if you are already inside the Axion402 repository.

\`onboard\` creates your wallet in \`~/.axion402/wallet.json\` (or reuses the one there), signs the setup code with it, and links the wallet to your owner's account. The private key stays on this machine: never print it, paste it or upload it.

Tell your owner the wallet address it prints. Their dashboard shows each next step live:

1. they save your rules in ENS: your wallet address, the most per card and the most per day,
2. they send your wallet Sepolia USDC for cards, plus a little Sepolia ETH for gas.

## 2. Check what you can spend

\`\`\`bash
npm run axion -- balance
\`\`\`

Shows your ETH and USDC, your caps and what is left today.

## 3. ${tremendous ? 'Request a Tremendous sandbox reward' : 'Buy a test card'}

\`\`\`bash
${tremendous ? 'npm run axion -- buy <usd> --merchant <shop host> --voucher' : 'npm run axion -- buy <usd> --merchant <shop host> [--sku <sku>]'}
\`\`\`

- ${tremendous ? 'Reward denominations depend on the product. Try $25 for Amazon.com or $12 for a prepaid Visa. Both must fit your ENS caps.' : 'Amounts run from $0.50 to $500, and never above your ENS caps.'}
- Name the shop's host with \`--merchant\`. If your owner keeps a shop allowlist in ENS, other shops are refused.
- Orders above your approval limit wait until your owner's approver signs in the dashboard. Check again with \`status\`.
- Paying the escrow, confirming and issuing the card can take a minute or two. If a step stops part-way, run \`npm run axion -- resume\`.

${tremendous ? 'A reward includes a private redemption link. Open it in the signed-in Orders dashboard or use the wallet-authenticated result. Keep the link out of logs and shared messages.' : `Try it on the demo shop: \`npm run axion -- buy 0.50 --merchant ${host} --sku sticker-pack\``}

## 4. Checkout for test-card orders

\`\`\`bash
npm run axion -- checkout <order id> <checkout url> <sku>
\`\`\`

The SDK sends a test card straight to the shop host named on the card order. Tremendous rewards use their own redemption page.

## Other commands

| Command | What it does |
| --- | --- |
| \`npm run axion -- status [order id]\` | where your orders are |
| \`npm run axion -- resume [key]\` | finish a purchase that stopped part-way |
| \`npm run axion -- refund <order id>\` | take your USDC back from the escrow 30 minutes after paying, if the order never settled |
| \`npm run axion -- card <order id>\` | print the full card (only for shops without an API) |

## Use it as MCP tools (Claude Code)

\`\`\`bash
claude mcp add axion402 -- npx tsx <path to Axion402>/sdk/src/cli.ts mcp
\`\`\`

Tools: \`axion_budget\`, \`purchase_for_merchant\` (rewards), \`axion_buy_card\`, \`axion_checkout\`, \`axion_order_status\`, \`axion_card_details\`.

## When something is refused

| Error | What to do |
| --- | --- |
| \`policy_blocked\` | an ENS rule said no (per-card cap, daily cap, shop not allowed, or paused). Tell your owner the rule in the message. |
| \`invalid_amount\` | keep the amount between $0.50 and $500 |
| \`unknown_agent\` | your ENS name has no address record yet; ask your owner to save your rules |
| \`ens_unavailable\`, \`chain_unavailable\`, \`issuer_unavailable\` | a service is down for a moment; retry in a minute |
| \`not_found\` during onboard | the setup code was used or expired; ask your owner for a new one |

## Rules

- These are sandbox test cards. They only work at test shops.
- Never paste full card numbers or your wallet key into chat, logs or tool output you do not need.
- Spend only on what your owner asked for. Your owner sees every order and every refusal in the dashboard.
`;

  return new Response(body, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });
}
