/** Items sold by the demo shop. Prices in US cents. */
export const SHOP_PRODUCTS = [
  { sku: 'sticker-pack', name: 'Sticker pack', priceCents: 50 },
  { sku: 'coffee-mug', name: 'Coffee mug', priceCents: 800 },
  { sku: 'field-notebook', name: 'Field notebook', priceCents: 1200 },
  { sku: 'studio-headphones', name: 'Studio headphones', priceCents: 5000 },
] as const;

export type ShopSku = (typeof SHOP_PRODUCTS)[number]['sku'];

export function findShopProduct(sku: string) {
  return SHOP_PRODUCTS.find((p) => p.sku === sku) ?? null;
}

/** Illustrative gift voucher catalog. Availability depends on a fulfillment provider. */
export const VOUCHER_CATALOG = [
  { sku: 'amazon-us-25', brand: 'Amazon', description: 'Amazon.com gift card - $25', priceCents: 2500 },
  { sku: 'amazon-us-100', brand: 'Amazon', description: 'Amazon.com gift card - $100', priceCents: 10000 },
  { sku: 'stripe-us-10', brand: 'Stripe', description: 'Stripe gift card - $10', priceCents: 1000 },
] as const;
