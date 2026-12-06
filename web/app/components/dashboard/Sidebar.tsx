'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from '@/app/components/dashboard/Icon';

const MAIN = [
  { href: '/dashboard', label: 'Overview', icon: 'overview' },
  { href: '/dashboard/agents', label: 'Agents', icon: 'agents' },
  { href: '/dashboard/orders', label: 'Orders', icon: 'orders' },
  { href: '/dashboard/approvals', label: 'Approvals', icon: 'approvals' },
  { href: '/dashboard/decisions', label: 'Decisions', icon: 'decisions' },
];

const MORE = [
  { href: '/demo-store', label: 'Demo shop', icon: 'shop' },
  { href: '/agents', label: 'Public agent lookup', icon: 'lookup' },
  { href: '/#how', label: 'How it works', icon: 'book' },
];

function isActive(path: string, href: string): boolean {
  return href === '/dashboard' ? path === '/dashboard' : path === href || path.startsWith(`${href}/`);
}

export interface SidebarProps {
  username: string;
  email: string;
  approvals: number;
  footer: React.ReactNode;
}

/** The dashboard's navigation: a column on wide screens, a scrolling strip on narrow ones. */
export default function Sidebar({ username, email, approvals, footer }: SidebarProps) {
  const path = usePathname() ?? '/dashboard';
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-[244px] shrink-0 flex-col border-r border-[var(--line)] bg-[#f8f6fe] lg:flex">
        <Link href="/" className="flex items-baseline gap-2 px-5 pb-5 pt-5 no-underline">
          <span className="text-lg font-semibold tracking-tight">
            Axion<span className="text-brand">402</span>
          </span>
          <span className="rounded border border-[var(--line)] bg-white px-1.5 py-px font-mono text-[0.6rem] uppercase tracking-wider text-[var(--muted)]">
            Sepolia
          </span>
        </Link>
        <nav className="flex-1 overflow-y-auto px-3" aria-label="Dashboard">
          <ul className="space-y-0.5">
            {MAIN.map((item) => {
              const active = isActive(path, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm no-underline transition-colors ${
                      active
                        ? 'bg-white font-medium text-[var(--fg)] shadow-[0_1px_2px_rgba(40,20,90,0.08)] ring-1 ring-[var(--line)]'
                        : 'text-[#4b4566] hover:bg-white/70 hover:text-[var(--fg)]'
                    }`}
                  >
                    <span className={active ? 'text-brand' : 'text-[#8a83a6]'}>
                      <Icon name={item.icon} />
                    </span>
                    <span className="flex-1">{item.label}</span>
                    {item.href === '/dashboard/approvals' && approvals > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-px text-[0.7rem] font-semibold text-amber-800">{approvals}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          <p className="eyebrow mb-2 mt-7 px-3">More</p>
          <ul className="space-y-0.5">
            {MORE.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#4b4566] no-underline hover:bg-white/70 hover:text-[var(--fg)]">
                  <span className="text-[#8a83a6]">
                    <Icon name={item.icon} />
                  </span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-[var(--line)] p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-sm font-semibold text-brand">
              {username.slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{username}</p>
              <p className="truncate text-xs text-[var(--muted)]">{email}</p>
            </div>
          </div>
          <div className="mt-3">{footer}</div>
        </div>
      </aside>

      <nav className="flex gap-1 overflow-x-auto border-b border-[var(--line)] bg-[#f8f6fe] px-3 py-2 lg:hidden" aria-label="Dashboard">
        {MAIN.map((item) => {
          const active = isActive(path, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm no-underline ${active ? 'bg-white font-medium ring-1 ring-[var(--line)]' : 'text-[#4b4566]'}`}
            >
              {item.label}
              {item.href === '/dashboard/approvals' && approvals > 0 ? ` (${approvals})` : ''}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
