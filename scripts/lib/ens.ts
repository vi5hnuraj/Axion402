import { dnsEncode, ENSV2_SET_TEXT_ABI } from '@axion402/backend';
import { createPublicClient, createWalletClient, http, type Address, type Hex, type PublicClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { normalize } from 'viem/ens';

// ENSv2 resolver writes on Sepolia: setText / setAddress take the DNS-encoded name, so one
// resolver can hold records for alice.eth and shopper.alice.eth without minting a subname.

export const ENSV2_RESOLVER_ABI = [
  ...ENSV2_SET_TEXT_ABI,
  {
    type: 'function',
    name: 'setAddress',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'name', type: 'bytes' },
      { name: 'coinType', type: 'uint256' },
      { name: 'addressBytes', type: 'bytes' },
    ],
    outputs: [],
  },
] as const;

export function ensClients(rpcUrl: string, key: Hex) {
  const transport = http(rpcUrl, { timeout: 30_000, retryCount: 2 });
  const account = privateKeyToAccount(key);
  return {
    account,
    pub: createPublicClient({ chain: sepolia, transport, cacheTime: 0 }) as PublicClient,
    wallet: createWalletClient({ chain: sepolia, transport, account }),
  };
}

type Clients = ReturnType<typeof ensClients>;

/** The resolver for a name, looked up now (never cached). */
export async function resolverOf(c: Clients, name: string): Promise<Address> {
  return c.pub.getEnsResolver({ name: normalize(name) });
}

export async function setText(c: Clients, name: string, key: string, value: string): Promise<Hex> {
  const resolver = await resolverOf(c, name);
  const { request } = await c.pub.simulateContract({
    address: resolver,
    abi: ENSV2_RESOLVER_ABI,
    functionName: 'setText',
    args: [dnsEncode(name), key, value],
    account: c.account,
  });
  const hash = await c.wallet.writeContract(request);
  await c.pub.waitForTransactionReceipt({ hash });
  return hash;
}

export async function setEthAddress(c: Clients, name: string, addr: Address): Promise<Hex> {
  const resolver = await resolverOf(c, name);
  const { request } = await c.pub.simulateContract({
    address: resolver,
    abi: ENSV2_RESOLVER_ABI,
    functionName: 'setAddress',
    args: [dnsEncode(name), 60n, addr],
    account: c.account,
  });
  const hash = await c.wallet.writeContract(request);
  await c.pub.waitForTransactionReceipt({ hash });
  return hash;
}

/** Explains the ENSv2 permission error in plain words. */
export function explainEnsError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/EACUnauthorizedAccountRoles/i.test(m)) return 'This key does not hold the role to write that record on the resolver.';
  return m.split('\n')[0]!;
}
