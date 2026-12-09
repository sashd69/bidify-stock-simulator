// Number formatting in one place so every screen shows money and percentages the same way.

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});
const pct = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat('en-US');

export const formatMoney = (n: number) => usd.format(n);
export const formatMoneyCompact = (n: number) => usdCompact.format(n);
export const formatInt = (n: number) => int.format(n);

/** "+$12.30" / "−$4.00" — always shows the sign so gains and losses don't rely on colour alone. */
export const formatSignedMoney = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${usd.format(Math.abs(n))}`;

/** Takes a percentage number (2.5 = 2.5%) and returns "+2.50%". */
export const formatSignedPercent = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${pct.format(Math.abs(n) / 100)}`;

export const formatVolume = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

export function timeAgo(from: Date, now = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - from.getTime()) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return from.toLocaleDateString();
}
