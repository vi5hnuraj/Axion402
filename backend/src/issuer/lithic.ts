import { AxionError, type CardDetails } from '@axion402/core';
import type { ChargeInput, ChargeResult, IssuedCard, Issuer } from './types';

// Lithic's sandbox: real issuing API, test cards only. Single-use cards with a per-transaction
// spend limit equal to the order amount; the shop's charge goes through Lithic's authorization simulator.

interface LithicCard {
  token: string;
  last_four: string;
  exp_month: string;
  exp_year: string;
  pan?: string;
  cvv?: string;
  state: string;
}

export interface LithicOptions {
  apiKey: string;
  baseUrl: string;
  fetch?: typeof fetch;
}

function brandOf(pan: string | undefined): string {
  if (pan?.startsWith('4')) return 'VISA';
  if (pan && /^(5[1-5]|2[2-7])/.test(pan)) return 'MASTERCARD';
  return 'CARD';
}

export class LithicIssuer implements Issuer {
  readonly name = 'lithic-sandbox';
  readonly testMode = true;
  private readonly fetch: typeof fetch;

  constructor(private readonly o: LithicOptions) {
    if (!o.baseUrl.includes('sandbox')) throw new Error('LithicIssuer only runs against the Lithic sandbox in this build');
    this.fetch = o.fetch ?? globalThis.fetch.bind(globalThis);
  }

  async createCard(input: { idempotencyKey: string; amountCents: number; memo: string }): Promise<IssuedCard> {
    const card = await this.call<LithicCard>(
      'POST',
      '/cards',
      { type: 'SINGLE_USE', spend_limit: input.amountCents, spend_limit_duration: 'TRANSACTION', memo: input.memo.slice(0, 255) },
      { 'Idempotency-Key': input.idempotencyKey.slice(0, 255) },
    );
    return { token: card.token, ...this.masked(card) };
  }

  async getCardDetails(token: string): Promise<CardDetails> {
    const card = await this.call<LithicCard>('GET', `/cards/${encodeURIComponent(token)}`);
    if (!card.pan || !card.cvv) throw new AxionError('issuer_unavailable', 'Lithic did not return card details');
    return { ...this.masked(card), pan: card.pan, cvv: card.cvv };
  }

  async closeCard(token: string): Promise<void> {
    await this.call('PATCH', `/cards/${encodeURIComponent(token)}`, { state: 'CLOSED' });
  }

  /**
   * Asks Lithic's simulator to authorize a charge on the card number. Lithic applies the card's
   * state and spend limit; it does not check CVV or expiry in the simulator.
   */
  async simulateCharge(input: ChargeInput): Promise<ChargeResult> {
    const res = await this.raw('POST', '/simulate/authorize', { amount: input.amountCents, descriptor: input.descriptor.slice(0, 25), pan: input.pan });
    const body = (await res.json().catch(() => null)) as { token?: string; message?: string } | null;
    if (res.status === 422 || res.status === 400) {
      return { approved: false, reason: (body?.message ?? 'declined').toLowerCase().replace(/\s+/g, '_').slice(0, 80) };
    }
    if (!res.ok || !body?.token) throw new AxionError('issuer_unavailable', `Lithic simulator failed (HTTP ${res.status})`);
    const tx = await this.call<{ result?: string; status?: string; events?: Array<{ result?: string; detailed_results?: string[] }> }>(
      'GET',
      `/transactions/${encodeURIComponent(body.token)}`,
    );
    const approved = tx.result === 'APPROVED';
    const detail = tx.events?.[0]?.detailed_results?.[0] ?? tx.events?.[0]?.result ?? tx.result ?? tx.status ?? 'unknown';
    return { approved, reason: approved ? 'approved' : detail.toLowerCase() };
  }

  private masked(card: LithicCard) {
    return {
      last4: card.last_four,
      brand: brandOf(card.pan),
      exp_month: Number(card.exp_month),
      exp_year: Number(card.exp_year),
      issuer: this.name,
      test_mode: true,
    };
  }

  private raw(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Response> {
    return this.fetch(`${this.o.baseUrl}${path}`, {
      method,
      headers: { Authorization: this.o.apiKey, 'content-type': 'application/json', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    }).catch((e) => {
      throw new AxionError('issuer_unavailable', `Lithic unreachable: ${e instanceof Error ? e.message : String(e)}`);
    });
  }

  private async call<T>(method: string, path: string, body?: unknown, headers?: Record<string, string>): Promise<T> {
    const res = await this.raw(method, path, body, headers);
    const data = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
    if (!res.ok) {
      throw new AxionError('issuer_unavailable', `Lithic ${method} ${path.split('/')[1]} failed (HTTP ${res.status})${data?.message ? `: ${data.message}` : ''}`);
    }
    return data as T;
  }
}
