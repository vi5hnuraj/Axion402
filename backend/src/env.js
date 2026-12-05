// Environment validation and configuration for Axion402 backend.
export const env = process.env;

export const validateEnv = () => {
  const required = ['AXION402_API_KEY', 'EVM_CHAIN_ID'];
  const missing = required.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
  return true;
};

export const config = {
  apiBaseUrl: env.API_BASE_URL || 'http://localhost:4000',
  evmChainId: parseInt(env.EVM_CHAIN_ID || '11155111', 10),
  evmRpcUrl: env.EVM_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com',
  evmUsdcAddress: env.EVM_USDC_ADDRESS || '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
  voucherProvider: env.VOUCHER_PROVIDER || 'mock',
  tremendousApiKey: env.TREMENDOUS_API_KEY,
  voucherRecipientEmail: env.VOUCHER_RECIPIENT_EMAIL,
};
