# Axion402 ENS prize picture cut

This is the editable 2:54, 16:9 Lithic picture cut. The first ten seconds animate two $0.50 orders, the ENS cap change, and the payment returning from escrow. The next scene connects ENS identity and policy, Uniswap funding, Sepolia escrow, and Lithic sandbox checkout. The rest of the film follows that same rehearsal wallet through the verified orders, using live captures of the signed-in dashboard, public agent page, and demo shop. The cut includes full Sepolia transaction IDs and stays silent for the narrator’s recording. [Lithic voiceover and shot list](lithic-voiceover.txt) · [Current Tremendous script](../voiceover.txt)

## Open the timeline

From the repository root, with Node 22+ and FFmpeg installed:

```powershell
npm exec --yes --package=hyperframes@0.10.15 -- hyperframes preview demo/video
```

`index.html` holds the composition, and `film.css` sets its type and layout. The filmed checkout uses the sandbox card ending `9918`. Run `npm run demo:verify -- --rehearsal` to verify the swaps, payments, cap updates, and refund without credentials. [Rehearsal proof manifest](../rehearsal-proof.json) · [Public agent dashboard](https://axion402-lithic.ajnasnb.workers.dev/agents/rehearsal.axion402.eth) · [Demo shop](https://axion402-lithic.ajnasnb.workers.dev/demo-store)

The composition uses Space Grotesk under the [SIL Open Font License](assets/space-grotesk-LICENSE.txt) and GSAP 3.15.0 under the [GreenSock Standard License](https://gsap.com/standard-license/).
