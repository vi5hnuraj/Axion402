import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AxionError } from '@axion402/core';
import { getAgent, getContext } from '@axion402/backend';
import OrderStatusPill from '@/app/components/OrderStatusPill';
import { ChangeLimits, RemoveAgent } from '@/app/components/dashboard/AgentActions';
import CopyButton from '@/app/components/dashboard/CopyButton';
import SetupPanel from '@/app/components/dashboard/SetupPanel';
import { AreaChart, Card, EmptyState, PageHeader, StatCard, StatePill } from '@/app/components/dashboard/ui';
import { agentStatus, spendByDay, trim, usd } from '@/app/lib/dashboard';
import { ENS_APP_URL, SEPOLIA_EXPLORER, shortHex, timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ id: string }> };

export default async function AgentDetailPage({ params }: Params) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/agents');
  const { id } = await params;
  const ctx = await getContext();
  const agent = await getAgent(ctx, user.id, id).catch((e) => {
    if (e instanceof AxionError && e.code === 'not_found') notFound();
    throw e;
  });
  const [status, orders, decisions] = await Promise.all([
    agentStatus(ctx, agent),
    ctx.orders.list(agent.ens_name, 100),
    ctx.orders.decisions(agent.ens_name, 12),
  ]);
  const now = Date.now();
  const delivered = orders.filter((o) => o.phase === 'ready');
  const totalSpent = delivered.reduce((s, o) => s + Number(o.amount_usd), 0);
  const refused = decisions.filter((d) => d.decision !== 'approved').length;
  const settled = orders.filter((o) => ['ready', 'failed', 'refunded', 'refund_pending', 'rejected'].includes(o.phase)).length;
  const b = status.budget;

  return (
    <>
      <PageHeader
        crumbs={[{ href: '/dashboard/agents', label: 'Agents' }]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {agent.label}
            <StatePill state={status.state} />
          </span>
        }
        sub={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
            <a href={`${ENS_APP_URL}/${agent.ens_name}`} target="_blank" rel="noreferrer" className="text-[var(--muted)] hover:text-brand">
              {agent.ens_name}
            </a>
            {agent.address && (
              <a href={`${SEPOLIA_EXPLORER}/address/${agent.address}`} target="_blank" rel="noreferrer" className="text-[var(--muted)] hover:text-brand">
                {shortHex(agent.address)}
              </a>
            )}
            {status.block_number && <span>ENS read at block {status.block_number}</span>}
          </span>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Total spent" value={usd(totalSpent)} sub="on delivered cards" />
            <StatCard label="Delivered" value={delivered.length} sub={settled ? `${Math.round((delivered.length / settled) * 100)}% of paid orders` : 'no paid orders yet'} />
            <StatCard label="Refused" value={refused} sub="by the ENS rules, recent" tone={refused ? 'warn' : undefined} />
            <StatCard
              label="Balance"
              value={status.balances ? `$${trim(status.balances.usdc)}` : '—'}
              sub={status.balances ? `${trim(status.balances.eth, 4)} ETH for gas` : agent.address ? 'chain unreadable' : 'no wallet yet'}
            />
          </div>

          <Card title="Spend · last 14 days">
            <AreaChart points={spendByDay(orders, now)} />
          </Card>

          <Card title="Recent orders" pad={false} action={<Link href={`/dashboard/orders?q=${encodeURIComponent(agent.ens_name)}`} className="text-xs text-[var(--muted)] no-underline hover:text-[var(--fg)]">All →</Link>}>
            {orders.length === 0 ? (
              <EmptyState title="No orders yet">
                {status.state === 'ready' ? 'Ask the agent to buy something, for example a $0.50 card for the demo shop.' : 'Finish the setup on the right, then the agent can buy.'}
              </EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table min-w-[600px]">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Shop</th>
                      <th className="text-right">Amount</th>
                      <th>Status</th>
                      <th className="text-right">When</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.order_id}>
                        <td>
                          <Link href={`/dashboard/orders?order=${o.order_id}`} className="font-mono text-xs no-underline hover:text-brand">
                            {o.order_id.slice(2, 10)}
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

          <Card title="Decisions" pad={false} action={<Link href="/dashboard/decisions" className="text-xs text-[var(--muted)] no-underline hover:text-[var(--fg)]">All →</Link>}>
            {decisions.length === 0 ? (
              <EmptyState title="No decisions yet">Each order request is saved here with the ENS rule that decided it.</EmptyState>
            ) : (
              <ul className="divide-y divide-[var(--line)]">
                {decisions.map((d) => (
                  <li key={d.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3 text-sm">
                    <div className="min-w-0">
                      <p>
                        <span className={`mr-2 rounded px-1.5 py-px text-xs font-medium ${d.decision === 'approved' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
                          {d.decision === 'approved' ? 'Approved' : 'Refused'}
                        </span>
                        {d.amount_usd ? `$${d.amount_usd} · ` : ''}
                        <span className="font-mono text-xs">{d.rule}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">{d.reason}</p>
                    </div>
                    <p className="text-right text-xs text-[var(--muted)]">
                      {timeAgo(d.created_at, now)}
                      {d.block_number && (
                        <a href={`${SEPOLIA_EXPLORER}/block/${d.block_number}`} target="_blank" rel="noreferrer" className="block font-mono hover:text-brand">
                          block {d.block_number}
                        </a>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="space-y-5">
          {status.state !== 'ready' && (
            <Card title="Setup">
              <SetupPanel agentId={agent.id} ensName={agent.ens_name} refreshOnChange showWallet={false} />
            </Card>
          )}

          <Card title="Agent wallet">
            <p className="font-mono text-3xl font-semibold tabular-nums">{status.balances ? `$${trim(status.balances.usdc)}` : '—'}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {status.balances ? `${trim(status.balances.usdc)} USDC · ${trim(status.balances.eth, 5)} ETH on Sepolia` : 'Shown once the agent connects.'}
            </p>
            {agent.address && (
              <div className="mt-4">
                <p className="eyebrow !text-[0.65rem]">Fund this address</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <p className="min-w-0 flex-1 break-all font-mono text-xs">{agent.address}</p>
                  <CopyButton value={agent.address} />
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">USDC pays for cards. A little ETH pays gas, or swaps to USDC through the Uniswap API when the agent runs short.</p>
              </div>
            )}
          </Card>

          <Card title="Spending limits">
            <dl className="divide-y divide-[var(--line)] text-sm">
              {[
                ['Status', b ? b.status : '—'],
                ['Most per card', b ? `$${b.card_cap_usd}` : agent.card_cap_usd ? `$${agent.card_cap_usd} planned` : '—'],
                ['Most per day', b ? `$${b.daily_cap_usd}` : agent.daily_cap_usd ? `$${agent.daily_cap_usd} planned` : '—'],
                ['Left today', b ? `$${b.remaining_24h_usd}` : '—'],
                ['Approval above', b ? (b.approve_above_usd ? `$${b.approve_above_usd}` : 'never') : agent.approve_above_usd ? `$${agent.approve_above_usd} planned` : '—'],
                ['Allowed shops', b ? (b.merchant_hosts ? b.merchant_hosts.join(', ') : 'any') : '—'],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-[var(--muted)]">{k}</dt>
                  <dd className="text-right font-mono text-xs">{v}</dd>
                </div>
              ))}
            </dl>
            {b && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand/10" role="progressbar" aria-label="Spent today against the daily cap" aria-valuenow={Number(b.spent_24h_usd)} aria-valuemax={Number(b.daily_cap_usd)}>
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (Number(b.spent_24h_usd) / Math.max(Number(b.daily_cap_usd), 0.01)) * 100)}%` }} />
              </div>
            )}
            <p className="mt-3 text-xs text-[var(--muted)]">{b ? 'Read live from ENS. The lower of the agent’s and its parent name’s limits applies.' : status.rules_problem ?? 'Not in ENS yet.'}</p>
            <div className="mt-4">
              <ChangeLimits
                ensName={agent.ens_name}
                address={agent.address}
                cardCap={b?.card_cap_usd ?? agent.card_cap_usd ?? '20'}
                dailyCap={b?.daily_cap_usd ?? agent.daily_cap_usd ?? '50'}
                approveAbove={b?.approve_above_usd ?? agent.approve_above_usd}
              />
            </div>
          </Card>

          <div className="px-1">
            <RemoveAgent agentId={agent.id} label={agent.label} />
          </div>
        </aside>
      </div>
    </>
  );
}
