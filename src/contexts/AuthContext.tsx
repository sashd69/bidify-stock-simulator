import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { readJSON, removeKey, writeJSON } from '../lib/storage';

/*
 * PHASE 1 NOTE: sign-in is still simulated in the browser. Phase 2 replaces the inside of this file
 * with Supabase Auth (real passwords, email confirmation, password reset). The shape of the context
 * (user, login, register, logout) stays the same so the pages don't need to change again.
 */

export interface User {
  id: string;
  username: string;
  email: string;
  onboarded: boolean;
}

interface StoredAccount {
  id: string;
  username: string;
  onboarded: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  completeOnboarding: () => void;
  restartOnboarding: () => void;
}

const SESSION_KEY = 'bidify:session';
const ACCOUNTS_KEY = 'bidify:accounts';

export class AuthError extends Error {
  constructor(message: string, public field?: 'email' | 'username' | 'password') {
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

const normaliseEmail = (email: string) => email.trim().toLowerCase();

/** Stable id per email, so each demo account gets its own portfolio. */
function idForEmail(email: string): string {
  let h = 5381;
  for (const ch of email) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return `local-${h.toString(36)}`;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Read the session synchronously on first render. Doing it in useEffect (as before) meant the
  // first render saw "logged out", so refreshing any app page bounced the user to /login.
  const [user, setUser] = useState<User | null>(() => readJSON<User | null>(SESSION_KEY, null));

  const persist = useCallback((next: User | null) => {
    setUser(next);
    if (next) {
      writeJSON(SESSION_KEY, next);
      const accounts = readJSON<Record<string, StoredAccount>>(ACCOUNTS_KEY, {});
      accounts[next.email] = { id: next.id, username: next.username, onboarded: next.onboarded };
      writeJSON(ACCOUNTS_KEY, accounts);
    } else {
      removeKey(SESSION_KEY);
    }
  }, []);

  const login = useCallback(async (rawEmail: string, _password: string) => {
    await delay(500);
    const email = normaliseEmail(rawEmail);
    const account = readJSON<Record<string, StoredAccount>>(ACCOUNTS_KEY, {})[email];
    if (!account) {
      throw new AuthError('We couldn’t find an account with that email. Check it, or create an account.', 'email');
    }
    persist({ id: account.id, username: account.username, email, onboarded: account.onboarded });
  }, [persist]);

  const register = useCallback(async (username: string, rawEmail: string, _password: string) => {
    await delay(500);
    const email = normaliseEmail(rawEmail);
    const accounts = readJSON<Record<string, StoredAccount>>(ACCOUNTS_KEY, {});
    if (accounts[email]) {
      throw new AuthError('An account with this email already exists. Try signing in instead.', 'email');
    }
    const taken = Object.values(accounts).some(a => a.username.toLowerCase() === username.trim().toLowerCase());
    if (taken) throw new AuthError('That username is taken. Try another one.', 'username');
    persist({ id: idForEmail(email), username: username.trim(), email, onboarded: false });
  }, [persist]);

  const logout = useCallback(() => persist(null), [persist]);
  const completeOnboarding = useCallback(() => {
    if (user) persist({ ...user, onboarded: true });
  }, [user, persist]);
  const restartOnboarding = useCallback(() => {
    setUser(prev => (prev ? { ...prev, onboarded: false } : prev));
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, register, logout, completeOnboarding, restartOnboarding }),
    [user, login, register, logout, completeOnboarding, restartOnboarding],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
