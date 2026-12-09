// Number formatting in one place so every screen shows money and percentages the same way.
// Indian conventions: rupees (₹) and lakh/crore digit grouping, e.g. ₹10,00,000.00.

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const pct = new Intl.NumberFormat('en-IN', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat('en-IN');

export const formatMoney = (n: number) => inr.format(n);
export const formatInt = (n: number) => int.format(n);

/** "+₹12.30" / "−₹4.00" — always shows the sign so gains and losses don't rely on colour alone. */
export const formatSignedMoney = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${inr.format(Math.abs(n))}`;

/** Takes a percentage number (2.5 = 2.5%) and returns "+2.50%". */
export const formatSignedPercent = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${pct.format(Math.abs(n) / 100)}`;

/** Share counts in lakh (L) and crore (Cr): 65,43,210 → "65.4 L". */
export const formatVolume = (n: number) =>
  n >= 1e7 ? `${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `${(n / 1e5).toFixed(1)} L` : int.format(n);

export function timeAgo(from: Date, now = new Date()): string {
  const s = Math.max(0, Math.round((now.getTime() - from.getTime()) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return from.toLocaleDateString('en-IN');
}
