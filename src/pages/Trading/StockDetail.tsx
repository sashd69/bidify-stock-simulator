import { useEffect, useId, useRef, useState } from 'react';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Change } from '../../components/ui/Change';
import { InfoTip } from '../../components/ui/InfoTip';
import { InlineAlert } from '../../components/ui/States';
import { useMarket } from '../../contexts/MarketContext';
import { MAX_SHARES_PER_ORDER, OrderError, Trade, usePortfolio, validateOrder } from '../../contexts/PortfolioContext';
import { formatInt, formatMoney } from '../../lib/format';

interface StockDetailProps {
  symbol: string | null;
  initialSide?: 'buy' | 'sell';
  onClose: () => void;
}

/** Buy/sell dialog. Validates as you type and shows exactly what will happen before you confirm. */
const StockDetail: React.FC<StockDetailProps> = ({ symbol, initialSide = 'buy', onClose }) => {
  const { bySymbol } = useMarket();
  const { cash, sharesOwned, placeOrder } = usePortfolio();
  const [side, setSide] = useState<'buy' | 'sell'>(initialSide);
  const [qtyText, setQtyText] = useState('1');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<Trade | null>(null);
  const qtyRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const qtyErrorId = useId();
  const qtyHintId = useId();

  useEffect(() => {
    setSide(initialSide);
    setQtyText('1');
    setTouched(false);
    setServerError(null);
    setDone(null);
  }, [symbol, initialSide]);

  // The form and the confirmation replace each other, so the focused button disappears.
  // Move focus to the obvious next control instead of letting it fall back to the page.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    (done ? doneRef.current : qtyRef.current)?.focus();
  }, [done]);

  const stock = symbol ? bySymbol[symbol] : undefined;
  if (!symbol || !stock) return null;

  const owned = sharesOwned(symbol);
  const quantity = qtyText.trim() === '' ? NaN : Number(qtyText);
  const total = Number.isFinite(quantity) ? quantity * stock.price : 0;
  const error = validateOrder({ side, quantity, price: stock.price, cash, owned });
  const showError = touched || qtyText !== '1' ? error : null;
  const maxQty = side === 'buy' ? Math.min(Math.floor(cash / stock.price), MAX_SHARES_PER_ORDER) : owned;

  const setQty = (n: number) => {
    setTouched(true);
    setServerError(null);
    setQtyText(String(Math.max(0, Math.min(n, MAX_SHARES_PER_ORDER))));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) {
      qtyRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setServerError(null);
    try {
      setDone(await placeOrder(symbol, side, quantity));
    } catch (err) {
      setServerError(err instanceof OrderError ? err.message : 'Something went wrong placing your order. Nothing was charged. Please try again.');
      if (!(err instanceof OrderError)) console.error('[trade] order failed', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Trade ${stock.symbol}`} description={`${stock.name} · ${stock.industry}`} initialFocus={qtyRef}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <span className="text-muted text-sm">Current price </span>
          <span className="text-2xl font-semibold num">{formatMoney(stock.price)}</span>
        </div>
        <div className="text-sm">
          <Change value={stock.change} percent={stock.changePercent} /> <span className="text-muted">today</span>
        </div>
      </div>

      {done ? (
        <div className="space-y-5">
          <div role="status" className="flex gap-3 items-start bg-success/10 border border-success/40 rounded-md p-4">
            <CheckCircle2 className="text-success shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold text-white">Order filled</p>
              <p className="text-white/90 text-sm mt-1">
                You {done.side === 'buy' ? 'bought' : 'sold'} {formatInt(done.quantity)} share{done.quantity === 1 ? '' : 's'} of {done.symbol} at{' '}
                <span className="num">{formatMoney(done.price)}</span> for <span className="num">{formatMoney(done.total)}</span>.
              </p>
              <p className="text-muted text-sm mt-1">
                Cash now <span className="num">{formatMoney(cash)}</span> · you own {formatInt(owned)} share{owned === 1 ? '' : 's'}.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="neon-button" onClick={() => { setDone(null); setQtyText('1'); setTouched(false); }}>
              Place another order
            </button>
            <button ref={doneRef} type="button" className="neon-button-filled" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <fieldset>
            <legend className="text-sm font-medium mb-2">What do you want to do?</legend>
            <div className="grid grid-cols-2 gap-2">
              {(['buy', 'sell'] as const).map(s => (
                <label
                  key={s}
                  className={`cursor-pointer text-center py-2.5 rounded-md border font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-neon-cyan ${
                    side === s
                      ? s === 'buy'
                        ? 'bg-success/15 text-success border-success/60'
                        : 'bg-error/15 text-[#FF8A9F] border-error/60'
                      : 'bg-dark-blue/50 text-white/80 border-grid-blue hover:bg-grid-blue/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="side"
                    value={s}
                    checked={side === s}
                    onChange={() => { setSide(s); setServerError(null); }}
                    className="sr-only"
                  />
                  {s === 'buy' ? 'Buy' : 'Sell'}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="quantity" className="text-sm font-medium flex items-center gap-1.5">
                Number of shares <InfoTip term="shares" />
              </label>
              {maxQty > 0 && (
                <button type="button" onClick={() => setQty(maxQty)} className="text-xs text-neon-cyan hover:underline rounded">
                  {side === 'buy' ? `Max you can afford: ${formatInt(maxQty)}` : `Sell all ${formatInt(maxQty)}`}
                </button>
              )}
            </div>
            <div className="flex">
              <button
                type="button"
                aria-label="One share fewer"
                onClick={() => setQty((Number.isFinite(quantity) ? quantity : 1) - 1)}
                disabled={!(quantity > 1)}
                className="px-3 rounded-l-md border border-grid-blue bg-dark-blue/70 hover:bg-grid-blue/40 disabled:opacity-40"
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <input
                ref={qtyRef}
                id="quantity"
                inputMode="numeric"
                autoComplete="off"
                value={qtyText}
                onChange={e => {
                  setServerError(null);
                  setQtyText(e.target.value.replace(/[^\d]/g, '').slice(0, 5));
                }}
                onBlur={() => setTouched(true)}
                aria-invalid={showError ? true : undefined}
                aria-describedby={showError ? qtyErrorId : qtyHintId}
                className="input rounded-none text-center text-lg num"
              />
              <button
                type="button"
                aria-label="One share more"
                onClick={() => setQty((Number.isFinite(quantity) ? quantity : 0) + 1)}
                className="px-3 rounded-r-md border border-grid-blue bg-dark-blue/70 hover:bg-grid-blue/40"
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
            {showError ? (
              <p id={qtyErrorId} className="text-sm text-[#FF8A9F] mt-1.5">{showError}</p>
            ) : (
              <p id={qtyHintId} className="text-xs text-muted mt-1.5">
                You own {formatInt(owned)} share{owned === 1 ? '' : 's'} · cash available <span className="num">{formatMoney(cash)}</span>
              </p>
            )}
          </div>

          <dl className="bg-grid-blue/30 rounded-md p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Price per share</dt>
              <dd className="num">{formatMoney(stock.price)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Shares</dt>
              <dd className="num">× {Number.isFinite(quantity) ? formatInt(quantity) : '—'}</dd>
            </div>
            <div className="flex justify-between border-t border-grid-blue pt-2 text-base">
              <dt className="font-medium flex items-center gap-1.5">
                Estimated {side === 'buy' ? 'cost' : 'proceeds'} <InfoTip term="marketOrder" />
              </dt>
              <dd className="font-semibold text-neon-cyan num">{formatMoney(total)}</dd>
            </div>
            {!error && (
              <div className="flex justify-between text-muted">
                <dt>Cash after this trade</dt>
                <dd className="num">{formatMoney(side === 'buy' ? cash - total : cash + total)}</dd>
              </div>
            )}
          </dl>

          {serverError && <InlineAlert tone="error">{serverError}</InlineAlert>}

          <button
            type="submit"
            disabled={submitting}
            aria-disabled={!!error}
            className={`w-full py-3 rounded-md font-semibold border ${
              side === 'buy'
                ? 'bg-success/20 hover:bg-success/30 text-success border-success/60'
                : 'bg-error/20 hover:bg-error/30 text-[#FF8A9F] border-error/60'
            } ${error || submitting ? 'opacity-60 cursor-not-allowed' : ''}`}
          >
            {submitting
              ? 'Placing order…'
              : `${side === 'buy' ? 'Buy' : 'Sell'} ${Number.isFinite(quantity) && quantity > 0 ? formatInt(quantity) : ''} ${stock.symbol}`}
          </button>
          <p className="text-xs text-muted text-center">Virtual money only. Prices are simulated.</p>
        </form>
      )}
    </Modal>
  );
};

export default StockDetail;
