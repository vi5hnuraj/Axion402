import { AxionError, type BudgetView, type OrderView, type UserView } from '@axion402/core';
import { getSessionUser, walletBalances, type AppContext, type OwnedAgent, type WalletBalances } from '@axion402/backend';
import { SESSION_COOKIE, readCookie } from '@/app/lib/session';
import type { AgentDecision } from '@/app/lib/types';
import type { AgentState, DayPoint, SetupStep } from '@/app/lib/agent-state';

// Server-only helpers for the signed-in dashboard. Everything here reads the account's own agents:
// their rows in the database, their live ENS records and their wallets on Sepolia.

/** The signed-in user for an API request, or a not_signed_in error. */
export async function requireUser(ctx: AppContext, req: Request): Promise<UserView> {
  const user = await getSessionUser(ctx, readCookie(req.headers.get('cookie'), SESSION_COOKIE));
  if (!user) throw new AxionError('not_signed_in', 'Sign in first');
  return user;
}

export { STATE_LABEL, type AgentState, type SetupStep, type DayPoint } from '@/app/lib/agent-state';

export interface AgentStatus {
  agent: OwnedAgent;
  state: AgentState;
  steps: SetupStep[];
  /** The address the ENS name points at, if any. */
  ens_address: string | null;
  /** The limits in effect, when the ENS records parse. */
  budget: BudgetView | null;
  /** Why the ENS records do not work yet, in plain words. */
  rules_problem: string | null;
  balances: WalletBalances | null;
  block_number: string | null;
}

/** Reads ENS and the wallet to say how far an agent has got and what it can spend. */
export async function agentStatus(ctx: AppContext, agent: OwnedAgent): Promise<AgentStatus> {
  let ensAddress: string | null = null;
  let budget: BudgetView | null = null;
  let rulesProblem: string | null = null;
  let blockNumber: string | null = null;
  try {
    const snapshot = await ctx.ens.readAgent(agent.ens_name);
    ensAddress = snapshot.address;
    blockNumber = snapshot.blockNumber?.toString() ?? null;
    if (!snapshot.address) {
      rulesProblem = `${agent.ens_name} has no address record yet.`;
    } else if (agent.address && snapshot.address.toLowerCase() !== agent.address.toLowerCase()) {
      rulesProblem = `${agent.ens_name} points at a different wallet.`;
    } else {
      try {
        budget = await ctx.orders.budget(snapshot);
      } catch (e) {
        rulesProblem = e instanceof AxionError ? e.message : 'The ENS records cannot be read as rules.';
      }
    }
  } catch {
    rulesProblem = 'ENS could not be read just now.';
  }

  const balances = agent.address ? await walletBalances(ctx.cfg, agent.address) : null;
  const connected = agent.address !== null;
  const rulesOk = connected && budget !== null;
  const funded = balances !== null && (Number(balances.usdc) > 0 || Number(balances.eth) > 0);
  const paused = budget !== null && budget.status !== 'active';

  const state: AgentState = !connected ? 'waiting' : !rulesOk ? 'needs_rules' : paused ? 'paused' : !funded ? 'needs_funds' : 'ready';

  const steps: SetupStep[] = [
    {
      key: 'connected',
      title: connected ? 'Agent connected' : 'Waiting for the agent',
      detail: connected ? `Wallet ${agent.address}` : 'Run the setup command on the agent’s machine. This page updates by itself.',
      done: connected,
    },
    {
      key: 'rules',
      title: 'Rules saved in ENS',
      detail: rulesOk
        ? `${agent.ens_name} points at the wallet. Card cap $${budget!.card_cap_usd}, daily cap $${budget!.daily_cap_usd}.`
        : connected
          ? (rulesProblem ?? 'Write the address and limits on the ENS name.')
          : 'After the agent connects, write its address and limits on its ENS name.',
      done: rulesOk,
    },
    {
      key: 'funded',
      title: 'Wallet funded',
      detail: funded
        ? `${trim(balances!.usdc)} USDC · ${trim(balances!.eth, 4)} ETH`
        : 'Send Sepolia USDC to the agent wallet, plus a little Sepolia ETH for gas.',
      done: funded,
    },
    {
      key: 'ready',
      title: 'Ready to buy',
      detail: state === 'ready' ? 'The agent can buy test cards within its limits.' : paused ? 'Paused in ENS.' : 'Finishes when the steps above are done.',
      done: state === 'ready',
    },
  ];

  return { agent, state, steps, ens_address: ensAddress, budget, rules_problem: rulesProblem, balances, block_number: blockNumber };
}

