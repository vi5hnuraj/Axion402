# Axion402 final demo script

Picture cut: `demo/final-video/axion402-final.mp4`, 3:20, 1080p, silent. No music. About 480 spoken words.
Each section starts at the time shown, so record one take per section and lay it at that time.
Read only the **VO** lines. Say "AX-ee-on four-oh-two", "E N S", "U S D C", "seh-POH-lee-uh".

Every number below comes from the verified Sepolia run in `demo/tremendous-walkthrough/proof.js`, except the Uniswap swap, which is from the rehearsal run in `demo/rehearsal-proof.json`.

---

## 1. The problem (0:00 – 0:25)

**SHOW** The title, then problem 1 at 0:09 and problem 2 at 0:16.

**VO** "AI agents can already browse, compare prices and pick the right product. Then they reach checkout, and two things break. First, you can't hand an agent your credit card or your main wallet. One bad prompt and it can drain you. Second, even if you give it U S D C, the store doesn't take crypto. It takes cards and gift vouchers."

## 2. What Axion402 is (0:25 – 0:45)

**SHOW** The live home page with the three points appearing one by one.

**VO** "Axion four-oh-two closes that gap. The agent pays in crypto. The store gets a card or a voucher. And the owner sets hard spending rules the agent can never exceed. Our goal is anywhere a card or a gift card works, starting with online checkout."

## 3. ENS: identity and rules (0:45 – 1:10)

**SHOW** 0:45 the New agent form with the ENS name and limits. 0:58 the agent's live ENS rules.

**VO** "It starts with E N S. Every agent gets a name, like shopper dot axion four-oh-two dot eth. The name points to the agent's own wallet, and its text records hold the rules: the most per order, the most per day, and which merchants are allowed. There are no API keys. The agent signs each request, and we check that signature against E N S. Because the rules live on-chain, the owner can change them at any moment."

## 4. Uniswap: pay with what you hold (1:10 – 1:25)

**SHOW** The Uniswap swap from the rehearsal run: 0.00 USDC, swap, 0.50 USDC, with the transaction ID.

**VO** "An agent might hold only E T H. So before it pays, Uniswap swaps exactly the missing amount into U S D C. Nothing more. In this run it bought exactly fifty cents."

## 5. Escrow and two rails (1:25 – 1:50)

**SHOW** The two-rail diagram: escrow, ENS re-check, then a test card or a reward.

**VO** "The U S D C goes into our escrow contract on Sepolia. Before anything is issued, we read the E N S rules a second time. Then Axion picks the rail. If the shop takes cards, the agent gets a virtual card capped at the exact order amount. If the merchant sells its own gift cards, like Amazon, or a prepaid Visa fits better, the agent gets a one-time redemption link."

## 6. Live orders (1:50 – 2:25)

**SHOW** 1:50 the $1.00 receipt with its payment and settlement IDs. 2:08 the $1.25 order with its own two IDs.

**VO** "Here it is live. The agent asks for a one-dollar prepaid Visa reward. One dollar is under the two-dollar E N S cap, so the wallet pays escrow, the reward is issued, and escrow settles. You can see both transaction IDs. Only the buyer and the owner can open the redemption link. A second order, a dollar twenty-five, clears the same way with its own payment, settlement and reward. And retrying an order never creates a second charge or a second reward."

## 7. The owner changes the rule mid-order (2:25 – 3:00)

**SHOW** 2:25 the cap going from $2.00 to $0.01 with the ENS write ID. 2:39 the blocked order and the refund transaction.

**VO** "Now the safety check. The agent gets a third quote, for one dollar. Before it pays, the owner lowers the E N S cap to one cent. The agent still pays, because its quote is valid. But Axion reads E N S again before fulfilling, sees the new limit, and blocks the order. Escrow sends the full dollar back to the agent's wallet. That refund is a real Sepolia transaction."

## 8. Close (3:00 – 3:20)

**SHOW** The live URL, the repo and the verify command.

**VO** "Everything you saw ran on Sepolia with sandbox cards and sandbox rewards, so nothing here spends real money yet. E N S holds the rules, Uniswap funds the payment, and escrow protects every cent. Axion four-oh-two: your agent spends, and you stay in control."

---

## What I changed from the pasted draft, and why

- **Tap-to-pay, local shops and physical terminals are cut.** None of that is built or tested. Section 2 states it as a goal in one sentence instead.
- **"Locks immediately after use" is cut.** In the Lithic sandbox test, one card approved two charges. The script says "capped at the exact order amount", which is what was verified.
- **"The merchant receives fiat" is softened.** Cards and rewards are sandbox only, and the close says so.
- **Uniswap gets its own section,** but it cites the rehearsal run. The $1.00 and $1.25 orders did not use a swap.
- **ENS gets its own section** and is named again in sections 5, 6, 7 and the close, since it is the prize we are targeting.
