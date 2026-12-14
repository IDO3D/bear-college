// POST { interval: "month" | "year" } with the user's Supabase session.
// Returns { url } for a Stripe Checkout page. Prices: $6.99/month or $49.99/year.
import { corsHeaders, json, getUser, stripe, getEntitlement, upsertEntitlement, siteUrl } from '../_shared/lib.ts';
import { loadEnv, getVar } from '../_shared/env.ts';

const PRICES = {
  month: { amount: '699', env: 'STRIPE_PRICE_MONTHLY' },
  year: { amount: '4999', env: 'STRIPE_PRICE_YEARLY' },
} as const;

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405, origin);

  const env = loadEnv();
  if (!env.stripeKey) return json({ error: 'Payments aren’t set up yet.' }, 503, origin);

  const user = await getUser(env, req.headers.get('Authorization'));
  if (!user) return json({ error: 'Log in to upgrade.' }, 401, origin);

  let interval: 'month' | 'year' = 'year';
  try {
    const b = await req.json();
    if (b?.interval === 'month') interval = 'month';
  } catch { /* default to yearly */ }

  try {
    const ent = await getEntitlement(env, user.id);
    if (ent?.plan === 'pro') return json({ error: 'You already have Pro.', alreadyPro: true }, 409, origin);

    // One Stripe customer per Bear College user.
    let customer: string | undefined = ent?.stripe_customer_id ?? undefined;
    if (!customer) {
      const c = await stripe(env, 'POST', 'customers', { email: user.email, 'metadata[user_id]': user.id });
      customer = c.id as string;
      await upsertEntitlement(env, { user_id: user.id, plan: 'free', stripe_customer_id: customer });
    }

    const base = siteUrl(origin, getVar('SITE_URL') ?? 'https://bear-college.vercel.app');
    const p = PRICES[interval];
    const priceId = getVar(p.env);
    const line: Record<string, string> = priceId
      ? { 'line_items[0][price]': priceId }
      : {
          'line_items[0][price_data][currency]': 'usd',
          'line_items[0][price_data][unit_amount]': p.amount,
          'line_items[0][price_data][recurring][interval]': interval,
          'line_items[0][price_data][product_data][name]': 'Bear College Pro',
        };

    const session = await stripe(env, 'POST', 'checkout/sessions', {
      mode: 'subscription',
      customer: customer!,
      client_reference_id: user.id,
      'subscription_data[metadata][user_id]': user.id,
      'line_items[0][quantity]': '1',
      ...line,
      allow_promotion_codes: 'true',
      success_url: `${base}/?pro=success`,
      cancel_url: `${base}/?pro=cancel`,
    });
    return json({ url: session.url }, 200, origin);
  } catch (e) {
    console.error('create-checkout', e);
    return json({ error: 'Couldn’t start checkout. Try again in a minute.' }, 500, origin);
  }
});
