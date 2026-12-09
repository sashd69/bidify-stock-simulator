import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { useMarket } from './MarketContext';
import { friendlyError, supabase } from '../lib/supabase';

/*
 * The user's virtual wallet: cash, holdings, trade history, daily snapshots and watchlist,
 * all loaded from the database. Trades go through the `place_order` database function, which
 * re-checks everything and makes all changes in one transaction. The checks in
 * `validateOrder` below only exist to give instant feedback while typing.
 */

export const STARTING_CASH = 1_000_000; // ₹10,00,000
export const MAX_SHARES_PER_ORDER = 100_000; // 1,00,000

export interface Holding {
  symbol: string;
  quantity: number;
  avgCost: number;
}

export interface Trade {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  total: number;
  at: string; // ISO date
}

export interface HistoryPoint {
  at: string;
  value: number;
}

export interface ValuedHolding extends Holding {
  name: string;
  industry: string;
  price: number;
  marketValue: number;
  costBasis: number;
  profit: number;
  profitPercent: number;
  dayChange: number;
}

export type PortfolioStatus = 'loading' | 'ready' | 'error';

interface PortfolioContextType {
  status: PortfolioStatus;
  error: string | null;
  reload: () => Promise<void>;
  cash: number;
  startingCash: number;
  trades: Trade[];
  history: HistoryPoint[];
  holdings: ValuedHolding[];
  investedValue: number;
  totalValue: number;
  totalReturn: number;
  totalReturnPercent: number;
  dayChange: number;
  dayChangePercent: number;
  sharesOwned: (symbol: string) => number;
  placeOrder: (symbol: string, side: 'buy' | 'sell', quantity: number) => Promise<Trade>;
  watchlist: Set<string>;
  toggleWatch: (symbol: string) => Promise<void>;
}

export class OrderError extends Error {}

