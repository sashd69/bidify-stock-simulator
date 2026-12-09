import { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type SortDir = 'asc' | 'desc';

/**
 * A table header you can sort by. The click target is a real <button> (keyboard reachable) and the
 * <th> carries aria-sort so screen readers announce the current order.
 */
export function SortHeader<K extends string>({
  label,
  column,
  sortKey,
  dir,
  onSort,
  align = 'left',
  extra,
  className = '',
}: {
  label: string;
  column: K;
  sortKey: K;
  dir: SortDir;
  onSort: (column: K) => void;
  align?: 'left' | 'right';
  extra?: ReactNode;
  className?: string;
}) {
  const active = sortKey === column;
  const Icon = !active ? ArrowUpDown : dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`th ${align === 'right' ? 'text-right' : 'text-left'} ${className}`}
    >
      <span className={`inline-flex items-center gap-1 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <button
          type="button"
          onClick={() => onSort(column)}
          className={`inline-flex items-center gap-1 rounded hover:text-white ${active ? 'text-white' : ''}`}
        >
          {label}
          <Icon size={13} aria-hidden="true" className={active ? 'text-neon-cyan' : 'opacity-60'} />
        </button>
        {extra}
      </span>
    </th>
  );
}
