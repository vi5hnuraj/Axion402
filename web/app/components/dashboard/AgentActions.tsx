'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CopyButton from '@/app/components/dashboard/CopyButton';
import Icon from '@/app/components/dashboard/Icon';
import ApprovalButtons from '@/app/components/ApprovalButtons';
import { ensAgentCommand } from '@/app/lib/agent-state';
import { ENS_APP_URL } from '@/app/lib/format';
import type { Hex } from 'viem';

/** Opens a panel that turns new limits into the ENS update the owner signs. */
export function ChangeLimits({ ensName, address, cardCap, dailyCap, approveAbove }: { ensName: string; address: string | null; cardCap: string; dailyCap: string; approveAbove: string | null }) {
  const [open, setOpen] = useState(false);
  const [card, setCard] = useState(cardCap);
  const [daily, setDaily] = useState(dailyCap);
  const [approve, setApprove] = useState(approveAbove ?? '');
  const command = ensAgentCommand(ensName, address, card || '0', daily || '0', approve || null);
  const pause = `npm run ens -- status ${ensName} paused`;
  return (
    <>
      <button type="button" className="btn btn-ghost w-full !py-2 !text-sm" onClick={() => setOpen(true)}>
        Change limits
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Change limits">
          <button type="button" aria-label="Close" className="absolute inset-0 bg-[#1b1535]/25" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-full max-w-[460px] flex-col border-l border-[var(--line)] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
              <h2 className="font-semibold">Change limits</h2>
              <button type="button" onClick={() => setOpen(false)} className="rounded-md p-1 text-[var(--muted)] hover:bg-zinc-100" aria-label="Close">
                <Icon name="close" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              <p className="text-sm text-[var(--muted)]">
                Limits live in {ensName}’s ENS records, so the owner signs the change. The server reads the new values on the next order, and again before a card is issued.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium">Most per card</span>
                  <input className="field mt-1.5" inputMode="decimal" value={card} onChange={(e) => setCard(e.target.value)} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Most per day</span>
                  <input className="field mt-1.5" inputMode="decimal" value={daily} onChange={(e) => setDaily(e.target.value)} />
                </label>
              </div>
              <label className="block">
                <span className="text-sm font-medium">Ask me to approve above</span>
                <input className="field mt-1.5" inputMode="decimal" placeholder="Optional" value={approve} onChange={(e) => setApprove(e.target.value)} />
              </label>
              <div className="rounded-lg border border-[var(--line)] bg-[#f6f4fd] p-3">
                <p className="break-all font-mono text-[0.78rem] leading-relaxed">{command}</p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <a className="link text-xs" href={`${ENS_APP_URL}/${ensName}`} target="_blank" rel="noreferrer">
                    Edit in the ENS app
                  </a>
                  <CopyButton value={command} />
                </div>
              </div>
              <div className="rounded-lg border border-[var(--line)] p-3">
                <p className="text-sm font-medium">Stop all spending</p>
                <p className="mt-1 text-xs text-[var(--muted)]">Pausing in ENS blocks new orders and refunds paid ones before a card is issued.</p>
                <div className="mt-2 flex items-center gap-2">
                  <p className="min-w-0 flex-1 break-all font-mono text-[0.75rem]">{pause}</p>
                  <CopyButton value={pause} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function RemoveAgent({ agentId, label }: { agentId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!window.confirm(`Remove ${label} from your dashboard? Its ENS records, wallet and orders stay as they are.`)) return;
    setBusy(true);
    const res = await fetch(`/api/agents/${agentId}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/dashboard/agents');
      router.refresh();
    } else {
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={remove} disabled={busy} className="text-xs text-[var(--muted)] underline-offset-2 hover:text-red-700 hover:underline">
      {busy ? 'Removing…' : 'Remove from dashboard'}
    </button>
  );
}

/** Approve or reject buttons that refresh the page afterwards. */
export function ApprovalRow({ orderId, service, approver }: { orderId: string; service: string; approver: string | null }) {
  const router = useRouter();
  return <ApprovalButtons orderId={orderId as Hex} service={service} approver={approver} onDone={() => router.refresh()} />;
}
