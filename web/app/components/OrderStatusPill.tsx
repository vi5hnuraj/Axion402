import { OrderStatusPillProps } from '@/app/dashboard/_ui';

export default function OrderStatusPill({ orderId, phase, amountUsdc, amountEth, txHash }: OrderStatusPillProps) {
  const phaseLabels: Record<string, string> = {
    awaiting_payment: 'Awaiting',
    processing: 'Processing',
    ready: 'Ready',
    failed: 'Failed',
    refunded: 'Refunded',
    rejected: 'Rejected',
    expired: 'Expired',
  };

  const phaseColor: Record<string, string> = {
    awaiting_payment: 'gray',
    processing: 'yellow',
    ready: 'green',
    failed: 'red',
    refunded: 'blue',
    rejected: 'red',
    expired: 'gray',
  };

  return (
    <div className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium border transition-colors">
      <span className="bg-gray-200 text-gray-800 mr-1">{phaseLabels[phase] || phase}</span>
      {phaseColor[phase] && `<span className="bg-${phaseColor[phase]}-100 text-${phaseColor[phase]}-800 ml-1 rounded w-2 h-2 animate-pulse" />`}
      <span className="text-gray-300 ml-2">{orderId.substring(0, 6)}...</span>
      {amountUsdc && `<span className="text-gray-400 ml-2">USDC:{amountUsdc}</span>`}
      {amountEth && `<span className="text-gray-400 ml-2">ETH:{amountEth}</span>`}
    </div>
  );
}
