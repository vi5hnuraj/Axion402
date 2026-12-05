import './globals.css';
import { Metadata } from 'next';
import SiteHeader from '@/app/components/SiteHeader';

export const metadata: Metadata = {
  title: { default: 'Axion402: single-use cards for AI agents', template: '%s · Axion402' },
  description:
    'An AI agent pays in crypto and gets a single-use test card for one exact purchase, within limits its owner sets in ENS.',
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
