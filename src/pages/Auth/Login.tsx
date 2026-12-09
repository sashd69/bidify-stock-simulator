import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail } from 'lucide-react';
import { AuthError, useAuth } from '../../contexts/AuthContext';
import { Field } from '../../components/ui/Field';
import { InlineAlert } from '../../components/ui/States';
import { validateEmail } from '../../lib/validation';
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from '../../lib/supabase';
import { AuthShell } from './AuthShell';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const { login, resendConfirmation, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setNotice('');
    setUnconfirmed(false);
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
      if (err instanceof AuthError && err.code === 'email_not_confirmed') setUnconfirmed(true);
      setFormError(err instanceof Error ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const resend = async () => {
    try {
      await resendConfirmation(email);
      setFormError('');
      setUnconfirmed(false);
      setNotice('We’ve sent a new confirmation link. Check your inbox (and spam folder).');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not resend the email.');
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
      <div className="space-y-3 mb-4 empty:hidden">
        {!supabaseConfigured && <InlineAlert tone="error">{NOT_CONFIGURED_MESSAGE}</InlineAlert>}
        {params.get('confirmed') && !formError && <InlineAlert tone="success">Your email is confirmed. You can sign in now.</InlineAlert>}
        {params.get('reset') && !formError && <InlineAlert tone="success">Your password was changed. Sign in with your new password.</InlineAlert>}
        {notice && <InlineAlert tone="success">{notice}</InlineAlert>}
        {formError && (
          <InlineAlert tone="error">
            {formError}
            {unconfirmed && (
              <button type="button" onClick={resend} className="block mt-2 underline underline-offset-4 rounded">
                Resend confirmation email
              </button>
            )}
          </InlineAlert>
        )}
      </div>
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
        <div>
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
          <div className="text-right mt-2">
            <Link to="/forgot-password" className="text-sm text-neon-cyan hover:underline rounded">
              Forgot your password?
            </Link>
          </div>
        </div>
        <button type="submit" disabled={isLoading} className="w-full neon-button-filled py-3">
          {isLoading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Login;
