import { createClient, PostgrestError } from '@supabase/supabase-js';

/*
 * The browser talks to Supabase with the project's public "anon" key. That key is meant to be
 * public: it can only do what the database's row-level security and grants allow, which is
 * reading your own rows and calling place_order. Never put the service_role key here.
 */
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && anonKey);

// A placeholder client keeps the app from crashing at import time when env vars are missing;
// the auth pages show a clear "not configured" message instead.
export const supabase = createClient(url || 'http://localhost:54321', anonKey || 'missing-anon-key', {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

export const NOT_CONFIGURED_MESSAGE =
  'Bidify isn’t connected to its database yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local and restart the dev server.';

/** Turn a database/network error into a sentence a beginner can act on. */
export function friendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as Partial<PostgrestError> & { message?: string; status?: number };
  if (!e) return fallback;
  // Our database functions raise plain-language messages with a machine-readable hint.
  if (e.code === 'P0001' && e.message) return e.message;
  if (typeof e.message === 'string' && /failed to fetch|network|load failed/i.test(e.message)) {
    return 'We couldn’t reach the server. Check your internet connection and try again.';
  }
  if (e.code === '42501' || e.status === 401) return 'Your session has expired. Please sign in again.';
  return fallback;
}
