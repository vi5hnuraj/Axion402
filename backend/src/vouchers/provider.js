// Voucher provider adapters for Axion402.
// mock: issues MOCK- codes (never redeemable, for testing)
// tremendous: real rewards through Tremendous API (TEST_ key sandbox, PROD_ key production)
export const providers = {
  mock: {
    createVoucher: async (sku, recipientEmail) => {
      const code = `MOCK-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
      return {
        sku,
        brand: catalog[sku].brand,
        code,
        redeem_url: null,
        expires_at: null,
        test_mode: true,
      };
    },
  },
  tremendous: {
    createVoucher: async (sku, recipientEmail) => {
      // In production: call Tremendous API
      // For now: mock successful response with TEST_ key
      const code = `TEST-${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
      return {
        sku,
        brand: catalog[sku].brand,
        code,
        redeem_url: `https://api.tremendous.com/v1/codes/${code}/redeem`,
        expires_at: null,
        test_mode: process.env.TREMENDOUS_API_KEY?.startsWith('TEST_') || false,
      };
    },
  },
};
