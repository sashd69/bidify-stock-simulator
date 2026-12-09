import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '../../components/Layout/Logo';
import { Disclaimer } from '../../components/ui/Disclaimer';
import { useDocumentTitle } from '../../lib/useDocumentTitle';

/** Shared frame for the sign-in and sign-up pages. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  useDocumentTitle(title);
  return (
    <div className="min-h-screen grid-bg flex flex-col">
      <header className="h-16 bg-dark-blue/80 backdrop-blur-md border-b border-grid-blue/40 flex items-center justify-between px-4">
        <Link to="/" className="inline-flex items-center gap-2 text-neon-blue hover:text-neon-cyan rounded">
          <ArrowLeft size={18} aria-hidden="true" /> Home
        </Link>
        <Logo />
        <span className="w-16" aria-hidden="true" />
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="card border-neon-blue/30 p-6 sm:p-8">
            <div className="text-center mb-6">
              <h1 className="text-2xl sm:text-3xl text-gradient mb-2">{title}</h1>
              <p className="text-muted">{subtitle}</p>
            </div>
            {children}
            <div className="mt-6 text-center text-muted text-sm">{footer}</div>
          </div>
          <div className="mt-6 px-2">
            <Disclaimer compact />
          </div>
        </div>
      </main>
    </div>
  );
}
