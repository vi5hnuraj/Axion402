import { getContext } from '@axion402/backend';
import app from 'vinext/server/fetch-handler';

export default {
  fetch: app.fetch,
  async scheduled() {
    const context = await getContext();
    const result = await context.orders.reconcileOpen();
    console.log(JSON.stringify({ event: 'orders_reconciled', ...result }));
  },
};
