import type { Config } from '../config';
import { MockVoucherProvider } from './mock';
import { TremendousVoucherProvider } from './tremendous';
import type { VoucherProvider } from './types';

export function createVoucherProvider(cfg: Config): VoucherProvider {
  if (cfg.VOUCHER_PROVIDER !== 'tremendous') return new MockVoucherProvider();
  if (!cfg.TREMENDOUS_API_KEY) {
    // The adapter needs a key; without one the order lifecycle still runs on simulated rewards.
    return new MockVoucherProvider();
  }
  return new TremendousVoucherProvider({
    apiKey: cfg.TREMENDOUS_API_KEY,
    baseUrl: cfg.TREMENDOUS_BASE_URL,
    fundingSourceId: cfg.TREMENDOUS_FUNDING_SOURCE_ID,
    recipientName: cfg.TREMENDOUS_RECIPIENT_NAME,
    recipientEmail: cfg.TREMENDOUS_RECIPIENT_EMAIL,
    productMap: parseProductMap(cfg.TREMENDOUS_PRODUCT_MAP),
  });
}

/** `TREMENDOUS_PRODUCT_MAP` is a JSON object of catalog sku to Tremendous product id. */
export function parseProductMap(raw: string | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === 'string' && v.length > 0)) as Record<
      string,
      string
    >;
  } catch {
    throw new Error('TREMENDOUS_PRODUCT_MAP must be a JSON object of catalog sku to Tremendous product id');
  }
}

export { MockVoucherProvider } from './mock';
export { TremendousVoucherProvider, TREMENDOUS_TEST_BASE_URL } from './tremendous';
export type { CreateVoucherInput, VoucherProvider, VoucherReward } from './types';
