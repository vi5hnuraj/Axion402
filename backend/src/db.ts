import { createClient, type Client, type InStatement } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export type Db = Client;

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    agent_name TEXT NOT NULL,
    agent_address TEXT NOT NULL,
    product TEXT NOT NULL,
    sku TEXT,
    merchant TEXT,
    note TEXT,
    amount_cents INTEGER NOT NULL,
    amount_units TEXT NOT NULL,
    phase TEXT NOT NULL,
    quote_expiry INTEGER,
    quote_signature TEXT,
    idempotency_key TEXT NOT NULL,
    request_fingerprint TEXT NOT NULL,
    decision_id INTEGER,
    pay_tx TEXT,
    settle_tx TEXT,
    settle_sent_at INTEGER,
    refund_tx TEXT,
    refund_sent_at INTEGER,
    issuer TEXT,
    card_token TEXT,
    card_last4 TEXT,
    card_brand TEXT,
    card_exp_month INTEGER,
    card_exp_year INTEGER,
    issue_attempts INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    reconciled_at INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    UNIQUE (agent_name, idempotency_key)
  )`,
  `CREATE INDEX IF NOT EXISTS orders_agent_created ON orders (agent_name, created_at)`,
  `CREATE INDEX IF NOT EXISTS orders_phase ON orders (phase)`,
  `CREATE TABLE IF NOT EXISTS decisions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_name TEXT NOT NULL,
    order_id TEXT,
    amount_cents INTEGER,
    decision TEXT NOT NULL,
    rule TEXT NOT NULL,
    reason TEXT NOT NULL,
    records_json TEXT,
    block_number TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS decisions_agent ON decisions (agent_name, id)`,
  `CREATE TABLE IF NOT EXISTS used_signatures (
    signature TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS leases (
    name TEXT PRIMARY KEY,
    holder TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS test_cards (
    token TEXT PRIMARY KEY,
    idempotency_key TEXT NOT NULL UNIQUE,
    pan TEXT NOT NULL UNIQUE,
    cvv TEXT NOT NULL,
    exp_month INTEGER NOT NULL,
    exp_year INTEGER NOT NULL,
    limit_cents INTEGER NOT NULL,
    memo TEXT,
    state TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS shop_receipts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    approved INTEGER NOT NULL,
    reason TEXT NOT NULL,
    card_last4 TEXT,
    buyer TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    username_lower TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS login_failures (
    email TEXT NOT NULL,
    at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS login_failures_email ON login_failures (email, at)`,
];

export function openDb(url: string, authToken?: string): Db {
  if (url.startsWith('file:') && !url.includes(':memory:')) {
    const file = url.slice('file:'.length);
    mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  }
  return createClient({ url, authToken });
}

export async function ensureSchema(db: Db): Promise<void> {
  await db.batch(SCHEMA.map((sql) => ({ sql, args: [] }) as InStatement), 'write');
}

/** Takes a named lease if it is free or expired. Returns the holder token, or null if taken. */
export async function tryLease(db: Db, name: string, ttlMs: number): Promise<string | null> {
  const holder = crypto.randomUUID();
  const now = Date.now();
  const r = await db.execute({
    sql: `INSERT INTO leases (name, holder, expires_at) VALUES (?, ?, ?)
          ON CONFLICT(name) DO UPDATE SET holder = excluded.holder, expires_at = excluded.expires_at
          WHERE leases.expires_at < ?`,
    args: [name, holder, now + ttlMs, now],
  });
  return r.rowsAffected > 0 ? holder : null;
}

export async function releaseLease(db: Db, name: string, holder: string): Promise<void> {
  await db.execute({ sql: 'DELETE FROM leases WHERE name = ? AND holder = ?', args: [name, holder] });
}

/** Runs fn while holding a lease, waiting up to waitMs for it. Returns null if the lease never came free. */
export async function withLease<T>(
  db: Db,
  name: string,
  fn: () => Promise<T>,
  opts: { ttlMs?: number; waitMs?: number } = {},
): Promise<T | null> {
  const ttlMs = opts.ttlMs ?? 30_000;
  const deadline = Date.now() + (opts.waitMs ?? 0);
  let holder = await tryLease(db, name, ttlMs);
  while (!holder && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 250));
    holder = await tryLease(db, name, ttlMs);
  }
  if (!holder) return null;
  try {
    return await fn();
  } finally {
    await releaseLease(db, name, holder);
  }
}
