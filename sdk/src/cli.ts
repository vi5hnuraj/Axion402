// CLI commands for Axion402 SDK.
// Usage: npx tsx sdk/src/cli.ts <command> [args]
import { config } from './config.js';

if (process.argv[2] === 'onboard') {
  const address = config.apiKey ? 'API key set' : 'No API key';
  console.log(`Axion402 onboard — API key: ${address}`);
  process.exit(0);
}

if (process.argv[2] === 'budget') {
  const usage = config.apiKey ? 'Checking budget...' : 'No API key';
  console.log(`Axion402 budget — ${usage}`);
  process.exit(0);
}

console.log('Axion402 CLI — available: onboard, budget');
process.exit(1);
