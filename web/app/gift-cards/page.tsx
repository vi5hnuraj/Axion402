import { Metadata } from 'next';
import ProductGrid from '@/app/components/ProductGrid';

export const metadata: Metadata = {
  title: 'Axion402 — Gift Card Storefront',
  description: 'Web2 gift card catalog and checkout',
};

export default function GiftCards() {
  return (
    <ProductGrid catalog={require('@/vouchers/catalog').catalog} />
  );
}
