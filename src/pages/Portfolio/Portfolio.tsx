import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Doughnut } from 'react-chartjs-2';
import { Search, PieChart, SearchX } from 'lucide-react';
import '../../lib/chart';
import { SERIES_COLORS, tooltipStyle } from '../../lib/chart';
import { usePortfolio, ValuedHolding } from '../../contexts/PortfolioContext';
import { useMarket } from '../../contexts/MarketContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { SortDir, SortHeader } from '../../components/ui/SortHeader';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { EmptyState, ErrorState, SkeletonRows } from '../../components/ui/States';
import { formatInt, formatMoney } from '../../lib/format';
import StockDetail from '../Trading/StockDetail';

type SortKey = 'symbol' | 'quantity' | 'marketValue' | 'profit';

const Portfolio = () => {
  const { status: marketStatus, error: marketError, refresh } = useMarket();
  const { status: portfolioStatus, error: portfolioError, reload, holdings, investedValue, cash, totalValue } = usePortfolio();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('marketValue');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [trade, setTrade] = useState<{ symbol: string; side: 'buy' | 'sell' } | null>(null);

  const totalProfit = holdings.reduce((s, h) => s + h.profit, 0);
  const totalCost = holdings.reduce((s, h) => s + h.costBasis, 0);

  const rows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return holdings
      .filter(h => !q || h.symbol.toLowerCase().includes(q) || h.name.toLowerCase().includes(q))
      .sort((a: ValuedHolding, b: ValuedHolding) => {
        const cmp = sortKey === 'symbol' ? a.symbol.localeCompare(b.symbol) : a[sortKey] - b[sortKey];
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [holdings, searchTerm, sortKey, sortDir]);

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir(k === 'symbol' ? 'asc' : 'desc');
    }
  };

  if (portfolioStatus === 'error' || marketStatus === 'error') {
    return (
      <div className="space-y-6">
        <PageHeader title="Portfolio" description="What you own and how it’s doing." />
        <div className="card">
          <ErrorState
            message={(portfolioStatus === 'error' ? portfolioError : marketError) ?? 'We couldn’t load your portfolio.'}
            onRetry={() => (portfolioStatus === 'error' ? reload() : refresh())}
          />
        </div>
      </div>
    );
  }
  if (portfolioStatus === 'loading' || marketStatus === 'loading') {
    return (
      <div className="space-y-6">
        <PageHeader title="Portfolio" description="What you own and how it’s doing." />
        <SkeletonRows rows={6} cols={5} />
      </div>
    );
  }

  const sortedForChart = [...holdings].sort((a, b) => b.marketValue - a.marketValue);

  return (
    <div className="space-y-6">
      <PageHeader title="Portfolio" description="What you own and how it’s doing." />

      <section aria-label="Totals" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-muted text-sm flex items-center gap-1.5">Invested <InfoTip term="invested" /></p>
          <p className="text-2xl font-semibold num mt-1">{formatMoney(investedValue)}</p>
          <p className="text-xs text-muted mt-1">Plus {formatMoney(cash)} cash = {formatMoney(totalValue)} total</p>
        </div>
        <div className="card p-5">
          <p className="text-muted text-sm flex items-center gap-1.5">Profit / loss on stocks <InfoTip term="profitLoss" /></p>
          <p className="text-2xl font-semibold mt-1"><Change value={totalProfit} size={18} /></p>
          <p className="text-xs text-muted mt-1">Compared with the {formatMoney(totalCost)} you paid</p>
        </div>
        <div className="card p-5">
          <p className="text-muted text-sm">Return on stocks</p>
          <p className="text-2xl font-semibold mt-1">
            <Change value={totalProfit} percent={totalCost ? (totalProfit / totalCost) * 100 : 0} showMoney={false} size={18} />
          </p>
          <p className="text-xs text-muted mt-1">Profit or loss as a percentage of what you paid</p>
        </div>
      </section>

      {holdings.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<PieChart size={22} />}
            title="Your portfolio is empty"
            action={
              <Link to="/trading" className="neon-button-filled">
                Find a stock to buy
              </Link>
            }
          >
            When you buy shares they’ll appear here, with how much each one has gained or lost.
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <section aria-labelledby="alloc-heading" className="card xl:col-span-1">
            <h2 id="alloc-heading" className="text-xl mb-4 flex items-center gap-1.5">
              Allocation <InfoTip term="allocation" />
            </h2>
            <div className="h-64">
              <Doughnut
                aria-hidden="true"
                data={{
                  labels: sortedForChart.map(h => h.symbol),
                  datasets: [
                    {
                      data: sortedForChart.map(h => h.marketValue),
                      backgroundColor: sortedForChart.map((_, i) => SERIES_COLORS[i % SERIES_COLORS.length]),
                      borderColor: '#040D21',
                      borderWidth: 2,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '62%',
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      ...tooltipStyle,
                      callbacks: {
                        label: ctx => `${ctx.label}: ${formatMoney(Number(ctx.raw))} (${((Number(ctx.raw) / investedValue) * 100).toFixed(1)}%)`,
                      },
                    },
                  },
                }}
              />
            </div>
            {/* A text legend doubles as the accessible version of the chart. */}
            <ul className="mt-4 space-y-1.5 text-sm">
              {sortedForChart.map((h, i) => (
                <li key={h.symbol} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm" style={{ background: SERIES_COLORS[i % SERIES_COLORS.length] }} aria-hidden="true" />
                    {h.symbol}
                  </span>
                  <span className="num text-muted">{((h.marketValue / investedValue) * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="holdings-heading" className="card xl:col-span-2 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-4">
              <h2 id="holdings-heading" className="text-xl">
                Your holdings
              </h2>
              <div className="relative w-full sm:w-64">
                <label htmlFor="holding-search" className="sr-only">
                  Search your holdings
                </label>
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
                <input
                  id="holding-search"
                  type="search"
                  className="input pl-10 py-2"
                  placeholder="Search holdings"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {rows.length === 0 ? (
              <EmptyState icon={<SearchX size={22} />} title="No holdings match your search" />
            ) : (
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <table className="w-full text-sm">
                  <caption className="sr-only">Stocks you own. Column headers with buttons can be sorted.</caption>
                  <thead>
                    <tr className="border-b border-grid-blue">
                      <SortHeader label="Stock" column="symbol" sortKey={sortKey} dir={sortDir} onSort={onSort} />
                      <SortHeader label="Shares" column="quantity" sortKey={sortKey} dir={sortDir} onSort={onSort} align="right" />
                      <th scope="col" className="th text-right hidden xl:table-cell">
                        <span className="inline-flex items-center gap-1">Avg cost <InfoTip term="avgCost" /></span>
                      </th>
                      <th scope="col" className="th text-right hidden lg:table-cell">Price now</th>
                      <SortHeader
                        label="Value"
                        column="marketValue"
                        sortKey={sortKey}
                        dir={sortDir}
                        onSort={onSort}
                        align="right"
                        extra={<InfoTip term="marketValue" />}
                      />
                      <SortHeader
                        label="Profit / loss"
                        column="profit"
                        sortKey={sortKey}
                        dir={sortDir}
                        onSort={onSort}
                        align="right"
                        extra={<InfoTip term="profitLoss" />}
                      />
                      <th scope="col" className="th text-right">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(h => (
                      <tr key={h.symbol} className="border-b border-grid-blue/50 last:border-0 hover:bg-grid-blue/30">
                        <th scope="row" className="td text-left font-normal">
                          <span className="block font-semibold text-neon-blue">{h.symbol}</span>
                          <span className="block text-xs text-muted">{h.name}</span>
                        </th>
                        <td className="td text-right num">{formatInt(h.quantity)}</td>
                        <td className="td text-right num hidden xl:table-cell">{formatMoney(h.avgCost)}</td>
                        <td className="td text-right num hidden lg:table-cell">{formatMoney(h.price)}</td>
                        <td className="td text-right num font-medium">{formatMoney(h.marketValue)}</td>
                        <td className="td text-right">
                          <Change value={h.profit} percent={h.profitPercent} className="flex-wrap justify-end" />
                        </td>
                        <td className="td text-right whitespace-nowrap">
                          <button
                            type="button"
                            className="text-xs px-2.5 py-1.5 rounded border border-success/50 text-success hover:bg-success/10 mr-1"
                            onClick={() => setTrade({ symbol: h.symbol, side: 'buy' })}
                            aria-label={`Buy more ${h.symbol}`}
                          >
                            Buy
                          </button>
                          <button
                            type="button"
                            className="text-xs px-2.5 py-1.5 rounded border border-error/50 text-[#FF8A9F] hover:bg-error/10"
                            onClick={() => setTrade({ symbol: h.symbol, side: 'sell' })}
                            aria-label={`Sell ${h.symbol}`}
                          >
                            Sell
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <StockDetail symbol={trade?.symbol ?? null} initialSide={trade?.side} onClose={() => setTrade(null)} />
    </div>
  );
};

export default Portfolio;
