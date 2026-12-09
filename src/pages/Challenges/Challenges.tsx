import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Check, Lightbulb, Target } from 'lucide-react';
import { usePortfolio } from '../../contexts/PortfolioContext';
import { PageHeader } from '../../components/ui/PageHeader';

interface Challenge {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  tips: string[];
}

/*
 * Progress is now worked out from your real trades and holdings (it used to be fixed numbers with
 * deadlines in April 2025). Cash rewards come in Phase 4, when challenges are stored on the server
 * and can't be claimed twice.
 */
const Challenges = () => {
  const { trades, holdings, investedValue } = usePortfolio();

  const challenges = useMemo<Challenge[]>(() => {
    const now = new Date();
    const tradesThisMonth = trades.filter(t => {
      const d = new Date(t.at);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    const industries = new Set(holdings.map(h => h.industry)).size;
    const largestShare = investedValue ? Math.max(...holdings.map(h => h.marketValue / investedValue)) : 1;
    const balancedStocks = largestShare <= 0.2 ? holdings.length : 0;

    return [
      {
        id: 'first-trade',
        title: 'First trade',
        description: 'Buy your first share of any company.',
        current: Math.min(trades.length, 1),
        target: 1,
        unit: 'trade',
        tips: ['Open Trade, pick a company you know, and start with just 1 share.', 'Check the estimated cost before you confirm.'],
      },
      {
        id: 'diversify',
        title: 'Diversification pro',
        description: 'Own stocks from at least 5 different industries at the same time.',
        current: Math.min(industries, 5),
        target: 5,
        unit: 'industries',
        tips: [
          'Use the industry filter on the Trade page to find companies in other sectors.',
          'Spreading money across industries means one bad sector hurts you less.',
        ],
      },
      {
        id: 'balanced',
        title: 'Balanced portfolio',
        description: 'Hold at least 5 stocks with none worth more than 20% of your invested money.',
        current: Math.min(balancedStocks, 5),
        target: 5,
        unit: 'balanced stocks',
        tips: [
          'Your Portfolio’s allocation chart shows each stock’s share.',
          'If one stock grows past 20%, selling a few shares brings it back in line. This is called rebalancing.',
        ],
      },
      {
        id: 'active',
        title: 'Active trader',
        description: 'Make 20 trades (buys or sells) this calendar month.',
        current: Math.min(tradesThisMonth, 20),
        target: 20,
        unit: 'trades',
        tips: ['Small trades count too: you can practise with 1 share at a time.', 'Try selling part of a position to see how profit and loss is locked in.'],
      },
    ];
  }, [trades, holdings, investedValue]);

  const [selectedId, setSelectedId] = useState(challenges[0].id);
  const selected = challenges.find(c => c.id === selectedId) ?? challenges[0];
  const doneCount = challenges.filter(c => c.current >= c.target).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Challenges"
        description={`Practice goals that build good trading habits. ${doneCount} of ${challenges.length} complete.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section aria-labelledby="list-heading" className="card lg:col-span-1">
          <h2 id="list-heading" className="text-xl mb-4 flex items-center gap-2">
            <Target size={20} className="text-neon-cyan" aria-hidden="true" /> Your challenges
          </h2>
          <ul className="space-y-3">
            {challenges.map(c => {
              const pct = Math.round((c.current / c.target) * 100);
              const complete = c.current >= c.target;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    aria-pressed={c.id === selected.id}
                    className={`w-full text-left p-3 rounded-lg border ${
                      c.id === selected.id ? 'bg-neon-blue/15 border-neon-blue/60' : 'bg-grid-blue/30 border-grid-blue hover:bg-grid-blue/50'
                    }`}
                  >
                    <span className="flex justify-between items-center gap-2 mb-2">
                      <span className="font-semibold text-white">{c.title}</span>
                      {complete && (
                        <span className="inline-flex items-center gap-1 text-xs text-success">
                          <Check size={14} aria-hidden="true" /> Done
                        </span>
                      )}
                    </span>
                    <span
                      className="block h-2 bg-dark-blue rounded-full overflow-hidden"
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${c.title} progress`}
                    >
                      <span className={`block h-full ${complete ? 'bg-success' : 'bg-neon-cyan'}`} style={{ width: `${pct}%` }} />
                    </span>
                    <span className="block text-xs text-muted mt-1.5">
                      {c.current} of {c.target} {c.unit}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="detail-heading" aria-live="polite" className="card lg:col-span-2 flex flex-col gap-6">
          <div className="flex flex-wrap justify-between items-start gap-3">
            <h2 id="detail-heading" className="text-2xl text-gradient">
              {selected.title}
            </h2>
            <span
              className={`text-xs py-1 px-2.5 rounded ${
                selected.current >= selected.target ? 'bg-success/15 text-success' : 'bg-neon-blue/15 text-neon-blue'
              }`}
            >
              {selected.current >= selected.target ? 'Completed' : 'In progress'}
            </span>
          </div>

          <p className="text-white/90">{selected.description}</p>

          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium">Progress</span>
              <span className="text-muted">
                {selected.current} of {selected.target} {selected.unit}
              </span>
            </div>
            <div className="h-3 bg-dark-blue rounded-full overflow-hidden" aria-hidden="true">
              <div
                className={`h-full ${selected.current >= selected.target ? 'bg-success' : 'bg-neon-cyan'}`}
                style={{ width: `${(selected.current / selected.target) * 100}%` }}
              />
            </div>
          </div>

          <div className="bg-grid-blue/30 rounded-lg p-4">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <Lightbulb size={16} className="text-neon-cyan" aria-hidden="true" /> How to do it
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-white/90 text-sm">
              {selected.tips.map(t => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 mt-auto">
            <p className="text-sm text-muted flex items-center gap-2">
              <Award size={16} aria-hidden="true" /> Rewards for completing challenges are coming soon.
            </p>
            {selected.current < selected.target && (
              <Link to="/trading" className="neon-button-filled">
                Go to Trade
              </Link>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Challenges;
