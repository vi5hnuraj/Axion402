import { describe, expect, it } from 'vitest';
import {
  VIRTUAL_VISA_BRAND,
  VIRTUAL_VISA_PRODUCT_ID,
  findVoucherBrand,
  resolveTremendousProduct,
  type TremendousCatalogProduct,
} from './catalog';

const PRODUCTS: TremendousCatalogProduct[] = [
  { id: 'P-AMAZON', name: 'Amazon.com Gift Card', category: 'Gift Cards', skus: [{ min_value: 5, max_value: 500, currency_codes: ['USD'] }] },
  { id: 'P-UBER', name: 'Uber Gift Card', category: 'Gift Cards', skus: [{ min_value: 10, max_value: 200, currency_codes: ['USD'] }] },
  { id: 'P-AMAZON-UK', name: 'Amazon.co.uk Gift Card', category: 'Gift Cards', skus: [{ min_value: 5, max_value: 250, currency_codes: ['GBP'] }] },
];

describe('findVoucherBrand', () => {
  it('matches brands in hosts, brand names and catalog SKUs', () => {
    expect(findVoucherBrand('amazon')?.brand).toBe('Amazon');
    expect(findVoucherBrand('www.amazon.com')?.brand).toBe('Amazon');
    expect(findVoucherBrand('amazon-us-25')?.brand).toBe('Amazon');
    expect(findVoucherBrand('Uber Eats')?.brand).toBe('Uber');
    expect(findVoucherBrand('https://www.apple.com/shop')?.brand).toBe('Apple');
    expect(findVoucherBrand('stripe-us-10')?.brand).toBe('Stripe');
  });

  it('does not match unrelated sites', () => {
    expect(findVoucherBrand('example.com')).toBeNull();
    expect(findVoucherBrand('pineapple.example')).toBeNull();
    expect(findVoucherBrand(null)).toBeNull();
  });
});

describe('resolveTremendousProduct', () => {
  it('uses the sandbox currency, country and denomination fields to select a US product', () => {
    const products = [
      { id: 'JP', name: 'Amazon.jp', countries: [{ abbr: 'JP' }], skus: [{ min: 100, max: 300_000, currency_code: 'JPY' }] },
      { id: 'OTHER', name: 'Amazon elsewhere', countries: [{ abbr: 'EC' }], skus: [{ min: 5, max: 100, currency_code: 'USD' }] },
      { id: 'US', name: 'Amazon.com', countries: [{ abbr: 'US' }], skus: [{ min: 5, max: 2000, currency_code: 'USD' }] },
    ];
    expect(resolveTremendousProduct(products, 'amazon', 25)).toMatchObject({ rail: 'voucher', productId: 'US' });
    expect(resolveTremendousProduct(products, 'amazon', 4)).toMatchObject({ rail: 'virtual_card' });
  });
  it('prefers the merchant gift card when it supports the amount', () => {
    expect(resolveTremendousProduct(PRODUCTS, 'amazon', 25)).toEqual({
      rail: 'voucher',
      brand: 'Amazon',
      productId: 'P-AMAZON',
      sku: 'amazon-us-25',
    });
    expect(resolveTremendousProduct(PRODUCTS, 'uber', 25)).toMatchObject({ rail: 'voucher', brand: 'Uber', productId: 'P-UBER' });
  });

  it('ignores products that cannot take the exact amount', () => {
    expect(resolveTremendousProduct(PRODUCTS, 'uber', 5)).toMatchObject({
      rail: 'virtual_card',
      productId: VIRTUAL_VISA_PRODUCT_ID,
    });
  });

  it('falls back to the exact-amount Virtual Visa card for any other merchant', () => {
    expect(resolveTremendousProduct(PRODUCTS, 'example.com', 25)).toEqual({
      rail: 'virtual_card',
      brand: VIRTUAL_VISA_BRAND,
      productId: 'Q24BD9EZ332JT',
      sku: null,
    });
    expect(resolveTremendousProduct(null, 'amazon', 25)).toMatchObject({ rail: 'virtual_card' });
  });
});
