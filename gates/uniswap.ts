// Check 3 (Uniswap): quote ETH -> exactly 12 USDC on Sepolia through the Trading API, and
// optionally send that swap from the agent wallet.
//   tsx gates/uniswap.ts                       quote only (swapper = AGENT_ADDRESS or the operator)
//   tsx gates/uniswap.ts --send                also swap, signed by AGENT_PRIVATE_KEY
import { SEPOLIA_USDC } from '@axion402/core';
import { UniswapClient } from '@axion402/backend';
import { UNISWAP_ROUTERS } from '@axion402/sdk';
import { createPublicClient, createWalletClient, erc20Abi, formatEther, http, isAddressEqual, type Address } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { sepolia } from 'viem/chains';
import { arg, has, need, needKey } from '../scripts/lib/env';

async function main() {
  const rpc = need('SEPOLIA_RPC_URL');
  const units = BigInt(Math.round(Number(arg('--usdc') ?? '12') * 1e6));
  const agent = has('--send') ? privateKeyToAccount(needKey('AGENT_PRIVATE_KEY')) : null;
  const swapper = (agent?.address ?? process.env.AGENT_ADDRESS ?? privateKeyToAccount(needKey('OPERATOR_PRIVATE_KEY')).address) as Address;
  const uni = new UniswapClient({ apiKey: need('UNISWAP_API_KEY'), baseUrl: process.env.UNISWAP_API_URL ?? 'https://trade-api.gateway.uniswap.org/v1', chainId: sepolia.id, usdc: SEPOLIA_USDC });

  const view = await uni.prepareSwap(swapper, units);
  const known = UNISWAP_ROUTERS[sepolia.id]!.some((r) => isAddressEqual(r, view.tx.to));
  console.log(`quote: ${formatEther(BigInt(view.quote.amount_in_wei))} ETH -> ${Number(view.quote.amount_out_units) / 1e6} USDC (${view.quote.route})`);
  console.log(`tx to ${view.tx.to} ${known ? '(known router)' : '(NOT in the SDK allowlist: add it after checking)'}, value ${formatEther(BigInt(view.tx.value))} ETH`);
  if (!agent) return;

  const transport = http(rpc);
  const pub = createPublicClient({ chain: sepolia, transport, cacheTime: 0 });
  const wallet = createWalletClient({ chain: sepolia, transport, account: agent });
  const before = await pub.readContract({ address: SEPOLIA_USDC, abi: erc20Abi, functionName: 'balanceOf', args: [agent.address] });
  const hash = await wallet.sendTransaction({ to: view.tx.to, data: view.tx.data, value: BigInt(view.tx.value) });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  const after = await pub.readContract({ address: SEPOLIA_USDC, abi: erc20Abi, functionName: 'balanceOf', args: [agent.address] });
  console.log(`swap ${receipt.status}: https://sepolia.etherscan.io/tx/${hash}`);
  console.log(`USDC received: ${Number(after - before) / 1e6}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
