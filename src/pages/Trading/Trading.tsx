import { useMemo, useState } from 'react';
import { Search, RefreshCw, SearchX } from 'lucide-react';
import { useMarket } from '../../contexts/MarketContext';
import { usePortfolio } from '../../contexts/PortfolioContext';
import { Stock } from '../../utils/mockData';
import { PageHeader } from '../../components/ui/PageHeader';
import { SortDir, SortHeader } from '../../components/ui/SortHeader';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { EmptyState, ErrorState, InlineAlert, SkeletonRows } from '../../components/ui/States';
import { formatInt, formatMoney, formatVolume } from '../../lib/format';
import StockDetail from './StockDetail';

type SortKey = 'symbol' | 'price' | 'changePercent' | 'volume';

const Trading = () => {
  const { stocks, status, error, lastUpdated, refreshing, refresh } = useMarket();
  const { sharesOwned } = usePortfolio();
  const [searchTerm, setSearchTerm] = useState('');
  const [industry, setIndustry] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('symbol');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selected, setSelected] = useState<string | null>(null);

  const industries = useMemo(() => Array.from(new Set(stocks.map(s => s.industry))).sort(), [stocks]);

  const rows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return stocks
      .filter(s => (!q || s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) && (!industry || s.industry === industry))
      .sort((a: Stock, b: Stock) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [stocks, searchTerm, industry, sortKey, sortDir]);

  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir(k === 'symbol' ? 'asc' : 'desc');
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setIndustry('');
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Trade" description="Pick a company and buy or sell shares with your virtual cash." />

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <label htmlFor="stock-search" className="sr-only">
            Search stocks
          </label>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
          <input
            id="stock-search"
            type="search"
            className="input pl-10"
            placeholder="Search by symbol or company, e.g. AAPL or Apple"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <label htmlFor="industry" className="sr-only">
            Filter by industry
          </label>
          <select id="industry" className="input md:w-56" value={industry} onChange={e => setIndustry(e.target.value)}>
            <option value="">All industries</option>
            {industries.map(i => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Refresh prices"
            className="neon-button px-3 shrink-0"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="text-xs text-muted -mt-2">
        Prices are simulated and update every few seconds
        {lastUpdated && <> · last updated {lastUpdated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</>}
      </p>

      {error && status === 'ready' && <InlineAlert tone="error">{error} Showing the last prices we received.</InlineAlert>}

      <section aria-labelledby="stocks-heading" className="card p-0 sm:p-2">
        <h2 id="stocks-heading" className="sr-only">
          Stocks
        </h2>
        {status === 'loading' ? (
          <div className="p-4">
            <SkeletonRows rows={8} cols={4} />
          </div>
        ) : status === 'error' ? (
          <ErrorState message={error ?? 'We couldn’t load prices.'} onRetry={refresh} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<SearchX size={22} />}
            title="No stocks match your search"
            action={
              <button type="button" className="neon-button" onClick={clearFilters}>
                Clear search and filters
              </button>
            }
          >
            Try a different company name or symbol, or show all industries.
          </EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm sm:text-base">
              <caption className="sr-only">
                Stocks you can trade. {rows.length} shown. Column headers with buttons can be sorted.
              </caption>
              <thead>
                <tr className="border-b border-grid-blue">
                  <SortHeader label="Company" column="symbol" sortKey={sortKey} dir={sortDir} onSort={onSort} />
                  <SortHeader label="Price" column="price" sortKey={sortKey} dir={sortDir} onSort={onSort} align="right" />
                  <SortHeader
                    label="Today"
                    column="changePercent"
                    sortKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                    align="right"
                    extra={<InfoTip term="change" />}
                  />
                  <SortHeader
                    label="Volume"
                    column="volume"
                    sortKey={sortKey}
                    dir={sortDir}
                    onSort={onSort}
                    align="right"
                    className="hidden md:table-cell"
                    extra={<InfoTip term="volume" />}
                  />
                  <th scope="col" className="th text-right">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(stock => {
                  const owned = sharesOwned(stock.symbol);
                  return (
                    <tr key={stock.symbol} className="border-b border-grid-blue/50 last:border-0 hover:bg-grid-blue/30">
                      <th scope="row" className="td text-left font-normal">
                        <div className="flex flex-col">
                          <span className="font-semibold text-neon-blue">{stock.symbol}</span>
                          <span className="text-white text-sm">{stock.name}</span>
                          <span className="text-muted text-xs hidden sm:block">
                            {stock.industry}
                            {owned > 0 && <> · you own {formatInt(owned)}</>}
                          </span>
                        </div>
                      </th>
                      <td className="td text-right font-medium num">{formatMoney(stock.price)}</td>
                      <td className="td text-right">
                        <Change value={stock.change} percent={stock.changePercent} showMoney={false} />
                      </td>
                      <td className="td text-right text-muted num hidden md:table-cell">{formatVolume(stock.volume)}</td>
                      <td className="td text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(stock.symbol)}
                          className="neon-button-filled py-1.5 px-3 sm:px-4 text-sm"
                          aria-label={`Trade ${stock.name} (${stock.symbol})`}
                        >
                          Trade
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <StockDetail symbol={selected} onClose={() => setSelected(null)} />
    </div>
  );
};

export default Trading;
