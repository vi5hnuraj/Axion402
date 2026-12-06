# Axion402 · demo transcript

## 0:00 · The checkout gap

Your AI agent finds what you asked for. Then checkout asks for a card. The agent has crypto. Handing it your personal card or wallet keys gives one bad prompt or a retry loop access to money beyond the purchase. Axion402 gives the agent a single-use virtual card with a limit set to the checkout total. Twelve-dollar order, twelve-dollar limit. The agent funds it with USDC. An eligible store sees a regular card payment.

## 0:32 · Agent setup and ENS rules

In the dashboard, the owner creates an agent and links its wallet with one command. The wallet key stays with the agent. ENS text records hold the owner’s rules. How much can the agent spend per order? How much per day? Which merchants are allowed?

## 0:50 · Quote, funding and escrow

The agent sends its exact checkout total through our SDK or MCP tools. If its wallet is short on USDC, Uniswap can swap ETH for the shortfall. Sepolia escrow holds the test USDC. Before issuing anything, Axion reads ENS again. If the order qualifies, there are two ways to fulfill it.

## 1:15 · The single-use card test

For direct checkout, our test issuer approved a 50-cent purchase and declined a second charge after the card reached its limit.

## 1:25 · Tremendous sandbox rewards

For rewards, Tremendous issues a private claim link for an eligible gift card, like Amazon, or a prepaid Visa funded for the order amount. Think of a Stripe-powered store that accepts prepaid cards. Eligible production cards could also support tap-to-pay at a local shop through a mobile wallet.

## 1:46 · Two settled orders

Here’s the Tremendous flow on Sepolia. The agent requests a $1 prepaid Visa reward under a $2 cap. Its wallet pays USDC into escrow. Tremendous creates the sandbox reward, and escrow settles. Here are the payment and settlement hashes. The same agent places a $1.25 order. It settles separately. Public receipts show amounts, statuses, and transaction IDs. Only the buyer or the account that verified the buyer’s wallet can open the private link. We also issued an Amazon gift card in the sandbox and verified a retry returned the same reward.

## 2:21 · The cap change and full refund

Now watch what happens when the owner changes the rules. The third order gets a $1 quote under a $2 cap. Before the agent pays, the owner drops the ENS limit to one cent. The signed quote still lets the payment reach escrow. Axion reads the new cap and blocks issuance. It refunds the full one USDC to the same wallet. Here’s the confirmed refund transaction. We checked the wallet balance and restored the original limit.

## 2:50 · Closing

Two rewards settled. One payment refunded. Give the agent enough to buy what you asked for. Let the store use its usual checkout and keep the spending rules in your hands. That’s Axion402.
