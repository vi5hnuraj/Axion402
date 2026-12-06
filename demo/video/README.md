# Axion402 ENS prize picture cut

This is the editable 2:54, 16:9 picture cut. It shows the live landing page, signed-in Overview, Agents, Orders, Decisions and Approvals, the public ENS dashboard, and the Lithic demo shop. The one-cent cap shot comes from the original Sepolia run. The Uniswap segment shows the confirmed exact-output swap and the Lithic receipt for the funding agent. The cut includes full Sepolia transaction IDs and stays silent for the narrator’s recording. The [voiceover and shot list](../voiceover.txt) contains every line to record.

## Open the timeline

From the repository root, with Node 22+ and FFmpeg installed:

```powershell
npm exec --yes --package=hyperframes@0.10.15 -- hyperframes preview demo/video
```

`index.html` holds the composition, and `film.css` sets its type and layout. Each section is timed to the script. The ENS sequence uses test card ending `5941`, and the funding sequence uses card ending `3009`. Verify the ENS transactions with `npm run demo:verify -- --lithic` from the repository root. [Supporting attachment](../axion402-ens-support.pdf) · [ENS proof manifest](../lithic-proof.json) · [Uniswap swap](https://sepolia.etherscan.io/tx/0x863107306a77f45beaa391b4f14dccb6cafbb0444f30197c45a5cb2001010756) · [Demo shop](https://axion402-lithic.ajnasnb.workers.dev/demo-store)

The composition uses Space Grotesk under the [SIL Open Font License](assets/space-grotesk-LICENSE.txt) and GSAP 3.15.0 under the [GreenSock Standard License](https://gsap.com/standard-license/).
