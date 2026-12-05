import { existsSync } from 'node:fs';
import type { Hex } from 'viem';

// Scripts read keys from the repo-root .env.local, which is git-ignored. Never pass keys on the command line.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

export function need(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Set ${name} in .env.local`);
  return v;
}

export function needKey(name: string): Hex {
  const v = need(name);
  if (!/^0x[0-9a-fA-F]{64}$/.test(v)) throw new Error(`${name} must be a 0x-prefixed 32-byte hex key`);
  return v as Hex;
}

export function arg(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

export const has = (flag: string) => process.argv.includes(flag);
