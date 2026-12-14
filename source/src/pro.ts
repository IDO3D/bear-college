import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

/** What a signed-in user has. Read from the entitlements table, which only the Stripe webhook can write. */
export interface ProState {
  pro: boolean;
  interval: 'month' | 'year' | null;
  renews: string | null; // ISO date
  status: string | null;
  loading: boolean;
}

const CACHE = 'bc-pro';
const FREE: ProState = { pro: false, interval: null, renews: null, status: null, loading: false };

function cached(uid: string | undefined): boolean {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE) || 'null');
    return !!(uid && c && c.uid === uid && c.pro);
  } catch { return false; }
}

/** Free features. Pro removes these limits. */
export const FREE_COMPARE = 3; // schools on the compare graph, including yours

export function usePro(uid: string | undefined, tick: number): ProState & { refresh: () => Promise<boolean> } {
  const [st, setSt] = useState<ProState>(() => ({ ...FREE, pro: cached(uid), loading: !!uid }));

  const refresh = useCallback(async (): Promise<boolean> => {
    // No session yet (or signed out): show free. The cache is keyed to the account, so it isn't trusted for anyone else.
    if (!uid) { setSt(FREE); return false; }
    // Show the last known answer for this account right away, then confirm with the server.
    if (cached(uid)) setSt((p) => (p.pro ? p : { ...p, pro: true }));
    try {
      const { data, error } = await supabase.from('entitlements').select('plan,interval,current_period_end,status').eq('user_id', uid).maybeSingle();
      if (error) throw error;
      const pro = data?.plan === 'pro';
      setSt({ pro, interval: (data?.interval as ProState['interval']) ?? null, renews: data?.current_period_end ?? null, status: data?.status ?? null, loading: false });
      try { localStorage.setItem(CACHE, JSON.stringify({ uid, pro, ts: Date.now() })); } catch { /* ignore */ }
      return pro;
    } catch {
      // Offline: keep the last answer we had for this account.
      setSt((p) => ({ ...p, pro: p.pro || cached(uid), loading: false }));
      return cached(uid);
    }
  }, [uid]);

  useEffect(() => { void refresh(); }, [refresh, tick]);
  return { ...st, refresh };
}

async function call(fn: 'create-checkout' | 'billing-portal', body: Record<string, unknown>): Promise<string> {
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error) {
    let msg = 'Couldn’t reach payments. Check your connection and try again.';
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* keep default */ }
    throw new Error(msg);
  }
  if (!data?.url) throw new Error(data?.error ?? 'Something went wrong. Try again.');
  return data.url as string;
}

/** Send the user to Stripe Checkout. */
export async function startCheckout(interval: 'month' | 'year'): Promise<void> {
  location.href = await call('create-checkout', { interval });
}

/** Open Stripe's billing portal to change plan, update a card or cancel. */
export async function openBillingPortal(): Promise<void> {
  location.href = await call('billing-portal', {});
}