export function trim(value: string, places = 2): string {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(places) : value;
}

const IN_FLIGHT = new Set(['awaiting_approval', 'awaiting_payment', 'paid', 'refund_pending']);
const SETTLED_ATTEMPT = new Set(['ready', 'failed', 'refunded', 'refund_pending', 'rejected']);

export function isInFlight(phase: string): boolean {
  return IN_FLIGHT.has(phase);
}

/** Orders across the account's agents, newest first. */
export async function accountOrders(ctx: AppContext, agents: OwnedAgent[], perAgent = 100): Promise<OrderView[]> {
  const lists = await Promise.all(agents.map((a) => ctx.orders.list(a.ens_name, perAgent)));
  return lists.flat().sort((a, b) => b.created_at - a.created_at);
}

export interface AccountDecision extends AgentDecision {
  agent: string;
}

export async function accountDecisions(ctx: AppContext, agents: OwnedAgent[], perAgent = 100): Promise<AccountDecision[]> {
  const lists = await Promise.all(
    agents.map(async (a) => (await ctx.orders.decisions(a.ens_name, perAgent)).map((d) => ({ ...d, agent: a.ens_name }) as AccountDecision)),
  );
  return lists.flat().sort((a, b) => b.created_at - a.created_at);
}

const DAY = 24 * 60 * 60 * 1000;

/** Spend on delivered cards per day for the last `days` days, oldest first. */
export function spendByDay(orders: OrderView[], now: number, days = 14): DayPoint[] {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const first = start.getTime() - (days - 1) * DAY;
  const points: DayPoint[] = Array.from({ length: days }, (_, i) => {
    const d = new Date(first + i * DAY);
    return { day: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, usd: 0 };
  });
  for (const o of orders) {
    if (o.phase !== 'ready' || o.created_at < first) continue;
    const i = Math.floor((o.created_at - first) / DAY);
    if (i >= 0 && i < days) points[i]!.usd += Number(o.amount_usd);
  }
  return points;
}

export interface Overview {
  spend24h: number;
  delivered24h: number;
  spend7d: number;
  orders7d: number;
  successRate7d: number | null;
  attempted7d: number;
  inFlight: number;
  awaitingApproval: number;
  topAgents: { name: string; usd: number }[];
}

export function overview(orders: OrderView[], now: number): Overview {
  const day = orders.filter((o) => o.created_at > now - DAY);
  const week = orders.filter((o) => o.created_at > now - 7 * DAY);
  const delivered = (list: OrderView[]) => list.filter((o) => o.phase === 'ready');
  const sum = (list: OrderView[]) => list.reduce((s, o) => s + Number(o.amount_usd), 0);
  const attempted = week.filter((o) => SETTLED_ATTEMPT.has(o.phase));
  const byAgent = new Map<string, number>();
  for (const o of delivered(week)) byAgent.set(o.agent, (byAgent.get(o.agent) ?? 0) + Number(o.amount_usd));
  return {
    spend24h: sum(delivered(day)),
    delivered24h: delivered(day).length,
    spend7d: sum(delivered(week)),
    orders7d: week.length,
    successRate7d: attempted.length ? delivered(attempted).length / attempted.length : null,
    attempted7d: attempted.length,
    inFlight: orders.filter((o) => isInFlight(o.phase)).length,
    awaitingApproval: orders.filter((o) => o.phase === 'awaiting_approval').length,
    topAgents: [...byAgent.entries()].map(([name, usd]) => ({ name, usd })).sort((a, b) => b.usd - a.usd).slice(0, 5),
  };
}

export function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}
