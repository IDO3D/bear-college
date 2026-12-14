import { createClient, type Session } from '@supabase/supabase-js';

// Public values: the publishable key is safe in the browser. Row Level Security keeps each profile private to its owner.
const URL = 'https://lbcqhiukzcabbowgrrux.supabase.co';
const KEY = 'sb_publishable_3vWhhgpx7HnnfpwFPY_I9g_8_6OBBtP';

export const supabase = createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
export type { Session };

/** Profile row as stored in Supabase. */
export interface ProfileRow {
  id: string; name: string | null; stage: string | null; field: string | null; goals: string[];
  school: string | null; grad_term: string | null; home_state: string | null; bio: string | null;
  linkedin: string | null; website: string | null; gpa: number | null; test_type: string | null;
  test_target: number | null; apply_year: number | null; plan: Record<string, unknown>;
}

/** Turn Supabase's error text into plain words. */
export function friendlyAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'That email and password don’t match. Check both, or reset your password.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'That email already has an account. Log in instead.';
  if (m.includes('password') && (m.includes('6') || m.includes('short') || m.includes('weak'))) return 'Use a password of at least 8 characters.';
  if (m.includes('email not confirmed')) return 'Confirm your email first: open the link we sent you, then log in.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Wait a minute and try again.';
  if (m.includes('fetch') || m.includes('network')) return 'Can’t reach the server. Check your connection and try again.';
  return msg;
}
