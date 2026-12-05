// SDK configuration for Axion402.
// Reads env vars and provides defaults.
export const config = {
  apiBaseUrl: process.env.AXION402_API_BASE_URL || 'http://localhost:4000',
  apiKey: process.env.AXION402_API_KEY || '',
};
