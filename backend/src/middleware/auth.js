// API Key authentication middleware for Axion402 backend.
// Validates the X-Api-Key header against the configured API key.
import { config } from '../env.js';

let cachedKey: string | null = null;
let legacyCount: number = 0;

export const requireAuth = (req, res, next) => {
  const key = req.header('X-Api-Key');
  if (!key) {
    return res.status(401).json({ error: 'missing_api_key' });
  }
  if (key !== config.apiKey) {
    return res.status(401).json({ error: 'invalid_api_key' });
  }
  req.user = { id: key, email: key };
  next();
};

export const rateLimit = (maxRequests = 60, windowMs = 60000) => {
  const requests: Map<string, number> = new Map();
  return (req, res, next) => {
    const ip = req.ip || 'unknown';
    const count = requests.get(ip) || 0;
    if (count >= maxRequests) {
      return res.status(429).json({ error: 'rate_limit_exceeded' });
    }
    requests.set(ip, count + 1);
    // Clean up old entries every window
    setTimeout(() => {
      requests.delete(ip);
    }, windowMs);
    next();
  };
};