/** Shared validation. Returns an error message, or null when the order is allowed. */
// eslint-disable-next-line react-refresh/only-export-components
export function validateOrder(opts: {
  side: 'buy' | 'sell';
  quantity: number;
  price: number;
  cash: number;
  owned: number;
}): string | null {
  const { side, quantity, price, cash, owned } = opts;
  if (!Number.isFinite(quantity) || !Number.isInteger(quantity)) return 'Enter a whole number of shares.';
  if (quantity < 1) return 'Enter at least 1 share.';
  if (quantity > MAX_SHARES_PER_ORDER) return `You can trade up to ${MAX_SHARES_PER_ORDER.toLocaleString('en-IN')} shares in one order.`;
  if (side === 'buy' && quantity * price > cash + 1e-9) {
    const max = Math.floor(cash / price);
    return max > 0
      ? `Not enough cash. You can afford up to ${max.toLocaleString('en-IN')} share${max === 1 ? '' : 's'}.`
      : 'Not enough cash to buy even 1 share.';
  }
  if (side === 'sell' && quantity > owned) {
    return owned > 0 ? `You only own ${owned.toLocaleString('en-IN')} share${owned === 1 ? '' : 's'}.` : 'You don’t own any shares of this stock.';
  }
  return null;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const usePortfolio = () => {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used within a PortfolioProvider');
  return ctx;
};

interface Loaded {
  cash: number;
  startingCash: number;
  holdings: Holding[];
  trades: Trade[];
  history: HistoryPoint[];
  watchlist: Set<string>;
}

const EMPTY: Loaded = { cash: 0, startingCash: STARTING_CASH, holdings: [], trades: [], history: [], watchlist: new Set() };

async function fetchPortfolio(): Promise<Loaded> {
  const [wallet, holdings, orders, snaps, watch] = await Promise.all([
    supabase.from('wallets').select('cash, starting_cash').single(),
    supabase.from('holdings').select('symbol, quantity, avg_cost'),
    supabase.from('orders').select('id, symbol, side, quantity, fill_price, total, created_at').order('created_at', { ascending: false }).limit(200),
    supabase.from('portfolio_snapshots').select('day, total_value').order('day', { ascending: false }).limit(365),
    supabase.from('watchlist_items').select('symbol'),
  ]);
  const err = wallet.error ?? holdings.error ?? orders.error ?? snaps.error ?? watch.error;
  if (err) throw err;
  if (!wallet.data) throw new Error('Wallet not found');

  return {
    cash: Number(wallet.data.cash),
    startingCash: Number(wallet.data.starting_cash),
    holdings: (holdings.data ?? []).map(h => ({ symbol: h.symbol, quantity: h.quantity, avgCost: Number(h.avg_cost) })),
    trades: (orders.data ?? []).map(o => ({
      id: o.id,
      symbol: o.symbol,
      side: o.side,
      quantity: o.quantity,
      price: Number(o.fill_price),
      total: Number(o.total),
      at: o.created_at,
    })),
    // Snapshots are per calendar day; noon avoids the date shifting in other time zones.
    history: (snaps.data ?? []).reverse().map(s => ({ at: `${s.day}T12:00:00`, value: Number(s.total_value) })),
    watchlist: new Set((watch.data ?? []).map(w => w.symbol)),
  };
}

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { bySymbol } = useMarket();
  const [data, setData] = useState<Loaded>(EMPTY);
  const [status, setStatus] = useState<PortfolioStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const snapshotDone = useRef<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await fetchPortfolio());
      setStatus('ready');
      setError(null);
    } catch (e) {
      console.error('[portfolio] load failed', e);
      setError(friendlyError(e, 'We couldn’t load your portfolio. Please try again.'));
      setStatus(prev => (prev === 'ready' ? 'ready' : 'error'));
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setData(EMPTY);
      setStatus('loading');
      return;
    }
    setStatus('loading');
    // Record today's value once per session so the chart gets a point for each day you visit.
    const first = snapshotDone.current !== user.id;
    snapshotDone.current = user.id;
    (async () => {
      if (first) {
        const { error: snapErr } = await supabase.rpc('record_snapshot');
        if (snapErr) console.error('[portfolio] snapshot failed', snapErr);
      }
      await reload();
    })();
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const holdings = useMemo<ValuedHolding[]>(
    () =>
      data.holdings.map(h => {
        const q = bySymbol[h.symbol];
        const price = q?.price ?? h.avgCost;
        const marketValue = price * h.quantity;
        const costBasis = h.avgCost * h.quantity;
        const profit = marketValue - costBasis;
        return {
          ...h,
          name: q?.name ?? h.symbol,
          industry: q?.industry ?? 'Other',
          price,
          marketValue,
          costBasis,
          profit,
          profitPercent: costBasis ? (profit / costBasis) * 100 : 0,
          dayChange: (q?.change ?? 0) * h.quantity,
        };
      }),
    [data.holdings, bySymbol],
  );

  const investedValue = holdings.reduce((s, h) => s + h.marketValue, 0);
  const totalValue = data.cash + investedValue;
  const totalReturn = totalValue - data.startingCash;
  const dayChange = holdings.reduce((s, h) => s + h.dayChange, 0);
  const startOfDayValue = totalValue - dayChange;

  const sharesOwned = useCallback(
    (symbol: string) => data.holdings.find(h => h.symbol === symbol)?.quantity ?? 0,
    [data.holdings],
  );

  const placeOrder = useCallback(
    async (symbol: string, side: 'buy' | 'sell', quantity: number) => {
      const quote = bySymbol[symbol];
      if (!quote) throw new OrderError('Prices are still loading. Try again in a moment.');
      // Instant feedback only; the database makes the real decision.
      const problem = validateOrder({ side, quantity, price: quote.price, cash: data.cash, owned: sharesOwned(symbol) });
      if (problem) throw new OrderError(problem);

      const { data: result, error: err } = await supabase.rpc('place_order', { p_symbol: symbol, p_side: side, p_quantity: quantity });
      if (err) {
        await reload(); // the server may know something we don't (e.g. a trade from another tab)
        throw new OrderError(friendlyError(err, 'Your order didn’t go through. Nothing was charged. Please try again.'));
      }
      await reload();
      const r = result as { id: string; symbol: string; side: 'buy' | 'sell'; quantity: number; price: number; total: number; at: string };
      return { id: r.id, symbol: r.symbol, side: r.side, quantity: r.quantity, price: Number(r.price), total: Number(r.total), at: r.at };
    },
    [bySymbol, data.cash, sharesOwned, reload],
  );

  const toggleWatch = useCallback(
    async (symbol: string) => {
      if (!user) return;
      const watching = data.watchlist.has(symbol);
      // Update the star straight away, then undo it if the server says no.
      const next = new Set(data.watchlist);
      if (watching) next.delete(symbol);
      else next.add(symbol);
      setData(d => ({ ...d, watchlist: next }));
      const { error: err } = watching
        ? await supabase.from('watchlist_items').delete().eq('symbol', symbol)
        : await supabase.from('watchlist_items').insert({ user_id: user.id, symbol });
      if (err) {
        console.error('[watchlist]', err);
        setData(d => ({ ...d, watchlist: data.watchlist }));
        throw new Error(friendlyError(err, 'Couldn’t update your watchlist.'));
      }
    },
    [user, data.watchlist],
  );

  const value: PortfolioContextType = {
    status,
    error,
    reload,
    cash: data.cash,
    startingCash: data.startingCash,
    trades: data.trades,
    history: data.history,
    holdings,
    investedValue,
    totalValue,
    totalReturn,
    totalReturnPercent: data.startingCash ? (totalReturn / data.startingCash) * 100 : 0,
    dayChange,
    dayChangePercent: startOfDayValue ? (dayChange / startOfDayValue) * 100 : 0,
    sharesOwned,
    placeOrder,
    watchlist: data.watchlist,
    toggleWatch,
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};
