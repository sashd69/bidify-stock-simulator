import { ShieldAlert } from 'lucide-react';

export const DISCLAIMER =
  'Bidify uses virtual money only. Prices are simulated for learning and are not real NSE or BSE prices. Bidify is not a SEBI-registered adviser, and nothing here is investment advice.';

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <p className={`flex items-start gap-2 text-muted ${compact ? 'text-xs' : 'text-sm'}`}>
      <ShieldAlert size={compact ? 14 : 16} className="shrink-0 mt-0.5 text-neon-cyan" aria-hidden="true" />
      <span>{DISCLAIMER}</span>
    </p>
  );
}
