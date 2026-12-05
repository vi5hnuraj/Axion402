// Backend API entry point for Axion402.
// Starts Fastify server with all routes and listeners.
import Fastify from 'fastify';
import fp from 'fastify-plugin';
import { createOrder } from './api/orders/index.js';
import { getUsage } from './api/usage/index.js';
import { getCatalog } from './api/catalog/index.js';
import { initDb } from './db.js';
import { env } from './env.js';

const start = async () => {
  const fastify = Fastify({
    logger: true,
    trustProxy: true,
  });

  // Register plugins
  await fastify.register(fp, { prefix: '/v1' });

  // Routes
  fastify.post('/orders', {}, createOrder);
  fastify.get('/usage', {}, getUsage);
  fastify.get('/catalog', {}, getCatalog);

  // Default health check
  fastify.get('/', async () => ({ status: 'ok', service: 'axion402' }));

  // Start listening
  const port = Number(process.env.PORT || '4000');
  await fastify.listen({ port, host: '0.0.0.0' });
  console.log(`🚀 Axion402 backend listening on http://0.0.0.0:${port}`);
};

start().catch((err) => {
  fastify.log.error(err);
  process.exit(1);
});
