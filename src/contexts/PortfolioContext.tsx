import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useMarket } from './MarketContext';
import { readJSON, writeJSON } from '../lib/storage';

/*
 * The user's virtual wallet: cash, holdings and trade history.
 * PHASE 1: kept per account in localStorage so trades actually change the numbers on screen.
 * PHASE 2: `placeOrder` becomes a call to the `place_order` database function, which does the same
 * checks inside a transaction on the server. These client checks then only exist for instant feedback.
 */

export const STARTING_CASH = 100_000;
export const MAX_SHARES_PER_ORDER = 10_000;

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

interface WalletState {
  cash: number;
  holdings: Holding[];
  trades: Trade[];
  history: HistoryPoint[];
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

interface PortfolioContextType {
  cash: number;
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
}

export class OrderError extends Error {}

const emptyWallet = (): WalletState => ({ cash: STARTING_CASH, holdings: [], trades: [], history: [] });
const keyFor = (userId: string) => `bidify:wallet:${userId}`;
const round2 = (n: number) => Math.round(n * 100) / 100;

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
  if (quantity > MAX_SHARES_PER_ORDER) return `You can trade up to ${MAX_SHARES_PER_ORDER.toLocaleString()} shares in one order.`;
  if (side === 'buy' && quantity * price > cash + 1e-9) {
    const max = Math.floor(cash / price);
    return max > 0
      ? `Not enough cash. You can afford up to ${max.toLocaleString()} share${max === 1 ? '' : 's'}.`
      : 'Not enough cash to buy even 1 share.';
  }
  if (side === 'sell' && quantity > owned) {
    return owned > 0 ? `You only own ${owned.toLocaleString()} share${owned === 1 ? '' : 's'}.` : 'You don’t own any shares of this stock.';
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

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { bySymbol } = useMarket();
  const [wallet, setWallet] = useState<WalletState>(() => (user ? readJSON(keyFor(user.id), emptyWallet()) : emptyWallet()));

  // Load the right wallet when the signed-in account changes.
  useEffect(() => {
    setWallet(user ? readJSON(keyFor(user.id), emptyWallet()) : emptyWallet());
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useCallback(
    (next: WalletState) => {
      setWallet(next);
      if (user) writeJSON(keyFor(user.id), next);
    },
    [user],
  );

  const holdings = useMemo<ValuedHolding[]>(
    () =>
      wallet.holdings.map(h => {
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
    [wallet.holdings, bySymbol],
  );

  const investedValue = holdings.reduce((s, h) => s + h.marketValue, 0);
  const totalValue = wallet.cash + investedValue;
  const totalReturn = totalValue - STARTING_CASH;
  const dayChange = holdings.reduce((s, h) => s + h.dayChange, 0);
  const startOfDayValue = totalValue - dayChange;

  // Record at most one chart point per day (plus one per trade, below).
  useEffect(() => {
    if (!user || !Object.keys(bySymbol).length) return;
    const today = new Date().toISOString().slice(0, 10);
    const last = wallet.history[wallet.history.length - 1];
    if (wallet.trades.length && (!last || last.at.slice(0, 10) !== today)) {
      save({ ...wallet, history: [...wallet.history, { at: new Date().toISOString(), value: round2(totalValue) }].slice(-365) });
    }
  }, [user, bySymbol, wallet, totalValue, save]);

  const sharesOwned = useCallback(
    (symbol: string) => wallet.holdings.find(h => h.symbol === symbol)?.quantity ?? 0,
    [wallet.holdings],
  );

  const placeOrder = useCallback(
    async (symbol: string, side: 'buy' | 'sell', quantity: number) => {
      const quote = bySymbol[symbol];
      if (!quote) throw new OrderError('Prices are still loading. Try again in a moment.');
      const owned = wallet.holdings.find(h => h.symbol === symbol)?.quantity ?? 0;
      const problem = validateOrder({ side, quantity, price: quote.price, cash: wallet.cash, owned });
      if (problem) throw new OrderError(problem);

      await new Promise(r => setTimeout(r, 400)); // simulates the server round trip

      // Fill at the price at the moment the order is executed, not the one the user first saw.
      const price = quote.price;
      const total = round2(price * quantity);
      let nextHoldings: Holding[];
      if (side === 'buy') {
        const existing = wallet.holdings.find(h => h.symbol === symbol);
        nextHoldings = existing
          ? wallet.holdings.map(h =>
              h.symbol === symbol
                ? { ...h, quantity: h.quantity + quantity, avgCost: (h.avgCost * h.quantity + total) / (h.quantity + quantity) }
                : h,
            )
          : [...wallet.holdings, { symbol, quantity, avgCost: price }];
      } else {
        nextHoldings = wallet.holdings
          .map(h => (h.symbol === symbol ? { ...h, quantity: h.quantity - quantity } : h))
          .filter(h => h.quantity > 0);
      }
      const trade: Trade = {
        id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now()),
        symbol,
        side,
        quantity,
        price,
        total,
        at: new Date().toISOString(),
      };
      const cash = round2(side === 'buy' ? wallet.cash - total : wallet.cash + total);
      const valueAfter = cash + nextHoldings.reduce((s, h) => s + (bySymbol[h.symbol]?.price ?? h.avgCost) * h.quantity, 0);
      save({
        cash,
        holdings: nextHoldings,
        trades: [trade, ...wallet.trades].slice(0, 500),
        history: [...wallet.history, { at: trade.at, value: round2(valueAfter) }].slice(-365),
      });
      return trade;
    },
    [bySymbol, wallet, save],
  );

  const value: PortfolioContextType = {
    cash: wallet.cash,
    trades: wallet.trades,
    history: wallet.history,
    holdings,
    investedValue,
    totalValue,
    totalReturn,
    totalReturnPercent: (totalReturn / STARTING_CASH) * 100,
    dayChange,
    dayChangePercent: startOfDayValue ? (dayChange / startOfDayValue) * 100 : 0,
    sharesOwned,
    placeOrder,
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};
