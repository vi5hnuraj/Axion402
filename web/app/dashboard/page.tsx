import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import OrderStatusPill from '@/app/components/OrderStatusPill';
import Icon from '@/app/components/dashboard/Icon';
import { AreaChart, Card, EmptyState, PageHeader, PrimaryLink, StatCard } from '@/app/components/dashboard/ui';
import { accountOrders, overview, spendByDay, usd } from '@/app/lib/dashboard';
import { timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

const STEPS = [
  { title: 'Create the agent', text: 'Pick a label, its ENS name and its limits.' },
  { title: 'Give it one command', text: 'The agent makes its own wallet and links it to this account.' },
  { title: 'Save rules, add funds', text: 'Write the limits in ENS and send the wallet test USDC.' },
];

export default async function OverviewPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard');
  const ctx = await getContext();
  const agents = await listAgents(ctx, user.id);
  const now = Date.now();
  const orders = await accountOrders(ctx, agents);
  const ov = overview(orders, now);
  const points = spendByDay(orders, now);
  const linked = agents.filter((a) => a.address).length;

  if (agents.length === 0) {
    return (
      <>
        <PageHeader title={`Welcome, ${user.username}`} sub="Set up your first agent to start." />
        <section className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
          <div className="hero-bg grain px-8 py-10">
            <p className="eyebrow">Get started</p>
            <h2 className="display mt-3 max-w-xl text-3xl">
              Give an agent a budget <em>you control.</em>
            </h2>
            <p className="mt-3 max-w-xl text-[#4b4566]">
              Your agent gets its own wallet and buys test cards only within the limits you write in ENS. Every order is checked against those records before the money turns into a card.
            </p>
            <div className="mt-6">
              <PrimaryLink href="/dashboard/agents?new=1">Create your first agent</PrimaryLink>
            </div>
          </div>
          <ol className="grid gap-px bg-[var(--line)] sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="bg-white px-6 py-5">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-brand/10 font-mono text-xs font-semibold text-brand">{i + 1}</span>
                <p className="mt-3 font-medium">{s.title}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Overview" sub={`${user.username} · ${agents.length} agent${agents.length === 1 ? '' : 's'}`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Spend 24h" value={usd(ov.spend24h)} sub={`${ov.delivered24h} card${ov.delivered24h === 1 ? '' : 's'} delivered`} />
        <StatCard label="Spend 7d" value={usd(ov.spend7d)} sub={`${ov.orders7d} order${ov.orders7d === 1 ? '' : 's'}`} />
        <StatCard
          label="Success 7d"
          value={ov.successRate7d === null ? '—' : `${(ov.successRate7d * 100).toFixed(0)}%`}
          sub={ov.attempted7d ? `delivered of ${ov.attempted7d} paid` : 'no paid orders yet'}
          tone={ov.successRate7d !== null && ov.successRate7d >= 0.9 ? 'good' : undefined}
        />
        <StatCard label="Agents" value={linked} sub={`linked of ${agents.length}`} />
        <StatCard label="In flight" value={ov.inFlight} sub={ov.awaitingApproval ? `${ov.awaitingApproval} need approval` : 'orders not finished'} tone={ov.awaitingApproval ? 'warn' : undefined} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
        <Card title="Spend · last 14 days" action={<Link href="/dashboard/orders" className="text-xs text-[var(--muted)] no-underline hover:text-[var(--fg)]">All orders →</Link>}>
          <AreaChart points={points} />
        </Card>
        <Card title="Top agents · 7 days" pad={false}>
          {ov.topAgents.length === 0 ? (
            <EmptyState title="No spend yet">Your busiest agents will show up here.</EmptyState>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {ov.topAgents.map((a) => {
                const owned = agents.find((x) => x.ens_name === a.name);
                const share = ov.spend7d > 0 ? (a.usd / ov.spend7d) * 100 : 0;
                return (
                  <li key={a.name} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <Link href={owned ? `/dashboard/agents/${owned.id}` : '/dashboard/agents'} className="truncate font-medium no-underline hover:text-brand">
                        {owned?.label ?? a.name}
                      </Link>
                      <span className="font-mono tabular-nums">{usd(a.usd)}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-brand/10">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(4, share)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-5" title="Recent activity" pad={false} action={<Link href="/dashboard/orders" className="text-xs text-[var(--muted)] no-underline hover:text-[var(--fg)]">View all →</Link>}>
        {orders.length === 0 ? (
          <EmptyState title="No orders yet" action={<Link href="/dashboard/agents" className="link text-sm">Check your agents’ setup</Link>}>
            When an agent buys a card, the order shows up here with its status.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[640px]">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Shop</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">When</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.order_id}>
                    <td>
                      <Link href={`/dashboard/orders?order=${o.order_id}`} className="font-medium no-underline hover:text-brand">
                        {agents.find((a) => a.ens_name === o.agent)?.label ?? o.agent}
                      </Link>
                    </td>
                    <td className="text-[var(--muted)]">{o.merchant ?? '—'}</td>
                    <td className="text-right font-mono tabular-nums">${o.amount_usd}</td>
                    <td>
                      <OrderStatusPill phase={o.phase} />
                    </td>
                    <td className="text-right text-[var(--muted)]">{timeAgo(o.created_at, now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-6 flex items-center gap-2 text-xs text-[var(--muted)]">
        <Icon name="shield" className="h-3.5 w-3.5" />
        Limits are read live from ENS on every order. This dashboard never holds the keys that change them.
      </p>
    </>
  );
}
