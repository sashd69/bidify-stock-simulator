import { Link } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import { LineChart, ShoppingCart, History } from 'lucide-react';
import '../../lib/chart';
import { tooltipStyle } from '../../lib/chart';
import { useAuth } from '../../contexts/AuthContext';
import { useMarket } from '../../contexts/MarketContext';
import { usePortfolio } from '../../contexts/PortfolioContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { EmptyState, ErrorState, SkeletonRows } from '../../components/ui/States';
import { formatInt, formatMoney } from '../../lib/format';
import PortfolioSummary from './PortfolioSummary';
import StockNews from './StockNews';

const Dashboard = () => {
  const { user } = useAuth();
  const { status: marketStatus, error: marketError, refresh } = useMarket();
  const { status, error, reload, history, holdings, trades } = usePortfolio();

  const topHoldings = [...holdings].sort((a, b) => b.marketValue - a.marketValue).slice(0, 5);
  const recentTrades = trades.slice(0, 5);

  const header = (
    <PageHeader
      title="Dashboard"
      description={`Welcome${user ? `, ${user.username}` : ''}. Here’s how your virtual portfolio is doing.`}
      actions={
        <Link to="/trading" className="neon-button-filled">
          <ShoppingCart size={16} aria-hidden="true" /> Trade
        </Link>
      }
    />
  );

  // Don't show "you own nothing" while data is still on its way, or if it failed to load.
  if (status === 'error' || marketStatus === 'error') {
    return (
      <div className="space-y-6">
        {header}
        <div className="card">
          <ErrorState
            message={(status === 'error' ? error : marketError) ?? 'We couldn’t load your dashboard.'}
            onRetry={() => (status === 'error' ? reload() : refresh())}
          />
        </div>
      </div>
    );
  }
  if (status === 'loading' || marketStatus === 'loading') {
    return (
      <div className="space-y-6">
        {header}
        <SkeletonRows rows={2} cols={4} />
        <SkeletonRows rows={6} cols={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}

      <PortfolioSummary />

      <section aria-labelledby="perf-heading" className="card">
        <h2 id="perf-heading" className="text-xl mb-4">
          Portfolio value over time
        </h2>
        {history.length < 2 ? (
          <EmptyState icon={<LineChart size={22} />} title="Your chart builds up day by day">
            We save your portfolio’s value once a day (whenever you visit or trade). After your second day you’ll see a line here.
          </EmptyState>
        ) : (
          <div className="h-72" role="img" aria-label={`Line chart of your portfolio value. Latest value ${formatMoney(history[history.length - 1].value)}.`}>
            <Line
              data={{
                labels: history.map(p =>
                  new Date(p.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                ),
                datasets: [
                  {
                    label: 'Portfolio value',
                    data: history.map(p => p.value),
                    fill: true,
                    borderColor: '#00A9FF',
                    backgroundColor: 'rgba(0, 169, 255, 0.12)',
                    tension: 0.3,
                    pointRadius: history.length < 20 ? 3 : 0,
                    pointHoverRadius: 5,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                  legend: { display: false },
                  tooltip: { ...tooltipStyle, callbacks: { label: ctx => formatMoney(Number(ctx.raw)) } },
                },
                scales: {
                  x: { grid: { color: 'rgba(12, 30, 62, 0.6)' } },
                  y: { grid: { color: 'rgba(12, 30, 62, 0.6)' }, ticks: { callback: v => formatMoney(Number(v)) } },
                },
              }}
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section aria-labelledby="top-heading" className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 id="top-heading" className="text-xl">
              Your biggest holdings
            </h2>
            {holdings.length > 0 && (
              <Link to="/portfolio" className="text-sm text-neon-cyan hover:underline rounded">
                See all
              </Link>
            )}
          </div>
          {topHoldings.length === 0 ? (
            <EmptyState
              icon={<ShoppingCart size={22} />}
              title="You don’t own any stocks yet"
              action={
                <Link to="/trading" className="neon-button-filled">
                  Buy your first stock
                </Link>
              }
            >
              You have ₹10,00,000 of virtual cash ready to use.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-grid-blue">
                    <th scope="col" className="th text-left">Stock</th>
                    <th scope="col" className="th text-right">Shares</th>
                    <th scope="col" className="th text-right">
                      <span className="inline-flex items-center gap-1">Value <InfoTip term="marketValue" /></span>
                    </th>
                    <th scope="col" className="th text-right">
                      <span className="inline-flex items-center gap-1">Profit / loss <InfoTip term="profitLoss" /></span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topHoldings.map(h => (
                    <tr key={h.symbol} className="border-b border-grid-blue/50 last:border-0">
                      <th scope="row" className="td text-left font-semibold">{h.symbol}</th>
                      <td className="td text-right num">{formatInt(h.quantity)}</td>
                      <td className="td text-right num">{formatMoney(h.marketValue)}</td>
                      <td className="td text-right">
                        <Change value={h.profit} percent={h.profitPercent} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="trades-heading" className="card">
          <h2 id="trades-heading" className="text-xl mb-4">
            Recent trades
          </h2>
          {recentTrades.length === 0 ? (
            <EmptyState icon={<History size={22} />} title="No trades yet">
              Your buys and sells will show up here.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-grid-blue">
                    <th scope="col" className="th text-left">Date</th>
                    <th scope="col" className="th text-left">Stock</th>
                    <th scope="col" className="th text-left">Type</th>
                    <th scope="col" className="th text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTrades.map(t => (
                    <tr key={t.id} className="border-b border-grid-blue/50 last:border-0">
                      <td className="td text-sm text-muted whitespace-nowrap">
                        {new Date(t.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                      <td className="td font-semibold">{t.symbol}</td>
                      <td className="td">
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            t.side === 'buy' ? 'bg-success/15 text-success' : 'bg-error/15 text-[#FF8A9F]'
                          }`}
                        >
                          {t.side === 'buy' ? 'Bought' : 'Sold'} {formatInt(t.quantity)}
                        </span>
                      </td>
                      <td className="td text-right num">{formatMoney(t.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <StockNews />
    </div>
  );
};

export default Dashboard;
