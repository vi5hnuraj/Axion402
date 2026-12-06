// Check 2 (ENS freeze role): grant the service a role limited to the axion.hold record, then
// write that record with the service's key and confirm it cannot write any other record.
//
//   tsx gates/ens-role.ts --name shopper.alice.eth
//
// Uses OWNER_PRIVATE_KEY to grant and OPERATOR_PRIVATE_KEY as the service.
import { RECORD_KEYS } from '@axion402/core';
import { dnsEncode, ensTextWriteData, selectEnsWriteData } from '@axion402/backend';
import { encodeFunctionData, parseAbi } from 'viem';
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
const AUTHORIZE_ABI = parseAbi(['function authorizeTextRoles(bytes toName, string key, address account, bool grant) returns (bool)']);

async function main() {
  const name = arg('--name');
  if (!name) throw new Error('--name <agent.eth> is required');
  const rpc = need('SEPOLIA_RPC_URL');
  const owner = ensClients(rpc, needKey('OWNER_PRIVATE_KEY'));
  const service = ensClients(rpc, needKey('OPERATOR_PRIVATE_KEY'));
  const resolver = await resolverOf(owner, name);

  const setterCalldata = encodeFunctionData({ abi: ENSV2_RESOLVER_ABI, functionName: 'setText', args: [dnsEncode(name), RECORD_KEYS.hold, ''] });
  const current = encodeFunctionData({ abi: AUTHORIZE_ABI, functionName: 'authorizeTextRoles', args: [dnsEncode(name), RECORD_KEYS.hold, service.account.address, true] });
  const legacy = encodeFunctionData({ abi: GRANT_ABI, functionName: 'grantSetterRoles', args: [setterCalldata, service.account.address] });
  const data = await selectEnsWriteData(owner.pub, owner.account.address, resolver, current, legacy);
  const grant = await owner.wallet.sendTransaction({ to: resolver, data });
  const receipt = await owner.pub.waitForTransactionReceipt({ hash: grant });
  if (receipt.status !== 'success') throw new Error(`ENS role grant reverted: ${grant}`);
  console.log(`granted axion.hold to ${service.account.address}: ${grant}`);

  const originalHold = await owner.pub.getEnsText({ name, key: RECORD_KEYS.hold });
  try {
    console.log(`service writes axion.hold: ${await setText(service, name, RECORD_KEYS.hold, 'gate test')}`);
    const canChangeCap = await ensTextWriteData(service.pub, service.account.address, resolver, name, RECORD_KEYS.cardCap, '9999')
      .then(() => true, (error) => {
        if (!/revert|unauthori[sz]ed|execution error/i.test(error instanceof Error ? error.message : String(error))) throw error;
        return false;
      });
    if (canChangeCap) throw new Error('The service can change the cap in simulation. The granted role is too broad.');
    console.log('service writes axion.card-cap: refused in simulation');
  } finally {
    console.log(`owner restores axion.hold: ${await setText(owner, name, RECORD_KEYS.hold, originalHold ?? '')}`);
  }
}

main().catch((e) => {
  console.error(explainEnsError(e));
  process.exitCode = 1;
});
