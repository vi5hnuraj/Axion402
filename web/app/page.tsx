import Link from 'next/link';
import { Eyebrow, FaqList, GradientCard, Section, Terminal, type FaqItem, type TerminalLine } from '@/app/components/Landing';
import { getDeployment } from '@/app/lib/deployment';
import { ENS_APP_URL, REPO_URL, explorerFor, issuerLabel, shortHex } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

const BUILT_WITH = ['ENS', 'Uniswap API', 'USDC', 'Ethereum Sepolia', 'Lithic sandbox', 'MCP'];

const STEPS = [
  ['Ask', 'The agent signs a request with its wallet. No API keys: the server checks the signature against the address in the agent’s ENS name.'],
  ['Check', 'The server reads the agent’s ENS records, and its parent’s, at one block. It refuses, waits for the owner’s approver, or answers 402 Payment Required with a quote valid for five minutes.'],
  ['Pay', 'The agent swaps ETH for USDC if it needs to, then pays the quote into the escrow contract.'],
  ['Issue', 'Once payment is confirmed, the server rechecks the active ENS caps and pauses. It refunds a blocked order, or issues a test card capped at the quoted amount and settles the escrow.'],
  ['Spend', 'The agent sends the test card to the demo shop and reads the approval or decline in its receipt.'],
] as const;

const TERMINAL: TerminalLine[] = [
  { kind: 'cmd', text: 'npm run axion -- link shopper.alice.eth' },
  { kind: 'cmd', text: 'npm run axion -- buy 12 --merchant localhost:3100 --sku field-notebook' },
  { kind: 'out', text: '· order 0x06171270… awaiting_payment' },
  { kind: 'out', text: '· approving the escrow to take USDC (once)' },
  { kind: 'out', text: '· paying 12.00 USDC into escrow' },
  { kind: 'out', text: '· order paid' },
  { kind: 'out', text: '· order ready' },
];

