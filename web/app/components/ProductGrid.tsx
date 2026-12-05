export interface ProductGridProps {
  catalog: Record<string, { sku: string; brand: string; usdcAmount: string }>;
}

export default function ProductGrid({ catalog }: ProductGridProps) {
  return (
    <div className="grid grid-cols-2 gap-6">
      {Object.entries(catalog).map(([sku, product]) => (
        <div key={sku} className="border rounded p-4 hover:border-blue-500 transition-colors">
          <h3 className="font-medium">{product.brand}</h3>
          <p>{product.usdcAmount} USDC</p>
          <button className="mt-2 w-full bg-blue-600 text-white py-2 rounded">
            Redeem
          </button>
        </div>
      ))}
    </div>
  );
}
