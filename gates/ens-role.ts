// Check 2 (ENS freeze role): grant the service a role limited to the axion.hold record, then
// write that record with the service's key and confirm it cannot write any other record.
//
//   tsx gates/ens-role.ts --name shopper.alice.eth
//
// Uses OWNER_PRIVATE_KEY to grant and OPERATOR_PRIVATE_KEY as the service. The grant call follows
// the ENSv2 resolver's grantSetterRoles(setterCalldata, account); if the deployed resolver
// rejects it, drop the freeze role (HOLD_ENABLED stays off) and keep everything else.
import { RECORD_KEYS } from '@axion402/core';
import { dnsEncode } from '@axion402/backend';
import { encodeFunctionData } from 'viem';
import { arg, need, needKey } from '../scripts/lib/env';
import { ENSV2_RESOLVER_ABI, ensClients, explainEnsError, resolverOf, setText } from '../scripts/lib/ens';

const GRANT_ABI = [
  {
    type: 'function',
    name: 'grantSetterRoles',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'setterCalldata', type: 'bytes' },
      { name: 'account', type: 'address' },
    ],
    outputs: [],
  },
] as const;

async function main() {
  const name = arg('--name');
  if (!name) throw new Error('--name <agent.eth> is required');
  const rpc = need('SEPOLIA_RPC_URL');
  const owner = ensClients(rpc, needKey('OWNER_PRIVATE_KEY'));
  const service = ensClients(rpc, needKey('OPERATOR_PRIVATE_KEY'));
  const resolver = await resolverOf(owner, name);

  const setterCalldata = encodeFunctionData({ abi: ENSV2_RESOLVER_ABI, functionName: 'setText', args: [dnsEncode(name), RECORD_KEYS.hold, ''] });
  const { request } = await owner.pub.simulateContract({
    address: resolver,
    abi: GRANT_ABI,
    functionName: 'grantSetterRoles',
    args: [setterCalldata, service.account.address],
    account: owner.account,
  });
  const grant = await owner.wallet.writeContract(request);
  await owner.pub.waitForTransactionReceipt({ hash: grant });
  console.log(`granted axion.hold to ${service.account.address}: ${grant}`);

  console.log(`service writes axion.hold: ${await setText(service, name, RECORD_KEYS.hold, 'gate test')}`);
  const other = await setText(service, name, RECORD_KEYS.cardCap, '9999').then(
    () => 'WROTE (role is too broad!)',
    (e) => `refused as expected (${explainEnsError(e)})`,
  );
  console.log(`service writes axion.card-cap: ${other}`);
  console.log(`owner clears axion.hold: ${await setText(owner, name, RECORD_KEYS.hold, '')}`);
}

main().catch((e) => {
  console.error(explainEnsError(e));
  process.exitCode = 1;
});
