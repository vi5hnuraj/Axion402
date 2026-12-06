// Shared by server pages and client components, so it must not import anything server-only.

export type AgentState = 'waiting' | 'needs_rules' | 'needs_funds' | 'ready' | 'paused';

export const STATE_LABEL: Record<AgentState, string> = {
  waiting: 'Waiting for agent',
  needs_rules: 'Needs ENS rules',
  needs_funds: 'Needs funds',
  ready: 'Ready',
  paused: 'Paused',
};

export interface SetupStep {
  key: 'connected' | 'rules' | 'funded' | 'ready';
  title: string;
  detail: string;
  done: boolean;
}

export interface DayPoint {
  day: string;
  usd: number;
}

/** The command an ENS name's owner runs to write the agent's address and limits. */
export function ensAgentCommand(name: string, address: string | null, cardCap: string, dailyCap: string, approveAbove?: string | null): string {
  return [
    `npm run ens -- agent ${name}`,
    `--address ${address ?? '<agent wallet>'}`,
    `--card-cap ${Number(cardCap)}`,
    `--daily-cap ${Number(dailyCap)}`,
    approveAbove ? `--approve-above ${Number(approveAbove)}` : '',
  ]
    .filter(Boolean)
    .join(' ');
}
