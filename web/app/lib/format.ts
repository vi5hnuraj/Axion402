import { SEPOLIA_CHAIN_ID } from '@axion402/core';

/** ENS on Sepolia, where agent names and their rules live. */
export const ENS_APP_URL = 'https://sepolia.app.ens.domains';
export const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io';
export const REPO_URL = 'https://github.com/vi5hnuraj/Axion402';

/** Block explorer for the escrow's chain, or null for a local chain. */
export function explorerFor(chainId: number | null): string | null {
  return chainId === SEPOLIA_CHAIN_ID ? SEPOLIA_EXPLORER : null;
}

export function shortHex(value: string, head = 6, tail = 4): string {
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return new Date(ms).toLocaleDateString();
}

/** A readable name for the card issuer adapter the server runs. */
export function issuerLabel(name: string | null): string {
  if (name === 'lithic-sandbox') return 'the archived sandbox card issuer';
  if (name === 'test') return 'the built-in simulated issuer';
  return name ?? 'the card issuer';
}

/** The issuer's name on its own, for labels and lists. */
export function issuerName(name: string | null): string {
  if (name === 'lithic-sandbox') return 'Archived sandbox card issuer';
  if (name === 'test') return 'Simulated issuer';
  return name ?? 'Card issuer';
}

/** True for strings shaped like an ENS name, such as "shopper.alice.eth". */
export function looksLikeEnsName(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[^\s/:@]+\.[a-z0-9-]+$/i.test(value);
}

/** Where to go after signing in: only a path on this site, never another host. */
export function safeNext(value: string | null | undefined, fallback = '/dashboard'): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/' + String.fromCharCode(92))) return fallback;
  return value.length > 300 ? fallback : value;
}
