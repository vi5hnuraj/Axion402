import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getContext, listAgents } from '@axion402/backend';
import LogoutButton from '@/app/components/LogoutButton';
import Icon from '@/app/components/dashboard/Icon';
import Sidebar from '@/app/components/dashboard/Sidebar';
import { accountOrders } from '@/app/lib/dashboard';
import { getCurrentUser } from '@/app/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/dashboard');

  let approvals = 0;
  try {
    const ctx = await getContext();
    const orders = await accountOrders(ctx, await listAgents(ctx, user.id), 50);
    approvals = orders.filter((o) => o.phase === 'awaiting_approval').length;
  } catch {
    approvals = 0;
  }

  return (
    <div className="flex min-h-screen bg-[#fcfbff]">
      <Sidebar username={user.username} email={user.email} approvals={approvals} footer={<LogoutButton />} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--line)] bg-white/85 px-4 py-3 backdrop-blur sm:px-8">
          <Link href="/" className="mr-1 text-base font-semibold tracking-tight no-underline lg:hidden">
            Axion<span className="text-brand">402</span>
          </Link>
          <form action="/dashboard/orders" method="get" className="relative hidden max-w-md flex-1 sm:block" role="search">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]">
              <Icon name="lookup" />
            </span>
            <input name="q" className="field !py-2 !pl-9 !text-sm" placeholder="Search orders by id, agent or shop" aria-label="Search orders" />
          </form>
          <div className="ml-auto flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-green-600/25 bg-green-50 px-2.5 py-1 text-xs font-medium text-green-800 md:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-green-600" />
              Sepolia · test cards
            </span>
            <Link href="/dashboard/agents?new=1" className="btn btn-primary !gap-1.5 !px-3 !py-1.5 !text-sm no-underline">
              <Icon name="plus" />
              New agent
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-7 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
