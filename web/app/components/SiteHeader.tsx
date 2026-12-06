import Link from 'next/link';
import LogoutButton from '@/app/components/LogoutButton';
import { REPO_URL } from '@/app/lib/format';
import { getCurrentUser } from '@/app/lib/session';

export default async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="border-b border-[var(--line)]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-4">
        <Link href="/" className="text-lg font-semibold tracking-tight no-underline">
          Axion<span className="text-brand">402</span>
        </Link>
        <nav className="flex flex-1 items-center gap-5 text-sm muted">
          <Link href="/agents" className="hover:text-white">Agents</Link>
          <Link href="/demo-store" className="hover:text-white">Demo shop</Link>
          <a href={REPO_URL} className="hover:text-white" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <span className="rounded-full border border-amber-700/60 bg-amber-950/40 px-3 py-1 text-xs text-amber-200">
          Sepolia testnet · test cards only
        </span>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="muted">
              Signed in as <span className="font-medium text-white">{user.username}</span>
            </span>
            <LogoutButton />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn btn-ghost py-1.5">Log in</Link>
            <Link href="/signup" className="btn btn-primary py-1.5">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}
