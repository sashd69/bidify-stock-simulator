import { ReactNode } from 'react';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';

export function Spinner({ label = 'Loading…', className = '' }: { label?: string; className?: string }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 text-muted py-10 ${className}`}>
      <Loader2 size={20} className="animate-spin text-neon-blue" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

/** Grey placeholder rows shown while a table's data loads, so the layout doesn't jump. */
export function SkeletonRows({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-3 py-2">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className="h-5 flex-1 rounded bg-grid-blue/60 animate-pulse" />
          ))}
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-4">
      {icon && (
        <div className="w-12 h-12 rounded-full bg-neon-blue/10 text-neon-blue flex items-center justify-center mb-3" aria-hidden="true">
          {icon}
        </div>
      )}
      <p className="font-semibold text-white">{title}</p>
      {children && <div className="text-muted text-sm mt-1 max-w-sm">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center text-center py-10 px-4">
      <AlertTriangle size={28} className="text-warning mb-2" aria-hidden="true" />
      <p className="text-white">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="neon-button mt-4">
          <RefreshCw size={16} aria-hidden="true" /> Try again
        </button>
      )}
    </div>
  );
}

export function InlineAlert({ tone, children }: { tone: 'error' | 'success' | 'info'; children: ReactNode }) {
  const styles = {
    error: 'bg-error/10 border-error/40 text-[#FF8A9F]',
    success: 'bg-success/10 border-success/40 text-success',
    info: 'bg-neon-blue/10 border-neon-blue/40 text-white',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`border rounded-md p-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
