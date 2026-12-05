// Shared event emitter for order status updates.
// Used by SSE streaming and webhook delivery.
import { EventEmitter } from 'events';

export const orderEvents = new EventEmitter();

export const emitOrderReady = (orderId, card) => {
  orderEvents.emit('order:ready', { orderId, card });
};

export const emitOrderFailed = (orderId, error) => {
  orderEvents.emit('order:failed', { orderId, error });
};

export const emitOrderRefunded = (orderId, txHash) => {
  orderEvents.emit('order:refunded', { orderId, txHash });
};
