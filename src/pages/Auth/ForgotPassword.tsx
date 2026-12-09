import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Field } from '../../components/ui/Field';
import { InlineAlert } from '../../components/ui/States';
import { validateEmail } from '../../lib/validation';
import { AuthShell } from './AuthShell';

/** Step 1 of password reset: email a secure link. */
export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const problem = validateEmail(email);
    setError(problem);
    if (problem) return ref.current?.focus();
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="We’ll email you a link to choose a new one."
      footer={
        <Link to="/login" className="text-neon-cyan hover:underline rounded">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        // Same message whether or not the email has an account, so nobody can use this page
        // to find out who is registered.
        <InlineAlert tone="success">
          If an account exists for <strong>{email.trim()}</strong>, a reset link is on its way. It can take a minute or two;
          check your spam folder too.
        </InlineAlert>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineAlert tone="error">{formError}</InlineAlert>}
          <Field
            ref={ref}
            label="Email address"
            type="email"
            autoComplete="email"
            icon={<Mail size={18} />}
            value={email}
            onChange={e => setEmail(e.target.value)}
            error={error}
            placeholder="name@example.com"
          />
          <button type="submit" disabled={loading} className="w-full neon-button-filled py-3">
            {loading ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
