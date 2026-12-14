// Shared helpers for Bear College's Stripe functions.
// Runtime-neutral: uses only fetch and Web Crypto, so it runs on Supabase Edge (Deno) and in Node tests.
// No secrets live in this file. Keys come from Supabase Edge Function secrets at run time.

export const PRO_STATUSES = new Set(['active', 'trialing', 'past_due']);

const ALLOWED_ORIGINS = new Set([
  'https://bear-college.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
]);

export function corsHeaders(origin: string | null): Record<string, string> {
  const allow = origin && ALLOWED_ORIGINS.has(origin) ? origin : 'https://bear-college.vercel.app';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) } });
}

/** Where to send people back after Stripe: the page they came from if it is ours, else the live site. */
export function siteUrl(origin: string | null, fallback: string): string {
  return origin && ALLOWED_ORIGINS.has(origin) ? origin : fallback;
}

export interface Env {
  supabaseUrl: string;
  adminKey: string; // Supabase secret (or legacy service_role) key: server only
  publishableKey: string;
  stripeKey: string;
}

/** Headers for calling Supabase with the admin key. New sb_secret_ keys go on apikey only; legacy JWT keys also need Bearer. */
export function adminHeaders(env: Env): Record<string, string> {
  const h: Record<string, string> = { apikey: env.adminKey, 'Content-Type': 'application/json' };
  if (!env.adminKey.startsWith('sb_secret_')) h.Authorization = `Bearer ${env.adminKey}`;
  return h;
}

/** Check the caller's Supabase session and return their user id and email, or null. */
export async function getUser(env: Env, authHeader: string | null): Promise<{ id: string; email: string } | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const r = await fetch(`${env.supabaseUrl}/auth/v1/user`, { headers: { apikey: env.publishableKey, Authorization: authHeader } });
  if (!r.ok) return null;
  const u = await r.json();
  return u?.id ? { id: u.id, email: u.email ?? '' } : null;
}

/** Call Stripe's REST API with form-encoded parameters. */
export async function stripe(env: Env, method: 'GET' | 'POST', path: string, params?: Record<string, string>): Promise<any> {
  const body = params ? new URLSearchParams(params).toString() : undefined;
  const url = method === 'GET' && body ? `https://api.stripe.com/v1/${path}?${body}` : `https://api.stripe.com/v1/${path}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${env.stripeKey}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: method === 'POST' ? body : undefined,
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message ?? `Stripe error ${r.status}`);
  return data;
}

export async function getEntitlement(env: Env, userId: string): Promise<any | null> {
  const r = await fetch(`${env.supabaseUrl}/rest/v1/entitlements?user_id=eq.${encodeURIComponent(userId)}&select=*`, { headers: adminHeaders(env) });
  if (!r.ok) throw new Error(`entitlements read failed (${r.status})`);
  const rows = await r.json();
  return rows[0] ?? null;
}

export async function upsertEntitlement(env: Env, row: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${env.supabaseUrl}/rest/v1/entitlements?on_conflict=user_id`, {
    method: 'POST',
    headers: { ...adminHeaders(env), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(row),
  });
  if (!r.ok) throw new Error(`entitlements write failed (${r.status}): ${await r.text()}`);
}

/** Map a Stripe subscription to the row we store. Handles both older and newer Stripe API shapes for the period end. */
export function entitlementFromSubscription(sub: any): Record<string, unknown> {
  const item = sub?.items?.data?.[0];
  const end = sub?.current_period_end ?? item?.current_period_end ?? null;
  const status: string = sub?.status ?? 'canceled';
  return {
    plan: PRO_STATUSES.has(status) ? 'pro' : 'free',
    status,
    interval: item?.price?.recurring?.interval ?? item?.plan?.interval ?? null,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    stripe_customer_id: typeof sub?.customer === 'string' ? sub.customer : sub?.customer?.id ?? null,
    stripe_subscription_id: sub?.id ?? null,
  };
}

function hexOf(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/**
 * Verify a Stripe-Signature header (t=timestamp,v1=hex HMAC-SHA256 of "t.payload").
 * Rejects anything older than `toleranceSec` to stop replays.
 */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = header.split(',').map((p) => p.trim().split('='));
  const t = parts.find(([k]) => k === 't')?.[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || sigs.length === 0 || !/^\d+$/.test(t)) return false;
  if (Math.abs(nowSec - Number(t)) > toleranceSec) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hexOf(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${payload}`)));
  return sigs.some((s) => safeEqual(s, mac));
}
