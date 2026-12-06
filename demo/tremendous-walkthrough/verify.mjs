import assert from 'node:assert/strict';
import { createPublicClient, decodeFunctionData, http, namehash, parseAbi, parseEventLogs, parseUnits, toHex } from 'viem';
import { sepolia } from 'viem/chains';
import './proof.js';

const { base, agent, payer, escrow, paid, refund } = globalThis.demoProof;
const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(process.env.SEPOLIA_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com', { timeout: 15_000, retryCount: 3 }),
});
const events = parseAbi([
  'event Paid(bytes32 indexed orderId, address indexed payer, uint256 amount)',
  'event Settled(bytes32 indexed orderId, uint256 amount)',
  'event Refunded(bytes32 indexed orderId, address indexed payer, uint256 amount, bool byPayer)',
]);
const setters = parseAbi([
  'function setText(bytes32 node, string key, string value)',
  'function setText(bytes name, string key, string value)',
]);
const dnsName = toHex(Buffer.concat([...agent.split('.').map((part) => Buffer.from([part.length, ...Buffer.from(part)])), Buffer.from([0])]));

async function receipt(hash) {
  const found = await publicClient.getTransactionReceipt({ hash });
  assert.equal(found.status, 'success', hash);
  return found;
}

async function escrowEvent(hash, eventName, order) {
  const found = await receipt(hash);
  const logs = found.logs.filter((log) => log.address.toLowerCase() === escrow.toLowerCase());
  const event = parseEventLogs({ abi: events, eventName, logs }).find(({ args }) => args.orderId === order.order);
  assert.ok(event, `${eventName} event for ${order.order}`);
  assert.equal(event.args.amount, parseUnits(order.amountUsd, 6));
  if ('payer' in event.args) assert.equal(event.args.payer.toLowerCase(), payer.toLowerCase());
  return found.blockNumber;
}

async function capWrite(hash, cap) {
  const [found, transaction] = await Promise.all([receipt(hash), publicClient.getTransaction({ hash })]);
  const { args } = decodeFunctionData({ abi: setters, data: transaction.input });
  assert.ok(args[0] === namehash(agent) || args[0] === dnsName);
  assert.equal(args[1], 'axion.card-cap');
  assert.equal(args[2], cap);
  return found.blockNumber;
}

const response = await fetch(`${base}/v1/agents/${encodeURIComponent(agent)}`, { signal: AbortSignal.timeout(30_000) });
assert.equal(response.status, 200);
const { orders } = await response.json();
for (const purchase of paid) {
  const payment = await escrowEvent(purchase.payment, 'Paid', purchase);
  const settlement = await escrowEvent(purchase.settlement, 'Settled', purchase);
  assert.ok(payment <= settlement);
  const order = orders.find((candidate) => candidate.order_id === purchase.order);
  assert.equal(order?.phase, 'ready');
  assert.equal(order.voucher?.provider, 'tremendous-sandbox');
  assert.equal(order.voucher?.reward_id, purchase.reward);
  assert.equal(order.voucher.link, null);
  assert.equal(order.voucher.code, null);
  console.log(`PASS  ${purchase.amountUsd} USDC payment and settlement; Tremendous reward exists and credentials stay private`);
}

const changeBlock = await capWrite(refund.capChange, refund.reducedCap);
const refundPaymentBlock = await escrowEvent(refund.payment, 'Paid', refund);
const refundedBlock = await escrowEvent(refund.refund, 'Refunded', refund);
const restoredBlock = await capWrite(refund.capRestored, refund.originalCap);
assert.ok(changeBlock <= refundPaymentBlock && refundPaymentBlock <= refundedBlock && refundedBlock <= restoredBlock);
assert.ok(changeBlock <= BigInt(refund.decisionBlock) && BigInt(refund.decisionBlock) <= refundedBlock);
const refundedOrder = orders.find((order) => order.order_id === refund.order);
assert.equal(refundedOrder?.phase, 'refunded');
assert.equal(refundedOrder.error, 'card_cap_before_issue');
assert.equal(refundedOrder.tx.settle, null);
assert.equal(refundedOrder.voucher, null);
console.log('PASS  ENS cap 2.00 → 0.01, full 1.00 USDC refund to the original wallet before issuance, cap restored to 2.00');
