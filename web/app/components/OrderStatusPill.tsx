export interface OrderStatusPillProps {
  orderId: string;
  phase: string;
  amountUsdc?: string | null;
  amountEth?: string | null;
  txHash?: string | null;
}

const phaseLabels: Record<string, string> = {
  awaiting_approval: 'Needs approval',
  awaiting_payment: 'Awaiting',
  paid: 'Processing',
  processing: 'Processing',
  ready: 'Ready',
  failed: 'Failed',
  refunded: 'Refunded',
  rejected: 'Rejected',
  expired: 'Expired',
};

const phaseDot: Record<string, string> = {
  awaiting_approval: 'bg-amber-400',
  awaiting_payment: 'bg-gray-400',
  paid: 'bg-yellow-400 animate-pulse',
  processing: 'bg-yellow-400 animate-pulse',
  ready: 'bg-green-500',
  failed: 'bg-red-500',
  refunded: 'bg-blue-500',
  rejected: 'bg-red-500',
  expired: 'bg-gray-500',
};

export default function OrderStatusPill({ orderId, phase, amountUsdc, amountEth }: OrderStatusPillProps) {
  return (
    <div className="inline-flex items-center rounded-full border border-gray-700 px-3 py-1 text-xs font-medium">
      <span className={`mr-2 h-2 w-2 rounded-full ${phaseDot[phase] ?? 'bg-gray-500'}`} />
      <span>{phaseLabels[phase] ?? phase}</span>
      <span className="ml-2 text-gray-400">{orderId.substring(0, 10)}…</span>
      {amountUsdc && <span className="ml-2 text-gray-400">{amountUsdc} USDC</span>}
      {amountEth && <span className="ml-2 text-gray-400">{amountEth} ETH</span>}
    </div>
  );
}
