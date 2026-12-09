import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { AuthError, useAuth } from '../../contexts/AuthContext';
import { Field } from '../../components/ui/Field';
import { InlineAlert } from '../../components/ui/States';
import { validateEmail } from '../../lib/validation';
import { AuthShell } from './AuthShell';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const next = {
      email: validateEmail(email),
      password: password ? undefined : 'Enter your password.',
    };
    setErrors(next);
    if (next.email) return emailRef.current?.focus();
    if (next.password) return passwordRef.current?.focus();

    setIsLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof AuthError && err.field === 'email') {
        setErrors({ email: err.message });
        emailRef.current?.focus();
      } else {
        setFormError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle="Pick up where you left off."
      footer={
        <>
          New to Bidify?{' '}
          <Link to="/register" className="text-neon-cyan hover:underline rounded">
            Create a free account
          </Link>
        </>
      }
    >
      {formError && (
        <div className="mb-4">
          <InlineAlert tone="error">{formError}</InlineAlert>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          ref={emailRef}
          label="Email address"
          type="email"
          autoComplete="email"
          icon={<Mail size={18} />}
          value={email}
          onChange={e => setEmail(e.target.value)}
          error={errors.email}
          placeholder="name@example.com"
        />
        <Field
          ref={passwordRef}
          label="Password"
          type="password"
          autoComplete="current-password"
          icon={<Lock size={18} />}
          value={password}
          onChange={e => setPassword(e.target.value)}
          error={errors.password}
        />
        <button type="submit" disabled={isLoading} className="w-full neon-button-filled py-3">
          {isLoading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
