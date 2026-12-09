import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthError as SupabaseAuthError, Session } from '@supabase/supabase-js';
import { NOT_CONFIGURED_MESSAGE, supabase, supabaseConfigured } from '../lib/supabase';

/*
 * Real accounts via Supabase Auth: hashed passwords, email confirmation, password reset and
 * refreshable sessions. The database creates the profile and ₹10,00,000 wallet automatically
 * when an account is created (see the handle_new_user trigger).
 */

export interface User {
  id: string;
  username: string;
  email: string;
  onboarded: boolean;
}

interface AuthContextType {
  user: User | null;
  /** True until we know whether there is a saved session. */
  loading: boolean;
  isAuthenticated: boolean;
  /** True after the user arrives from a password-reset email link. */
  recovering: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  completeOnboarding: () => void;
  restartOnboarding: () => void;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public field?: 'email' | 'username' | 'password',
    public code?: string,
  ) {
    super(message);
  }
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

const siteUrl = () => window.location.origin;

/** Map Supabase Auth errors to plain language, without revealing whether an email is registered. */
function toAuthError(err: SupabaseAuthError | Error): AuthError {
  const msg = err.message || '';
  const status = (err as SupabaseAuthError).status;
  if (status === 429 || /rate limit|too many/i.test(msg)) {
    return new AuthError('Too many attempts. Please wait a few minutes and try again.');
  }
  if (/invalid login credentials/i.test(msg)) return new AuthError('Email or password is incorrect.');
  if (/email not confirmed/i.test(msg)) {
    return new AuthError('Please confirm your email first. Check your inbox for the link we sent.', 'email', 'email_not_confirmed');
  }
  if (/already registered|already exists/i.test(msg)) {
    return new AuthError('An account with this email already exists. Try signing in instead.', 'email');
  }
  if (/password/i.test(msg) && /(short|weak|at least|characters)/i.test(msg)) return new AuthError(msg, 'password');
  if (/database error saving new user/i.test(msg)) {
    // Our sign-up trigger rejected the username (most often: someone took it a moment ago).
    return new AuthError('That username is taken. Try another one.', 'username');
  }
  if (/failed to fetch|network/i.test(msg)) {
    return new AuthError('We couldn’t reach the server. Check your internet connection and try again.');
  }
  console.error('[auth]', err);
  return new AuthError('Something went wrong. Please try again.');
}

function requireConfig() {
  if (!supabaseConfigured) throw new AuthError(NOT_CONFIGURED_MESSAGE);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [recovering, setRecovering] = useState(false);

  // Load the profile row for a session (username, onboarding state).
  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setUser(null);
      return;
    }
    const { data, error } = await supabase.from('profiles').select('username, onboarded_at').eq('id', s.user.id).maybeSingle();
    if (error) console.error('[auth] could not load profile', error);
    setUser({
      id: s.user.id,
      email: s.user.email ?? '',
      username: data?.username ?? (s.user.user_metadata?.username as string | undefined) ?? 'trader',
      onboarded: Boolean(data?.onboarded_at),
    });
  }, []);

  useEffect(() => {
    if (!supabaseConfigured) return;
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session);
      if (active) setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') setRecovering(false);
      // Supabase advises not awaiting other Supabase calls inside this callback.
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setTimeout(() => loadProfile(s), 0);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const login = useCallback(
    async (email: string, password: string) => {
      requireConfig();
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw toAuthError(error);
      setSession(data.session);
      await loadProfile(data.session);
    },
    [loadProfile],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      requireConfig();
      const { data: available, error: checkError } = await supabase.rpc('username_available', { p_username: username.trim() });
      if (checkError) throw toAuthError(checkError as unknown as Error);
      if (available === false) throw new AuthError('That username is taken. Try another one.', 'username');

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { username: username.trim() }, emailRedirectTo: `${siteUrl()}/login?confirmed=1` },
      });
      if (error) throw toAuthError(error);
      if (data.session) {
        setSession(data.session);
        await loadProfile(data.session);
        return { needsConfirmation: false };
      }
      // Email confirmation is on: the account exists but can't sign in until the link is clicked.
      return { needsConfirmation: true };
    },
    [loadProfile],
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    requireConfig();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${siteUrl()}/reset-password` });
    // Only surface rate-limit/network problems. Never say whether the email has an account.
    if (error && ((error as SupabaseAuthError).status === 429 || /fetch|network/i.test(error.message))) throw toAuthError(error);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    requireConfig();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw toAuthError(error);
    setRecovering(false);
  }, []);

  const resendConfirmation = useCallback(async (email: string) => {
    requireConfig();
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: `${siteUrl()}/login?confirmed=1` } });
    if (error) throw toAuthError(error);
  }, []);

  const completeOnboarding = useCallback(() => {
    if (!user) return;
    setUser({ ...user, onboarded: true });
    supabase
      .from('profiles')
      .update({ onboarded_at: new Date().toISOString() })
      .eq('id', user.id)
      .then(({ error }) => error && console.error('[auth] could not save onboarding state', error));
  }, [user]);

  const restartOnboarding = useCallback(() => {
    setUser(prev => (prev ? { ...prev, onboarded: false } : prev));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: !!session && !!user,
      recovering,
      login,
      register,
      logout,
      requestPasswordReset,
      updatePassword,
      resendConfirmation,
      completeOnboarding,
      restartOnboarding,
    }),
    [user, loading, session, recovering, login, register, logout, requestPasswordReset, updatePassword, resendConfirmation, completeOnboarding, restartOnboarding],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
