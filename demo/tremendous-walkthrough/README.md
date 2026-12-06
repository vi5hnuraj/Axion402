# Axion402 Tremendous walkthrough

The 2:44 picture cut shows the deployed app, the Agents dashboard, the live ENS rules, two settled Tremendous Visa orders, and a full refund on the Tremendous path after the ENS cap changed. The two earlier reward types shown separately were provider sandbox checks. All order and policy screenshots come from Axion402. The cut reserves the audio for human narration. [Word-for-word webcam read-through](RECORDING.md) · [Production shot list](../voiceover.txt) · [ETHGlobal submission guidance](https://ethglobal.com/events/agenticmarkets/info/details)

The two settled orders spent 1.00 and 1.25 Sepolia USDC. The third paid order received its full 1.00 USDC back before a reward was issued. The demo restored the original $2.00 cap. [Public receipt and decisions](https://axion402-tremendous.ajnasnb.workers.dev/agents/shopper.axion402.eth) · [Cap change](https://sepolia.etherscan.io/tx/0xe3fa0cb313bf351eb9abb3152ee67a1282f439c3cfd71721f814d708546e4eac) · [Refund](https://sepolia.etherscan.io/tx/0xbf806baefd95bb17ce4c8200f3e96a83c8e4382f3562000cc00369e2fce35e2a) · [Cap restoration](https://sepolia.etherscan.io/tx/0x25ec2ce1c8de012d763fdb33b45966bacea5c2e604d61ceeacdc8a45ba9594e9)

From the repository root after `npm install`, verify the public Sepolia evidence without a wallet or keys:

```powershell
node demo/tremendous-walkthrough/verify.mjs
```

To render the editable picture cut:

```powershell
npm exec --yes --package=hyperframes@0.10.15 -- hyperframes render demo/tremendous-walkthrough --fps 24 --quality standard --output Axion402-Tremendous-2m44-Picture-Cut.mp4
```

The composition uses Space Grotesk under the [SIL Open Font License](assets/space-grotesk-LICENSE.txt) and GSAP 3.15.0 under the [GreenSock Standard License](https://gsap.com/standard-license/).
