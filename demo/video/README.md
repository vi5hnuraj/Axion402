# Axion402 ENS prize picture cut

This is the editable 2:38, 16:9 picture cut. It shows the real landing page, signed-in Overview, Agents, Orders, Decisions and Approvals, the public ENS dashboard, and the Lithic demo shop. The one-cent cap shot is a capture from the original Sepolia run. The cut includes full Sepolia transaction IDs and stays silent for the narrator’s recording. The [voiceover and shot list](../voiceover.txt) contains every line to record.

## Open the timeline

From the repository root, with Node 22+ and FFmpeg installed:

```powershell
npm exec --yes --package=hyperframes@0.10.15 -- hyperframes preview demo/video
```

`index.html` holds the composition, and `film.css` sets its type and layout. Each section is timed to the script. The receipts match test card ending `5941`. The [supporting attachment](../axion402-ens-support.pdf) and [proof manifest](../lithic-proof.json) contain the exact public hashes. Run `npm run demo:verify -- --lithic` from the repository root to verify them. [Public agent dashboard](https://axion402-lithic.ajnasnb.workers.dev/agents/shopper.axion402.eth) · [Demo shop](https://axion402-lithic.ajnasnb.workers.dev/demo-store)

The composition uses Space Grotesk under the [SIL Open Font License](assets/space-grotesk-LICENSE.txt) and GSAP 3.15.0 under the [GreenSock Standard License](https://gsap.com/standard-license/).
