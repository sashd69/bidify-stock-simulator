import { useMemo, useState } from 'react';
import { Search, RefreshCw, SearchX, Star } from 'lucide-react';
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
  const { sharesOwned, watchlist, toggleWatch } = usePortfolio();
  const [watchOnly, setWatchOnly] = useState(false);
  const [watchError, setWatchError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [industry, setIndustry] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('symbol');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [selected, setSelected] = useState<string | null>(null);

  const industries = useMemo(() => Array.from(new Set(stocks.map(s => s.industry))).sort(), [stocks]);

  const rows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return stocks
      .filter(s => (!q || s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) && (!industry || s.industry === industry) && (!watchOnly || watchlist.has(s.symbol)))
      .sort((a: Stock, b: Stock) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        const cmp = typeof av === 'string' ? av.localeCompare(bv as string) : (av as number) - (bv as number);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [stocks, searchTerm, industry, watchOnly, watchlist, sortKey, sortDir]);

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
    setWatchOnly(false);
  };

  const onStar = async (symbol: string) => {
    setWatchError(null);
    try {
      await toggleWatch(symbol);
    } catch (e) {
      setWatchError(e instanceof Error ? e.message : 'Couldn’t update your watchlist.');
    }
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
            placeholder="Search by symbol or company, e.g. TCS or Infosys"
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
            onClick={() => setWatchOnly(w => !w)}
            aria-pressed={watchOnly}
            className={`neon-button px-3 shrink-0 ${watchOnly ? 'bg-neon-blue/20' : ''}`}
          >
            <Star size={16} aria-hidden="true" className={watchOnly ? 'fill-current' : ''} />
            <span className="hidden sm:inline">Watchlist</span>
            <span className="sr-only sm:hidden">Show watchlist only</span>
          </button>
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

      <p className="text-xs text-muted -mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <span>NSE stocks with simulated prices in ₹, updated every few seconds. Practise any time</span>
        <InfoTip term="marketHours" />
        <span>· Tap ☆ to add a stock to your watchlist</span>
        {lastUpdated && (
          <span>· last updated {lastUpdated.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>
        )}
      </p>

      {watchError && <InlineAlert tone="error">{watchError}</InlineAlert>}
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
            icon={watchOnly && watchlist.size === 0 ? <Star size={22} /> : <SearchX size={22} />}
            title={watchOnly && watchlist.size === 0 ? 'Your watchlist is empty' : 'No stocks match your search'}
            action={
              <button type="button" className="neon-button" onClick={clearFilters}>
                Clear search and filters
              </button>
            }
          >
            {watchOnly && watchlist.size === 0
              ? "Tap the star next to any stock to keep an eye on it here."
              : "Try a different company name or symbol, or show all industries."}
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
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => onStar(stock.symbol)}
                            aria-pressed={watchlist.has(stock.symbol)}
                            aria-label={`Watch ${stock.symbol}`}
                            className={`mt-0.5 p-1 -m-1 rounded ${watchlist.has(stock.symbol) ? 'text-warning' : 'text-muted hover:text-white'}`}
                          >
                            <Star size={16} aria-hidden="true" className={watchlist.has(stock.symbol) ? 'fill-current' : ''} />
                          </button>
                          <div className="flex flex-col">
                            <span className="font-semibold text-neon-blue">{stock.symbol}</span>
                            <span className="text-white text-sm">{stock.name}</span>
                            <span className="text-muted text-xs hidden sm:block">
                              {stock.industry}
                              {owned > 0 && <> · you own {formatInt(owned)}</>}
                            </span>
                          </div>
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
