import {
  AxionError,
  VIRTUAL_VISA_BRAND,
  VIRTUAL_VISA_PRODUCT_ID,
  findVoucherBrand,
  resolveTremendousProduct as pickFromCatalog,
  type TremendousCatalogProduct,
  type TremendousProductChoice,
} from '@axion402/core';
import type { CreateVoucherInput, VoucherProvider, VoucherReward } from './types';

// Tremendous sandbox: a real rewards API, test rewards only. We send our order id as the
// supplier's external_id, so the same order can be retried without creating a second reward.
// A merchant with its own gift card (Amazon, Uber, Apple, Stripe, …) is fulfilled with that card;
// every other card-only website gets the exact-amount Virtual Prepaid Visa card.

export const TREMENDOUS_TEST_BASE_URL = 'https://testflight.tremendous.com/api/v2';
export { VIRTUAL_VISA_PRODUCT_ID };

interface TremendousReward {
  id: string;
  delivery?: { link?: string | null; code?: string | null } | null;
  products?: string[] | null;
}

interface TremendousOrder {
  id?: string;
  external_id?: string | null;
  rewards?: TremendousReward[];
}

interface TremendousOrderResponse {
  order?: TremendousOrder;
  rewards?: TremendousReward[];
}

export interface TremendousOptions {
  apiKey: string;
  baseUrl?: string;
  fundingSourceId?: string;
  recipientName?: string;
  recipientEmail?: string;
  /** Explicit catalog sku / brand key to Tremendous product id overrides. */
  productMap?: Record<string, string>;
  fetch?: typeof fetch;
  /** How long a GET /products result is reused. */
  productCacheMs?: number;
}

export class TremendousVoucherProvider implements VoucherProvider {
  readonly name = 'tremendous-sandbox';
  readonly testMode = true;
  private readonly baseUrl: string;
  private readonly fundingSourceId: string;
  private readonly recipientName: string;
  private readonly recipientEmail: string;
  private readonly productMap: Record<string, string>;
  private readonly fetchImpl: typeof fetch;
  private readonly productCacheMs: number;
  private products: { at: number; list: TremendousCatalogProduct[] } | null = null;

  constructor(private readonly o: TremendousOptions) {
    this.baseUrl = (o.baseUrl ?? TREMENDOUS_TEST_BASE_URL).replace(/\/+$/, '');
    this.fundingSourceId = o.fundingSourceId ?? 'BALANCE';
    this.recipientName = o.recipientName ?? 'Axion402 Agent';
    this.recipientEmail = o.recipientEmail ?? 'agent@axion402.local';
    this.productMap = o.productMap ?? {};
    this.fetchImpl = o.fetch ?? globalThis.fetch.bind(globalThis);
    this.productCacheMs = o.productCacheMs ?? 10 * 60 * 1000;
  }

  /**
   * Decides how a merchant is paid: its own gift card when Tremendous lists one for this amount,
   * otherwise the exact-amount Virtual Prepaid Visa card. Falls back to Visa when the brand has
   * no matching product at this value.
   */
  async resolveTremendousProduct(merchantOrSku: string | null | undefined, amountUsd: number): Promise<TremendousProductChoice> {
    const brand = findVoucherBrand(merchantOrSku);
    const override = (merchantOrSku ? this.productMap[merchantOrSku] : undefined) ?? (brand ? this.productMap[brand.key] : undefined);
    if (override) {
      return { rail: 'voucher', brand: brand?.brand ?? 'Gift card', productId: override, sku: merchantOrSku ?? null };
    }
    return pickFromCatalog(await this.listProducts(), merchantOrSku, amountUsd);
  }

