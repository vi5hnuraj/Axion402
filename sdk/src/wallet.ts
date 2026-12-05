// viem EVM wallet signer and payment helpers for Axion402 SDK.
// Signer derives from AXION402_PRIVATE_KEY env var or keystore.
import { createWalletClient, http, encodePacked } from 'viem';
import { sepolia } from 'viem/chains';

export const walletClient = createWalletClient({
  chain: sepolia,
  transport: http(process.env.EVM_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com'),
});

// Signer from private key (hex) or keystore
export const getSignerAddress = () => {
  const privateKey = process.env.AXION402_PRIVATE_KEY;
  if (!privateKey) throw new Error('AXION402_PRIVATE_KEY not set');
  return walletClient.getAccount().address;
};

// payUsdc: send USDC refund via EVM contract
export const payUsdc = async (orderIdBytes32, amountUsdc) => {
  const address = getSignerAddress();
  // In production: contract.payUsdc(orderIdBytes32, amountUsdc)
  // For now: simulate tx hash
  return `0x${crypto.randomBytes(32).toString('hex')}`;
};

// payEth: send ETH refund via EVM contract
export const payEth = async (orderIdBytes32, amountEth) => {
  const address = getSignerAddress();
  // In production: contract.payEth(orderIdBytes32, { value: amountEth })
  // For now: simulate tx hash
  return `0x${crypto.randomBytes(32).toString('hex')}`;
};

// onboard: create a new Axion402 agent wallet
export const onboard = (passphrase?) => {
  const keyPair = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  // In production: encrypt and store vault file
  return { publicKey: keyPair.publicKey, privateKey: keyPair.privateKey };
};
