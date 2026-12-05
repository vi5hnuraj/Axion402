// Constants for Axion402.
// Used across backend and SDK for consistent values.
export const CONSTANTS = {
  MAX_AMOUNT_USDC: 10000.00,
  MIN_AMOUNT_USDC: 0.01,
  DEFAULT_SPEND_LIMIT_USDC: 100.00,
  POLL_INTERVAL_MS: 3000,
  MAX_POLL_ATTEMPTS: 120, // 5 minutes at 3s intervals
  WEBHOOK_MAX_RETRIES: 4,
  WEBHOOK_BACKOFF_S: [30, 300, 1800],
  CARD_EXPIRY_MONTHS: 3,
  CARD_CVV_LENGTH: 3,
};
