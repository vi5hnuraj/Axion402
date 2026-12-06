'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import CopyButton from '@/app/components/dashboard/CopyButton';
import Icon from '@/app/components/dashboard/Icon';
import { ensAgentCommand, type AgentState, type SetupStep } from '@/app/lib/agent-state';
import { ENS_APP_URL, REPO_URL } from '@/app/lib/format';

interface StatusResponse {
  state: AgentState;
  steps: SetupStep[];
  agent: { address: string | null; claim_expires_at: number | null; card_cap_usd: string | null; daily_cap_usd: string | null; approve_above_usd: string | null };
  balances: { eth: string; usdc: string } | null;
  error?: { message?: string };
}

export interface SetupPanelProps {
  agentId: string;
  ensName: string;
  /** The setup code, when this browser just created it. It is never shown again after. */
  code?: string | null;
  /** Refresh the page around the panel when the agent changes state. */
  refreshOnChange?: boolean;
  /** Show the agent wallet box. Off where the page already has its own wallet card. */
  showWallet?: boolean;
}

function oneLiner(code: string, origin: string): string {
  return `Set up this Axion402 agent: git clone ${REPO_URL} && cd Axion402 && npm install && npm run axion -- onboard --claim ${code} --url ${origin}`;
}

/** Live setup progress for one agent: the command to give it, then each step ticking off by itself. */
export default function SetupPanel({ agentId, ensName, code: initialCode = null, refreshOnChange = false, showWallet = true }: SetupPanelProps) {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(initialCode);
  const [origin, setOrigin] = useState('');
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renewing, setRenewing] = useState(false);
  const lastState = useRef<AgentState | null>(null);

  useEffect(() => setOrigin(window.location.origin), []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${agentId}`, { cache: 'no-store' });
      const body = (await res.json()) as StatusResponse;
      if (!res.ok) throw new Error(body.error?.message ?? 'Could not load the agent');
      if (refreshOnChange && lastState.current && lastState.current !== body.state) router.refresh();
      lastState.current = body.state;
      setStatus(body);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the agent');
    }
  }, [agentId, refreshOnChange, router]);

  useEffect(() => {
    void load();
    const ready = status?.state === 'ready';
    const id = setInterval(load, ready ? 20_000 : 3_000);
    return () => clearInterval(id);
  }, [load, status?.state]);

  async function renew() {
    setRenewing(true);
    try {
      const res = await fetch(`/api/agents/${agentId}/code`, { method: 'POST' });
      const body = (await res.json()) as { claim_code?: string; error?: { message?: string } };
      if (!res.ok || !body.claim_code) throw new Error(body.error?.message ?? 'Could not make a new code');
      setCode(body.claim_code);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not make a new code');
    } finally {
      setRenewing(false);
    }
  }

  const connected = Boolean(status?.agent.address);
  const current = status?.steps.findIndex((s) => !s.done) ?? 0;
  const agent = status?.agent;

  return (
    <div className="space-y-5">
      {!connected && (
        <div>
          <p className="text-sm font-medium">Give this to your agent</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Paste it into Claude Code (or any agent with a terminal). The code works once and expires in 30 minutes.
          </p>
          {code && origin ? (
            <div className="mt-3 rounded-lg border border-[var(--line)] bg-[#f6f4fd] p-3">
              <p className="break-all font-mono text-[0.78rem] leading-relaxed text-[#2c2450]">{oneLiner(code, origin)}</p>
              <div className="mt-2.5 flex justify-end">
                <CopyButton value={oneLiner(code, origin)} label="Copy command" />
              </div>
            </div>
          ) : (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed border-[var(--line)] p-3">
              <p className="text-xs text-[var(--muted)]">The setup code is only shown when it is made.</p>
              <button type="button" className="btn btn-ghost !px-3 !py-1.5 !text-xs" onClick={renew} disabled={renewing}>
                {renewing ? 'Making…' : 'Make a new setup code'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="rounded-lg border border-[var(--line)] p-4">
        <p className="eyebrow mb-3 !text-[0.65rem]">Live setup progress</p>
        {!status && !error && <p className="text-sm text-[var(--muted)]">Checking…</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
        <ol className="space-y-3.5">
          {status?.steps.map((s, i) => {
            const isCurrent = i === current;
            return (
              <li key={s.key} className="flex gap-3">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.65rem] font-semibold ${
                    s.done ? 'bg-green-600 text-white' : isCurrent ? 'bg-brand text-white ring-4 ring-brand/15' : 'bg-zinc-100 text-zinc-400'
                  }`}
                >
                  {s.done ? <Icon name="check" className="h-3 w-3" /> : i + 1}
                </span>
                <div className="min-w-0">
                  <p className={`text-sm ${s.done ? 'text-green-800' : isCurrent ? 'font-medium' : 'text-[var(--muted)]'}`}>
                    {s.title}
                    {isCurrent && !s.done && <span className="ml-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-brand align-middle" />}
                  </p>
                  <p className="mt-0.5 break-words text-xs text-[var(--muted)]">{s.detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {showWallet && connected && agent && (
        <div>
          <p className="text-sm font-medium">Agent wallet</p>
          <div className="mt-2 flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[#f6f4fd] p-3">
            <p className="min-w-0 flex-1 break-all font-mono text-[0.78rem]">{agent.address}</p>
            <CopyButton value={agent.address!} />
          </div>
          <p className="mt-1.5 text-xs text-[var(--muted)]">
            Send Sepolia USDC here for purchases, and a little Sepolia ETH for gas. The funded step ticks off when the chain shows it.
          </p>
        </div>
      )}

      {status && connected && !status.steps.find((s) => s.key === 'rules')?.done && agent && (
        <div>
          <p className="text-sm font-medium">Save the rules in ENS</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Only the owner of {ensName} can do this. Run it from the project with the owner’s key in .env.local, or set the same records in the ENS app.
          </p>
          <div className="mt-2 rounded-lg border border-[var(--line)] bg-[#f6f4fd] p-3">
            <p className="break-all font-mono text-[0.78rem] leading-relaxed">
              {ensAgentCommand(ensName, agent.address, agent.card_cap_usd ?? '20', agent.daily_cap_usd ?? '50', agent.approve_above_usd)}
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-2">
              <a className="link text-xs" href={`${ENS_APP_URL}/${ensName}`} target="_blank" rel="noreferrer">
                Open {ensName} in the ENS app
              </a>
              <CopyButton value={ensAgentCommand(ensName, agent.address, agent.card_cap_usd ?? '20', agent.daily_cap_usd ?? '50', agent.approve_above_usd)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
