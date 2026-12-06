import './globals.css';
import { Metadata } from 'next';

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
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
