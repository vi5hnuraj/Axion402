import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import NewAgentDrawer from '@/app/components/dashboard/NewAgentDrawer';
import { Card, EmptyState, FilterChips, PageHeader, PrimaryLink, StatePill } from '@/app/components/dashboard/ui';
import { accountOrders, agentStatus, trim, usd, type AgentState } from '@/app/lib/dashboard';
import { shortHex, timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

type Search = { searchParams: Promise<{ new?: string; state?: string; q?: string }> };

const FILTERS: { value: 'all' | AgentState; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'ready', label: 'Ready' },
  { value: 'needs_funds', label: 'Needs funds' },
  { value: 'needs_rules', label: 'Needs ENS rules' },
  { value: 'waiting', label: 'Waiting for agent' },
  { value: 'paused', label: 'Paused' },
];

export default async function AgentsPage({ searchParams }: Search) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/agents');
  const { new: isNew, state = 'all', q = '' } = await searchParams;
  const ctx = await getContext();
  const agents = await listAgents(ctx, user.id);
  const [statuses, orders] = await Promise.all([Promise.all(agents.map((a) => agentStatus(ctx, a))), accountOrders(ctx, agents)]);
  const now = Date.now();
  const week = now - 7 * 24 * 60 * 60 * 1000;

  const needle = q.trim().toLowerCase();
  const rows = statuses.filter(
    (s) =>
      (state === 'all' || s.state === state) &&
      (!needle || [s.agent.label, s.agent.ens_name, s.agent.address ?? ''].some((v) => v.toLowerCase().includes(needle))),
  );
  const count = (v: string) => (v === 'all' ? statuses.length : statuses.filter((s) => s.state === v).length);
  const ready = statuses.filter((s) => s.state === 'ready').length;

  return (
    <>
      <PageHeader
        title="Agents"
        sub={`${agents.length} total · ${ready} ready to buy`}
        action={<PrimaryLink href="/dashboard/agents?new=1">New agent</PrimaryLink>}
      />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <form method="get" className="lg:w-80" role="search">
          {state !== 'all' && <input type="hidden" name="state" value={state} />}
          <input name="q" defaultValue={q} className="field !py-2 !text-sm" placeholder="Search by label, ENS name or wallet" aria-label="Search agents" />
        </form>
        <FilterChips
          base="/dashboard/agents"
          param="state"
          current={state}
          keep={{ q: q || undefined }}
          options={FILTERS.map((f) => ({ ...f, count: count(f.value) }))}
        />
      </div>

      <Card pad={false}>
        {agents.length === 0 ? (
          <EmptyState title="No agents yet" action={<PrimaryLink href="/dashboard/agents?new=1">Create your first agent</PrimaryLink>}>
            An agent gets its own wallet and buys only within the limits you write in ENS.
          </EmptyState>
        ) : rows.length === 0 ? (
          <EmptyState title="Nothing matches" action={<Link href="/dashboard/agents" className="link text-sm">Clear filters</Link>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>State</th>
                  <th>Limits in ENS</th>
                  <th className="text-right">Balance</th>
                  <th className="text-right">Spent 7d</th>
                  <th className="text-right">Last order</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const mine = orders.filter((o) => o.agent === s.agent.ens_name);
                  const spent7d = mine.filter((o) => o.phase === 'ready' && o.created_at > week).reduce((t, o) => t + Number(o.amount_usd), 0);
                  return (
                    <tr key={s.agent.id}>
                      <td>
                        <Link href={`/dashboard/agents/${s.agent.id}`} className="font-medium no-underline hover:text-brand">
                          {s.agent.label}
                        </Link>
                        <p className="font-mono text-xs text-[var(--muted)]">
                          {s.agent.ens_name}
                          {s.agent.address ? ` · ${shortHex(s.agent.address)}` : ''}
                        </p>
                      </td>
                      <td>
                        <StatePill state={s.state} />
                      </td>
                      <td className="font-mono text-xs">
                        {s.budget ? (
                          <>
                            ${s.budget.card_cap_usd} a card · ${s.budget.daily_cap_usd} a day
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">not set yet</span>
                        )}
                      </td>
                      <td className="text-right font-mono text-xs tabular-nums">
                        {s.balances ? (
                          <>
                            {trim(s.balances.usdc)} USDC
                            <span className="block text-[var(--muted)]">{trim(s.balances.eth, 4)} ETH</span>
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="text-right font-mono tabular-nums">{usd(spent7d)}</td>
                      <td className="text-right text-[var(--muted)]">{mine[0] ? timeAgo(mine[0].created_at, now) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {isNew && <NewAgentDrawer closeHref="/dashboard/agents" />}
    </>
  );
}
