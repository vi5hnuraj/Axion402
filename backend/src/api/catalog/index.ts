// API route: GET /v1/catalog
import { catalog } from '../../vouchers/catalog.js';

export const getCatalog = async (req, res) => {
  try {
    res.send({ catalog });
  } catch (err) {
    console.error('[catalog] error:', err);
    res.code = 500;
    res.send({ error: 'service_temporarily_unavailable' });
  }
};
