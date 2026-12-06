import { z } from 'zod';
import { SEPOLIA_CHAIN_ID, SEPOLIA_USDC } from '@axion402/core';
import { getAddress, type Address, type Hex } from 'viem';
import { TREMENDOUS_TEST_BASE_URL } from './vouchers/tremendous';

const address = z
  .string()
  .regex(/^0x[0-9a-fA-F]{40}$/, 'expected an address')
  .transform((v) => getAddress(v) as Address);
const privateKey = z
  .string()
  .regex(/^0x[0-9a-fA-F]{64}$/, 'expected a 32-byte hex private key')
  .transform((v) => v as Hex);
const flag = z
  .string()
  .optional()
  .transform((v) => v === '1' || v === 'true');
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const Schema = z.object({
  DATABASE_URL: z.string().default('file:.data/axion.db'),
  DATABASE_AUTH_TOKEN: optional(z.string()),
  SEPOLIA_RPC_URL: optional(z.string().url()),
  CHAIN_ID: z.coerce.number().int().default(SEPOLIA_CHAIN_ID),
  ESCROW_ADDRESS: optional(address),
  USDC_ADDRESS: optional(address).transform((v) => v ?? (SEPOLIA_USDC as Address)),
  OPERATOR_PRIVATE_KEY: optional(privateKey),
  SERVICE_ENS_NAME: z.string().default('axion402.local'),
  PUBLIC_BASE_URL: optional(z.string().url()),
  ISSUER: z.enum(['test', 'lithic']).default('test'),
  LITHIC_API_KEY: optional(z.string()),
  LITHIC_BASE_URL: z.string().url().default('https://sandbox.lithic.com/v1'),
  VOUCHER_PROVIDER: z.enum(['mock', 'tremendous']).default('mock'),
  TREMENDOUS_API_KEY: optional(z.string()),
  TREMENDOUS_BASE_URL: z.string().url().default(TREMENDOUS_TEST_BASE_URL),
  TREMENDOUS_FUNDING_SOURCE_ID: z.string().default('BALANCE'),
  TREMENDOUS_RECIPIENT_NAME: z.string().default('Axion402 Agent'),
  TREMENDOUS_RECIPIENT_EMAIL: z.string().default('agent@axion402.local'),
  /** JSON object mapping catalog sku (e.g. amazon-us-25) to a Tremendous product id. */
  TREMENDOUS_PRODUCT_MAP: optional(z.string()),
  UNISWAP_API_KEY: optional(z.string()),
  UNISWAP_API_URL: z.string().url().default('https://trade-api.gateway.uniswap.org/v1'),
  CONFIRMATIONS: z.coerce.number().int().min(0).max(12).default(1),
  CRON_SECRET: optional(z.string()),
  HOLD_ENABLED: flag,
  /** The agent featured on the landing page and in the local demo. */
  DEMO_AGENT_NAME: optional(z.string()),
  /** Local demo only: serve the agent's rules from memory instead of Sepolia ENS. */
  ENS_FIXTURE: flag,
  ENS_FIXTURE_AGENT_ADDRESS: optional(address),
  ENS_FIXTURE_CARD_CAP: z.string().default('50'),
  ENS_FIXTURE_DAILY_CAP: z.string().default('500'),
});

export type Config = z.infer<typeof Schema>;

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const parsed = Schema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid server configuration: ${issues}`);
  }
  const cfg = parsed.data;
  if (env.VERCEL && cfg.DATABASE_URL.startsWith('file:')) {
    throw new Error('DATABASE_URL must point at Turso (libsql://...) on Vercel; a local file would be lost between requests');
  }
  if (cfg.ISSUER === 'lithic' && !cfg.LITHIC_API_KEY) {
    throw new Error('ISSUER=lithic needs LITHIC_API_KEY');
  }
  if (cfg.VOUCHER_PROVIDER === 'tremendous') {
    if (!cfg.TREMENDOUS_API_KEY?.startsWith('TEST_')) throw new Error('VOUCHER_PROVIDER=tremendous needs a Tremendous sandbox TEST_ API key');
    if (cfg.TREMENDOUS_BASE_URL.replace(/\/+$/, '') !== TREMENDOUS_TEST_BASE_URL) throw new Error('Tremendous must use the sandbox API URL');
  }
  return cfg;
}
