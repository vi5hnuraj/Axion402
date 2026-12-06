// Writes Axion402 records to ENS on Sepolia with the owner's key (OWNER_PRIVATE_KEY in .env.local),
// then reads them back the way the server does.
//
//   tsx scripts/ens-setup.ts agent shopper.alice.eth --address 0x… --card-cap 20 --daily-cap 50 [--approve-above 30 --approver 0x…]
//   tsx scripts/ens-setup.ts status shopper.alice.eth paused|active
//   tsx scripts/ens-setup.ts merchants shopper.alice.eth "shop.example, supplies.example"
//   tsx scripts/ens-setup.ts service axion402.eth --api https://… --escrow 0x…
//   tsx scripts/ens-setup.ts show shopper.alice.eth
import { RECORD_KEYS, SERVICE_RECORD_KEYS, parseMerchantHosts } from '@axion402/core';
import { ViemEnsReader } from '@axion402/backend';
import { getAddress, isAddress } from 'viem';
import { arg, need, needKey } from './lib/env';
import { ensClients, explainEnsError, setEthAddress, setText } from './lib/ens';

async function show(name: string) {
  const snap = await new ViemEnsReader(need('SEPOLIA_RPC_URL')).readAgent(name);
  console.log(JSON.stringify({ ...snap, blockNumber: snap.blockNumber?.toString() }, null, 2));
}

async function main() {
  const [cmd, name, value] = process.argv.slice(2);
  if (!cmd || !name) throw new Error('Usage: ens-setup.ts agent|status|merchants|service|show <name> …');
  if (cmd === 'show') return show(name);

  const c = ensClients(need('SEPOLIA_RPC_URL'), needKey('OWNER_PRIVATE_KEY'));
  const write = async (key: string, v: string) => console.log(`${key} = ${v}  ${await setText(c, name, key, v)}`);

  if (cmd === 'agent') {
    const address = arg('--address');
    if (!address || !isAddress(address)) throw new Error('--address 0x… (the agent wallet from `axion init`) is required');
    console.log(`addr = ${address}  ${await setEthAddress(c, name, getAddress(address))}`);
    await write(RECORD_KEYS.status, 'active');
    await write(RECORD_KEYS.cardCap, arg('--card-cap') ?? '20');
    await write(RECORD_KEYS.dailyCap, arg('--daily-cap') ?? '50');
    if (arg('--approve-above')) await write(RECORD_KEYS.approveAbove, arg('--approve-above')!);
    if (arg('--approver')) await write(RECORD_KEYS.approver, getAddress(arg('--approver')!));
    return show(name);
  }
  if (cmd === 'status') {
    if (value !== 'active' && value !== 'paused') throw new Error('status must be active or paused');
    await write(RECORD_KEYS.status, value);
    return show(name);
  }
  if (cmd === 'merchants') {
    if (value === undefined) throw new Error('Pass a comma-separated list of hosts or an empty string to clear the record');
    const hosts = value.trim() ? parseMerchantHosts(value) : [];
    if (!hosts) throw new Error('Use checkout hosts such as shop.example, without URLs, paths, or wildcards');
    await write(RECORD_KEYS.merchants, hosts.join(', '));
    return show(name);
  }
  if (cmd === 'service') {
    await write(SERVICE_RECORD_KEYS.api, arg('--api') ?? need('PUBLIC_BASE_URL'));
    await write(SERVICE_RECORD_KEYS.escrow, getAddress(arg('--escrow') ?? need('ESCROW_ADDRESS')));
    return;
  }
  throw new Error(`Unknown command ${cmd}`);
}

main().catch((e) => {
  console.error(explainEnsError(e));
  process.exitCode = 1;
});
