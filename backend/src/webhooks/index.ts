// Webhook sender for Axion402.
// Signs payloads with HMAC-v3 and retries with exponential backoff.
import crypto from 'crypto';

export const sendWebhook = async (url, payload) => {
  const timestamp = Date.now().toString();
  const signature = crypto
    .createHmac('sha256', process.env.HMAC_V3_KEY || 'default-hmac-key')
    .update(`${timestamp}.${JSON.stringify(payload)}`)
    .digest('hex');

  const headers = {
    'Content-Type': 'application/json',
    'X-Axion402-Signature': `sha256=${signature}`,
    'X-Axion402-Timestamp': timestamp,
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (err) {
    console.error('[webhook] send failed:', err.message);
    return false;
  }
};

export const retryWebhook = async (url, payload, maxRetries = 3) => {
  const backoff = [30, 300, 1800]; // seconds
  for (let i = 0; i <= maxRetries; i++) {
    const ok = await sendWebhook(url, payload);
    if (ok) return true;
    if (i < maxRetries) {
      await new Promise((r) => setTimeout(r, backoff[i] * 1000));
    }
  }
  return false;
};
