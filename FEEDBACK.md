# Uniswap API feedback

From building Axion402. An AI agent holds ETH, but each purchase needs an exact USDC amount paid into an escrow. We use the Trading API to quote and build an `EXACT_OUTPUT` swap from native ETH on Ethereum Sepolia. The server holds the API key and the agent signs the transaction.

Code: `backend/src/uniswap.ts` (server proxy), `sdk/src/swap.ts` (checks before signing), `gates/uniswap.ts` (live check).

## What worked well

- **Exact-output quotes fit payments.** "Give me exactly 12 USDC, take what ETH it costs" maps directly to `type: EXACT_OUTPUT`. There is no buffer to over-buy and nothing to refund.
- **Native ETH in needs no approval.** With `tokenIn` set to the zero address, the agent signs one transaction and needs no Permit2 signature or token approval. That suits an autonomous agent's hot wallet.
- **`x-permit2-disabled: true` keeps it to one transaction.** The `/swap` response is a ready transaction (`to`, `data`, `value`, `gasLimit`) that any viem wallet can send.

## Friction we hit

1. **Which router will `/swap` target?** An agent that signs a server-built transaction has to allowlist the `to` address. For Sepolia, Uniswap's own pages list several Universal Router versions (V1.2, V2, V2.1.1, V2.1.2) and SwapRouter02. We found no page that says which one the Trading API uses, or whether that changes with `x-permit2-disabled`, so we allowlisted all five. A per-chain list of "addresses the Trading API may return in `swap.to`" would let integrators pin it.
2. **The docs moved under us.** During the build, `docs.uniswap.org` pages redirected to `developers.uniswap.org`, which served `llms.mdx` markdown. `api-docs.uniswap.org` did not resolve from our tools. Stable URLs for the Trading API reference would help, especially for AI coding tools that fetch docs.
3. **Testnet support is narrower than mainnet.** Sepolia gets classic routing only. We check that `routing === 'CLASSIC'` and refuse anything else, since our flow expects a plain transaction. A capability endpoint per chain (routing types, supported tokens) would remove the guesswork.
4. **Error shapes.** We map non-2xx responses through `errorCode` and `detail` (for example `NoRouteFoundError`). A documented, stable list of error codes per endpoint would let us show agents a precise reason ("no route at this size, try a smaller amount") instead of a generic failure.

## Live run notes

To be filled after the first Sepolia swap with `npm run gate:uniswap -- --send`: the quote latency, the router address returned, the gas used and anything that surprised us.
