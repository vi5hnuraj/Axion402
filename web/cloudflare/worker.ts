import { getContext } from '@axion402/backend';
import app from 'vinext/server/fetch-handler';

export default {
  fetch(...args: Parameters<typeof app.fetch>) {
    const [request] = args;
    const url = new URL(request.url);
    const historicalApi = /^\/(?:api|v1|_next)(?:\/|$)/.test(url.pathname);
    if (url.hostname === 'axion402-lithic.ajnasnb.workers.dev' &&
        (request.method === 'GET' || request.method === 'HEAD') && !historicalApi) {
      const destination = new URL('https://axion402-tremendous.ajnasnb.workers.dev');
      destination.pathname = url.pathname;
      return Response.redirect(destination, 308);
    }
    return app.fetch(...args);
  },
  async scheduled() {
    const context = await getContext();
    const result = await context.orders.reconcileOpen();
    console.log(JSON.stringify({ event: 'orders_reconciled', ...result }));
  },
};
