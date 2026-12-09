import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { User, Mail, Lock } from 'lucide-react';
import { AuthError, useAuth } from '../../contexts/AuthContext';
import { Field } from '../../components/ui/Field';
import { InlineAlert } from '../../components/ui/States';
import { PASSWORD_RULE, USERNAME_RULE, validateEmail, validateNewPassword, validateUsername } from '../../lib/validation';
import { NOT_CONFIGURED_MESSAGE, supabaseConfigured } from '../../lib/supabase';
import { AuthShell } from './AuthShell';

type Errors = Partial<Record<'username' | 'email' | 'password' | 'confirm' | 'terms', string>>;

const Register = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const refs = {
    username: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
    confirm: useRef<HTMLInputElement>(null),
    terms: useRef<HTMLInputElement>(null),
  };

  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  if (sentTo) {
    return (
      <AuthShell
        title="Check your email"
        subtitle="One more step to activate your account."
        footer={
          <Link to="/login" className="text-neon-cyan hover:underline rounded">
            Go to sign in
          </Link>
        }
      >
        <InlineAlert tone="success">
          We sent a confirmation link to <strong>{sentTo}</strong>. Click it to activate your account, then sign in. It can
          take a minute or two; check your spam folder too.
        </InlineAlert>
      </AuthShell>
    );
  }

  const validate = (): Errors => ({
    username: validateUsername(username),
    email: validateEmail(email),
    password: validateNewPassword(password),
    confirm: !confirm ? 'Type your password again.' : confirm !== password ? 'The passwords don’t match.' : undefined,
    terms: agreed ? undefined : 'Please confirm you understand Bidify uses virtual money.',
  });

  // Re-check a field when the user leaves it, but only once they've typed something.
  const onBlur = (field: keyof Errors) => () => {
    const all = validate();
    setErrors(prev => ({ ...prev, [field]: all[field] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const next = validate();
    setErrors(next);
    const first = (Object.keys(refs) as (keyof Errors)[]).find(k => next[k]);
    if (first) return refs[first].current?.focus();

    setIsLoading(true);
    try {
      const { needsConfirmation } = await register(username, email, password);
      if (needsConfirmation) setSentTo(email.trim());
      else navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof AuthError && (err.field === 'email' || err.field === 'username')) {
        setErrors({ [err.field]: err.message });
        refs[err.field].current?.focus();
      } else {
        setFormError(err instanceof Error ? err.message : 'We couldn’t create your account. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with ₹10,00,000 of virtual money."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-neon-cyan hover:underline rounded">
            Sign in
          </Link>
        </>
      }
    >
      {!supabaseConfigured && (
        <div className="mb-4">
          <InlineAlert tone="error">{NOT_CONFIGURED_MESSAGE}</InlineAlert>
        </div>
      )}
      {formError && (
        <div className="mb-4">
          <InlineAlert tone="error">{formError}</InlineAlert>
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field
          ref={refs.username}
          label="Username"
          autoComplete="username"
          icon={<User size={18} />}
          value={username}
          onChange={e => setUsername(e.target.value)}
          onBlur={username ? onBlur('username') : undefined}
          error={errors.username}
          hint={`Shown on the leaderboard. ${USERNAME_RULE}`}
          maxLength={20}
        />
        <Field
          ref={refs.email}
          label="Email address"
          type="email"
          autoComplete="email"
          icon={<Mail size={18} />}
          value={email}
          onChange={e => setEmail(e.target.value)}
          onBlur={email ? onBlur('email') : undefined}
          error={errors.email}
          placeholder="name@example.com"
        />
        <Field
          ref={refs.password}
          label="Password"
          type="password"
          autoComplete="new-password"
          icon={<Lock size={18} />}
          value={password}
          onChange={e => setPassword(e.target.value)}
          onBlur={password ? onBlur('password') : undefined}
          error={errors.password}
          hint={PASSWORD_RULE}
          maxLength={72}
        />
        <Field
          ref={refs.confirm}
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          icon={<Lock size={18} />}
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          onBlur={confirm ? onBlur('confirm') : undefined}
          error={errors.confirm}
          maxLength={72}
        />

        <div>
          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input
              ref={refs.terms}
              type="checkbox"
              checked={agreed}
              onChange={e => {
                setAgreed(e.target.checked);
                if (e.target.checked) setErrors(prev => ({ ...prev, terms: undefined }));
              }}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? 'terms-error' : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-neon-blue"
            />
            <span className="text-white/90">
              I understand Bidify uses <strong>virtual money only</strong> and nothing here is financial advice.
            </span>
          </label>
          {errors.terms && (
            <p id="terms-error" className="text-sm text-[#FF8A9F] mt-1.5">
              {errors.terms}
            </p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="w-full neon-button-filled py-3">
          {isLoading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
};

export default Register;
