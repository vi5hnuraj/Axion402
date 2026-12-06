import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import type { OrderView } from '@axion402/core';
import OrderStatusPill from '@/app/components/OrderStatusPill';
import { Card, DrawerShell, EmptyState, Field, FilterChips, PageHeader } from '@/app/components/dashboard/ui';
import { accountOrders, isInFlight } from '@/app/lib/dashboard';
import { SEPOLIA_EXPLORER, timeAgo } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';

type Search = { searchParams: Promise<{ status?: string; q?: string; order?: string }> };

const GROUPS: Record<string, (o: OrderView) => boolean> = {
  all: () => true,
  in_flight: (o) => isInFlight(o.phase),
  delivered: (o) => o.phase === 'ready',
  refunded: (o) => o.phase === 'refunded',
  approval: (o) => o.phase === 'awaiting_approval',
  failed: (o) => ['failed', 'rejected', 'expired'].includes(o.phase),
};

const LABELS: Record<string, string> = {
  all: 'All',
  in_flight: 'In flight',
  delivered: 'Delivered',
  refunded: 'Refunded',
  approval: 'Needs approval',
  failed: 'Failed or expired',
};

function TxLink({ hash }: { hash: string | null }) {
  if (!hash) return <span className="text-[var(--muted)]">—</span>;
  return (
    <a href={`${SEPOLIA_EXPLORER}/tx/${hash}`} target="_blank" rel="noreferrer" className="link font-mono text-xs">
      {hash.slice(0, 10)}…{hash.slice(-6)} ↗
    </a>
  );
}

export default async function OrdersPage({ searchParams }: Search) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard/orders');
  const { status = 'all', q = '', order } = await searchParams;
  const ctx = await getContext();
  const agents = await listAgents(ctx, user.id);
  const orders = await accountOrders(ctx, agents);
  const now = Date.now();
  const labelOf = (name: string) => agents.find((a) => a.ens_name === name)?.label ?? name;

  const needle = q.trim().toLowerCase().replace(/^0x/, '');
  const match = GROUPS[status] ?? GROUPS.all!;
  const rows = orders.filter(
    (o) =>
      match(o) &&
      (!needle || [o.order_id.slice(2), o.agent, labelOf(o.agent), o.merchant ?? ''].some((v) => v.toLowerCase().includes(needle))),
  );
  const selected = order ? orders.find((o) => o.order_id === order) : undefined;
  const keep = { status: status !== 'all' ? status : undefined, q: q || undefined };
  const closeQs = new URLSearchParams(Object.entries(keep).filter(([, v]) => v) as [string, string][]);
  const closeHref = `/dashboard/orders${closeQs.size ? `?${closeQs}` : ''}`;
  const inFlight = orders.filter((o) => isInFlight(o.phase)).length;

  return (
    <>
      <PageHeader title="Orders" sub={`${orders.length} total · ${inFlight} in flight`} />

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
        <form method="get" className="lg:w-80" role="search">
          {status !== 'all' && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={q} className="field !py-2 !text-sm" placeholder="Search by order id, agent or shop" aria-label="Search orders" />
        </form>
        <FilterChips
          base="/dashboard/orders"
          param="status"
          current={status}
          keep={{ q: q || undefined }}
          options={Object.keys(GROUPS).map((k) => ({ value: k, label: LABELS[k]!, count: orders.filter(GROUPS[k]!).length }))}
        />
      </div>

      <Card pad={false}>
        {rows.length === 0 ? (
          <EmptyState title={orders.length ? 'Nothing matches' : 'No orders yet'} action={orders.length ? <Link href="/dashboard/orders" className="link text-sm">Clear filters</Link> : undefined}>
            {orders.length ? undefined : 'Orders appear the moment one of your agents asks for a card.'}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[760px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Agent</th>
                  <th>Shop</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                  <th className="text-right">When</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((o) => {
                  const qs = new URLSearchParams(closeQs);
                  qs.set('order', o.order_id);
                  return (
                    <tr key={o.order_id} className={o.order_id === order ? 'bg-brand/5' : undefined}>
                      <td>
                        <Link href={`/dashboard/orders?${qs}`} className="font-mono text-xs no-underline hover:text-brand">
                          {o.order_id.slice(2, 10)}
                        </Link>
                      </td>
                      <td>
                        <Link href={`/dashboard/orders?${qs}`} className="no-underline hover:text-brand">
                          {labelOf(o.agent)}
                        </Link>
                      </td>
                      <td className="text-[var(--muted)]">{o.merchant ?? '—'}</td>
                      <td className="text-right font-mono tabular-nums">${o.amount_usd}</td>
                      <td>
                        <OrderStatusPill phase={o.phase} />
                      </td>
                      <td className="text-right text-[var(--muted)]">{timeAgo(o.created_at, now)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selected && (
        <DrawerShell title={`Order ${selected.order_id.slice(2, 10)}`} closeHref={closeHref}>
          <div className="mb-3 flex items-center gap-2">
            <OrderStatusPill phase={selected.phase} />
            <span className="text-xs text-[var(--muted)]">{timeAgo(selected.updated_at, now)}</span>
          </div>
          <div className="divide-y divide-[var(--line)]">
            <Field label="Order id">
              <span className="break-all font-mono text-xs">{selected.order_id}</span>
            </Field>
            <Field label="Agent">
              {labelOf(selected.agent)} <span className="font-mono text-xs text-[var(--muted)]">{selected.agent}</span>
            </Field>
            <Field label="Amount">
              <span className="font-mono">${selected.amount_usd}</span>
            </Field>
            <Field label="Shop">{selected.merchant ?? '—'}{selected.sku ? <span className="text-[var(--muted)]"> · {selected.sku}</span> : null}</Field>
            {selected.card && (
              <Field label="Card">
                {selected.card.brand ?? 'Test card'} ending {selected.card.last4}
              </Field>
            )}
            <Field label="Escrow payment">
              <TxLink hash={selected.tx.pay} />
            </Field>
            <Field label="Settlement">
              <TxLink hash={selected.tx.settle} />
            </Field>
            {selected.tx.refund && (
              <Field label="Refund">
                <TxLink hash={selected.tx.refund} />
              </Field>
            )}
            {selected.decision && (
              <Field label="ENS decision">
                <span className="font-mono text-xs">{selected.decision.rule}</span>
                <span className="block text-xs text-[var(--muted)]">{selected.decision.reason}</span>
              </Field>
            )}
            {selected.error && (
              <Field label="Problem">
                <span className="text-red-700">{selected.error}</span>
              </Field>
            )}
            <Field label="Created">{new Date(selected.created_at).toLocaleString()}</Field>
            <Field label="Updated">{new Date(selected.updated_at).toLocaleString()}</Field>
          </div>
        </DrawerShell>
      )}
    </>
  );
}
