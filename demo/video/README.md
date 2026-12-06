# Axion402 ENS prize picture cut

This is the editable 2:06, 16:9 picture cut. The nine shots use Axion402’s live dashboard and receipt captures and on-screen summaries of the verified Sepolia transactions. The matching [voiceover and shot list](../voiceover.txt) contains every line to record. The picture cut is silent for the narrator’s own recording.

## Open the timeline

From the repository root, with Node 22+ and FFmpeg installed:

```powershell
npm exec --yes --package=hyperframes@0.10.15 -- hyperframes preview demo/video
```

The composition is in `index.html`, and `film.css` sets its type and layout. Each section is timed to the script. The original shop rows match the test card ending in `1503`. The original order rows match `0xb8f98c3f…` and `0xbd1c3142…`. All screenshot URLs originate from the [public agent dashboard](https://axion402.ajnasnb.workers.dev/agents/shopper.axion402.eth) and [demo shop](https://axion402.ajnasnb.workers.dev/demo-store). Run `npm run demo:verify` from the repository root for the on-chain proof.

Reference for pacing and the dashboard/agent split. [Cards402’s Stellar Agentic Hackathon demo](https://www.youtube.com/watch?v=bVAqLjRDGq4&t=9s)

The composition uses Space Grotesk under the [SIL Open Font License](assets/space-grotesk-LICENSE.txt) and GSAP 3.15.0 under the [GreenSock Standard License](https://gsap.com/standard-license/).
