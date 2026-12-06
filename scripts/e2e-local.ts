// Local end-to-end run: the real escrow contract on a Hardhat node, the real server code, and the
// real SDK purchase flow. Only ENS is held in memory, since ENS lives on Sepolia.
//
//   npm run build -w evm && npm run e2e:local
//   npm run e2e:local -- --tremendous   # use the real reward sandbox API with the local escrow
//
// Reuses a node already listening on 127.0.0.1:8545, or starts one.
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { agentSetupMessage, AxionError, ESCROW_STATE, VIRTUAL_VISA_PRODUCT_ID, type OrderView, type PaymentInstructions } from '@axion402/core';
import {
  buildContext,
  claimAgent,
  createAgent,
  createRouter,
  createVoucherProvider,
  loadConfig,
  MockVoucherProvider,
  openDb,
  TestIssuer,
  ViemChain,
  withLease,
  type Issuer,
  type VoucherProvider,
} from '@axion402/backend';
import { FakeEns } from '@axion402/backend/testing';
import { AxionClient, Payer, PurchaseStore, purchase } from '@axion402/sdk';
import { createPublicClient, createWalletClient, erc20Abi, http, parseEther, type Abi, type Address, type Hex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { hardhat } from 'viem/chains';

const RPC = 'http://127.0.0.1:8545';
const SERVICE = 'axion402.local';
const AGENT = 'shopper.alice.eth';
const useTremendous = process.argv.includes('--tremendous') || process.env.E2E_VOUCHER === 'tremendous';
// Hardhat's well-known development accounts. Never use these anywhere else.
const DEV_KEYS = {
  deployer: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  operator: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
  treasury: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
} as const;

const results: Array<{ name: string; ok: boolean; detail: string }> = [];
function check(name: string, ok: boolean, detail = ''): void {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

async function rpcUp(): Promise<boolean> {
  try {
    const r = await fetch(RPC, { method: 'POST', body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId' }), headers: { 'content-type': 'application/json' } });
    return r.ok;
  } catch {
    return false;
  }
}

async function startNode(): Promise<ChildProcess | null> {
  if (await rpcUp()) return null;
  const child = spawn('npx', ['hardhat', 'node', '--port', '8545'], { cwd: 'evm', shell: true, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    if (await rpcUp()) return child;
    await new Promise((r) => setTimeout(r, 500));
  }
  child.kill();
  throw new Error('Hardhat node did not start');
}

function artifact(file: string): { abi: Abi; bytecode: Hex } {
  const path = join('evm', 'artifacts', 'contracts', file);
  if (!existsSync(path)) throw new Error(`Missing ${path}. Run: npm run build -w evm`);
  return JSON.parse(readFileSync(path, 'utf8'));
}

function stopNode(child: ChildProcess): void {
  // With shell: true, kill() would stop only the shell on Windows; stop the whole tree.
  if (process.platform === 'win32' && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill();
}

async function main() {
  const node = await startNode();
  try {
    await run();
  } finally {
    if (node) stopNode(node);
  }
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) process.exitCode = 1;
}

async function run() {
  const transport = http(RPC);
  const pub = createPublicClient({ chain: hardhat, transport });
  const deployer = createWalletClient({ chain: hardhat, transport, account: privateKeyToAccount(DEV_KEYS.deployer) });
  const operator = privateKeyToAccount(DEV_KEYS.operator);
  const treasury = privateKeyToAccount(DEV_KEYS.treasury).address;

  const deploy = async (file: string, args: unknown[]) => {
    const a = artifact(file);
    const hash = await deployer.deployContract({ abi: a.abi, bytecode: a.bytecode, args });
    return (await pub.waitForTransactionReceipt({ hash })).contractAddress as Address;
  };
  const usdc = await deploy('mocks/TestUSDC.sol/TestUSDC.json', []);
  const escrow = await deploy('AxionEscrow.sol/AxionEscrow.json', [usdc, operator.address, treasury]);
  console.log(`escrow ${escrow}, token ${usdc}\n`);

  const agent = privateKeyToAccount(generatePrivateKey());
  await pub.waitForTransactionReceipt({ hash: await deployer.sendTransaction({ to: agent.address, value: parseEther('1') }) });
  const mintAbi = [{ type: 'function', name: 'mint', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'amount', type: 'uint256' }], outputs: [] }] as const;
  await pub.waitForTransactionReceipt({ hash: await deployer.writeContract({ address: usdc, abi: mintAbi, functionName: 'mint', args: [agent.address, 100_000_000n] }) });
  const balanceOf = (who: Address) => pub.readContract({ address: usdc, abi: erc20Abi, functionName: 'balanceOf', args: [who] });

  // ---- Server: production code, with ENS in memory and a switch to break the issuer ----
  const db = openDb(':memory:');
  const ens = new FakeEns();
  ens.set('alice.eth', deployer.account.address, {});
  ens.set(AGENT, agent.address, { status: 'active', cardCap: '20', dailyCap: '100' });
  const real = new TestIssuer(db);
  let issuerDown = false;
  const issuer: Issuer = {
    name: real.name,
    testMode: true,
    createCard: (i) => (issuerDown ? Promise.reject(new Error('issuer down (forced)')) : real.createCard(i)),
    getCardDetails: (t) => real.getCardDetails(t),
    closeCard: (t) => real.closeCard(t),
    simulateCharge: (c) => real.simulateCharge(c),
  };
  if (useTremendous && existsSync('.env.local')) process.loadEnvFile('.env.local');
  const realVoucher = useTremendous
    ? createVoucherProvider(loadConfig({ ...process.env, ISSUER: 'test', VOUCHER_PROVIDER: 'tremendous' }))
    : new MockVoucherProvider();
  console.log(`Voucher provider: ${realVoucher.name}`);
  let voucherDown = false;
  const vouchers: VoucherProvider = {
    name: realVoucher.name,
    testMode: true,
    createReward: (i) => (voucherDown ? Promise.reject(new Error('voucher supplier down (forced)')) : realVoucher.createReward(i)),
  };
  const chain = new ViemChain({
    rpcUrl: RPC,
    chain: hardhat,
    escrow,
    usdc,
    operatorKey: DEV_KEYS.operator,
    confirmations: 0,
    withOperatorLock: (fn) => withLease(db, 'operator', fn, { ttlMs: 30_000, waitMs: 8_000 }),
  });
  const ctx = await buildContext(loadConfig({ SERVICE_ENS_NAME: SERVICE }), { db, ens, chain, issuer, vouchers });
  const handle = createRouter(async () => ctx);
  const viaRouter = (async (input: RequestInfo | URL, init?: RequestInit) => handle(new Request(input, init))) as typeof fetch;

  // ---- Agent: the SDK exactly as the CLI and MCP server use it ----
  const client = new AxionClient({ baseUrl: 'http://axion.local', service: SERVICE, agent: AGENT, account: agent, fetch: viaRouter });
  const payer = new Payer({ account: agent, chainId: hardhat.id, rpcUrl: RPC, escrow });
  const store = new PurchaseStore(mkdtempSync(join(tmpdir(), 'axion-e2e-')));
  const deps = { client, payer, store, pollMs: 250, timeoutMs: 60_000, log: (m: string) => console.log(`      · ${m}`) };

  // 1. Approved order, end to end.
  const start = Date.now();
  const { order } = await purchase({ amountUsd: '12.00', merchant: 'shop.local', sku: 'field-notebook' }, deps);
  check('approved order reaches ready', order.phase === 'ready', `${((Date.now() - start) / 1000).toFixed(1)}s`);
  check('treasury received exactly 12 USDC', (await balanceOf(treasury)) === 12_000_000n);
  check('escrow shows the order settled', (await payer.escrowState(order.order_id)).state === ESCROW_STATE.Settled);
  const card = await client.card(order.order_id);
  const charge = (cents: number) =>
    ctx.issuer.simulateCharge({ pan: card.pan, cvv: card.cvv, expMonth: card.exp_month, expYear: card.exp_year, amountCents: cents, descriptor: 'shop.local' });
  check('first charge for $12 approved', (await charge(1200)).approved);
  const second = await charge(1200);
  check('second charge declined', !second.approved, second.reason);

  // 2. Paying the same order again is refused by the contract.
  const fake: PaymentInstructions = { ...order.payment!, amount: '12000000', expiry: Math.floor(Date.now() / 1000) + 300, signature: '0x00' as Hex };
  const again = await payer.pay(order.order_id, fake).catch((e: Error) => e);
  check('contract rejects a second payment of the same order', again instanceof Error && /OrderExists/.test(again.message));

  // 3. Over the per-card cap: refused before any money moves.
  const blocked = await purchase({ amountUsd: '25.00', merchant: 'shop.local' }, deps).catch((e) => e);
  check('over-cap order refused by the ENS rule', blocked instanceof AxionError && blocked.rule === 'card_cap', blocked?.message);

  // 4. Owner pauses the agent between quote and payment: the payment is refunded on-chain.
  {
    const before = await balanceOf(agent.address);
    const { order: o } = await client.createOrder({ amount_usd: '5.00', product: 'card', merchant: 'shop.local' }, crypto.randomUUID());
    await payer.waitFor(await payer.pay(o.order_id, o.payment!));
    ens.update(AGENT, { status: 'paused' });
    let v = await client.confirm(o.order_id);
    for (let i = 0; i < 40 && v.phase !== 'refunded'; i++) {
      await new Promise((r) => setTimeout(r, 250));
      v = await client.confirm(o.order_id);
    }
    check('pause after quote ends in a refund', v.phase === 'refunded', v.error ?? '');
    check('agent got the 5 USDC back', (await balanceOf(agent.address)) === before);
    const refused = await client.createOrder({ amount_usd: '5.00', product: 'card' }, crypto.randomUUID()).catch((e) => e);
    check('paused agent cannot order', refused instanceof AxionError && refused.rule === 'agent_paused');
    ens.update(AGENT, { status: 'active' });
  }

  // 5. The owner lowers the cap after quote: the order is refunded before card issuance.
  {
    const before = await balanceOf(agent.address);
    const { order: o } = await client.createOrder({ amount_usd: '5.00', product: 'card' }, crypto.randomUUID());
    ens.update(AGENT, { cardCap: '4.00' });
    try {
      const payment = await payer.pay(o.order_id, o.payment!);
      await payer.waitFor(payment);
      let v = await client.confirm(o.order_id, payment);
      for (let i = 0; i < 40 && v.phase === 'paid'; i++) {
        await new Promise((r) => setTimeout(r, 250));
        v = await client.confirm(o.order_id);
      }
      check('updated ENS cap blocks the paid order', v.decision?.rule === 'card_cap' && v.decision.decision === 'blocked');
      check('updated cap triggers a refund before card issuance', v.phase === 'refunded' && !v.card && !v.tx.settle && Boolean(v.tx.refund));
      check('agent recovered the full payment after the cap changed', (await balanceOf(agent.address)) === before);
    } finally {
      ens.update(AGENT, { cardCap: '20' });
    }
  }

  // 6. The issuer fails three times: the order is refunded on-chain.
  {
    issuerDown = true;
    const before = await balanceOf(agent.address);
    const { order: o } = await purchase({ amountUsd: '6.00', merchant: 'shop.local' }, deps);
    check('issuer failure ends in a refund', o.phase === 'refunded', o.error ?? '');
    check('agent got the 6 USDC back', (await balanceOf(agent.address)) === before);
    issuerDown = false;
  }

  // 7. A merchant with its own gift card: fulfilled as an Amazon gift card, not a card.
  {
    const before = await balanceOf(treasury);
    const { order: o } = await purchase({ amountUsd: '8.00', product: 'voucher', merchant: 'amazon' }, deps);
    check('Amazon order reaches ready', o.phase === 'ready', o.error ?? '');
    check('Amazon order is a brand gift card', o.voucher?.rail === 'voucher' && o.voucher.brand === 'Amazon', `${o.voucher?.rail}/${o.voucher?.brand}`);
    check('buyer receives private gift card redemption details', Boolean(o.voucher?.link?.startsWith('https://') && (useTremendous || o.voucher.code)));
    check('no card is issued for a voucher order', o.card === null);
    check('voucher order settled on-chain', (await payer.escrowState(o.order_id)).state === ESCROW_STATE.Settled);
    check('treasury received the 8 USDC', (await balanceOf(treasury)) === before + 8_000_000n);

    const response = await handle(new Request(`http://axion.local/v1/agents/${AGENT}`));
    const { orders } = (await response.json()) as { orders: OrderView[] };
    const publicOrder = orders.find((order) => order.order_id === o.order_id);
    check('public orders retain voucher status and hide redemption details',
      response.ok && publicOrder?.phase === 'ready' && publicOrder.voucher?.link === null && publicOrder.voucher.code === null);

    const accountId = 'local-rehearsal-owner';
    const { claim_code: code } = await createAgent(ctx, accountId, {
      ens_name: AGENT, label: 'Rehearsal shopper', card_cap_usd: '20', daily_cap_usd: '100',
    });
    await claimAgent(ctx, {
      code,
      address: agent.address,
      signature: await agent.signMessage({ message: agentSetupMessage(code, agent.address) }),
    });
    const owned = (await ctx.orders.listForAccountOwner(accountId)).find((order) => order.order_id === o.order_id);
    check('verified dashboard account receives the same reward', Boolean(owned?.voucher?.link) &&
      owned?.voucher?.link === o.voucher?.link && owned?.voucher?.code === o.voucher?.code);
  }

  // 8. Any other card-only shop: fulfilled as an exact-amount Virtual Prepaid Visa card.
  {
    const { order: o } = await purchase({ amountUsd: '9.00', product: 'voucher', merchant: 'example-shop.com' }, deps);
    check('unlisted shop reaches ready', o.phase === 'ready', o.error ?? '');
    check(
      'unlisted shop gets a Virtual Prepaid Visa card',
      o.voucher?.rail === 'virtual_card' && o.voucher.brand === 'Virtual Visa' && o.voucher.product_id === VIRTUAL_VISA_PRODUCT_ID,
      `${o.voucher?.rail}/${o.voucher?.brand}/${o.voucher?.product_id}`,
    );
    check('buyer receives the prepaid Visa reward link', Boolean(o.voucher?.link?.startsWith('https://')));
  }

  // 9. The voucher supplier fails three times: the order is refunded on-chain.
  {
    voucherDown = true;
    const before = await balanceOf(agent.address);
    const { order: o } = await purchase({ amountUsd: '6.00', product: 'voucher', merchant: 'amazon' }, deps);
    check('voucher supplier failure ends in a refund', o.phase === 'refunded', o.error ?? '');
    check('agent got the voucher payment back', (await balanceOf(agent.address)) === before);
    voucherDown = false;
  }

  // 10. The server disappears after payment: the agent takes its money back after 30 minutes.
  {
    const before = await balanceOf(agent.address);
    const { order: o } = await client.createOrder({ amount_usd: '3.00', product: 'card' }, crypto.randomUUID());
    await payer.waitFor(await payer.pay(o.order_id, o.payment!));
    const early = await payer.refundSelf(o.order_id).catch((e: Error) => e);
    check('payer cannot refund before the delay', early instanceof Error && /TooEarly/.test(early.message));
    // Jump the chain clock 31 minutes, then roll it back afterwards so a reused node keeps working.
    const snapshot = await pub.request({ method: 'evm_snapshot' as never, params: [] as never });
    await pub.request({ method: 'evm_increaseTime' as never, params: [31 * 60] as never });
    await pub.request({ method: 'evm_mine' as never, params: [] as never });
    await payer.refundSelf(o.order_id);
    check('payer refunds itself after 30 minutes', (await balanceOf(agent.address)) === before);
    const v = await client.confirm(o.order_id);
    check('server records the self-refund', v.phase === 'refunded', `${v.phase}${v.error ? `: ${v.error}` : ''}`);
    await pub.request({ method: 'evm_revert' as never, params: [snapshot] as never });
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
