# Uniswap API feedback

From building Axion402. The agent needs enough USDC to fund a checkout. The Trading API integration quotes and builds an `EXACT_OUTPUT` swap for the missing USDC from native ETH on Sepolia. The server holds the API key and the agent signs the transaction.

Code: `backend/src/uniswap.ts` (server proxy), `sdk/src/swap.ts` (checks before signing), `gates/uniswap.ts` (live check).

## What worked well

- **Exact-output quotes fit payments.** An order needs a fixed USDC amount. When the wallet covers part of it, `type: EXACT_OUTPUT` can fund the difference instead of converting for the full order value.
- **Native ETH in needs no approval.** With `tokenIn` set to the zero address, the agent signs one transaction and needs no Permit2 signature or token approval. That suits an autonomous agent's hot wallet.
- **`x-permit2-disabled: true` keeps it to one transaction.** The `/swap` response is a ready transaction (`to`, `data`, `value`, `gasLimit`) that any viem wallet can send.

## Friction we hit

1. **Which router will `/swap` target?** An agent that signs a server-built transaction has to allowlist the `to` address. For Sepolia, Uniswap's own pages list several Universal Router versions (V1.2, V2, V2.1.1, V2.1.2) and SwapRouter02. We found no page that says which one the Trading API uses, or whether that changes with `x-permit2-disabled`, so we allowlisted all five. A per-chain list of "addresses the Trading API may return in `swap.to`" would let integrators pin it.
2. **The docs moved under us.** During the build, `docs.uniswap.org` pages redirected to `developers.uniswap.org`, which served `llms.mdx` markdown. `api-docs.uniswap.org` did not resolve from our tools. Stable URLs for the Trading API reference would help, especially for AI coding tools that fetch docs.
3. **Testnet support is narrower than mainnet.** Sepolia gets classic routing only. We check that `routing === 'CLASSIC'` and refuse anything else, since our flow expects a plain transaction. A capability endpoint per chain (routing types, supported tokens) would remove the guesswork.
4. **Error shapes.** We map non-2xx responses through `errorCode` and `detail` (for example `NoRouteFoundError`). A documented, stable list of error codes per endpoint would let us show agents a precise reason ("no route at this size, try a smaller amount") instead of a generic failure.

## Live run notes

The checkout code rejects a route for a different token or output amount, saves the broadcast swap hash before waiting for confirmation, and verifies the USDC balance before paying escrow.

On Sepolia, `funding.axion402.eth` started with zero USDC. The one-hop classic route used the Universal Router at `0x7E4f6c5e954Da5c61B3423D81E2277431Ac043f3`. The receipt records exactly 500,000 base units of USDC transferred to the agent. The SDK resumed after a stale RPC allowance read using the saved swap hash. It paid escrow, the order settled, and the sandbox card issuer approved the $0.50 sticker-pack authorization. A second charge on card ending `3009` was declined after it reached the spend limit. [Swap](https://sepolia.etherscan.io/tx/0x863107306a77f45beaa391b4f14dccb6cafbb0444f30197c45a5cb2001010756) · [Escrow payment](https://sepolia.etherscan.io/tx/0x8def550a5e119ecb56ecb793695d00f2c85f52527f13b3c5d6df740c1395cdf3) · [Settlement](https://sepolia.etherscan.io/tx/0x5a3c526185e4aa52c39e3b16cd714c096d3eb4516fb53e7bedc890355bab12c1) · [Current Tremendous demo](https://axion402-tremendous.ajnasnb.workers.dev/)

The same agent funded a fresh order through Uniswap. After the quote, the owner changed the ENS cap from $2.00 to $0.01. Escrow received the quoted 0.50 USDC and refunded it in full before card issuance. [Refund-order swap](https://sepolia.etherscan.io/tx/0xeab6e0114bc7b2541ad110d76c5e5cf8016a20edd321f143a67a8601b3072a73) · [ENS cap update](https://sepolia.etherscan.io/tx/0x00166917a2ced58b6845757c35ff0fe55a4bb8fdd81029e2161232fd2bd21bf0) · [Refund-order payment](https://sepolia.etherscan.io/tx/0x7106c1d6f3739fd122c2efc17ae79f15e8d1659c54c9b2b73cb63adf6b57f1a9) · [Full escrow refund](https://sepolia.etherscan.io/tx/0xc47a8a7f1356a06210fdcb7774572105cf6fa26c5e9f4f49d8e8bf5de13601cf)

Run `npm run e2e -- --expect-swap --expect-issuer lithic-sandbox --lower-cap` with a dedicated Sepolia agent holding gas ETH and less than 0.50 USDC. Set the Trading API key on the Worker first. The run prints the swap, escrow payment, checkout result, ENS update, and refund links.
