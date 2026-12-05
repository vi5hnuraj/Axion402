import './globals.css';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Axion402 — EVM-native prepaid cards & vouchers',
  description: 'Issue prepaid Visa cards and Web2 gift vouchers on Ethereum Sepolia',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
