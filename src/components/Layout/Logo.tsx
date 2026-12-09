import { Link } from 'react-router-dom';

/** The wordmark. (It previously rendered as "B·id·d·ify", which read "Biddify".) */
export function Logo({ to = '/', className = '' }: { to?: string; className?: string }) {
  return (
    <Link to={to} className={`font-orbitron font-bold tracking-wider text-xl text-gradient rounded ${className}`}>
      Bidify
    </Link>
  );
}
