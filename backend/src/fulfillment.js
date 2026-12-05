// Card and voucher fulfillment for Axion402.
// AES-256-GCM sealing at rest, HMAC-v3 callback verification, SSE order streaming.
import crypto from 'crypto';
import { db } from '../db.js';

// AES-256-GCM card number sealing at rest
export const sealCardNumber = (cardNumber) => {
  const key = crypto.createHash('sha256').update(process.env.CARD_SEAL_KEY || 'default-seal-key').digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(cardNumber, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  const authTag = cipher.getAuthTag();
  return { iv: iv.toString('base64'), encrypted, authTag: authTag.toString('base64') };
};

export constunsealCardNumber = (sealed) => {
  const key = crypto.createHash('sha256').update(process.env.CARD_SEAL_KEY || 'default-seal-key').digest();
  const iv = Buffer.from(sealed.iv, 'base64');
  const authTag = Buffer.from(sealed.authTag, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(sealed.encrypted, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// HMAC-v3 callback verification for webhook integrity
export const verifyHmacV3 = (signature, timestamp, body) => {
  const key = crypto.createHash('sha256').update(process.env.HMAC_V3_KEY || 'default-hmac-key').digest();
  const message = `${timestamp}.${body}`;
  const expected = crypto.createHmac('sha3-256', key).update(message).digest('hex');
  const constantTime = crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expected, 'hex')
  );
  const isValid = constantTime === 1;
  const notStale = Date.now() - Number(timestamp) < 5 * 60 * 1000; // 5 minutes
  return isValid && notStale;
};

// SSE order status stream helper
export const createOrderStatusEvent = (orderId, phase, error) => {
  return {
    type: 'order_status',
    orderId,
    phase,
    error,
    timestamp: Date.now(),
  };
};
