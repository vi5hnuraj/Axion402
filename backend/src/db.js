// Database schema and migration helpers for Axion402 orders.
// Uses better-sqlite3 with WAL mode for concurrent access.
import Database from 'better-sqlite3';

export const db = new Database(process.env.DB_PATH || ':memory:', { verbose: console.log });

db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

export const resetDb = () => {
  db.exec(`
    DROP TABLE IF EXISTS orders;
    CREATE TABLE orders (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'awaiting_payment',
      phase TEXT NOT NULL DEFAULT 'awaiting_payment',
      amount_usdc TEXT NOT NULL,
      amount_eth TEXT,
      payment_asset TEXT NOT NULL DEFAULT 'usdc',
      treasury TEXT NOT NULL,
      vcc_job_id TEXT,
      callback_nonce TEXT,
      supplier_invoice_amount TEXT,
      settlement_usd_rate TEXT,
      supplier_txid TEXT,
      refund_txid TEXT,
      error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT
    );
  `);
};
resetDb();
