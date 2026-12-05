// Check 1 (ENS): can we read ENSv2 on Sepolia, and write + read back a text record?
//   tsx gates/ens.ts                      read-only check
//   tsx gates/ens.ts --name alice.eth     also writes axion.gate on a name OWNER_PRIVATE_KEY controls
import { ViemEnsReader } from '@axion402/backend';
import { createPublicClient, http } from 'viem';
import { sepolia } from 'viem/chains';
import { arg, need, needKey } from '../scripts/lib/env';
import { ensClients, explainEnsError, resolverOf, setText } from '../scripts/lib/ens';

async function main() {
  const rpc = need('SEPOLIA_RPC_URL');
  const pub = createPublicClient({ chain: sepolia, transport: http(rpc) });
  // ENS's published readiness check for ENSv2 reads through the Universal Resolver.
  const probe = await pub.getEnsAddress({ name: 'ur.integration-tests.eth' });
  console.log(`read: ur.integration-tests.eth -> ${probe} ${probe?.toLowerCase().startsWith('0x2222') ? 'OK' : 'UNEXPECTED'}`);

  const name = arg('--name');
  if (!name) return;
  const c = ensClients(rpc, needKey('OWNER_PRIVATE_KEY'));
  console.log(`resolver for ${name}: ${await resolverOf(c, name)}`);
  const value = `gate ${new Date().toISOString()}`;
  console.log(`write axion.gate: ${await setText(c, name, 'axion.gate', value)}`);
  const back = await pub.getEnsText({ name, key: 'axion.gate' });
  console.log(`read back: ${back} ${back === value ? 'OK' : 'MISMATCH'}`);
  const snap = await new ViemEnsReader(rpc).readAgent(name);
  console.log(`server reader sees block ${snap.blockNumber}, address ${snap.address}`);
}

main().catch((e) => {
  console.error(explainEnsError(e));
  process.exitCode = 1;
});
