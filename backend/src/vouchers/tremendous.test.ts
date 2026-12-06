import { describe, expect, it } from 'vitest';
import { VIRTUAL_VISA_PRODUCT_ID } from '@axion402/core';
import { TremendousVoucherProvider } from './tremendous';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

const PRODUCTS = {
  products: [
    { id: 'P-AMAZON', name: 'Amazon.com Gift Card', category: 'Gift Cards', skus: [{ id: 'S-AMZ', min_value: 5, max_value: 500, currency_codes: ['USD'] }] },
    { id: 'P-UBER', name: 'Uber Gift Card', category: 'Gift Cards', skus: [{ id: 'S-UBER', min_value: 10, max_value: 200, currency_codes: ['USD'] }] },
  ],
};

describe('TremendousVoucherProvider', () => {
  it('buys the merchant gift card and returns the reward link', async () => {
    const calls: Array<{ url: string; method: string; auth: string | null; body: any }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({
        url,
        method: init?.method ?? 'GET',
        auth: new Headers(init?.headers).get('authorization'),
        body: init?.body ? JSON.parse(String(init.body)) : null,
      });
      if (url.includes('/orders?external_id=')) return json({ orders: [] });
      if (url.endsWith('/products')) return json(PRODUCTS);
      if (url.endsWith('/orders')) {
        return json({ order: { id: 'ORD-1', rewards: [{ id: 'REW-1', delivery: { link: 'https://reward.tremendous.test/r/abc' } }] } }, 201);
      }
      return json({ message: 'not found' }, 404);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    const reward = await provider.createReward({ idempotencyKey: '0xorder', amountCents: 2500, sku: 'amazon-us-25' });

    expect(reward).toMatchObject({
      rail: 'voucher',
      brand: 'Amazon',
      id: 'REW-1',
      link: 'https://reward.tremendous.test/r/abc',
      product_id: 'P-AMAZON',
      provider: 'tremendous-sandbox',
    });
    expect(calls[0].url).toBe('https://testflight.tremendous.com/api/v2/orders?external_id=0xorder');
    expect(calls[1].url).toBe('https://testflight.tremendous.com/api/v2/products');
    expect(calls[1].auth).toBe('Bearer test-key');
    const order = calls[2];
    expect(order.url).toBe('https://testflight.tremendous.com/api/v2/orders');
    expect(order.method).toBe('POST');
    expect(order.body).toEqual({
      external_id: '0xorder',
      payment: { funding_source_id: 'BALANCE' },
      reward: {
        value: { denomination: 25, currency_code: 'USD' },
        delivery: { method: 'LINK' },
        recipient: { name: 'Axion402 Agent', email: 'agent@axion402.local' },
        products: ['P-AMAZON'],
      },
    });
  });

  it('falls back to the exact-amount Virtual Prepaid Visa card for an unsupported merchant', async () => {
    let posted: any = null;
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/orders?external_id=')) return json({ orders: [] });
      if (url.endsWith('/products')) return json(PRODUCTS);
      posted = JSON.parse(String(init?.body));
      return json({ order: { rewards: [{ id: 'REW-VISA', delivery: { link: 'https://reward.tremendous.test/r/visa' } }] } }, 201);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    const reward = await provider.createReward({ idempotencyKey: '0xshop', amountCents: 1234, merchant: 'example-store.com' });

    expect(reward).toMatchObject({ rail: 'virtual_card', brand: 'Virtual Visa', product_id: VIRTUAL_VISA_PRODUCT_ID });
    expect(posted.reward.products).toEqual(['Q24BD9EZ332JT']);
    expect(posted.reward.value).toEqual({ denomination: 12.34, currency_code: 'USD' });
  });

  it('uses Virtual Visa when the merchant gift card cannot take the exact amount', async () => {
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/orders?external_id=')) return json({ orders: [] });
      if (url.endsWith('/products')) return json(PRODUCTS);
      return json({ order: { rewards: [{ id: 'REW-SMALL', delivery: { link: 'https://reward.tremendous.test/r/small' } }] } }, 201);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    const reward = await provider.createReward({ idempotencyKey: '0xsmall', amountCents: 500, merchant: 'uber' });
    expect(reward.rail).toBe('virtual_card');
    expect(reward.brand).toBe('Virtual Visa');
  });

  it('resolves the rail without placing an order', async () => {
    const methods: string[] = [];
    const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return json(PRODUCTS);
    }) as typeof fetch;
    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });

    expect(await provider.resolveTremendousProduct('uber', 25)).toMatchObject({ rail: 'voucher', brand: 'Uber', productId: 'P-UBER' });
    expect(await provider.resolveTremendousProduct('example.com', 25)).toEqual({
      rail: 'virtual_card',
      brand: 'Virtual Visa',
      productId: VIRTUAL_VISA_PRODUCT_ID,
      sku: null,
    });
    expect(methods).toEqual(['GET']); // products fetched once, then cached
  });

  it('honours explicit product overrides and caches the product list', async () => {
    let productFetches = 0;
    const fetchImpl = (async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/orders?external_id=')) return json({ orders: [] });
      if (url.endsWith('/products')) {
        productFetches++;
        return json(PRODUCTS);
      }
      return json({ order: { rewards: [{ id: 'REW-2', delivery: { link: 'https://reward.tremendous.test/r/new' } }] } }, 201);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({
      apiKey: 'test-key',
      fetch: fetchImpl,
      productMap: { 'stripe-us-10': 'P-OVERRIDE' },
    });
    const a = await provider.createReward({ idempotencyKey: 'a', amountCents: 1000, sku: 'stripe-us-10' });
    const b = await provider.createReward({ idempotencyKey: 'b', amountCents: 2500, sku: 'visa-prepaid-us-25' });

    expect(a).toMatchObject({ rail: 'voucher', brand: 'Stripe', product_id: 'P-OVERRIDE' });
    expect(b).toMatchObject({ rail: 'virtual_card', product_id: VIRTUAL_VISA_PRODUCT_ID });
    expect(productFetches).toBe(1);
  });

  it('returns the existing order reward for an external id that was already created', async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? 'GET' });
      if (url.includes('/orders?external_id=')) {
        return json({
          orders: [
            {
              id: 'ORD-EXISTING',
              external_id: '0xtimedout',
              rewards: [{ id: 'REW-EXISTING', delivery: { link: 'https://reward.tremendous.test/r/existing' }, products: ['P-AMAZON'] }],
            },
          ],
        });
      }
      return json({ message: 'must not create another order' }, 500);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    const reward = await provider.createReward({ idempotencyKey: '0xtimedout', amountCents: 2500, merchant: 'amazon' });

    expect(reward).toMatchObject({
      id: 'REW-EXISTING',
      rail: 'voucher',
      brand: 'Amazon',
      link: 'https://reward.tremendous.test/r/existing',
      product_id: 'P-AMAZON',
    });
    expect(calls).toHaveLength(1);
    expect(calls[0].method).toBe('GET');
    expect(calls[0].url).toBe('https://testflight.tremendous.com/api/v2/orders?external_id=0xtimedout');
  });

  it('refuses to POST a second order when the existing one has no reward yet', async () => {
    const methods: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      if (String(input).includes('/orders?external_id=')) {
        return json({ orders: [{ id: 'ORD-PENDING', external_id: '0xpending', rewards: [] }] });
      }
      return json({ order: { rewards: [{ id: 'SHOULD-NOT-EXIST' }] } }, 201);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    await expect(provider.createReward({ idempotencyKey: '0xpending', amountCents: 2500, merchant: 'amazon' })).rejects.toThrow(
      /already exists but has no reward/,
    );
    expect(methods).toEqual(['GET']);
  });

  it('recovers a private link for the exact existing reward when Tremendous omits delivery.link and products', async () => {
    const calls: string[] = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(String(input)).pathname;
      calls.push(`${init?.method} ${path}`);
      if (path === '/api/v2/orders') return json({ orders: [
        { external_id: 'different', rewards: [{ id: 'PRIVATE-REWARD' }] },
        { external_id: 'our-order', rewards: [{ id: 'OUR-REWARD', delivery: { status: 'SUCCEEDED' } }] },
      ] });
      if (path === '/api/v2/rewards/OUR-REWARD/generate_link') return json({ reward: { link: 'https://reward.tremendous.test/r/recovered' } });
      if (path === '/api/v2/products') return json(PRODUCTS);
      return json({ message: 'unexpected request' }, 500);
    }) as typeof fetch;
    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });

    expect(await provider.createReward({ idempotencyKey: 'our-order', amountCents: 500, merchant: 'uber' })).toMatchObject({
      id: 'OUR-REWARD', rail: 'virtual_card', product_id: VIRTUAL_VISA_PRODUCT_ID, link: 'https://reward.tremendous.test/r/recovered',
    });
    expect(calls).toEqual(['GET /api/v2/orders', 'POST /api/v2/rewards/OUR-REWARD/generate_link', 'GET /api/v2/products']);
  });

  it('fails closed when the external-id lookup itself fails', async () => {
    const methods: string[] = [];
    const fetchImpl = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return json({ message: 'boom' }, 500);
    }) as typeof fetch;

    const provider = new TremendousVoucherProvider({ apiKey: 'test-key', fetch: fetchImpl });
    await expect(provider.createReward({ idempotencyKey: '0xlookupfail', amountCents: 2500, merchant: 'amazon' })).rejects.toThrow(
      /GET \/orders/,
    );
    expect(methods).toEqual(['GET']);
  });
});
