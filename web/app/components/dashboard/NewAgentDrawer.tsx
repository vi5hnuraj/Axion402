'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from '@/app/components/dashboard/Icon';
import SetupPanel from '@/app/components/dashboard/SetupPanel';

interface Created {
  agent: { id: string; label: string; ens_name: string };
  claim_code: string;
}

type Fields = Record<string, string>;

/** Create an agent, then follow its setup live without leaving the drawer. */
export default function NewAgentDrawer({ closeHref }: { closeHref: string }) {
  const router = useRouter();
  const [created, setCreated] = useState<Created | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Fields>({});

  function close() {
    router.push(created ? `/dashboard/agents/${created.agent.id}` : closeHref);
    router.refresh();
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch('/api/agents', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = (await res.json()) as Created & { error?: { message?: string; details?: { fields?: Fields } } };
      if (!res.ok) {
        setFieldErrors(data.error?.details?.fields ?? {});
        throw new Error(data.error?.message ?? 'Could not create the agent');
      }
      setCreated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the agent');
    } finally {
      setBusy(false);
    }
  }

  const input = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input name={name} className="field mt-1.5" aria-invalid={Boolean(fieldErrors[name])} {...props} />
      {fieldErrors[name] ? <span className="mt-1 block text-xs text-red-700">{fieldErrors[name]}</span> : hint ? <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span> : null}
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={created ? 'Set up agent' : 'New agent'}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-[#1b1535]/25 backdrop-blur-[1px]" onClick={close} />
      <div className="relative flex h-full w-full max-w-[480px] flex-col border-l border-[var(--line)] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
          <div>
            <h2 className="font-semibold">{created ? `Set up ${created.agent.label}` : 'New agent'}</h2>
            {created && <p className="font-mono text-xs text-[var(--muted)]">{created.agent.ens_name}</p>}
          </div>
          <button type="button" onClick={close} className="rounded-md p-1 text-[var(--muted)] hover:bg-zinc-100 hover:text-[var(--fg)]" aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {created ? (
            <SetupPanel agentId={created.agent.id} ensName={created.agent.ens_name} code={created.claim_code} />
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <p className="text-sm text-[var(--muted)]">
                Name the agent and pick its limits. Next you get a one-line command for the agent, and this panel tracks its setup live.
              </p>
              {input('label', 'Label', { placeholder: 'e.g. research-bot', required: true, autoFocus: true, maxLength: 40 })}
              {input(
                'ens_name',
                'ENS name',
                { placeholder: 'shopper.yourname.eth', required: true, autoCapitalize: 'none', spellCheck: false },
                'A Sepolia ENS name you own (or a subname of one). Its records hold the limits.',
              )}
              <div className="grid grid-cols-2 gap-3">
                {input('card_cap_usd', 'Most per card (USD)', { inputMode: 'decimal', defaultValue: '20' })}
                {input('daily_cap_usd', 'Most per day (USD)', { inputMode: 'decimal', defaultValue: '50' })}
              </div>
              {input('approve_above_usd', 'Ask me to approve above (USD)', { inputMode: 'decimal', placeholder: 'Optional' }, 'Orders above this wait for the approver’s signature.')}
              {error && <p className="rounded-lg border border-red-600/25 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
              <button type="submit" className="btn btn-primary w-full !py-2.5" disabled={busy}>
                {busy ? 'Creating…' : 'Create agent'}
              </button>
            </form>
          )}
        </div>

        {created && (
          <div className="border-t border-[var(--line)] px-6 py-3.5">
            <button type="button" onClick={close} className="btn btn-ghost w-full !py-2 !text-sm">
              Close. Setup keeps going in the background
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
