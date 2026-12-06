# Axion402 · webcam script and shot list

**Record one complete webcam take.** Read only the blockquotes. Look into the lens for the opening and the closing. Keep recording through the middle so the voice and room sound stay consistent while the edit shows the app. Pause briefly between sections. If a line trips you up, pause and restart that sentence. Send the original file with its audio. I’ll cut the demo to your delivery and handle the screen recording and motion graphics.

The edit targets **3:40–3:50**, including a short end card. The times are approximate editing markers. Say **Axion402** as “Ax-ee-on four-oh-two,” spell out **ENS** and **USDC**, and say **Sepolia** as “seh-POH-lee-uh.”

## 1 · 0:00–0:36 · The card is the hook

**Show.** Start on your face. On “asks for a card,” reveal a Web2 checkout with a $12 total. Animate a USDC balance turning into a masked virtual card with a $12 limit, then reveal **AXION402**. Mark the $12 as an example.

> Your AI agent finds what you asked for. Then checkout asks for a card. The agent has crypto. Handing it your personal card or wallet keys gives one bad prompt or a retry loop access to money beyond the purchase.
>
> Axion four-oh-two gives the agent a single-use virtual card with a limit set to the checkout total. Twelve-dollar order, twelve-dollar limit. The agent funds it with USDC. An eligible store sees a regular card payment.

## 2 · 0:36–1:12 · Who sets the rules

**Show.** Record **Dashboard → Agents → New agent**, then the public policy for `shopper.axion402.eth`. Highlight the per-order cap, daily cap, approved merchants, and one-time wallet link. Keep the setup command’s private values off screen.

> In the dashboard, the owner creates an agent and links its wallet with one command. The wallet key stays with the agent. ENS text records hold the owner’s rules. How much can the agent spend per order? How much per day? Which merchants are allowed?
>
> The agent sends its exact checkout total through our SDK or MCP tools. If its wallet is short on USDC, Uniswap can swap ETH for the shortfall.

## 3 · 1:12–1:55 · Two ways to fulfill a purchase

**Show.** Animate **USDC → Sepolia escrow → ENS recheck → fulfillment**. Then show a clearly labeled **Built-in test issuer** checkout. Put **$0.50 approved** and **Second $0.50 charge declined** side by side. Show a masked card number, expiry, and security-code field. Follow with two **Tremendous sandbox** reward tiles for **Amazon gift card** and **Virtual Prepaid Visa**.

> Sepolia escrow holds the test USDC. Before issuing anything, Axion reads ENS again. If the order still qualifies, there are two ways to fulfill it.
>
> For direct checkout, our test issuer approved a fifty-cent purchase and declined a second charge after the card reached its limit. For rewards, Tremendous issues a private claim link for an eligible gift card, like Amazon, or a prepaid Visa funded for the order amount.
>
> Think of a Stripe-powered store that accepts prepaid cards. Eligible production cards could also support tap-to-pay at a local shop through a mobile wallet.

## 4 · 1:55–2:39 · Show it working

**Show.** Use the same ENS agent for the two Tremendous orders. On each receipt, hold on the amount, status, payment hash, and settlement hash. Show the buyer and wallet-verified owner access labels, with the URL and redemption details masked. Use the sandbox product result for the Amazon and retry callout.

> Here’s the Tremendous flow on Sepolia. The agent requests a one-dollar prepaid Visa reward under a two-dollar cap. Its wallet pays one USDC into escrow. Tremendous creates the sandbox reward, and escrow settles. Here are the payment and settlement hashes.
>
> The same agent places a dollar-twenty-five order. It settles separately. Public receipts show the amounts, statuses, and transaction IDs. Only the buyer or the account that verified the buyer’s wallet can open the private link.
>
> We also issued an Amazon gift card in the sandbox and verified a retry returned the same reward.

## 5 · 2:39–3:24 · The owner changes the cap

**Show.** Keep the one-dollar quote visible. Cut to the confirmed ENS change **$2.00 → $0.01**, then show the escrow payment. Reverse the opening motion to send the dollar back to the same wallet. Hold on the **Refunded** receipt and refund hash. Show the restored two-dollar cap in the final beat.

> Now watch what happens when the owner changes the rules. The third order gets a one-dollar quote under the two-dollar cap. Before the agent pays, the owner drops the ENS limit to one cent. The signed quote still lets the payment reach escrow.
>
> Axion reads the new cap, blocks issuance, and refunds the full one USDC to the same wallet. Here’s the confirmed refund transaction. We checked the wallet balance and restored the original limit.

## 6 · 3:24–3:44 · Close on camera

**Show.** Return to your face for the first sentence. Then reveal the three results and the demo URL. Hold the final screen long enough to read.

> Two rewards settled. One payment refunded. The goal is simple. Give the agent enough to buy what you asked for, let the store use its usual checkout, and keep the spending rules in your hands. That’s Axion four-oh-two.

## What changes from the 2:22 cut

| Change | Edit |
| --- | --- |
| Lead with the purchase | Replace the old opening with checkout asking for a card and a $12 order becoming a $12 card limit. |
| Show both payment paths | Add the existing direct-card test evidence alongside the Tremendous reward footage. Label the test issuer separately from Tremendous sandbox. |
| Make Web2 concrete | Use one generic online checkout and a Stripe-powered store as illustrative examples. AWS is a cloud-billing use case to validate by account, charge, and accepted card. For in-person, use a brief mobile-wallet illustration labeled **Production use case**. |
| Keep the evidence | Reuse the dashboard, two settled-order receipts, private-link access graphic, cap change and full refund. Match every screen change to the new take. |

**Claims for the edit.** The test issuer demonstrates single-use behavior at the order amount. Tremendous provides sandbox gift-card or prepaid Visa claim links funded for the quoted value. Real merchant acceptance depends on the card, provider and checkout. Keep recurring subscriptions, network names beyond the demonstrated Visa product, and real merchant charges out of the proof footage. [Axion402 repository evidence](../../README.md) · [Tremendous sandbox](https://developers.tremendous.com/docs/sandbox-environment) · [Tremendous Virtual Visa](https://help.tremendous.com/hc/en-us/articles/41472271306387-Virtual-Visa-cards) · [AWS payment verification](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/manage-cc-verification.html)

[ETHGlobal Agentic Markets submission rules](https://ethglobal.com/events/agenticmarkets/info/details)
