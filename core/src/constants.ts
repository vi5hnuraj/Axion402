export const PROTOCOL = 'axion402';
export const PROTOCOL_VERSION = 'v1';

export const SEPOLIA_CHAIN_ID = 11155111;
/** Circle's USDC on Ethereum Sepolia. */
export const SEPOLIA_USDC = '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as const;
export const USDC_DECIMALS = 6;

/** How long a signed payment quote stays payable. */
export const QUOTE_TTL_SECONDS = 300;
/** Extra time before an unpaid order is marked expired, to cover block delay. */
export const QUOTE_EXPIRY_GRACE_SECONDS = 120;
/** Must match AxionEscrow.PAYER_REFUND_DELAY. */
export const PAYER_REFUND_DELAY_SECONDS = 30 * 60;

/** Allowed clock difference for signed agent requests. */
export const SIGNATURE_WINDOW_MS = 2 * 60 * 1000;

/** Global bounds on one order, in US cents, whatever the ENS caps say. */
export const MIN_ORDER_CENTS = 50;
export const MAX_ORDER_CENTS = 50_000;

/** Reads of an order move it forward at most this often. */
export const RECONCILE_THROTTLE_MS = 5_000;
/** Card creation attempts before the order is refunded. */
export const MAX_ISSUE_ATTEMPTS = 3;
/** Refused orders in a row before the service places a hold (if it holds the role). */
export const HOLD_AFTER_REFUSALS = 3;

export const HEADERS = {
  agent: 'x-axion-agent',
  timestamp: 'x-axion-timestamp',
  signature: 'x-axion-signature',
  idempotency: 'idempotency-key',
} as const;
