// Copies the escrow ABI from the Hardhat build into core/src/abi.ts.
// Run after `npm run build -w evm`: node scripts/gen-abi.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const artifact = JSON.parse(
  readFileSync(new URL('../evm/artifacts/contracts/AxionEscrow.sol/AxionEscrow.json', import.meta.url), 'utf8'),
);
const out =
  '// Generated from evm/artifacts/contracts/AxionEscrow.sol/AxionEscrow.json. Do not edit by hand.\n' +
  '// Regenerate with: node scripts/gen-abi.mjs\n' +
  `export const escrowAbi = ${JSON.stringify(artifact.abi, null, 2)} as const;\n`;
writeFileSync(new URL('../core/src/abi.ts', import.meta.url), out);
console.log(`Wrote ${artifact.abi.length} ABI entries to core/src/abi.ts`);
