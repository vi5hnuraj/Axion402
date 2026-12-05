# Axion402

An AI agent pays in crypto and gets back a single-use card for one exact purchase, within limits its owner sets in ENS.

- **The owner sets the rules in ENS.** The agent has a name such as `shopper.alice.eth`. Its address record is the agent's wallet, and its text records hold the limits: per-card cap, daily cap, an approve-above amount and a status. Only the owner can change them, and every order reads them live.
- **No API keys.** The agent signs each request with its wallet. The server looks the name up in ENS and checks the signature against the address there.
- **The money sits in escrow until the card exists.** The agent pays into a contract that accepts only the quoted amount, only from that agent, and only once. The server issues the card, then releases the money. If anything goes wrong, the payment goes back to the agent, and the agent can pull it back itself after 30 minutes.
- **The model never sees the card number.** The MCP checkout tool sends the card to the shop directly. The shop must be the merchant named when the card was bought.
- **Pay with ETH.** If the agent is short of USDC, the SDK swaps ETH for the exact amount through the Uniswap API.

> **Test cards only.** Cards come from a simulated issuer or from the Lithic sandbox. They are labelled as test cards everywhere and cannot be spent at real merchants. The issuer sits behind an adapter (`backend/src/issuer/`), which is where a real card program would plug in.

## How an order works

```
Owner wallet ── writes rules ──► ENS (Sepolia) ◄── reads rules live ── Axion402 server (Next.js on Vercel)
                                                                         │                  │
Agent (Claude via MCP, or the CLI) ── signed requests ──► server    Card issuer         AxionEscrow
     └── Uniswap API: ETH → exact USDC ── pay(orderId, amount, quote) ────────────────────────┘
```

1. `POST /v1/orders` checks the agent's ENS rules. It refuses the order, parks it for the owner's approval (202), or answers **402 Payment Required** with a quote signed under EIP-712 and valid for five minutes.
2. The agent calls `pay(orderId, amount, expiry, signature)` on the escrow, swapping ETH for USDC first if needed.
3. The server confirms the payment on-chain at the configured depth. It then reads ENS again: if the agent was paused or put on hold, it refunds. Otherwise it creates a single-use card limited to the amount, using the order id as the issuer's idempotency key, and sends `settle`.
4. The card can be read only after the contract shows the order as **Settled**. If the issuer fails three times, the card is closed and the escrow refunds the agent.
5. The agent checks out. The first charge is approved; a second charge, or one over the limit, is declined by the issuer.

Order phases: `awaiting_approval`, `awaiting_payment`, `paid`, `ready`, `refunded`, `rejected`, `expired`, `failed`.

## ENS records

On the agent's name (e.g. `shopper.alice.eth`):

| Record | Meaning |
|---|---|
| address (ETH) | the agent's wallet; requests must be signed by it |
| `axion.status` | `active` or `paused` |
| `axion.card-cap` | most USD for one card |
| `axion.daily-cap` | most USD in 24 hours, open orders included |
| `axion.approve-above` | orders above this wait for the approver's signature |
| `axion.approver` | the address allowed to approve (never the agent itself) |
| `axion.hold` | set by the service through a role limited to this one record (below) |

The same records on the parent name (`alice.eth`) act as ceilings: the lower cap wins, and pausing the parent pauses every agent under it. A missing or unreadable record refuses the order.

The service's own name holds `axion.api` (the API URL) and `axion.escrow` (the contract address). The SDK ships with only the service's ENS name.

## Repository

| Folder | Contents |
|---|---|
| `evm/` | `AxionEscrow.sol` with 13 Hardhat tests and an Ignition deploy module |
| `core/` | shared types: ENS record parsing, the policy function, request signing, the EIP-712 quote, API schemas, the escrow ABI |
| `backend/` | the server library (no web framework): ENS reads, signed-request auth, the order lifecycle, chain client, issuers, the Uniswap proxy, the freeze role, the demo shop |
| `web/` | Next.js app. `app/v1/[...path]` serves the agent API; `app/api/shop/*` is the demo shop's checkout. Pages: the landing page, `/agents/<name>` (live ENS rules, budget, orders, decisions and approver sign-off) and `/demo-store` (products, checkout and live receipts) |
| `sdk/` | agent wallet, signed client, escrow payer, swap, resumable purchase, checkout, the `axion` CLI and the MCP server |
| `gates/` | one-off checks against Sepolia, Uniswap and Lithic |
| `scripts/` | ENS setup, deploy parameters, the local and Sepolia end-to-end runs, the soak run |

## Run it locally

Needs Node 22.13 or later.

```powershell
npm install
npm run check        # typecheck, unit tests, contract tests
npm run e2e:local    # real escrow on a Hardhat node + real server code + real SDK; ENS held in memory
```

`e2e:local` covers:

