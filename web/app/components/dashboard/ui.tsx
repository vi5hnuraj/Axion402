import Link from 'next/link';
import { STATE_LABEL, type AgentState, type DayPoint } from '@/app/lib/agent-state';
import Icon from '@/app/components/dashboard/Icon';

// Small building blocks shared by the dashboard pages. None of them use hooks, so pages stay server-rendered.

export function PageHeader({ title, sub, action, crumbs }: { title: React.ReactNode; sub?: React.ReactNode; action?: React.ReactNode; crumbs?: { href: string; label: string }[] }) {
  return (
    <div className="dashboard-heading mb-6 flex flex-wrap items-end justify-between gap-4 pb-4">
      <div className="min-w-0">
        {crumbs && (
          <p className="mb-1.5 text-sm text-[var(--muted)]">
            {crumbs.map((c) => (
              <span key={c.href}>
                <Link href={c.href} className="text-[var(--muted)] no-underline hover:text-[var(--fg)]">{c.label}</Link>
                <span className="mx-1.5">/</span>
              </span>
            ))}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {sub && <div className="mt-1 text-sm text-[var(--muted)]">{sub}</div>}
      </div>
      {action}
    </div>
  );
}

export function Card({ title, action, children, className = '', pad = true }: { title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`dashboard-surface rounded-2xl border border-[var(--line)] bg-white ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-3.5">
          <h2 className="eyebrow !text-[0.7rem]">{title}</h2>
          {action}
        </div>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: 'good' | 'warn' }) {
  return (
    <div className="dashboard-surface min-w-0 rounded-2xl border border-[var(--line)] bg-white px-4 py-4 sm:px-5">
      <p className="eyebrow !text-[0.68rem]">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${tone === 'good' ? 'text-green-600' : tone === 'warn' ? 'text-amber-600' : ''}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

const STATE_STYLE: Record<AgentState, string> = {
  // Only shades the light theme does not remap (see globals.css @theme).
  waiting: 'border-amber-600/25 bg-amber-50 text-amber-800',
  needs_rules: 'border-violet-200 bg-violet-50 text-violet-800',
  needs_funds: 'border-sky-200 bg-sky-50 text-sky-800',
  ready: 'border-green-600/25 bg-green-50 text-green-800',
  paused: 'border-[var(--line)] bg-zinc-50 text-[var(--muted)]',
};

const STATE_DOT: Record<AgentState, string> = {
  waiting: 'bg-amber-500 animate-pulse',
  needs_rules: 'bg-violet-500',
  needs_funds: 'bg-sky-500',
  ready: 'bg-green-600',
  paused: 'bg-zinc-400',
};

export function StatePill({ state }: { state: AgentState }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${STATE_STYLE[state]}`}>
      <span className={`mr-1.5 h-1.5 w-1.5 rounded-full ${STATE_DOT[state]}`} />
      {STATE_LABEL[state]}
    </span>
  );
}

/** Links that set one search parameter, for filtering a list. */
export function FilterChips({ base, param, current, options, keep = {} }: { base: string; param: string; current: string; options: { value: string; label: string; count?: number }[]; keep?: Record<string, string | undefined> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(keep)) if (v) qs.set(k, v);
        if (o.value !== 'all') qs.set(param, o.value);
        const active = current === o.value;
        return (
          <Link
            key={o.value}
            href={`${base}${qs.size ? `?${qs}` : ''}`}
            aria-current={active ? 'true' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs no-underline transition-colors ${
              active ? 'border-brand/40 bg-brand/10 font-medium text-[#4b2fb8]' : 'border-[var(--line)] bg-white text-[#4b4566] hover:border-brand/30'
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className="tabular-nums text-[var(--muted)]">{o.count}</span>}
          </Link>
        );
      })}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1.5 max-w-md text-sm text-[var(--muted)]">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PrimaryLink({ href, children, icon = 'plus' }: { href: string; children: React.ReactNode; icon?: string }) {
  return (
    <Link href={href} className="btn btn-primary !gap-1.5 !px-3.5 !py-2 !text-sm no-underline">
      <Icon name={icon} />
      {children}
    </Link>
  );
}

/** Spend per day as an area chart. Pure SVG, so it renders on the server. */
export function AreaChart({ points, height = 180 }: { points: DayPoint[]; height?: number }) {
  const width = 640;
  const padX = 8;
  const top = 14;
  const bottom = height - 8;
  const max = Math.max(...points.map((p) => p.usd), 0);
  const scale = max > 0 ? max * 1.15 : 1;
  const step = points.length > 1 ? (width - padX * 2) / (points.length - 1) : 0;
  const xy = points.map((p, i) => [padX + i * step, bottom - (p.usd / scale) * (bottom - top)] as const);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${xy.at(-1)![0].toFixed(1)},${bottom} L${xy[0]![0].toFixed(1)},${bottom} Z`;
  const total = points.reduce((s, p) => s + p.usd, 0);
  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`Spend per day, ${points.length} days, peak $${max.toFixed(2)}`}>
        <defs>
          <linearGradient id="spendFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#7c5ce8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#7c5ce8" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={padX} x2={width - padX} y1={top + (bottom - top) * f} y2={top + (bottom - top) * f} stroke="#ece8f6" strokeDasharray="3 5" />
        ))}
        <line x1={padX} x2={width - padX} y1={bottom} y2={bottom} stroke="#e2dcf2" />
        <path d={area} fill="url(#spendFill)" />
        <path d={line} fill="none" stroke="#7c5ce8" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {xy.map(([x, y], i) => (points[i]!.usd > 0 ? <circle key={i} cx={x} cy={y} r="3.2" fill="#fff" stroke="#7c5ce8" strokeWidth="2" /> : null))}
      </svg>
      <div className="mt-2 flex justify-between font-mono text-[0.68rem] text-[var(--muted)]">
        {points.map((p, i) => (i % 2 === 0 ? <span key={p.day}>{p.day}</span> : <span key={p.day} className="hidden sm:inline" />))}
      </div>
      <p className="mt-3 text-xs text-[var(--muted)]">
        {total > 0 ? `Peak $${max.toFixed(2)} a day · $${total.toFixed(2)} on delivered cards in ${points.length} days` : `No delivered cards in the last ${points.length} days yet.`}
      </p>
    </div>
  );
}

/** A panel that slides over the page from the right. Closing is a link, so it works without scripts. */
export function DrawerShell({ title, closeHref, children }: { title: React.ReactNode; closeHref: string; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <Link href={closeHref} aria-label="Close" className="absolute inset-0 bg-[#1b1535]/25 backdrop-blur-[1px]" />
      <div className="relative flex h-full w-full max-w-[460px] flex-col border-l border-[var(--line)] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <h2 className="font-semibold">{title}</h2>
          <Link href={closeHref} className="rounded-md p-1 text-[var(--muted)] hover:bg-zinc-100 hover:text-[var(--fg)]" aria-label="Close">
            <Icon name="close" />
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2.5">
      <p className="eyebrow !text-[0.65rem]">{label}</p>
      <div className="mt-1 break-words text-sm">{children}</div>
    </div>
  );
}
