import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import { useAuth } from '../contexts/AuthContext';

export default function NotFound() {
  useDocumentTitle('Page not found');
  const { isAuthenticated } = useAuth();
  return (
    <main className="min-h-screen grid-bg flex flex-col items-center justify-center text-center px-6">
      <Compass size={40} className="text-neon-cyan mb-4" aria-hidden="true" />
      <h1 className="text-3xl text-gradient mb-2">Page not found</h1>
      <p className="text-muted mb-6 max-w-md">The page you’re looking for doesn’t exist or has moved.</p>
      <Link to={isAuthenticated ? '/dashboard' : '/'} className="neon-button-filled">
        {isAuthenticated ? 'Go to your dashboard' : 'Go to the home page'}
      </Link>
    </main>
  );
}
