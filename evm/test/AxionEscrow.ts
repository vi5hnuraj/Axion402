import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { network } from 'hardhat';
import { keccak256, toHex, type Address, type Hex } from 'viem';

const USDC = (n: number) => BigInt(Math.round(n * 1_000_000));
const orderIdOf = (label: string) => keccak256(toHex(label));

describe('AxionEscrow', async function () {
  const { viem, networkHelpers } = await network.create();
  const publicClient = await viem.getPublicClient();
  const [deployer, operator, treasury, payer, stranger] = await viem.getWalletClients();

  async function setup() {
    const usdc = await viem.deployContract('TestUSDC');
    const escrow = await viem.deployContract('AxionEscrow', [
      usdc.address,
      operator.account.address,
      treasury.account.address,
    ]);
    await usdc.write.mint([payer.account.address, USDC(1000)]);
    await usdc.write.approve([escrow.address, USDC(1000)], { account: payer.account });
    const chainId = await publicClient.getChainId();
    return { usdc, escrow, chainId };
  }

  async function now() {
    const block = await publicClient.getBlock();
    return block.timestamp;
  }

  async function signQuote(
    escrow: Address,
    chainId: number,
    q: { orderId: Hex; payer: Address; amount: bigint; expiry: bigint },
    signer = operator,
  ) {
    return signer.signTypedData({
      account: signer.account,
      domain: { name: 'AxionEscrow', version: '1', chainId, verifyingContract: escrow },
      types: {
        Quote: [
          { name: 'orderId', type: 'bytes32' },
          { name: 'payer', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'expiry', type: 'uint256' },
        ],
      },
      primaryType: 'Quote',
      message: q,
    });
  }

  async function paidOrder(label = 'order-1', amount = USDC(12)) {
    const ctx = await setup();
    const orderId = orderIdOf(label);
    const expiry = (await now()) + 300n;
    const sig = await signQuote(ctx.escrow.address, ctx.chainId, {
      orderId,
      payer: payer.account.address,
      amount,
      expiry,
    });
    await ctx.escrow.write.pay([orderId, amount, expiry, sig], { account: payer.account });
    return { ...ctx, orderId, amount };
  }

  it('accepts a signed quote and holds the funds', async function () {
    const { usdc, escrow, chainId } = await setup();
    const orderId = orderIdOf('pay-ok');
    const amount = USDC(12);
    const expiry = (await now()) + 300n;
    const sig = await signQuote(escrow.address, chainId, {
      orderId,
      payer: payer.account.address,
      amount,
      expiry,
    });

    await viem.assertions.emitWithArgs(
      escrow.write.pay([orderId, amount, expiry, sig], { account: payer.account }),
      escrow,
      'Paid',
      [orderId, payer.account.address, amount],
    );

    const [orderPayer, orderAmount, , state] = await escrow.read.orders([orderId]);
    assert.equal(orderPayer.toLowerCase(), payer.account.address.toLowerCase());
    assert.equal(orderAmount, amount);
    assert.equal(state, 1);
    assert.equal(await usdc.read.balanceOf([escrow.address]), amount);
  });

  it('matches the off-chain digest', async function () {
    const { escrow, chainId } = await setup();
    const q = { orderId: orderIdOf('digest'), payer: payer.account.address, amount: USDC(5), expiry: 123n };
    const onchain = await escrow.read.quoteDigest([q.orderId, q.payer, q.amount, q.expiry]);
    const { hashTypedData } = await import('viem');
    const offchain = hashTypedData({
      domain: { name: 'AxionEscrow', version: '1', chainId, verifyingContract: escrow.address },
      types: {
        Quote: [
          { name: 'orderId', type: 'bytes32' },
          { name: 'payer', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'expiry', type: 'uint256' },
        ],
      },
      primaryType: 'Quote',
      message: q,
    });
    assert.equal(onchain, offchain);
  });

  it('rejects a quote signed by someone other than the operator', async function () {
    const { escrow, chainId } = await setup();
    const orderId = orderIdOf('bad-signer');
    const expiry = (await now()) + 300n;
    const sig = await signQuote(
      escrow.address,
      chainId,
      { orderId, payer: payer.account.address, amount: USDC(12), expiry },
      stranger,
    );
    await viem.assertions.revertWithCustomError(
      escrow.write.pay([orderId, USDC(12), expiry, sig], { account: payer.account }),
      escrow,
      'BadSignature',
    );
  });

  it('rejects an amount different from the quote', async function () {
    const { escrow, chainId } = await setup();
    const orderId = orderIdOf('bad-amount');
    const expiry = (await now()) + 300n;
    const sig = await signQuote(escrow.address, chainId, {
      orderId,
      payer: payer.account.address,
      amount: USDC(12),
      expiry,
    });
    await viem.assertions.revertWithCustomError(
      escrow.write.pay([orderId, USDC(1), expiry, sig], { account: payer.account }),
      escrow,
      'BadSignature',
    );
  });

  it('rejects a quote paid by someone other than the quoted payer', async function () {
    const { usdc, escrow, chainId } = await setup();
    await usdc.write.mint([stranger.account.address, USDC(100)]);
    await usdc.write.approve([escrow.address, USDC(100)], { account: stranger.account });
    const orderId = orderIdOf('wrong-payer');
    const expiry = (await now()) + 300n;
    const sig = await signQuote(escrow.address, chainId, {
      orderId,
      payer: payer.account.address,
      amount: USDC(12),
      expiry,
    });
    await viem.assertions.revertWithCustomError(
      escrow.write.pay([orderId, USDC(12), expiry, sig], { account: stranger.account }),
      escrow,
      'BadSignature',
    );
  });

  it('rejects an expired quote', async function () {
    const { escrow, chainId } = await setup();
    const orderId = orderIdOf('expired');
    const expiry = (await now()) + 60n;
    const sig = await signQuote(escrow.address, chainId, {
      orderId,
      payer: payer.account.address,
      amount: USDC(12),
      expiry,
    });
    await networkHelpers.time.increase(120);
    await viem.assertions.revertWithCustomError(
      escrow.write.pay([orderId, USDC(12), expiry, sig], { account: payer.account }),
      escrow,
      'QuoteExpired',
    );
  });

  it('rejects paying the same order twice', async function () {
    const { escrow, chainId, orderId, amount } = await paidOrder('twice');
    const expiry = (await now()) + 300n;
    const sig = await signQuote(escrow.address, chainId, {
      orderId,
      payer: payer.account.address,
      amount,
      expiry,
    });
    await viem.assertions.revertWithCustomError(
      escrow.write.pay([orderId, amount, expiry, sig], { account: payer.account }),
      escrow,
      'OrderExists',
    );
  });

  it('lets only the operator settle, and sends funds to the treasury', async function () {
    const { usdc, escrow, orderId, amount } = await paidOrder('settle');
    await viem.assertions.revertWithCustomError(
      escrow.write.settle([orderId], { account: payer.account }),
      escrow,
      'NotOperator',
    );
    const before = await usdc.read.balanceOf([treasury.account.address]);
    await escrow.write.settle([orderId], { account: operator.account });
    assert.equal((await usdc.read.balanceOf([treasury.account.address])) - before, amount);
    const [, , , state] = await escrow.read.orders([orderId]);
    assert.equal(state, 2);
    await viem.assertions.revertWithCustomError(
      escrow.write.settle([orderId], { account: operator.account }),
      escrow,
      'NotPaid',
    );
  });

  it('lets the operator refund at any time, to the payer only', async function () {
    const { usdc, escrow, orderId, amount } = await paidOrder('op-refund');
    const before = await usdc.read.balanceOf([payer.account.address]);
    await escrow.write.refund([orderId], { account: operator.account });
    assert.equal((await usdc.read.balanceOf([payer.account.address])) - before, amount);
    const [, , , state] = await escrow.read.orders([orderId]);
    assert.equal(state, 3);
  });

  it('lets the payer refund only after the delay', async function () {
    const { usdc, escrow, orderId, amount } = await paidOrder('payer-refund');
    await viem.assertions.revertWithCustomError(
      escrow.write.refund([orderId], { account: payer.account }),
      escrow,
      'TooEarly',
    );
    await networkHelpers.time.increase(30 * 60);
    const before = await usdc.read.balanceOf([payer.account.address]);
    await escrow.write.refund([orderId], { account: payer.account });
    assert.equal((await usdc.read.balanceOf([payer.account.address])) - before, amount);
  });

  it('does not let a stranger refund', async function () {
    const { escrow, orderId } = await paidOrder('stranger-refund');
    await networkHelpers.time.increase(31 * 60);
    await viem.assertions.revertWithCustomError(
      escrow.write.refund([orderId], { account: stranger.account }),
      escrow,
      'NotAllowed',
    );
  });

  it('does not refund a settled order or settle a refunded one', async function () {
    const a = await paidOrder('settled-then-refund');
    await a.escrow.write.settle([a.orderId], { account: operator.account });
    await viem.assertions.revertWithCustomError(
      a.escrow.write.refund([a.orderId], { account: operator.account }),
      a.escrow,
      'NotPaid',
    );

    const b = await paidOrder('refunded-then-settle');
    await b.escrow.write.refund([b.orderId], { account: operator.account });
    await viem.assertions.revertWithCustomError(
      b.escrow.write.settle([b.orderId], { account: operator.account }),
      b.escrow,
      'NotPaid',
    );
  });

  it('refuses zero addresses at deploy', async function () {
    const usdc = await viem.deployContract('TestUSDC');
    await assert.rejects(
      viem.deployContract('AxionEscrow', [
        usdc.address,
        '0x0000000000000000000000000000000000000000',
        treasury.account.address,
      ]),
    );
    void deployer;
  });
});
