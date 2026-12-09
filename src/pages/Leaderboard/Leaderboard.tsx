import { useMemo, useState } from 'react';
import { Trophy, Medal, Search, Info } from 'lucide-react';
import { mockLeaderboard } from '../../utils/mockData';
import { useAuth } from '../../contexts/AuthContext';
import { STARTING_CASH, usePortfolio } from '../../contexts/PortfolioContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { EmptyState } from '../../components/ui/States';
import { formatMoney } from '../../lib/format';

interface Row {
  id: string;
  username: string;
  value: number;
  returnPct: number;
  you: boolean;
  rank: number;
}

/*
 * PHASE 1: the other players are sample data (clearly labelled), and you are ranked among them by your
 * real portfolio value. Phase 4 replaces the sample players with real ones from daily snapshots.
 * The old Weekly/Monthly/All-time buttons only changed a column label, so they're gone until real data exists.
 */
const Leaderboard = () => {
  const { user } = useAuth();
  const { totalValue } = usePortfolio();
  const [searchTerm, setSearchTerm] = useState('');

  const ranked = useMemo<Row[]>(() => {
    const all = [
      ...mockLeaderboard.map(p => ({ id: p.id, username: p.username, value: p.portfolioValue, you: false })),
      ...(user ? [{ id: user.id, username: user.username, value: totalValue, you: true }] : []),
    ].sort((a, b) => b.value - a.value);
    return all.map((p, i) => ({ ...p, rank: i + 1, returnPct: ((p.value - STARTING_CASH) / STARTING_CASH) * 100 }));
  }, [user, totalValue]);

  const me = ranked.find(r => r.you);
  const q = searchTerm.trim().toLowerCase();
  const filtered = q ? ranked.filter(r => r.username.toLowerCase().includes(q)) : ranked;
  const podium = ranked.slice(0, 3);
  // Visual order 2nd · 1st · 3rd, but each keeps its true rank label (the old version labelled 1st place as "#2").
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean);
  const heights: Record<number, string> = { 1: 'h-36', 2: 'h-24', 3: 'h-16' };
  const medal: Record<number, string> = { 1: 'text-yellow-300', 2: 'text-gray-200', 3: 'text-amber-500' };

  return (
    <div className="space-y-6">
      <PageHeader title="Leaderboard" description="Everyone starts with ₹10,00,000. Ranked by total portfolio value." />

      <div className="flex items-start gap-2 text-sm bg-neon-blue/10 border border-neon-blue/40 rounded-md p-3">
        <Info size={16} className="text-neon-cyan shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          Other players shown here are <strong>sample players</strong> for now. Real rankings arrive once accounts move to our
          servers.
        </p>
      </div>

      {me && (
        <p className="text-white">
          You’re <strong className="text-neon-cyan">#{me.rank}</strong> of {ranked.length} with {formatMoney(me.value)}.
        </p>
      )}

      <section aria-label="Top three" className="card pt-14 pb-0 overflow-hidden">
        <ol className="flex items-end justify-center gap-3 sm:gap-6">
          {podiumOrder.map(p => (
            <li key={p.id} className="flex flex-col items-center w-24 sm:w-32">
              <span className={medal[p.rank]} aria-hidden="true">
                {p.rank === 1 ? <Trophy size={30} /> : <Medal size={24} />}
              </span>
              <span className="text-xs text-muted mt-1">#{p.rank}</span>
              <span className={`font-semibold text-sm truncate max-w-full ${p.you ? 'text-neon-cyan' : ''}`}>
                {p.username}
                {p.you && ' (you)'}
              </span>
              <span className="text-xs num text-white/90">{formatMoney(p.value)}</span>
              <div
                className={`${heights[p.rank]} w-full mt-2 rounded-t-md bg-gradient-to-t from-neon-blue/40 to-neon-cyan/30 border-t border-x border-neon-blue/60`}
                aria-hidden="true"
              />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="rankings-heading" className="card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 id="rankings-heading" className="text-xl">
            Rankings
          </h2>
          <div className="relative sm:w-64">
            <label htmlFor="player-search" className="sr-only">
              Search players
            </label>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
            <input
              id="player-search"
              type="search"
              className="input pl-10 py-2"
              placeholder="Search players"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No players match your search" />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0">
            <table className="w-full">
              <thead>
                <tr className="border-b border-grid-blue">
                  <th scope="col" className="th text-left w-16">Rank</th>
                  <th scope="col" className="th text-left">Player</th>
                  <th scope="col" className="th text-right">
                    <span className="inline-flex items-center gap-1">Value <InfoTip term="portfolioValue" /></span>
                  </th>
                  <th scope="col" className="th text-right">
                    <span className="inline-flex items-center gap-1">Return <InfoTip term="totalReturn" /></span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr
                    key={r.id}
                    aria-current={r.you ? 'true' : undefined}
                    className={`border-b border-grid-blue/50 last:border-0 ${r.you ? 'bg-neon-blue/15' : ''}`}
                  >
                    <td className="td">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-grid-blue/60 text-sm font-semibold num">
                        {r.rank}
                      </span>
                    </td>
                    <th scope="row" className={`td text-left font-medium ${r.you ? 'text-neon-cyan' : ''}`}>
                      {r.username}
                      {r.you && <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-neon-cyan/15">You</span>}
                    </th>
                    <td className="td text-right num">{formatMoney(r.value)}</td>
                    <td className="td text-right">
                      <Change value={r.returnPct} percent={r.returnPct} showMoney={false} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Leaderboard;
