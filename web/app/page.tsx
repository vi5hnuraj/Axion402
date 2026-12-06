import Link from 'next/link';
import HeroCard, { type HeroAction } from '@/app/components/HeroCard';
import MarketingPage from '@/app/components/MarketingPage';
import { getDeployment } from '@/app/lib/deployment';
import { ENS_APP_URL, REPO_URL, explorerFor, issuerLabel, shortHex } from '@/app/lib/format';

export const dynamic = 'force-dynamic';

const POINTS = [
  {
    title: 'The owner sets the rules in ENS',
    body: 'The agent has a name such as shopper.alice.eth. Its text records hold the per-card cap, the daily cap, an approve-above amount and a status. Only the owner can change them. Every order reads them live and saves the block number it read.',
  },
  {
    title: 'The money waits in escrow',
    body: 'The contract accepts the quoted USDC from the named agent once. It releases funds after card issuance. The agent can reclaim any unsettled payment after 30 minutes.',
  },
  {
    title: 'Checkout sends card details directly to the shop',
    body: 'The checkout tool sends the card to the named shop and returns its receipt. A separate tool can reveal test-card details for manual entry.',
  },
  {
    title: 'It can pay with ETH',
    body: 'If the agent is short of USDC, the SDK asks the Uniswap API for an exact-output swap of ETH into exactly the order amount, checks the router and the price, and signs it.',
  },
];

const STEPS = [
  ['Ask', 'The agent signs a request with its wallet. No API keys: the server checks the signature against the address in the agent’s ENS name.'],
  ['Check', 'The server reads the agent’s ENS records, and its parent’s, at one block. It refuses, waits for the owner’s approver, or answers 402 Payment Required with a quote valid for five minutes.'],
  ['Pay', 'The agent swaps ETH for USDC if it needs to, then pays the quote into the escrow contract.'],
  ['Issue', 'Once payment is confirmed, the server rechecks the active ENS caps and pauses. It refunds a blocked order or issues a test card capped at the quoted amount and settles the escrow.'],
  ['Spend', 'The agent sends the test card to the demo shop and reads the approval or decline in its receipt.'],
] as const;

export default async function Home() {
  const d = await getDeployment();
  const explorer = explorerFor(d.chainId);
  const actions: HeroAction[] = [
    d.demoAgent
      ? { label: `See ${d.demoAgent} live`, href: `/agents/${encodeURIComponent(d.demoAgent)}`, primary: true }
      : { label: 'Look up an agent', href: '/agents', primary: true },
    { label: 'Demo shop', href: '/demo-store' },
    { label: 'Code on GitHub', href: REPO_URL },
  ];

  return (
    <MarketingPage>
      <HeroCard
        title="Give an AI agent a card with a budget you control"
        subtitle="An AI agent pays in crypto for a test card. Its owner sets the budget in ENS, and USDC stays in escrow until the card exists."
        actions={actions}
      >
        <p className="mt-6 max-w-2xl text-sm text-amber-200/90">
          Test cards only. Cards come from {issuerLabel(d.issuer)} and
          cannot be spent at real merchants. The issuer sits behind an adapter, which is where a real card program
          would plug in.
        </p>
      </HeroCard>

      <section className="grid gap-4 sm:grid-cols-2">
        {POINTS.map((p) => (
          <div key={p.title} className="panel p-5">
            <h2 className="font-semibold">{p.title}</h2>
            <p className="mt-2 text-sm leading-relaxed muted">{p.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">How an order works</h2>
        <ol className="mt-5 space-y-3">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/20 text-sm font-semibold text-indigo-200">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed text-zinc-300">
                <span className="font-semibold text-white">{title}.</span> {body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">This deployment</h2>
        <p className="mt-2 text-sm muted">Read from the server’s configuration when this page loaded.</p>
        {!d.configured ? (
          <p className="panel mt-4 p-5 text-sm text-red-300">The server is not configured yet.</p>
        ) : (
          <dl className="panel mt-4 grid gap-x-6 gap-y-3 p-5 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="muted">Service name</dt>
            <dd>
              <a className="link font-mono" href={`${ENS_APP_URL}/${d.service}`} target="_blank" rel="noreferrer">{d.service}</a>
              <span className="muted"> (its axion.api and axion.escrow records tell the SDK where to go)</span>
            </dd>
            <dt className="muted">Escrow contract</dt>
            <dd className="font-mono">
              {d.escrow ? (
                explorer ? (
                  <a className="link" href={`${explorer}/address/${d.escrow}`} target="_blank" rel="noreferrer">{d.escrow}</a>
                ) : (
                  d.escrow
                )
              ) : (
                <span className="font-sans muted">not deployed yet</span>
              )}
            </dd>
            <dt className="muted">Payment token</dt>
            <dd className="font-mono">{d.usdc ? shortHex(d.usdc) : '—'} <span className="font-sans muted">(USDC)</span></dd>
            <dt className="muted">Card issuer</dt>
            <dd>
              {issuerLabel(d.issuer).replace(/^the /, '')} {d.testMode && <span className="muted">(test cards)</span>}
            </dd>
            <dt className="muted">ETH → USDC swaps</dt>
            <dd>{d.swap ? 'on, through the Uniswap API' : 'off on this server'}</dd>
          </dl>
        )}
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">Use it from Claude Code</h2>
        <p className="mt-2 text-sm muted">
          The SDK ships an MCP server. Give an agent a wallet and an ENS name (see{' '}
          <Link className="link" href="/agents">setting up an agent</Link>), then:
        </p>
        <pre className="panel mt-4 overflow-x-auto p-4 text-sm"><code>claude mcp add axion402 -- npx tsx ./sdk/src/cli.ts mcp</code></pre>
        <p className="mt-3 text-sm muted">
          Tools: <code>axion_budget</code>, <code>axion_buy_card</code> (returns a masked card),{' '}
          <code>axion_checkout</code> (pays the shop without showing the number to the model),{' '}
          <code>axion_order_status</code> and <code>axion_card_details</code>.
        </p>
      </section>
    </MarketingPage>
  );
}
