import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Stock } from '../utils/mockData';
import { friendlyError, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

/*
 * One shared price feed for the whole app, so the trade screen, portfolio and dashboard agree.
 * Prices come from the database (`get_quotes`). In Phase 2 the database simulates them; Phase 3
 * fills the same table with live market data, so nothing here needs to change.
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

interface QuoteRow {
  symbol: string;
  name: string;
  industry: string;
  price: number | string;
  prev_close: number | string;
  volume: number | string;
}

const MarketContext = createContext<MarketContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useMarket = () => {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error('useMarket must be used within a MarketProvider');
  return ctx;
};

function toStock(r: QuoteRow): Stock {
  const price = Number(r.price);
  const prevClose = Number(r.prev_close);
  const change = +(price - prevClose).toFixed(2);
  return {
    symbol: r.symbol,
    name: r.name,
    industry: r.industry,
    price,
    change,
    changePercent: prevClose ? +((change / prevClose) * 100).toFixed(2) : 0,
    volume: Number(r.volume),
  };
}

export const MarketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [status, setStatus] = useState<MarketStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const hasData = useRef(false);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const { data, error: err } = await supabase.rpc('get_quotes');
      if (err) throw err;
      setStocks((data as QuoteRow[]).map(toStock));
      hasData.current = true;
      setLastUpdated(new Date());
      setStatus('ready');
      setError(null);
    } catch (e) {
      console.error('[market] quote refresh failed', e);
      setError(friendlyError(e, 'We couldn’t load prices. Please try again.'));
      // Keep showing the last good prices if we have them.
      setStatus(hasData.current ? 'ready' : 'error');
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
    if (!isAuthenticated) {
      // Prices are only readable when signed in; clear anything from a previous account.
      setStocks([]);
      setStatus('loading');
      hasData.current = false;
      return;
    }
    load();
    const id = setInterval(() => {
      // Don't use requests (or, later, API quota) while the tab is in the background.
      if (document.visibilityState === 'visible') load();
    }, REFRESH_MS);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isAuthenticated, load]);

  const bySymbol = useMemo(() => Object.fromEntries(stocks.map(s => [s.symbol, s])), [stocks]);

  const value = useMemo(
    () => ({ stocks, bySymbol, status, error, lastUpdated, refreshing, refresh }),
    [stocks, bySymbol, status, error, lastUpdated, refreshing, refresh],
  );

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
};