- an approved order through to a usable card, with the second charge declined
- the contract refusing a second payment of the same order
- an over-cap refusal
- a pause between quote and payment, ending in an on-chain refund
- an issuer failure, ending in an on-chain refund
- the agent refunding itself after the 30-minute delay

## Deploy to Sepolia

1. Copy `.env.example` to `.env.local` and fill it in. Fund the deployer and operator addresses with Sepolia ETH.
2. Deploy and verify the escrow:
   ```powershell
   npm run deploy:sepolia
   ```
   Put the address in `ESCROW_ADDRESS`.
3. Deploy `web/` to Vercel (root directory `web`) with the server variables from `.env.example`. Use a Turso database there.
4. Write the service records and the agent's records:
   ```powershell
   npm run ens -- service axion402.eth --api https://<your-app>.vercel.app --escrow 0x…
   npm run ens -- agent shopper.alice.eth --address <agent wallet> --card-cap 20 --daily-cap 50
   ```
   Set `DEMO_AGENT_NAME=shopper.alice.eth` on Vercel so the landing page links to that agent's live page.
5. Set up the agent:
   ```powershell
   npm run axion -- init
   npm run axion -- link shopper.alice.eth --service axion402.eth
   ```
6. Run the end-to-end check and the soak run:
   ```powershell
   npm run e2e -- --pause
   npm run soak -- --count 10
   ```

### Use it from Claude Code

```powershell
claude mcp add axion402 -- npx tsx C:/path/to/repo/sdk/src/cli.ts mcp
```

Tools:

- `axion_budget`
- `axion_buy_card` (returns a masked card)
- `axion_checkout` (pays the shop without showing the number to the model)
- `axion_order_status`
- `axion_card_details` (explicit, for shops without an API)

The CLI also has `axion buy`, `axion status`, `axion resume` and `axion refund`.

## Security notes

- The escrow's operator and treasury are fixed at deploy. A leaked server key can only settle an order to the treasury or refund it to its payer.
- The SDK checks every quote before paying: chain, escrow (from ENS), token (read from the escrow itself) and amount. It checks every swap before signing: the router must be a known Uniswap router, and the value must be within the quote and the configured ETH limit.
- Signed requests cover the service name, method, path, timestamp, idempotency key and body hash. Each signature is accepted once, within a two-minute window.
- The daily-cap check and the order insert are one conditional SQL statement, so two simultaneous orders cannot both slip under the cap.
- The server stores the issuer's card token and the last four digits, never the card number.
- The agent wallet is a hot key that holds a small float by design. The ENS caps bound what a stolen key can spend.

## Status

Verified locally:

- unit tests for the policy, signing, the order lifecycle, the SDK, the Uniswap and Lithic adapters (with mocked responses) and the shop
- 13 contract tests
- the 15-check `e2e:local` run above

Sepolia deployment, the live Uniswap swap, the Lithic sandbox run and the ENSv2 freeze-role grant run from `gates/` and `scripts/` once keys are set. Their results and transaction links go here.

## Prize notes

**ENS.** ENS is the agent's account, its rulebook and the service directory, read live with nothing hard-coded:

- `backend/src/ens.ts` reads the agent's address and text records, plus its parent's, pinned to one block. Every decision is saved with that block number (`GET /v1/agents/<name>`).
- `backend/src/auth.ts` authenticates requests by the address in ENS.
- `core/src/policy.ts` turns the records into a decision.
- `backend/src/orders.ts` re-reads ENS before money turns into a card.
- `sdk/src/ens.ts` finds the API and the escrow through the service's own name.
- ENSv2 specifics: records for `shopper.alice.eth` are written on the owner's resolver with DNS-encoded names, with no subname token (`scripts/lib/ens.ts`). The service can hold a role limited to the one `axion.hold` record (`backend/src/hold.ts`, `gates/ens-role.ts`), so it can freeze an agent that keeps tripping rules but cannot raise a cap or lift the owner's pause.

**Uniswap.** The Trading API does a real job in the payment path. When the agent is short of USDC, `backend/src/uniswap.ts` asks `/quote` for an `EXACT_OUTPUT` of exactly the order amount, paid in native ETH, then `/swap` for the transaction. The agent signs it itself after `sdk/src/swap.ts` checks the router allowlist and value limits. `sdk/src/purchase.ts` wires the swap into checkout. Developer feedback is in [FEEDBACK.md](FEEDBACK.md).

## Credits

- The idea of an agent paying crypto for a single-use card comes from **Cards402**. This is a from-scratch implementation: no Cards402 code is used, and none of its supply chain is. We re-implemented general ideas from it: order phases, first-failing-rule policy checks, guarded state changes, idempotency keys and a resumable purchase.
- Built during ETHGlobal Agentic Markets by the Axion402 team. Code was written with Claude Code (Anthropic) as a coding assistant, under the team's direction and review.

MIT licence.