export default async function Home() {
  const [d, user] = await Promise.all([getDeployment(), getCurrentUser()]);
  const explorer = explorerFor(d.chainId);

  const faq: FaqItem[] = [
    {
      q: 'Is this real money?',
      a: (
        <>
          No. It runs on Sepolia, a test network, and the cards come from {issuerLabel(d.issuer)}. They are test cards and cannot be
          spent at real merchants. The issuer sits behind an adapter, which is where a real card program would plug in.
        </>
      ),
    },
    {
      q: 'What stops an agent from raising its own limit?',
      a: 'The limits are text records on an ENS name the owner controls. The agent has a wallet but no role on that name, so it can read the rules and cannot change them. The same records on a parent name act as ceilings for every agent under it, and pausing the parent pauses them all.',
    },
    {
      q: 'What if the card cannot be issued, or the owner pauses the agent mid-order?',
      a: 'The server reads ENS again after the payment lands. If the agent was paused, a cap now blocks the order, or the issuer fails three times, the escrow refunds the agent on-chain. If our server disappears, the agent can reclaim funds still in escrow after 30 minutes.',
    },
    {
      q: 'Does the model see the card details?',
      a: 'Not through checkout. The buy tool returns only the last four digits. The checkout tool sends the test card directly to the host named on the order, rejects redirects and returns the shop’s receipt. A separate MCP tool can reveal the details for shops without an API, and the model has to call it on purpose.',
    },
    {
      q: 'What can the agent pay with?',
      a: 'USDC on Sepolia. If the agent only holds ETH, the SDK asks the Uniswap API for an exact-output swap into the order amount, checks the router and the price before signing, and then pays.',
    },
    {
      q: 'What is the account on this site for?',
      a: 'Accounts are a simple login for the website: a username, an email and a password. Agents do not use them. An agent signs every request with its wallet, and agent pages are public reads of public ENS records.',
    },
    {
      q: 'How do I use it from Claude Code?',
      a: (
        <>
          Give the agent a wallet and an ENS name (see <Link className="link" href="/agents">setting up an agent</Link>), then run{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-zinc-200">
            claude mcp add axion402 -- npx tsx ./sdk/src/cli.ts mcp
          </code>
          .
        </>
      ),
    },
  ];

  return (
    <main className="grid-lines overflow-x-clip">
      {/* Hero */}
      <section className="mx-auto w-full max-w-[88rem] px-3 pt-3 sm:px-6 sm:pt-6">
        <div className="hero-bg grain flex min-h-[40rem] flex-col items-center justify-between rounded-[1.75rem] px-6 pb-10 pt-20 text-center sm:rounded-[2.25rem] lg:min-h-[44rem]">
          <div className="flex flex-col items-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs text-white/90 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-300" />
              Built for ETHGlobal Agentic Markets · Sepolia testnet
            </p>
            <h1 className="display mt-8 max-w-4xl text-4xl text-white [text-shadow:0_2px_24px_rgba(20,8,50,0.35)] sm:text-5xl lg:text-[4rem]">
              Give your agent a card, <em>not your wallet.</em>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              Axion402 turns crypto into a test card for one purchase. The owner’s budget lives in ENS, and the USDC waits in escrow until
              the card exists.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              {user ? (
                <Link href="/agents" className="btn btn-light">Open agents</Link>
              ) : (
                <Link href="/signup" className="btn btn-light">Create an account</Link>
              )}
              <Link href={user ? '/demo-store' : '/#how'} className="btn btn-glass">
                {user ? 'Try the demo shop' : 'See how it works'}
              </Link>
            </div>
            {d.demoAgent && (
              <Link href={`/agents/${encodeURIComponent(d.demoAgent)}`} className="mt-5 text-sm text-white/80 underline decoration-white/40 underline-offset-4 hover:text-white">
                See {d.demoAgent} live →
              </Link>
            )}
            <p className="mt-6 max-w-xl text-xs leading-relaxed text-amber-100/90">
              Test cards only. Cards come from {issuerLabel(d.issuer)} and cannot be spent at real merchants.
            </p>
          </div>
          <div className="mt-16 w-full">
            <p className="text-[0.7rem] uppercase tracking-[0.18em] text-white/60">Built with</p>
            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-lg font-semibold tracking-tight text-white/55 sm:gap-x-12 sm:text-xl">
              {BUILT_WITH.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* What it is */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
          <div className="min-w-0">
            <Eyebrow>What Axion402 is</Eyebrow>
            <h2 className="display mt-5 text-4xl sm:text-5xl">
              A real checkout for an agent, <em>with a real budget.</em>
            </h2>
            <p className="mt-6 max-w-lg leading-relaxed muted">
              An agent that holds crypto cannot use a website that only takes cards, and handing it your own card is a risk. Axion402
              sells it a test card capped at one exact amount, after checking limits the owner wrote in ENS. If issuance fails, the money
              goes back.
            </p>
          </div>
          <div className="min-w-0">
            <div className="grain g-fuchsia rounded-3xl p-6 sm:p-10">
              <div className="mx-auto max-w-md rounded-2xl bg-white p-4 text-[#170f2c] shadow-2xl shadow-black/30">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e6e0f2] px-3 py-2.5 text-sm">
                  <span>
                    Buy the $12 field notebook
                    <span className="caret ml-0.5" style={{ background: '#170f2c' }} />
                  </span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#170f2c] text-white" aria-hidden>↑</span>
                </div>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e6e0f2] px-2.5 py-1 text-xs text-[#4a4262]">
                  Rules read from ENS <span className="text-violet-600">✓</span>
                </p>
                <p className="mt-4 text-sm font-medium">Axion402 working now</p>
                <ul className="mt-2 divide-y divide-[#eee9f6] text-sm">
                  {[
                    ['Rules', 'card cap $20 · daily cap $50', true],
                    ['Quote', '12.00 USDC · valid 5 min', true],
                    ['Escrow', 'waiting for the payment', false],
                    ['Card', 'single use, exact amount', false],
                  ].map(([name, note, done]) => (
                    <li key={String(name)} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        <span className="font-medium">{name}</span>{' '}
                        <span className="font-mono text-xs text-[#6b6480]">{note}</span>
                      </span>
                      <span className={done ? 'text-violet-600' : 'text-[#b9b1cf]'}>{done ? '✓' : '●'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-3 text-center text-xs muted">Illustration: a sample order for shopper.alice.eth.</p>
          </div>
        </div>
      </Section>

      {/* Why it is different */}
      <Section>
        <Eyebrow>Why it is different</Eyebrow>
        <h2 className="display mt-5 max-w-3xl text-4xl sm:text-5xl">
          Spend with a <em>safety net.</em>
        </h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <GradientCard tone="violet" label="The rules" big="ENS">
            Per-card cap, daily cap, approve-above and a pause switch. Written by the owner, read live on every order.
          </GradientCard>
          <GradientCard tone="indigo" label="The money" big="Escrow">
            The contract takes the quoted USDC from the named agent, once. It releases funds after the card is issued. Unsettled payments can be reclaimed after 30 minutes.
          </GradientCard>
          <GradientCard tone="fuchsia" label="The checkout" big="Direct">
            The SDK sends the test card straight to the named shop and returns its receipt. A separate tool can reveal the details on purpose.
          </GradientCard>
          <GradientCard tone="night" label="The wallet" big="ETH">
            Short of USDC? The SDK swaps exactly enough ETH through the Uniswap API, then pays.
          </GradientCard>
        </div>
      </Section>

      {/* How an order works */}
      <Section id="how">
        <Eyebrow>How an order works</Eyebrow>
        <h2 className="display mt-5 max-w-3xl text-4xl sm:text-5xl">
          One order, <em>five steps.</em>
        </h2>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="bg-[var(--bg)] p-6">
              <span className="font-mono text-sm text-violet-300">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="mt-6 text-xl font-medium">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed muted">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* For agents */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
          <div className="min-w-0">
            <Terminal title="agent@laptop: ~ — zsh" lines={TERMINAL} />
          </div>
          <div className="min-w-0">
            <Eyebrow>The agent experience</Eyebrow>
            <h2 className="display mt-5 text-4xl sm:text-5xl">
              Works where your agent <em>already lives.</em>
            </h2>
            <p className="mt-6 max-w-lg leading-relaxed muted">
              The SDK ships an MCP server, so Claude Code can call five tools: check the budget, buy a card, check out, read an order and
              show a card on purpose. There is also a plain command line. Progress is saved locally, so a crash resumes without paying
              twice.
            </p>
            <pre className="panel mt-6 overflow-x-auto p-4 text-sm"><code>claude mcp add axion402 -- npx tsx ./sdk/src/cli.ts mcp</code></pre>
            <p className="mt-3 text-xs leading-relaxed muted">
              <code>axion_budget</code> · <code>axion_buy_card</code> · <code>axion_checkout</code> · <code>axion_order_status</code> ·{' '}
              <code>axion_card_details</code>
            </p>
          </div>
        </div>
      </Section>

      {/* This deployment */}
      <Section>
        <Eyebrow>This deployment</Eyebrow>
        <h2 className="display mt-5 max-w-3xl text-4xl sm:text-5xl">
          What this server is <em>running right now.</em>
        </h2>
        <p className="mt-4 text-sm muted">Read from the server’s configuration when this page loaded.</p>
        {!d.configured ? (
          <p className="panel mt-8 p-5 text-sm text-red-300">The server is not configured yet.</p>
        ) : (
          <dl className="panel mt-8 grid gap-x-8 gap-y-4 p-6 text-sm sm:grid-cols-[max-content_1fr]">
            <dt className="muted">Service name</dt>
            <dd>
              <a className="link font-mono" href={`${ENS_APP_URL}/${d.service}`} target="_blank" rel="noreferrer">{d.service}</a>
              <span className="muted"> (its axion.api and axion.escrow records tell the SDK where to go)</span>
            </dd>
            <dt className="muted">Escrow contract</dt>
            <dd className="break-all font-mono">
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
      </Section>

      {/* Call to action */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-4">
        <div className="hero-bg grain rounded-[2rem] px-6 py-20 text-center text-white sm:py-24">
          <h2 className="display mx-auto max-w-3xl text-4xl sm:text-5xl">
            Give your agent a budget <em>you control.</em>
          </h2>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link href="/agents" className="btn btn-light">Open agents</Link>
            ) : (
              <Link href="/signup" className="btn btn-light">Create an account</Link>
            )}
            <Link href="/demo-store" className="btn btn-glass">Try the demo shop</Link>
            <a href={REPO_URL} className="btn btn-glass" target="_blank" rel="noreferrer">Code on GitHub</a>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <Section>
        <h2 className="display text-4xl sm:text-5xl">FAQs</h2>
        <div className="mx-auto mt-10 max-w-3xl">
          <FaqList items={faq} />
        </div>
      </Section>
    </main>
  );
}
