# Axion402 walkthrough: voiceover script

Picture cut: `demo/video/axion402-walkthrough.mp4`, 2:58, 16:9, 1080p, silent. No music.
Voiceover: about 400 words at a calm pace. Read only the **VO** lines. Each line starts at the time shown.

Say "AX-ee-on four-oh-two", "E N S", "seh-POH-lee-uh", "LITH-ik".

---

## 1. Hook (0:00 – 0:12)

**ON SCREEN** The agent's wallet with zero USDC and no card, beside the shop's card form.

**VO** "An AI agent can hold crypto. But online shops take cards. And nobody wants to hand an agent a card with no limit."

## 2. What it is (0:12 – 0:27)

**ON SCREEN** The Axion402 home page.

**VO** "This is Axion four-oh-two. The agent pays in crypto and gets a test card capped at that one purchase. The owner sets the spending rules in E N S, so they can change them at any time."

## 3. The owner sets up an agent (0:27 – 0:55)

**ON SCREEN** 0:27 the New agent form. 0:36 the one-time setup line. 0:44 the agent's terminal. 0:49 the live setup steps.

**VO** "I create an agent in the dashboard: its E N S name, a two-dollar limit per card, and a daily limit. I get a setup line that works once. The agent runs it, signs with its own wallet, and links itself. There are no API keys. The dashboard then checks the wallet, the E N S rules and the funding, live."

## 4. The agent buys something (0:55 – 1:25)

**ON SCREEN** 0:55 the Uniswap swap. 1:07 the quote and the escrow settlement. 1:15 the shop's approved receipt.

**VO** "Now the agent buys a fifty-cent sticker pack. It has no U S D C, so Uniswap swaps exactly the missing fifty cents. The server checks the E N S rules and quotes a price. The money goes into escrow on Sepolia. Only then is the card issued, and the shop approves the charge."

## 5. Two ways to pay a merchant (1:25 – 1:40)

**ON SCREEN** A diagram: one escrow and one rule check, then a test card or a sandbox reward.

**VO** "Some merchants sell their own gift cards. For those, Axion buys a sandbox reward instead of a card. It's the same escrow and the same E N S rules, and the agent doesn't have to choose."

## 6. The owner changes the rule mid-order (1:40 – 2:15)

**ON SCREEN** 1:40 the cap drops from $2.00 to $0.01. 1:52 the order is paid, then blocked. 2:03 the refund.

**VO** "Here's the part that matters. The agent gets a second quote. Before it pays, I lower the cap in E N S to one cent. The agent still pays, because its quote is valid. But Axion reads E N S again before issuing anything. The new rule blocks the order, and escrow sends every cent back to the agent's wallet. That refund is a real Sepolia transaction."

## 7. What the owner sees (2:15 – 2:40)

**ON SCREEN** 2:15 Orders. 2:21 Audit log. 2:27 Approvals. 2:33 Overview.

**VO** "The owner sees everything in one place. Orders show where the money went. The audit log shows which rule applied, and at which block. Bigger purchases wait here for approval. And the overview shows what each agent has spent."

## 8. Close (2:40 – 2:58)

**ON SCREEN** The live URL and the verify command.

**VO** "Everything you saw ran on Sepolia with sandbox cards. Nothing here spends real money yet. Open the live dashboard, or run one command from the repo to check every transaction yourself. Axion four-oh-two: crypto in, a card out, and the owner stays in control."

---

## Recording the voice

- Record each scene as its own take and leave one second of silence before and after.
- Lay each take at its start time. If a take runs long, trim words; do not speed up the picture.
- To re-render the picture: `npm exec --yes --package=hyperframes@0.10.15 -- hyperframes render demo/video -c walkthrough.html -o demo/video/axion402-walkthrough.mp4`
