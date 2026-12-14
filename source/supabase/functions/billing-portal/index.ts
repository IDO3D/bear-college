// POST with the user's Supabase session. Returns { url } for Stripe's billing portal,
// where Pro members change plan, update their card or cancel.
import { corsHeaders, json, getUser, stripe, getEntitlement, siteUrl } from '../_shared/lib.ts';
import { loadEnv, getVar } from '../_shared/env.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405, origin);

  const env = loadEnv();
  if (!env.stripeKey) return json({ error: 'Payments aren’t set up yet.' }, 503, origin);
  const user = await getUser(env, req.headers.get('Authorization'));
  if (!user) return json({ error: 'Log in first.' }, 401, origin);

  try {
    const ent = await getEntitlement(env, user.id);
    if (!ent?.stripe_customer_id) return json({ error: 'No subscription found on this account.' }, 404, origin);
    const base = siteUrl(origin, getVar('SITE_URL') ?? 'https://bear-college.vercel.app');
    const s = await stripe(env, 'POST', 'billing_portal/sessions', { customer: ent.stripe_customer_id, return_url: `${base}/` });
    return json({ url: s.url }, 200, origin);
  } catch (e) {
    console.error('billing-portal', e);
    return json({ error: 'Couldn’t open billing. Try again in a minute.' }, 500, origin);
  }
});
