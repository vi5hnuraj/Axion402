import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import { ApprovalRow } from '@/app/components/dashboard/AgentActions';
import { Card, EmptyState, PageHeader } from '@/app/components/dashboard/ui';
import { accountOrders } from '@/app/lib/dashboard';
import { shortHex, timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

export default async function ApprovalsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/approvals');
  const ctx = await getContext();
  const agents = await listAgents(ctx, user.id);
  const waiting = (await accountOrders(ctx, agents)).filter((o) => o.phase === 'awaiting_approval');
  const names = [...new Set(waiting.map((o) => o.agent))];
  const approvers = new Map<string, string | null>(
    await Promise.all(
      names.map(async (n) => {
        try {
          const raw = (await ctx.ens.readAgent(n)).records.approver;
          return [n, raw ? raw.trim() : null] as [string, string | null];
        } catch {
          return [n, null] as [string, string | null];
        }
      }),
    ),
  );
  const now = Date.now();

  return (
    <>
      <PageHeader title="Approvals" sub="Orders above an agent’s approval limit wait here until the approver named in ENS signs." />
      {waiting.length === 0 ? (
        <Card>
          <EmptyState title="Nothing to approve">
            Set <span className="font-mono">Ask me to approve above</span> on an agent, and orders over that amount will wait here for a signature.
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-3">
          {waiting.map((o) => {
            const owned = agents.find((a) => a.ens_name === o.agent);
            const approver = approvers.get(o.agent) ?? null;
            return (
              <Card key={o.order_id}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-2xl font-semibold tabular-nums">${o.amount_usd}</p>
                    <p className="mt-1 text-sm">
                      <Link href={owned ? `/dashboard/agents/${owned.id}` : '/dashboard/agents'} className="font-medium no-underline hover:text-brand">
                        {owned?.label ?? o.agent}
                      </Link>
                      <span className="text-[var(--muted)]"> wants a card for {o.merchant ?? 'a shop'} · {timeAgo(o.created_at, now)}</span>
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      Approver in ENS: <span className="font-mono">{approver ? shortHex(approver) : 'not set'}</span>. Signing happens in that wallet.
                    </p>
                  </div>
                  <div className="w-full max-w-sm">
                    <ApprovalRow orderId={o.order_id} service={ctx.service} approver={approver} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
