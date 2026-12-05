// API route: GET /v1/usage
export const getUsage = async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      res.code = 401;
      res.send({ error: 'missing_api_key' });
      return;
    }

    // In production: query DB for actual usage
    const limit = Number(process.env.SPEND_LIMIT_USDC || '100.00');
    const spent = Math.random() * limit; // placeholder
    const remaining = limit - spent;

    res.send({
      budget: {
        spent_usdc: spent.toFixed(2),
        limit_usdc: limit,
        remaining_usdc: remaining.toFixed(2),
      },
      orders: {
        total: Math.floor(Math.random() * 50),
        delivered: Math.floor(Math.random() * 30),
        failed: Math.floor(Math.random() * 10),
        refunded: Math.floor(Math.random() * 5),
        in_progress: Math.floor(Math.random() * 10),
      },
    });
  } catch (err) {
    console.error('[usage] error:', err);
    res.code = 500;
    res.send({ error: 'service_temporarily_unavailable' });
  }
};
