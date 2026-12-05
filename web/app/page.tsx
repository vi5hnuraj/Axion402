import HeroCard from '@/app/components/HeroCard';
import MarketingPage from '@/app/components/MarketingPage';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Axion402',
  description: 'Issue prepaid Visa cards and Web2 gift vouchers on Ethereum Sepolia',
};

export default function Home() {
  return (
    <MarketingPage>
      <HeroCard
        title="Axion402"
        subtitle="EVM-native prepaid cards & vouchers on Sepolia"
        cta="Get Started"
        ctaLink="/dashboard"
      />
    </MarketingPage>
  );
}
