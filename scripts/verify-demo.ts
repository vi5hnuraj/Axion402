import { strict as assert } from 'node:assert';
import { dnsEncode, ENSV2_SET_TEXT_ABI } from '@axion402/backend';
import { escrowAbi, RECORD_KEYS } from '@axion402/core';
import { createPublicClient, decodeFunctionData, fallback, http, isHex, namehash, parseAbi, parseEventLogs } from 'viem';
import { sepolia } from 'viem/chains';
import lithicProof from '../demo/lithic-proof.json';
import rehearsalProof from '../demo/rehearsal-proof.json';

const originalDemo = {
  agent: 'shopper.axion402.eth',
  payer: '0x3063786d74cC5f851Fb05faFA2418aAC08820818',
  escrow: '0xeea9b25BCa81Bc1ac4a7e2Fa7e605c4A22826E14',
  amount: 500_000n,
  checkoutPayment: '0xe162a2cc10a14ce035fd0e6a3339e7ca6dbb623f11e0925c39c7ee453d229198',
  settlement: '0x3bbc1e40950319a8bda8d12bfcfbd40b4b9439b27f7d82bc0307e77eafe63701',
  capChange: '0x372ef67c3e2494eeafce9779a1f5752a9d665a2fbbad175ca9da127005093f19',
  refundPayment: '0xdf28de3a6e8a0e552dc21aeb2e67e705ed09dc0ac79f3c1f62c3d37bcc9117cb',
  refund: '0x24afb50c05e1239af886398688282fa9824e2024f0107ab232df5aa757371e3e',
  capRestored: '0x356ccbaa938b7f0fa07d6764cd26f4c538db6471b87eeee3dc8fad0499f9171c',
} as const;
const useLithicProof = process.argv.includes('--lithic');
const useRehearsalProof = process.argv.includes('--rehearsal');
assert.ok(!(useLithicProof && useRehearsalProof), 'Choose either --lithic or --rehearsal');
const rehearsal = useRehearsalProof ? rehearsalProof : null;
const proof = rehearsal ?? (useLithicProof ? lithicProof : null);
const demo = { ...originalDemo, ...proof };

const rpc = createPublicClient({
  chain: sepolia,
  transport: process.env.SEPOLIA_RPC_URL
    ? http(process.env.SEPOLIA_RPC_URL, { timeout: 12_000 })
    : fallback([http('https://ethereum-sepolia-rpc.publicnode.com', { timeout: 12_000 }), http(undefined, { timeout: 12_000 })]),
});
const textAbi = [...parseAbi(['function setText(bytes32 node, string key, string value)']), ...ENSV2_SET_TEXT_ABI] as const;
const erc20 = parseAbi(['event Transfer(address indexed from, address indexed to, uint256 value)']);

