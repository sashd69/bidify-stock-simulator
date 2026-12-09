import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { formatSignedMoney, formatSignedPercent } from '../../lib/format';

/**
 * A gain or loss. Uses colour AND an arrow AND a +/− sign, so it still reads correctly for
 * colour-blind users and screen readers (WCAG 1.4.1).
 */
export function Change({
  value,
  percent,
  showMoney = true,
  className = '',
  size = 14,
}: {
  value: number;
  percent?: number;
  showMoney?: boolean;
  className?: string;
  size?: number;
}) {
  const dir = value > 0.004 ? 'up' : value < -0.004 ? 'down' : 'flat';
  const color = dir === 'up' ? 'text-success' : dir === 'down' ? 'text-[#FF6B85]' : 'text-muted';
  const Icon = dir === 'up' ? TrendingUp : dir === 'down' ? TrendingDown : Minus;
  const label = dir === 'up' ? 'up' : dir === 'down' ? 'down' : 'unchanged';
  return (
    <span className={`inline-flex items-center gap-1 num whitespace-nowrap ${color} ${className}`}>
      <Icon size={size} aria-hidden="true" />
      <span className="sr-only">{label} </span>
      {showMoney && <span>{formatSignedMoney(value)}</span>}
      {percent !== undefined && <span>{showMoney ? `(${formatSignedPercent(percent)})` : formatSignedPercent(percent)}</span>}
    </span>
  );
}
