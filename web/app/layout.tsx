import './globals.css';
import { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/app/components/SiteHeader';
import { REPO_URL } from '@/app/lib/format';

export const metadata: Metadata = {
  title: { default: 'Axion402: spending controls for AI agents', template: '%s · Axion402' },
  description:
    'Fund a test-card purchase with crypto and set the agent’s spending limits in ENS.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <footer className="mt-10 border-t border-[var(--line)]">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-lg font-semibold tracking-tight">
                Axion<span className="text-brand">402</span>
              </p>
              <nav className="flex flex-wrap gap-6 text-sm muted">
                <Link href="/#how" className="hover:text-[var(--fg)]">How it works</Link>
                <Link href="/agents" className="hover:text-[var(--fg)]">Agents</Link>
                <Link href="/demo-store" className="hover:text-[var(--fg)]">Demo shop</Link>
                <a href={REPO_URL} className="hover:text-[var(--fg)]" target="_blank" rel="noreferrer">GitHub</a>
              </nav>
            </div>
            <p className="mt-6 max-w-3xl text-xs leading-relaxed muted">
              Built during ETHGlobal Agentic Markets. Cards are sandbox test cards and cannot be spent at real merchants.
              The idea of an agent paying crypto for a single-use card comes from Cards402; this is a separate,
              from-scratch implementation.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
