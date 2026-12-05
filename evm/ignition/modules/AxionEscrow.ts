import { buildModule } from '@nomicfoundation/hardhat-ignition/modules';

// Circle's USDC on Ethereum Sepolia.
const SEPOLIA_USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238';

export default buildModule('AxionEscrowModule', (m) => {
  const usdc = m.getParameter('usdc', SEPOLIA_USDC);
  const operator = m.getParameter<string>('operator');
  const treasury = m.getParameter<string>('treasury');

  const escrow = m.contract('AxionEscrow', [usdc, operator, treasury]);

  return { escrow };
});
