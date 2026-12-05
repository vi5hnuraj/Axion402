import { ReactComponent as SvgLogo } from '@/assets/axion.svg';

export interface SpendChartProps {
  data: Array<{ orderId: string; amountUsdc: string; phase: string; date: string }>;
}

export default function SpendChart({ data }: SpendChartProps) {
  const totalSpent = data
    .filter(d => d.phase === 'ready' || d.phase === 'refunded')
    .reduce((sum, d) => sum + Number(d.amountUsdc), 0);

  return (
    <section className="bg-gray-900 rounded-xl p-6 min-h-[200px]">
      <h3 className="font-bold text-lg text-white mb-4">Spend Summary</h3>
      <div className="flex justify-between items-end text-sm text-gray-400">
        <span>Total Spent</span>
        <span>${totalSpent.toFixed(2)} USDC</span>
      </div>
      {data.map((d, i) => (
        <div key={i} className="w-full bg-gray-800 rounded my-2 h-4">
          <div
            className="h-full rounded"
            style={{
              width: `${(Number(d.amountUsdc) / Math.max(totalSpent, 1)) * 100}%`,
              background: d.phase === 'ready' ? '#22c55e' : d.phase === 'refunded' ? '#3b82f6' : '#6b7280',
            }}
          />
        </div>
      ))}
    </section>
  );
}
