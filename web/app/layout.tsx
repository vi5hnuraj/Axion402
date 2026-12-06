import './globals.css';
import { Metadata } from 'next';
import SiteHeader from '@/app/components/SiteHeader';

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
        <footer className="border-t border-[var(--line)]">
          <div className="mx-auto max-w-5xl px-6 py-6 text-xs muted">
            Built during ETHGlobal Agentic Markets. Cards are sandbox test cards and cannot be spent at real merchants.
            The idea of an agent paying crypto for a single-use card comes from Cards402; this is a separate,
            from-scratch implementation.
          </div>
        </footer>
      </body>
    </html>
  );
}
