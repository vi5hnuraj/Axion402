import { dnsEncode, ENSV2_SET_TEXT_ABI, ensTextWriteData, selectEnsWriteData } from '@axion402/backend';
import { createPublicClient, createWalletClient, encodeFunctionData, http, namehash, parseAbi, type Address, type Hex, type PublicClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { normalize } from 'viem/ens';

// Legacy resolver setter signatures used before the current Sepolia deployment.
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

const SET_ADDR_NODE_ABI = parseAbi(['function setAddr(bytes32 node, uint256 coinType, bytes addressBytes)']);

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
  return write(c, resolver, await ensTextWriteData(c.pub, c.account.address, resolver, name, key, value));
}

export async function setEthAddress(c: Clients, name: string, addr: Address): Promise<Hex> {
  const resolver = await resolverOf(c, name);
  const current = encodeFunctionData({ abi: SET_ADDR_NODE_ABI, functionName: 'setAddr', args: [namehash(normalize(name)), 60n, addr] });
  const legacy = encodeFunctionData({ abi: ENSV2_RESOLVER_ABI, functionName: 'setAddress', args: [dnsEncode(name), 60n, addr] });
  return write(c, resolver, await selectEnsWriteData(c.pub, c.account.address, resolver, current, legacy));
}

async function write(c: Clients, to: Address, data: Hex): Promise<Hex> {
  const hash = await c.wallet.sendTransaction({ to, data });
  const receipt = await c.pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error(`ENS write reverted: ${hash}`);
  return hash;
}

/** Explains the ENSv2 permission error in plain words. */
export function explainEnsError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/EACUnauthorizedAccountRoles/i.test(m)) return 'This key does not hold the role to write that record on the resolver.';
  return m.split('\n')[0]!;
}
