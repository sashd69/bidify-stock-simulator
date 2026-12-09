import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { mockStocks, Stock } from '../utils/mockData';

/*
 * One shared price feed for the whole app, so the trade screen, portfolio and dashboard always agree.
 * PHASE 1: prices are simulated in the browser. PHASE 3 swaps `fetchQuotes` for a call to our
 * /api/quotes server route (live data, key kept on the server). Pages only use `useMarket()`.
 */

export type MarketStatus = 'loading' | 'ready' | 'error';

interface MarketContextType {
  stocks: Stock[];
  bySymbol: Record<string, Stock>;
  status: MarketStatus;
  error: string | null;
  lastUpdated: Date | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
}

const REFRESH_MS = 5000;

const MarketContext = createContext<MarketContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useMarket = () => {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarket must be used within a MarketProvider');
  return ctx;
};

/** Random walk around each stock's previous close; daily change is measured from that close. */
function simulateTick(prev: Stock[]): Stock[] {
  return prev.map(s => {
    const prevClose = s.price - s.change;
    const drift = (Math.random() - 0.5) * s.price * 0.004; // up to ±0.2% per tick
    const price = Math.max(1, +(s.price + drift).toFixed(2));
    const change = +(price - prevClose).toFixed(2);
    return { ...s, price, change, changePercent: +((change / prevClose) * 100).toFixed(2) };
  });
}

async function fetchQuotes(prev: Stock[] | null): Promise<Stock[]> {
  await new Promise(r => setTimeout(r, prev ? 250 : 600));
  return simulateTick(prev ?? mockStocks);
}

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [status, setStatus] = useState<MarketStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const stocksRef = useRef<Stock[] | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const next = await fetchQuotes(stocksRef.current);
      stocksRef.current = next;
      setStocks(next);
      setLastUpdated(new Date());
      setStatus('ready');
      setError(null);
    } catch (e) {
      console.error('[market] quote refresh failed', e);
      setError('We couldn’t load prices. Check your connection and try again.');
      // Keep showing the last good prices if we have them.
      setStatus(stocksRef.current ? 'ready' : 'error');
    } finally {
      inFlight.current = false;
    }
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      // Don't burn requests (or, later, API quota) while the tab is in the background.
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  const bySymbol = useMemo(() => Object.fromEntries(stocks.map(s => [s.symbol, s])), [stocks]);

  const value = useMemo(
    () => ({ stocks, bySymbol, status, error, lastUpdated, refreshing, refresh }),
    [stocks, bySymbol, status, error, lastUpdated, refreshing, refresh],
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
};
