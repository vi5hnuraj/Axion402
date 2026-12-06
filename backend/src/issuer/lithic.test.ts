import { describe, expect, it } from 'vitest';
import { LithicIssuer } from './lithic';

type Reply = { status: number; body: unknown };

function mock(handler: (method: string, path: string, body: any, headers: Record<string, string>) => Reply) {
  const calls: Array<{ method: string; path: string; body: any; headers: Record<string, string> }> = [];
  const f = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname.replace('/v1', '');
    const headers = init.headers as Record<string, string>;
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    calls.push({ method: init.method!, path, body, headers });
    const r = handler(init.method!, path, body, headers);
    return new Response(JSON.stringify(r.body), { status: r.status });
  }) as unknown as typeof fetch;
  return { issuer: new LithicIssuer({ apiKey: 'sandbox-key', baseUrl: 'https://sandbox.lithic.com/v1', fetch: f }), calls };
}

const CARD = { token: 'card_1', last_four: '1234', exp_month: '06', exp_year: '2029', pan: '4111111111111234', cvv: '123', state: 'OPEN' };

describe('LithicIssuer', () => {
  it('requests a single-use card with a lifetime cap at the order amount', async () => {
    const { issuer, calls } = mock(() => ({ status: 201, body: CARD }));
    const card = await issuer.createCard({ idempotencyKey: '0xabc', amountCents: 1200, memo: 'axion402 0xabc' });
    expect(calls[0]).toMatchObject({
      method: 'POST',
      path: '/cards',
      body: { type: 'SINGLE_USE', spend_limit: 1200, spend_limit_duration: 'FOREVER', memo: 'axion402 0xabc' },
    });
    expect(calls[0]!.headers.Authorization).toBe('sandbox-key');
    expect(calls[0]!.headers['Idempotency-Key']).toBe('0xabc');
    expect(card).toEqual({ token: 'card_1', last4: '1234', brand: 'VISA', exp_month: 6, exp_year: 2029, issuer: 'lithic-sandbox', test_mode: true });
  });

  it('reports approved and declined simulated charges', async () => {
    let approve = true;
    const { issuer } = mock((method, path) => {
      if (path === '/simulate/authorize') return approve ? { status: 201, body: { token: 'tx_1' } } : { status: 422, body: { message: 'Card closed' } };
      if (path === '/transactions/tx_1') return { status: 200, body: { result: 'APPROVED', events: [{ result: 'APPROVED' }] } };
      throw new Error(`unexpected ${method} ${path}`);
    });
    const charge = { pan: CARD.pan, cvv: '123', expMonth: 6, expYear: 2029, amountCents: 1200, descriptor: 'shop' };
    expect(await issuer.simulateCharge(charge)).toEqual({ approved: true, reason: 'approved' });
    approve = false;
    expect(await issuer.simulateCharge(charge)).toEqual({ approved: false, reason: 'card_closed' });
  });

  it('reads a decline reason from the transaction', async () => {
    const { issuer } = mock((_m, path) =>
      path === '/simulate/authorize'
        ? { status: 201, body: { token: 'tx_2' } }
        : { status: 200, body: { result: 'DECLINED', events: [{ result: 'DECLINED', detailed_results: ['CARD_SPEND_LIMIT_EXCEEDED'] }] } },
    );
    const r = await issuer.simulateCharge({ pan: CARD.pan, cvv: '1', expMonth: 1, expYear: 2030, amountCents: 9999, descriptor: 'shop' });
    expect(r).toEqual({ approved: false, reason: 'card_spend_limit_exceeded' });
  });

  it('refuses a non-sandbox base URL', () => {
    expect(() => new LithicIssuer({ apiKey: 'k', baseUrl: 'https://api.lithic.com/v1' })).toThrow(/sandbox/);
  });
});
