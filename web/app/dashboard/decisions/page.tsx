import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import { Card, EmptyState, FilterChips, PageHeader } from '@/app/components/dashboard/ui';
import { accountDecisions } from '@/app/lib/dashboard';
import { SEPOLIA_EXPLORER, timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

type Search = { searchParams: Promise<{ show?: string }> };

export default async function DecisionsPage({ searchParams }: Search) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/decisions');
  const { show = 'all' } = await searchParams;
  const ctx = await getContext();
  const agents = await listAgents(ctx, user.id);
  const decisions = await accountDecisions(ctx, agents);
  const rows = show === 'refused' ? decisions.filter((d) => d.decision !== 'approved') : decisions;
  const refused = decisions.filter((d) => d.decision !== 'approved').length;
  const now = Date.now();

  return (
    <>
      <PageHeader title="Decisions" sub="Every order request your agents made, with the ENS rule that decided it and the block it was read at." />
      <div className="mb-4">
        <FilterChips
          base="/dashboard/decisions"
          param="show"
          current={show}
          options={[
            { value: 'all', label: 'All', count: decisions.length },
            { value: 'refused', label: 'Refused', count: refused },
          ]}
        />
      </div>
      <Card pad={false}>
        {rows.length === 0 ? (
          <EmptyState title="No decisions yet">When an agent asks for a card, the check against its ENS records is saved here.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Agent</th>
                  <th className="text-right">Amount</th>
                  <th>Result</th>
                  <th>Rule</th>
                  <th>Reason</th>
                  <th className="text-right">ENS block</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 200).map((d) => {
                  const owned = agents.find((a) => a.ens_name === d.agent);
                  return (
                    <tr key={`${d.agent}-${d.id}`}>
                      <td className="whitespace-nowrap text-[var(--muted)]">{timeAgo(d.created_at, now)}</td>
                      <td>
                        <Link href={owned ? `/dashboard/agents/${owned.id}` : '/dashboard/agents'} className="no-underline hover:text-brand">
                          {owned?.label ?? d.agent}
                        </Link>
                      </td>
                      <td className="text-right font-mono tabular-nums">{d.amount_usd ? `$${d.amount_usd}` : '—'}</td>
                      <td>
                        <span className={`rounded px-1.5 py-px text-xs font-medium ${d.decision === 'approved' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
                          {d.decision === 'approved' ? 'Approved' : 'Refused'}
                        </span>
                      </td>
                      <td className="font-mono text-xs">{d.rule}</td>
                      <td className="max-w-[280px] text-xs text-[var(--muted)]">{d.reason}</td>
                      <td className="text-right">
                        {d.block_number ? (
                          <a href={`${SEPOLIA_EXPLORER}/block/${d.block_number}`} target="_blank" rel="noreferrer" className="link font-mono text-xs">
                            {d.block_number}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
