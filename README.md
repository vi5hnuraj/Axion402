# Axion402

Axion402 gives an AI agent a way to fund a Web2 checkout with crypto. A direct card order gets a single-use test card capped at the checkout total. A reward order gets a Tremendous sandbox gift card or prepaid Visa link. The owner sets spending rules in ENS, and Axion402 rechecks them before issuing anything.

## ENS prize demo

The **3:06 narrated demo** opens on an illustrative $12 checkout, then shows the direct-card test, the Tremendous reward flow, and the ENS-triggered refund. [ETHGlobal showcase and video](https://ethglobal.com/showcase/axion402-dv52t) · [Live Tremendous demo](https://axion402-tremendous.ajnasnb.workers.dev/) · [Public activity from the filmed run](https://axion402-tremendous.ajnasnb.workers.dev/agents/shopper.axion402.eth) · [Timestamped transcript](demo/tremendous-walkthrough/TRANSCRIPT.md) · [Recording script and shot list](demo/tremendous-walkthrough/RECORDING-V2.md)

| Demo step | Verified result |
| --- | --- |
| Single-use card | The built-in test issuer approved a $0.50 purchase and declined a second charge on the same card. [Sepolia run](#built-in-issuer-reference-run) |
| Tremendous rewards | Separate $1.00 and $1.25 prepaid Visa sandbox orders settled on Sepolia. [First settlement](https://sepolia.etherscan.io/tx/0x2e24f8c59cb284af2183aefd4dde9b699891307b51d8456985668aa910b05985) · [Second settlement](https://sepolia.etherscan.io/tx/0x09fc4e968d16efcda3c2ee65510575c1be06019154397df3ee6553b5fff39d54) |
| ENS cap change and refund | The cap dropped from $2.00 to $0.01 after the quote and before payment. Axion402 blocked reward issuance, and escrow returned all 1.00 USDC to the original wallet. [ENS write](https://sepolia.etherscan.io/tx/0xe3fa0cb313bf351eb9abb3152ee67a1282f439c3cfd71721f814d708546e4eac) · [Refund](https://sepolia.etherscan.io/tx/0xbf806baefd95bb17ce4c8200f3e96a83c8e4382f3562000cc00369e2fce35e2a) |

Verify the two settlements, voucher privacy, cap change, and refund with `node demo/tremendous-walkthrough/verify.mjs`. The app and receipts use Sepolia test USDC and sandbox issuance. Production use depends on the merchant’s card acceptance and the issuing program.

The main Worker also prepared a live Uniswap swap that delivered exactly 0.50 test USDC, and a separate $1.00 Tremendous prepaid Visa order settled through its escrow. The public order receipt omits the redemption link and code. [Swap](https://sepolia.etherscan.io/tx/0xb3ec1ba7f611d7b17ea21b1e299802ba711c5b8ea8c48044776aedd3a106013c) · [Payment](https://sepolia.etherscan.io/tx/0x8143e4178bb30ba5ab8518381902de8df015c44e4c3b7c9d699b338fe79c766c) · [Settlement](https://sepolia.etherscan.io/tx/0xcd7b3f393e8ffd637845cdc6c0461733ad4ecf25b29f602db7b0f006f07fe19a) · [Axion402 logo](web/public/axion402-symbol.png)

The [earlier rehearsal](demo/video/README.md) captured an exact-output Uniswap swap, a $0.50 checkout, and a second $0.50 order that refunded in full after the ENS cap changed. [Rehearsal proof manifest](demo/rehearsal-proof.json)

Run `npm install` and `npm run demo:verify -- --rehearsal` to check both exact-output swaps, escrow settlement, ENS cap writes, and the full refund using public Sepolia receipts. To run the workflow with a new authorized agent, use `npm run e2e -- --expect-swap --lower-cap`. The live run needs a funded Sepolia test wallet, its ENS owner key for the cap write, and a deployed Worker.

### Original ENS prize verification

The sandbox demo uses the Sepolia escrow and `shopper.axion402.eth`. The bundled test issuer approved the $0.50 sticker-pack authorization and declined a second $0.50 charge after the card reached its spend limit. The second order was blocked before card issuance after the owner lowered the ENS cap. Sepolia returned all 0.50 test USDC, and the owner restored the $2.00 cap.

[Supporting evidence PDF](demo/axion402-ens-support.pdf)

| Step | Public Sepolia evidence |
|---|---|
| Order A funded and settled | [Payment](https://sepolia.etherscan.io/tx/0xd8f9c7265940d981d2a6f3fe49a35805dbd061b9dc5a29912306b1f350fbbfea) · [Settlement](https://sepolia.etherscan.io/tx/0x9bfe785174b3ef3df1f9d96c1f8122a959d340fec39800864fedc04b1ec3ce7a) |
| Owner lowered the cap before Order B paid | [ENS write](https://sepolia.etherscan.io/tx/0xe6d173a036b4fd121587282598d0a8e998a7694e23c7cd2bef1ddf88221d9aa0) · [Payment](https://sepolia.etherscan.io/tx/0xa9c76c96c3c83744be7d773c51759cbece201b95a31a02db50421c7ada1ae2bb) |
| Order B was refunded in full | [ENS decision block](https://sepolia.etherscan.io/block/12281506) · [Refund transfer](https://sepolia.etherscan.io/tx/0xd60c64c3fefc037318de64e3358c4f13936e74376a2f0168412f0c10db6104a5) · [Cap restored](https://sepolia.etherscan.io/tx/0x4a7a29dfea9faa2f0de7db612592301131eb9f05b381f565cb943e40b9f3f57b) |

### Tremendous sandbox rewards

The [main Sepolia site](https://axion402.ajnasnb.workers.dev/) and [filmed Tremendous demo](https://axion402-tremendous.ajnasnb.workers.dev/) issue a private sandbox redemption link after Sepolia escrow receives the payment and the latest ENS rules approve it. Eligible merchants get their own U.S. gift card. Other merchants use a Virtual Visa reward. The buyer can retrieve the link with a wallet signature, and the dashboard account that verified that wallet can open it in Orders.

```sh
npm run axion -- buy 25 --merchant amazon.com --voucher
npm run axion -- buy 12 --merchant example.com --voucher
```

These amounts require a funded test agent and ENS caps that allow them. The reward opens on Tremendous. The existing `axion checkout` command is for direct test-card checkout and uses the card-order rail.

The deployed demo issued a $1 prepaid Visa reward under the existing $2 ENS cap. [Public order status](https://axion402-tremendous.ajnasnb.workers.dev/agents/shopper.axion402.eth) · [Sepolia payment](https://sepolia.etherscan.io/tx/0xf83bf98efdb934ddcb22a6d9faeea6035e9002bdce23cdc7985fe635a03f0a53) · [Sepolia settlement](https://sepolia.etherscan.io/tx/0xb0c8b537b9aa8f548d0125257a4a399b78100eeabaa075572841e4e860756408)

For local sandbox checks, set `VOUCHER_PROVIDER=tremendous`, `TREMENDOUS_API_KEY` to a `TEST_` key, and `TREMENDOUS_RECIPIENT_EMAIL` in the ignored `.env.local`. The sandbox URL is `https://testflight.tremendous.com/api/v2`, and reward orders use `LINK` delivery. The email is recipient metadata. Verify both products and idempotent retries with `npm run gate:tremendous -- --merchant amazon --amount 2500 --expect-product OKMHM2X2OHYV` and `npm run gate:tremendous -- --merchant example.com --amount 1200 --expect-product Q24BD9EZ332JT`. These checks omit the private links from their output.

Run `npm run e2e:local -- --tremendous` to exercise both reward types with the sandbox API and the local escrow contract. To build the Cloudflare profile, set `CLOUDFLARE_ENV=tremendous` for `npm run build:vinext -w web`. Clear `CLOUDFLARE_ENV` before running `npm run deploy:vinext -w web`, since the generated Worker config already selects the Tremendous profile. The Worker keeps the Tremendous key and recipient metadata in secrets.
### Built-in issuer reference run

Two $0.50 orders used the same Sepolia agent and shop. The first checkout was approved. After the second quote, the owner lowered `axion.card-cap` from $2.00 to $0.01. The agent paid the existing quote, Axion402 re-read ENS, and escrow returned all 0.50 test USDC before Axion402 issued a card.

[Live agent dashboard](https://axion402.ajnasnb.workers.dev/agents/shopper.axion402.eth) · [Demo shop and receipts](https://axion402.ajnasnb.workers.dev/demo-store)

| Step | Public Sepolia evidence |
|---|---|
| Order A funded and settled | [Escrow payment](https://sepolia.etherscan.io/tx/0xe162a2cc10a14ce035fd0e6a3339e7ca6dbb623f11e0925c39c7ee453d229198) · [Settlement](https://sepolia.etherscan.io/tx/0x3bbc1e40950319a8bda8d12bfcfbd40b4b9439b27f7d82bc0307e77eafe63701) |
| Owner lowered the cap before Order B paid | [ENS write](https://sepolia.etherscan.io/tx/0x372ef67c3e2494eeafce9779a1f5752a9d665a2fbbad175ca9da127005093f19) · [Escrow payment](https://sepolia.etherscan.io/tx/0xdf28de3a6e8a0e552dc21aeb2e67e705ed09dc0ac79f3c1f62c3d37bcc9117cb) |
| Order B was refunded in full | [ENS decision block](https://sepolia.etherscan.io/block/12281148) · [Refund transfer](https://sepolia.etherscan.io/tx/0x24afb50c05e1239af886398688282fa9824e2024f0107ab232df5aa757371e3e) · [Cap restored](https://sepolia.etherscan.io/tx/0x356ccbaa938b7f0fa07d6764cd26f4c538db6471b87eeee3dc8fad0499f9171c) |

Run `npm install` and `npm run demo:verify` to check the fixed transaction receipts, ENS record writes, escrow order IDs, and refund transfer against Sepolia. The command uses public RPC endpoints and requires no wallet, keys, or funds. Online shop receipts show the simulated card authorization separately from the on-chain escrow settlement.

## Product

- **The owner sets the rules in ENS.** The agent has a name such as `shopper.alice.eth`. Its address record is the agent's wallet, and its text records hold the per-card cap, daily cap, approval threshold, status, and optional checkout hosts. The service reads these rules when quoting and again before issuance.
- **No API keys.** The agent signs each request with its wallet. The server looks the name up in ENS and checks the signature against the address there.
- **The money sits in escrow until the card exists.** The contract accepts only the quoted amount, only from that agent, and only once. If issuance fails, the server can refund the order. The agent can also reclaim funds that are still in escrow after 30 minutes.
- **Two fulfillment rails.** A `card` order (the default) becomes a single-use virtual card capped at the order amount. A `voucher` order becomes a Web2 gift card or prepaid reward (Amazon, Stripe, a Virtual Visa prepaid card) through a voucher supplier adapter (`backend/src/vouchers/`). Both are paid from the same escrow and checked against the same ENS rules before issuance.
- **The SDK sends card details directly to the shop.** Checkout requires the host named on the order and rejects redirects. A separate MCP tool can reveal test-card details for manual entry.
- **Fund the shortfall with ETH.** With the Uniswap integration enabled, the SDK requests an exact-output swap for the USDC missing from the agent’s wallet. The SDK saves the swap hash as soon as it broadcasts and checks the wallet balance before paying escrow. Buy and resume output includes the swap transaction when one was sent.

> **Test cards and sandbox rewards only.** Cards come from our bundled test issuer. Rewards come from simulated rewards or from the Tremendous sandbox (`https://testflight.tremendous.com/api/v2`). Both are labelled as test items everywhere and cannot be spent at real merchants. Cards sit behind an adapter (`backend/src/issuer/`) and vouchers behind another (`backend/src/vouchers/`), which is where a real card program or supplier would plug in.

The catalog reports voucher availability for the configured supplier. Public agent pages show order status and reward type. The buyer’s wallet signature or a signed-in dashboard account with a verified link to that buying wallet unlocks the redemption link and code.

## How an order works

```
Owner wallet ── writes rules ──► ENS (Sepolia) ◄── reads rules live ── Axion402 server
                                                                         │                  │
Agent (Claude via MCP, or the CLI) ── signed requests ──► server    Card issuer         AxionEscrow
     └── Uniswap API: ETH → exact USDC ── pay(orderId, amount, quote) ────────────────────────┘
```

1. `POST /v1/orders` checks the agent's ENS rules. It refuses the order, parks it for the owner's approval (202), or answers **402 Payment Required** with a quote signed under EIP-712 and valid for five minutes.
2. The agent calls `pay(orderId, amount, expiry, signature)` on the escrow, swapping ETH for USDC first if needed.
3. The server confirms payment on-chain at the configured depth, then reads ENS again. A pause, hold, spending cap, or merchant rule that blocks the order triggers a refund. Otherwise, the server requests a test card capped at the order amount, or a voucher reward for `product: "voucher"`, and uses the order id as the supplier's idempotency key (and as the Tremendous `external_id`) before sending `settle`.
4. The card or redemption link can be read only after the contract shows the order as **Settled**. If issuance fails three times, the card is closed and the escrow refunds the agent.
5. The agent checks out through the demo shop. The bundled test issuer declines reuse after the first approved charge: every card has a lifetime cap equal to the order amount.

Order phases: `awaiting_approval`, `awaiting_payment`, `paid`, `ready`, `refunded`, `rejected`, `expired`, `failed`.

### Voucher orders and automatic rail choice

`POST /v1/orders` with `product: "voucher"` and a `merchant` (a brand or host such as `amazon`, `uber`, `apple`, `www.stripe.com`) or one of the SKUs from `GET /v1/catalog`. The order follows the same quote, escrow and policy path as a card order; only the fulfillment step differs.

The service picks the best Web2 rail for that merchant:

1. **Merchant gift card first.** If the merchant has its own gift card in the Tremendous catalog (Amazon, Uber, Apple, Stripe, …) and it supports the exact amount, Axion402 buys that brand gift card. The product list is `GET /products`, cached for ten minutes; `TREMENDOUS_PRODUCT_MAP` can pin a product id per SKU or brand.
2. **Exact-amount Virtual Prepaid Visa otherwise.** Any other website that only takes card checkout gets Tremendous product `Q24BD9EZ332JT` (Virtual Prepaid Visa) funded for exactly the order amount.

The treasury loop: the agent pays USDC/ETH into the Axion402 escrow on Sepolia, the service verifies the ENS limits again after payment, then spends its Tremendous USD balance to buy the reward. If the supplier fails three times the escrow refunds the agent's wallet; no reward can be issued after a refund because issuance only starts while the escrow shows the order paid.

A ready order carries a `voucher` object in place of `card`:

```json
{
  "voucher": {
    "rail": "voucher",
    "brand": "Amazon",
    "reward_id": "…",
    "link": "https://…",
    "code": null,
    "product_id": "…",
    "provider": "tremendous-sandbox",
    "test_mode": true
  }
}
```

`rail` is `voucher` for a merchant's own gift card and `virtual_card` for the Virtual Prepaid Visa card; the agent dashboard labels the two accordingly. The MCP tool `purchase_for_merchant` takes `{ merchant, amount_usd }` and returns the claim link and code, or the masked card, once the order is ready.

Voucher configuration:

| Variable | Meaning |
|---|---|
| `VOUCHER_PROVIDER` | `mock` (default, simulated rewards, no key) or `tremendous` |
| `TREMENDOUS_API_KEY` | a `TEST_` key, required when `VOUCHER_PROVIDER=tremendous` |
| `TREMENDOUS_BASE_URL` | defaults to `https://testflight.tremendous.com/api/v2` |
| `TREMENDOUS_FUNDING_SOURCE_ID` | defaults to `BALANCE` |
| `TREMENDOUS_RECIPIENT_NAME` / `TREMENDOUS_RECIPIENT_EMAIL` | reward recipient, defaults `Axion402 Agent` / `agent@axion402.local` |
| `TREMENDOUS_PRODUCT_MAP` | optional JSON mapping a catalog sku to a Tremendous product id, e.g. `{"amazon-us-25":"<id>"}` |

Without an explicit map the adapter reads `GET /products` (cached for ten minutes) and matches by product name and the denomination's min/max. `npm run gate:tremendous` creates one sandbox order and prints the reward id and redemption link.

Issuance is idempotent on the order id. Before every `POST /orders`, the adapter calls `GET /orders?external_id=<order id>` and, if the order already exists, returns its reward instead of buying a second one. This covers a POST that timed out after Tremendous accepted it. If the existing order has no reward yet, or the lookup itself fails, the order stays unpaid-to-fulfilment and is retried on the next reconciliation pass rather than risking a duplicate; after three failed attempts the escrow refunds the agent.

The agent API uses HTTP 402 with an Axion402 escrow quote. A standard x402 client needs a separate integration for this payment flow.

## ENS records

On the agent's name (e.g. `shopper.alice.eth`):

| Record | Meaning |
|---|---|
| address (ETH) | the agent's wallet; requests must be signed by it |
| `axion.status` | `active` or `paused` |
| `axion.card-cap` | most USD for one card |
| `axion.daily-cap` | most USD in 24 hours, open orders included |
| `axion.merchants` | optional comma-separated list of exact checkout hosts |
| `axion.approve-above` | orders above this wait for the approver's signature |
| `axion.approver` | the address allowed to approve (never the agent itself) |
| `axion.hold` | set by the service through a role limited to this one record (below) |

The parent name (`alice.eth`) can lower caps or pause every agent under it. Missing required records or unreadable values block the order.

Set `axion.merchants` on the agent or its parent with `npm run ens -- merchants shopper.alice.eth "shop.example, supplies.example"`. A host must appear in both lists when both are set. With neither list present, the agent keeps the existing checkout behavior. A malformed populated list blocks issuance. Axion402 checks the list when it quotes, after owner approval, and again before it issues a card. Removing a merchant after the quote can trigger an escrow refund. The SDK binds checkout to the order's host. Card-network merchant enforcement requires issuer authorization controls.

The service's own name holds `axion.api` (the API URL) and `axion.escrow` (the contract address). The SDK ships with only the service's ENS name.

## Repository

| Folder | Contents |
|---|---|
| `evm/` | `AxionEscrow.sol` with 13 Hardhat tests and an Ignition deploy module |
| `core/` | shared types: ENS record parsing, the policy function, request signing, the EIP-712 quote, API schemas, the escrow ABI |
| `backend/` | the server library (no web framework): ENS reads, signed-request auth, the order lifecycle, chain client, card issuers (`issuer/`), voucher suppliers (`vouchers/`), the Uniswap proxy, the freeze role, the demo shop |
| `web/` | Next.js app. `app/v1/[...path]` serves the agent API; `app/api/shop/*` is the demo shop's checkout; `app/api/auth/*` is sign-up, login, logout and the current user. Pages: the landing page, `/signup` and `/login`, the signed-in `/dashboard`, `/agents/<name>` (live ENS rules, budget, orders, decisions and approver sign-off) and `/demo-store` (products, checkout and live receipts) |
| `sdk/` | agent wallet, signed client, escrow payer, swap, resumable purchase, checkout, the `axion` CLI and the MCP server |
| `gates/` | one-off checks against Sepolia, Uniswap and Tremendous |
| `scripts/` | ENS setup, deploy parameters, the local and Sepolia end-to-end runs, the soak run |

## Accounts on the website

People can sign up with a username, email, and password, then sign in with their email and password. The agent API uses wallet signatures, and public agent pages read the agent’s ENS records.

The signed-in dashboard has Overview, Agents, Orders, Approvals, Analytics, Merchants, Audit, Developers, and Settings pages. Sign-up needs no email code. Create an agent with its ENS name and limits from **New agent**, then give the agent the generated one-time setup command:

```powershell
npm run axion -- onboard --claim ax_<code> --url https://axion402.ajnasnb.workers.dev
```

The code works once and expires after 30 minutes. The setup panel updates live as the agent completes the handshake, links its wallet, and is checked against its ENS rules and balance. After linking, the dashboard shows only the orders and audit entries paid by that linked wallet, so a second account that adds the same ENS name with a different wallet sees none of the real owner's activity. If the ENS name points at a different wallet, the agent page says so, and that wallet's requests are refused. The owner writes the authoritative spending rules in ENS. The public dashboard and the Sepolia proof verifier are available without signing in.

- Users and sessions live in the same database as orders (`users`, `sessions` and `login_failures` tables). Usernames are unique ignoring case, and so are emails.
- Passwords are stored as salted scrypt hashes, never in clear.
- A session is a random token in an `HttpOnly` cookie. Only its SHA-256 is stored, and it lasts 30 days.
- A wrong password and an unknown email give the same answer. After 8 failed logins for one email in 10 minutes, further attempts are refused until the window passes.

## Run it locally

Needs Node 22.13 or later.

```powershell
npm install
npm run check        # typecheck, unit tests, contract tests
npm run e2e:local    # real escrow on a Hardhat node + real server code + real SDK; ENS held in memory
npm run dev:local    # one-command browser demo: chain, escrow, seeded orders, dev server on :3100
```

`dev:local` starts a Hardhat node, deploys the escrow contract, serves the app on `http://127.0.0.1:3100` with the agent's rules held in memory (`ENS_FIXTURE=1`), and seeds one ready card order and one ready reward order. `--no-seed` skips the orders. The chain, escrow and seeded orders are local only; nothing touches Sepolia.

`e2e:local` covers:

- an approved order through to a usable card, with the second charge declined
- the contract refusing a second payment of the same order
- an over-cap refusal
- a lower card cap after a quote, with a full on-chain refund before issuance
- a pause between quote and payment, ending in an on-chain refund
- an issuer failure, ending in an on-chain refund
- an Amazon voucher order fulfilled as a brand gift card, settled on-chain with no card issued
- a card-only shop fulfilled as the exact-amount Virtual Prepaid Visa card (`Q24BD9EZ332JT`)
- a voucher supplier failure, ending in an on-chain refund to the agent
- the agent refunding itself after the 30-minute delay

## Deploy to Sepolia

1. Copy `.env.example` to `.env.local` and fill it in. Fund the deployer and operator addresses with Sepolia ETH.
2. Deploy and verify the escrow:
   ```powershell
   npm run deploy:sepolia
   ```
   Put the address in `ESCROW_ADDRESS`.
3. Deploy `web/` with Wrangler and the native D1 binding, as shown below. The Next.js workspace also supports a Vercel deployment with Turso.
4. Write the service records and the agent's records:
   ```powershell
   npm run ens -- service axion402.eth --api https://<your-app>.workers.dev --escrow 0x…
   npm run ens -- agent shopper.alice.eth --address <agent wallet> --card-cap 20 --daily-cap 50
   ```
   Set `DEMO_AGENT_NAME=shopper.alice.eth` in the deployment configuration so the landing page links to that agent's live page.
5. Set up the agent:
   ```powershell
   npm run axion -- init
   npm run axion -- link shopper.alice.eth --service axion402.eth
   ```
6. Run the end-to-end check and the soak run:
   ```powershell
   npm run e2e -- --lower-cap
   npm run soak -- --count 10
   ```

For Cloudflare Workers, the `web/wrangler.jsonc` config uses the native D1 binding `AXION_DB`. Provide `SEPOLIA_RPC_URL`, `ESCROW_ADDRESS`, and the funded Sepolia `OPERATOR_PRIVATE_KEY` as Worker secrets. The Worker runs the same routes and schema as the Next.js deployment, with a scheduled reconciliation job. Build and deploy with Wrangler from the workspace root.

```powershell
npm run build:vinext -w web
npm run deploy:vinext -w web
```

The cap-change check makes a $0.50 purchase, obtains a second $0.50 quote, writes a $0.01 cap in ENS, pays the existing quote, and waits for the refund. It restores the original cap afterward. Use a dedicated Sepolia demo agent with enough gas and test USDC for both payments. The cap write needs the ENS owner’s key locally. Keep it separate from the Worker and agent keys.

### Use it from Claude Code

```powershell
claude mcp add axion402 -- npx tsx C:/path/to/repo/sdk/src/cli.ts mcp
```

Tools:

- `axion_budget`
- `axion_buy_card` (returns a masked card)
- `purchase_for_merchant` (`{ merchant, amountUsd }`: merchant gift card when Tremendous has one, else an exact-amount Virtual Prepaid Visa card)
- `axion_checkout` (pays the shop without showing the number to the model)
- `axion_order_status`
- `axion_card_details` (explicit, for shops without an API)

The CLI also has `axion buy`, `axion status`, `axion resume` and `axion refund`.

## Security notes

- The escrow's operator and treasury are fixed at deploy. A leaked server key can only settle an order to the treasury or refund it to its payer.
- The SDK checks every quote before paying: chain, escrow (from ENS), token (read from the escrow itself) and amount. It checks every swap before signing: the router must be a known Uniswap router, and the value must be within the quote and the configured ETH limit.
- Signed requests cover the service name, method, path, timestamp, idempotency key and body hash. Each signature is accepted once, within a two-minute window.
- The daily-cap check and the order insert are one conditional SQL statement, so two simultaneous orders cannot both slip under the cap.
- The orders table stores the issuer token and masked card metadata. The bundled issuer stores generated test credentials in its own table so it can simulate card authorizations.
- The agent wallet is a hot key that holds a small float by design. ENS caps bound Axion402 orders. Anyone holding the wallet key can transfer its available funds directly.

## Status

Verified locally:

- unit tests for the policy, signing, the order lifecycle, the SDK, the Uniswap and Tremendous adapters (with mocked responses) and the shop
- 13 contract tests
- the 28-check `e2e:local` run above

**Tremendous sandbox, December 6, 2026.** `npm run gate:tremendous -- --merchant amazon --amount 2500` created a real sandbox reward: rail `voucher`, brand `Amazon`, plus a reward id and a redemption link. `npm run gate:tremendous -- --merchant example.com --amount 1200` picks the prepaid Visa reward instead. The bundled test issuer covers strict single-use card behavior; both rails are exercised by `npm run e2e:local` (add `E2E_VOUCHER=tremendous` to fulfil rewards through the live sandbox).

**Public deployment.** [Axion402 on Cloudflare Workers](https://axion402.ajnasnb.workers.dev/), the [agent dashboard](https://axion402.ajnasnb.workers.dev/agents/shopper.axion402.eth), and the [Sepolia escrow contract](https://sepolia.etherscan.io/address/0xeea9b25BCa81Bc1ac4a7e2Fa7e605c4A22826E14).

**Sepolia ENS names.** `axion402.eth` publishes the API and escrow records. `shopper.axion402.eth` resolves to the demo wallet and holds the owner’s spending rules. [Service registration](https://sepolia.etherscan.io/tx/0x21d67a22e7fd837b36f99aac9f8a0aeb82d89e76effc3cb3129ad2bd8f5d4d8b) · [Agent registration](https://sepolia.etherscan.io/tx/0x910af8e79757d9f225508a669ac4013a315a1238b74bb04f79ed02b793a0f03b)

**Verified Sepolia run, December 6, 2026.** All eight checks passed against the public Worker. The demo uses the bundled test-card issuer and Sepolia test USDC.

| Outcome | Evidence |
|---|---|
| The $0.50 sticker-pack checkout was approved. A second charge on its card was declined. | [Payment](https://sepolia.etherscan.io/tx/0x46b09460fe90966e111c8828969096953805fe82c8961dd5b370d069b066c263), [settlement](https://sepolia.etherscan.io/tx/0x81b27eab35cf0edbdd9453a1b4038b0a1fe3bb9f013d103261e2eba0f3af6a28), [shop receipts](https://axion402.ajnasnb.workers.dev/demo-store) |
| The owner lowered the cap from $2.00 to $0.01. The second $0.50 payment was fully refunded before card issuance. | [ENS cap change](https://sepolia.etherscan.io/tx/0xe79106ab4804b2d4e769b32235e7d8167083da95221c98f389df6e1833120d57), [payment](https://sepolia.etherscan.io/tx/0xeb32347ed0b0894a2e446e12f9521063db3fc5520a8acce09cf6b2fb6a5a259e), [refund](https://sepolia.etherscan.io/tx/0x750e1eb5c82ae748bad4120a9490c7fbcfb1cae059fff5211274fcde9651c30f), [cap restored](https://sepolia.etherscan.io/tx/0x00435ce4dad518f3058dc62bbc7dc7bb866240c186e7f551accd5f4635155e19) |
| An unlisted host was refused before receiving a quote. The owner then removed a second host after it had a quote, and its $0.50 payment was fully refunded before card issuance. | [ENS decision block](https://sepolia.etherscan.io/block/12281132), [ENS host removal](https://sepolia.etherscan.io/tx/0xbf5f0eb468de9abbb12d268f5ae61c9c75d80e6df9a3d647ab703e703a904074), [payment](https://sepolia.etherscan.io/tx/0x954ea32ef692b0da5741661c3a0be6808f1068ed88a0c2fcec39983f6e6961f5), [refund](https://sepolia.etherscan.io/tx/0xfe426743ec10d622aa9cd875fe9a193089d3cce6e248ab12ea4b862ec56ae86b) |

## Demo walkthrough

1. Show the agent's ENS name, its address, and the cap inherited from its parent.
2. Show a $0.50 order through the 402 quote, the escrow payment, and the demo shop's receipt.
3. Lower the cap after a second quote. Show the order record with the ENS block and refusal reason, then show the escrow refund.
4. For the local replay, run `npm run e2e:local`. It uses the actual escrow contract on Hardhat, in-memory ENS records, and the bundled test issuer. It exercises both a cap change after a quote and a pause after payment.

The [recording script](demo/voiceover.txt) follows the Sepolia flow.

## Work remaining

| Priority | Gap | Where it belongs |
|---|---|---|
| Production card authorization | Enforce merchant identity at the issuer and verify approvals, partial charges, reversals, and single-use behavior against that card program. The ENS host rule currently stays within Axion402’s order and SDK checkout flow. | `backend/src/issuer/`, with sandbox and end-to-end checks |
| Approval and issuance reliability | Extend reconciliation coverage for issuer timeouts, pay and refund transaction replacement, and outages during ENS reads. Instrument retries and alert when a paid order remains unresolved. | `backend/src/orders.ts`, `backend/src/chain.ts`, Worker reconciliation |
| Owner onboarding | Extend the existing wallet setup flow with a preview of the effective ENS policy and an owner-signed record update directly from the dashboard. | `web/app/dashboard/agents/`, `scripts/ens-setup.ts`, ENS integration |
| Shared budgets | Decide whether related agents need a single team spending pool, then reserve spend atomically across the group. Today a parent sets a ceiling for each agent. | `core/src/policy.ts`, `backend/src/orders.ts`, and the database |

## Prize notes

**ENS.** ENS is the agent's account, its rulebook and the service directory, read live with nothing hard-coded:

- `backend/src/ens.ts` reads the agent's address and text records, plus its parent's, pinned to one block. Every decision is saved with that block number (`GET /v1/agents/<name>`).
- `backend/src/auth.ts` authenticates requests by the address in ENS.
- `core/src/policy.ts` turns the records into a decision.
- `backend/src/orders.ts` re-reads ENS before money turns into a card.
- `sdk/src/ens.ts` finds the API and the escrow through the service's own name.
- ENSv2 specifics: the demo uses a registered subname and a Permissioned Resolver. It stores records by namehash and supports a role scoped to the `axion.hold` text record (`backend/src/hold.ts`, `gates/ens-role.ts`). The owner keeps control of the spending caps and pause status.

**Uniswap.** `backend/src/uniswap.ts` uses `/quote` and `/swap` to buy only the missing USDC with native ETH. The backend checks the token and amount, and the SDK checks the chain, router, ETH bound, and resulting USDC balance. The SDK journals the swap hash before waiting on the receipt. A resumed checkout reconciles that same transaction before it can submit another. Escrow refunds return USDC to the original wallet. Any completed ETH swap stays settled. Developer feedback is in [FEEDBACK.md](FEEDBACK.md).

The dedicated `funding.axion402.eth` wallet started with zero USDC. Uniswap delivered exactly 0.50 USDC, then the escrow payment settled and the bundled test issuer approved checkout. [Funding agent](https://axion402.ajnasnb.workers.dev/agents/funding.axion402.eth) · [Swap](https://sepolia.etherscan.io/tx/0x863107306a77f45beaa391b4f14dccb6cafbb0444f30197c45a5cb2001010756) · [Escrow payment](https://sepolia.etherscan.io/tx/0x8def550a5e119ecb56ecb793695d00f2c85f52527f13b3c5d6df740c1395cdf3) · [Settlement](https://sepolia.etherscan.io/tx/0x5a3c526185e4aa52c39e3b16cd714c096d3eb4516fb53e7bedc890355bab12c1)

An additional Uniswap-funded order returned all 0.50 USDC after the owner lowered the ENS cap to $0.01. [Refund-order swap](https://sepolia.etherscan.io/tx/0xeab6e0114bc7b2541ad110d76c5e5cf8016a20edd321f143a67a8601b3072a73) · [ENS cap update](https://sepolia.etherscan.io/tx/0x00166917a2ced58b6845757c35ff0fe55a4bb8fdd81029e2161232fd2bd21bf0) · [Escrow refund](https://sepolia.etherscan.io/tx/0xc47a8a7f1356a06210fdcb7774572105cf6fa26c5e9f4f49d8e8bf5de13601cf)

For a live funding run, set `UNISWAP_API_KEY` on a Sepolia Worker and use a dedicated, authorized ENS agent holding gas ETH and less than 0.50 USDC. `npm run e2e -- --expect-swap --lower-cap` verifies the funding swap, card checkout, and refund after the cap is lowered.

## Licence

Built during ETHGlobal Agentic Markets by the Axion402 team. MIT licence.
