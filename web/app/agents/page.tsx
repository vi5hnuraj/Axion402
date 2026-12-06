import type { Metadata } from 'next';
import Link from 'next/link';
import { RECORD_KEYS } from '@axion402/core';
import AgentLookup from '@/app/components/AgentLookup';
import { getDeployment } from '@/app/lib/deployment';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Agents' };

const RECORDS: Array<[string, string]> = [
  ['address (ETH)', 'The agent’s wallet. Every request must be signed by it.'],
  [RECORD_KEYS.status, 'active or paused.'],
  [RECORD_KEYS.cardCap, 'Most USD for one card.'],
  [RECORD_KEYS.dailyCap, 'Most USD in 24 hours, open orders included.'],
  [RECORD_KEYS.approveAbove, 'Orders above this wait for the approver’s signature. Optional.'],
  [RECORD_KEYS.approver, 'The address allowed to approve. Never the agent itself.'],
  [RECORD_KEYS.hold, 'Written by the service through a role limited to this one record, after repeated refusals.'],
];

export default async function AgentsPage() {
  const d = await getDeployment();
  const service = d.service ?? '<service>.eth';

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Agents</h1>
      <p className="mt-3 max-w-2xl text-zinc-300">
        Look up any agent by its ENS name. The page reads the agent’s rules from ENS and its orders from this server,
        live. Anyone can look an agent up: the rules are public ENS records, and only the name’s owner can change them.
      </p>
      <div className="mt-6">
        <AgentLookup initial={d.demoAgent} />
      </div>
      {d.demoAgent && (
        <p className="mt-3 text-sm muted">
          Or open the demo agent,{' '}
          <Link className="link font-mono" href={`/agents/${encodeURIComponent(d.demoAgent)}`}>
            {d.demoAgent}
          </Link>
          .
        </p>
      )}

      <section className="mt-14">
        <h2 className="text-xl font-semibold">Set up an agent</h2>
        <ol className="mt-4 list-decimal space-y-4 pl-5 text-sm text-zinc-300">
          <li>
            Give the agent its own wallet. It prints the address:
            <pre className="panel mt-2 overflow-x-auto p-3"><code>npm run axion -- init</code></pre>
          </li>
          <li>
            As the owner of <span className="font-mono">alice.eth</span>, write the agent’s records on a name under it,
            either in the ENS app or with the script:
            <pre className="panel mt-2 overflow-x-auto p-3"><code>npm run ens -- agent shopper.alice.eth --address &lt;agent wallet&gt; --card-cap 20 --daily-cap 50</code></pre>
            On ENSv2 the owner writes records for <span className="font-mono">shopper.alice.eth</span> on their own
            resolver; there is no separate subname to mint.
          </li>
          <li>
            Point the agent at its name and at this service:
            <pre className="panel mt-2 overflow-x-auto p-3"><code>npm run axion -- link shopper.alice.eth --service {service}</code></pre>
          </li>
        </ol>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">Records</h2>
        <p className="mt-2 text-sm muted">
          A missing or unreadable record refuses the order. The same records on the parent name act as ceilings.
        </p>
        <div className="panel mt-4 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Record</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              {RECORDS.map(([key, meaning]) => (
                <tr key={key}>
                  <td className="whitespace-nowrap font-mono">{key}</td>
                  <td className="text-zinc-300">{meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
