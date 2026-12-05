// Writes the Ignition parameters for the Sepolia escrow deploy from .env.local:
// operator = the address of OPERATOR_PRIVATE_KEY, treasury = TREASURY_ADDRESS.
import { writeFileSync } from 'node:fs';
import { getAddress } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { need, needKey } from './lib/env';

const params = {
  AxionEscrowModule: {
    usdc: getAddress(process.env.USDC_ADDRESS || '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238'),
    operator: privateKeyToAccount(needKey('OPERATOR_PRIVATE_KEY')).address,
    treasury: getAddress(need('TREASURY_ADDRESS')),
  },
};
writeFileSync('evm/ignition/parameters.sepolia.json', JSON.stringify(params, null, 2) + '\n');
console.log(params);