async function main() {
  const [checkoutPayment, settlement, capChange, refundPayment, refund, capRestored] = await Promise.all(
    [demo.checkoutPayment, demo.settlement, demo.capChange, demo.refundPayment, demo.refund, demo.capRestored].map(async (hash) => {
      assert.ok(isHex(hash) && hash.length === 66, `Invalid transaction hash: ${hash}`);
      const receipt = await rpc.getTransactionReceipt({ hash });
      assert.equal(receipt.status, 'success', `${hash} did not succeed`);
      return receipt;
    }),
  );
  for (const receipt of [checkoutPayment, settlement, refundPayment, refund]) {
    assert.equal(receipt.to?.toLowerCase(), demo.escrow.toLowerCase(), 'Unexpected escrow');
  }
  const escrowLogs = (receipt: typeof settlement) => receipt.logs.filter(({ address }) => address.toLowerCase() === demo.escrow.toLowerCase());
  const [checkout] = parseEventLogs({ abi: escrowAbi, eventName: 'Paid', logs: escrowLogs(checkoutPayment) });
  const [settled] = parseEventLogs({ abi: escrowAbi, eventName: 'Settled', logs: escrowLogs(settlement) });
  const [blocked] = parseEventLogs({ abi: escrowAbi, eventName: 'Paid', logs: escrowLogs(refundPayment) });
  const [refunded] = parseEventLogs({ abi: escrowAbi, eventName: 'Refunded', logs: escrowLogs(refund) });
  assert.ok(checkout && settled && blocked && refunded, 'Expected all four escrow events');
  assert.equal(checkout.args.payer, demo.payer);
  assert.equal(blocked.args.payer, demo.payer);
  assert.equal(settled.args.orderId, checkout.args.orderId);
  assert.equal(refunded.args.orderId, blocked.args.orderId);
  assert.notEqual(checkout.args.orderId, blocked.args.orderId);
  if (proof) {
    assert.equal(checkout.args.orderId, proof.checkoutOrder);
    assert.equal(blocked.args.orderId, proof.refundOrder);
  }
  for (const { args } of [checkout, settled, blocked, refunded]) assert.equal(args.amount, demo.amount);
  assert.equal(refunded.args.payer, blocked.args.payer);
  assert.equal(refunded.args.byPayer, false, 'Expected the service to initiate the refund');

  const [lowered, restored, resolver, token] = await Promise.all([
    rpc.getTransaction({ hash: capChange.transactionHash }),
    rpc.getTransaction({ hash: capRestored.transactionHash }),
    rpc.getEnsResolver({ name: demo.agent, blockNumber: capChange.blockNumber }),
    rpc.readContract({ address: demo.escrow, abi: escrowAbi, functionName: 'usdc' }),
  ]);
  assert.equal(lowered.from, restored.from, 'Expected the same owner to update and restore the cap');
  for (const [tx, expected] of [[lowered, '0.01'], [restored, '2.00']] as const) {
    assert.equal(tx.to?.toLowerCase(), resolver.toLowerCase());
    const { args: [node, key, value] } = decodeFunctionData({ abi: textAbi, data: tx.input });
    assert.ok(node === namehash(demo.agent) || node === dnsEncode(demo.agent), 'Unexpected ENS name in cap write');
    assert.equal(key, RECORD_KEYS.cardCap);
    assert.equal(value, expected);
  }
  assert.ok(checkoutPayment.blockNumber <= settlement.blockNumber && settlement.blockNumber < capChange.blockNumber);
  assert.ok(capChange.blockNumber < refundPayment.blockNumber && refundPayment.blockNumber <= refund.blockNumber);
  assert.ok(refund.blockNumber < capRestored.blockNumber);

  const transfers = parseEventLogs({ abi: erc20, eventName: 'Transfer', logs: refund.logs.filter(({ address }) => address.toLowerCase() === token.toLowerCase()) });
  assert.ok(transfers.some(({ args }) => args.from.toLowerCase() === demo.escrow.toLowerCase() &&
    args.to === demo.payer && args.value === demo.amount), 'Expected a full test USDC transfer back to the payer');

  if (rehearsal) {
    const decisionBlock = BigInt(rehearsal.decisionBlock);
    assert.ok(refundPayment.blockNumber <= decisionBlock && decisionBlock <= refund.blockNumber);
    assert.equal(await rpc.getEnsText({ name: rehearsal.agent, key: RECORD_KEYS.cardCap, blockNumber: decisionBlock }), '0.01');
    await Promise.all(([
      [rehearsal.checkoutFunding, checkoutPayment.blockNumber],
      [rehearsal.refundFunding, capChange.blockNumber],
    ] as const).map(async ([hash, before]) => {
      assert.ok(isHex(hash) && hash.length === 66, `Invalid swap hash: ${hash}`);
      const swap = await rpc.getTransactionReceipt({ hash });
      assert.equal(swap.status, 'success', `Uniswap swap ${hash} did not succeed`);
      assert.equal(swap.from.toLowerCase(), demo.payer.toLowerCase(), 'Unexpected swap payer');
      assert.equal(swap.to?.toLowerCase(), rehearsal.router.toLowerCase(), 'Unexpected Uniswap router');
      assert.ok(swap.blockNumber <= before, 'Swap happened after the recorded order step');
      const funding = parseEventLogs({
        abi: erc20,
        eventName: 'Transfer',
        logs: swap.logs.filter(({ address }) => address.toLowerCase() === token.toLowerCase()),
      });
      assert.ok(funding.some(({ args }) => args.to === demo.payer && args.value === demo.amount),
        `Expected exactly 0.50 test USDC from swap ${hash}`);
    }));
    console.log('PASS  Both Uniswap swaps delivered exactly 0.50 test USDC before their respective order steps');
  }

  console.log(`PASS  $0.50 escrow settlement for checkout order ${checkout.args.orderId}`);
  console.log(`PASS  ENS cap changed to $0.01 before the second payment and restored to $2.00`);
  console.log(`PASS  0.50 test USDC returned to the payer for order ${refunded.args.orderId}`);
  console.log('The demo shop records its simulated card authorization separately from the escrow settlement.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message.split('\n')[0] : String(error));
  process.exitCode = 1;
});
