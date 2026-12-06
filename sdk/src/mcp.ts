import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { Hex } from 'viem';
import { z } from 'zod';
import { buy, explain, openAgent, summarize, type Agent } from './agent';
import { checkout } from './checkout';

const orderId = z.string().regex(/^0x[0-9a-fA-F]{64}$/).describe('Order id returned by axion_buy_card');

const text = (value: unknown) => ({ content: [{ type: 'text' as const, text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }] });
const failure = (e: unknown) => ({ ...text(explain(e)), isError: true });

/** Runs the Axion402 tools over stdio. stdout carries the protocol, so all logs go to stderr. */
export async function startMcp(opts: { home?: string } = {}): Promise<void> {
  console.log = console.error;
  let agent: Promise<Agent> | null = null;
  const getAgent = () => (agent ??= openAgent(opts).catch((e) => ((agent = null), Promise.reject(e))));
  const log = (m: string) => console.error(`[axion] ${m}`);

  const server = new McpServer({ name: 'axion402', version: '0.1.0' });

  server.registerTool(
    'axion_budget',
    {
      title: 'Spending budget',
      description:
        "Shows this agent's live spending limits, read from its owner's ENS records (per-card cap, daily cap, approval threshold, status), and what is left today.",
      inputSchema: {},
    },
    async () => {
      try {
        return text(await (await getAgent()).client.budget());
      } catch (e) {
        return failure(e);
      }
    },
  );

  server.registerTool(
    'axion_buy_card',
    {
      title: 'Buy a single-use card',
      description:
        "Buys a single-use test card for an exact US dollar amount, paid in USDC from the agent's wallet into an escrow. " +
        "The owner's ENS records decide whether the purchase is allowed; a refusal names the rule. " +
        'Returns a masked card (last four digits only). To pay a shop with it, call axion_checkout. Takes up to a few minutes.',
      inputSchema: {
        amount_usd: z.string().regex(/^\d+(\.\d{1,2})?$/).describe('Exact amount, e.g. "12.00"'),
        merchant: z.string().describe('Host of the shop the card is for, e.g. "axion402.vercel.app". Checkout only sends the card there.'),
        sku: z.string().optional().describe('Product the card is for, if known'),
        note: z.string().max(280).optional(),
        resume_key: z.string().optional().describe('Continue a purchase that stopped part-way'),
      },
    },
    async (a) => {
      try {
        const ag = await getAgent();
        const { order, record } = await buy(
          ag,
          { amountUsd: a.amount_usd, merchant: a.merchant, sku: a.sku, note: a.note, resumeKey: a.resume_key },
          log,
        );
        return text(summarize(order, record.key, record.swap_tx));
      } catch (e) {
        return failure(e);
      }
    },
  );

  server.registerTool(
    'axion_checkout',
    {
      title: 'Pay a shop with the card',
      description:
        'Pays the shop with the card from an order. The card details go straight from Axion402 to the shop and are never shown to you. ' +
        'The checkout URL must be on the merchant named when the card was bought.',
      inputSchema: {
        order_id: orderId,
        checkout_url: z.string().url().describe("The shop's JSON checkout endpoint, e.g. https://axion402.vercel.app/api/shop/checkout"),
        sku: z.string().describe('Product to buy'),
      },
    },
    async (a) => {
      try {
        return text(await checkout((await getAgent()).client, { orderId: a.order_id as Hex, checkoutUrl: a.checkout_url, sku: a.sku }));
      } catch (e) {
        return failure(e);
      }
    },
  );

  server.registerTool(
    'axion_order_status',
    {
      title: 'Order status',
      description: 'Shows one order (masked card), or the latest orders when no id is given.',
      inputSchema: { order_id: orderId.optional() },
    },
    async (a) => {
      try {
        const { client } = await getAgent();
        if (a.order_id) return text(summarize(await client.getOrder(a.order_id as Hex)));
        return text((await client.listOrders()).slice(0, 10).map((o) => summarize(o)));
      } catch (e) {
        return failure(e);
      }
    },
  );

  server.registerTool(
    'axion_card_details',
    {
      title: 'Reveal full card details',
      description:
        'Returns the full card number, CVV and expiry. Use only when a shop has no checkout API and the card must be typed into a form; ' +
        'prefer axion_checkout, which never exposes the number.',
      inputSchema: { order_id: orderId, reason: z.string().describe('Why checkout cannot be used') },
    },
    async (a) => {
      try {
        const ag = await getAgent();
        log(`card details revealed for ${a.order_id}: ${a.reason}`);
        return text(await ag.client.card(a.order_id as Hex));
      } catch (e) {
        return failure(e);
      }
    },
  );

  await server.connect(new StdioServerTransport());
  log('MCP server ready on stdio');
}