  async createReward(input: CreateVoucherInput): Promise<VoucherReward> {
    // A timed-out POST may already have created the order. Look it up by external id first so a
    // retry returns the reward we already paid for instead of buying a second one.
    const existing = await this.findOrder(input.idempotencyKey);
    if (existing) return this.rewardFromOrder(existing, input);

    const amountUsd = input.amountCents / 100;
    const choice = await this.resolveTremendousProduct(input.merchant ?? input.sku, amountUsd);
    const body = {
      external_id: input.idempotencyKey,
      payment: { funding_source_id: this.fundingSourceId },
      reward: {
        value: { denomination: amountUsd, currency_code: 'USD' },
        delivery: { method: 'LINK' },
        recipient: { name: this.recipientName, email: this.recipientEmail },
        products: [choice.productId],
      },
    };
    const res = await this.call<TremendousOrderResponse>('POST', '/orders', body);
    return this.rewardFromOrder({ rewards: res.order?.rewards ?? res.rewards }, input, choice);
  }

  /** Active products, cached briefly so an order does not fetch the catalog every time. */
  async listProducts(): Promise<TremendousCatalogProduct[]> {
    if (this.products && Date.now() - this.products.at < this.productCacheMs) return this.products.list;
    const res = await this.call<{ products?: TremendousCatalogProduct[] }>('GET', '/products');
    const list = (res.products ?? []).filter((p) => p.id);
    this.products = { at: Date.now(), list };
    return list;
  }

  /** Finds our order at Tremendous by the external id we always send. Null when none exists. */
  private async findOrder(externalId: string): Promise<TremendousOrder | null> {
    const res = await this.call<{ orders?: TremendousOrder[] }>('GET', `/orders?external_id=${encodeURIComponent(externalId)}`);
    const orders = res.orders ?? [];
    return orders.find((o) => o.external_id === externalId) ?? null;
  }

  /** Rail and brand for a reward we did not choose ourselves, e.g. one found by external id. */
  private describeChoice(productId: string, input: CreateVoucherInput): TremendousProductChoice {
    if (productId === VIRTUAL_VISA_PRODUCT_ID) {
      return { rail: 'virtual_card', brand: VIRTUAL_VISA_BRAND, productId: VIRTUAL_VISA_PRODUCT_ID, sku: null };
    }
    const brand = findVoucherBrand(input.merchant ?? input.sku);
    return { rail: 'voucher', brand: brand?.brand ?? 'Gift card', productId, sku: input.sku ?? null };
  }

  private async rewardFromOrder(order: TremendousOrder, input: CreateVoucherInput, choice?: TremendousProductChoice): Promise<VoucherReward> {
    const reward = order.rewards?.[0];
    if (!reward?.id) {
      // The order exists, so a new POST must not be made; the next pass finds the reward.
      throw new AxionError(
        'issuer_unavailable',
        `Tremendous order for ${input.idempotencyKey} already exists but has no reward yet`,
      );
    }
    let link = reward.delivery?.link;
    if (!link) {
      const generated = await this.call<{ reward?: { link?: string } }>('POST', `/rewards/${encodeURIComponent(reward.id)}/generate_link`);
      link = generated?.reward?.link;
    }
    if (!link?.startsWith('https://')) throw new AxionError('issuer_unavailable', 'Tremendous did not return a secure redemption link');
    const productId = reward.products?.[0];
    choice ??= productId
      ? this.describeChoice(productId, input)
      : await this.resolveTremendousProduct(input.merchant ?? input.sku, input.amountCents / 100);
    return {
      rail: choice.rail,
      brand: choice.brand,
      id: reward.id,
      link,
      code: reward.delivery?.code ?? null,
      product_id: productId ?? choice.productId,
      provider: this.name,
      test_mode: true,
    };
  }

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${this.o.apiKey}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    }).catch((e) => {
      throw new AxionError('issuer_unavailable', `Tremendous unreachable: ${e instanceof Error ? e.message : String(e)}`);
    });
    const data = (await res.json().catch(() => null)) as (T & { message?: string; errors?: unknown }) | null;
    if (!res.ok) {
      const detail = data?.message ? `: ${data.message}` : data?.errors ? `: ${JSON.stringify(data.errors).slice(0, 200)}` : '';
      throw new AxionError('issuer_unavailable', `Tremendous ${method} ${path} failed (HTTP ${res.status})${detail}`);
    }
    return data as T;
  }
}
