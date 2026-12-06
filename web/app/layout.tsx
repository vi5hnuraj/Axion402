import './globals.css';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Axion402: spending controls for AI agents', template: '%s · Axion402' },
  description:
    'Fund test-card checkout or Tremendous sandbox rewards with Sepolia USDC under ENS spending rules.',
  icons: { icon: { url: '/axion402-symbol.png', type: 'image/png', sizes: '512x512' } },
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
