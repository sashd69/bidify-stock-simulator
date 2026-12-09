import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Field } from '../../components/ui/Field';
import { InlineAlert, Spinner } from '../../components/ui/States';
import { PASSWORD_RULE, validateNewPassword } from '../../lib/validation';
import { AuthShell } from './AuthShell';

/**
 * Step 2 of password reset. The emailed link signs the user in with a short-lived recovery
 * session (Supabase reads the token from the URL), which lets them set a new password here.
 */
export default function ResetPassword() {
  const { loading, isAuthenticated, recovering, updatePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const pwRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  if (loading) return <Spinner className="min-h-screen" />;

  const canReset = recovering || isAuthenticated;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const next = {
      password: validateNewPassword(password),
      confirm: confirm !== password ? 'The passwords don’t match.' : undefined,
    };
    setErrors(next);
    if (next.password) return pwRef.current?.focus();
    if (next.confirm) return confirmRef.current?.focus();
    setSaving(true);
    try {
      await updatePassword(password);
      // Sign out everywhere and ask for the new password, which confirms it works.
      await logout();
      navigate('/login?reset=1', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not change your password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Make it something you haven’t used elsewhere."
      footer={
        <Link to="/login" className="text-neon-cyan hover:underline rounded">
          Back to sign in
        </Link>
      }
    >
      {!canReset ? (
        <InlineAlert tone="error">
          This reset link is invalid or has expired. <Link to="/forgot-password" className="underline">Request a new link</Link>.
        </InlineAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
          <Field
            ref={pwRef}
            label="New password"
            type="password"
            autoComplete="new-password"
            icon={<Lock size={18} />}
            value={password}
            onChange={e => setPassword(e.target.value)}
            error={errors.password}
            hint={PASSWORD_RULE}
            maxLength={72}
          />
          <Field
            ref={confirmRef}
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            icon={<Lock size={18} />}
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            error={errors.confirm}
            maxLength={72}
          />
          <button type="submit" disabled={saving} className="w-full neon-button-filled py-3">
            {saving ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
