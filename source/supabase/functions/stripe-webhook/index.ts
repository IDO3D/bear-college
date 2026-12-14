// Stripe sends subscription events here. This is the only code that can turn Pro on or off.
// Every request must carry a valid Stripe-Signature, checked against STRIPE_WEBHOOK_SECRET.
import { verifyStripeSignature, stripe, upsertEntitlement, entitlementFromSubscription, adminHeaders } from '../_shared/lib.ts';
import { loadEnv, getVar } from '../_shared/env.ts';

const HANDLED = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
]);

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Use POST', { status: 405 });
  const env = loadEnv();
  const secret = getVar('STRIPE_WEBHOOK_SECRET') ?? '';
  const raw = await req.text();

  if (!(await verifyStripeSignature(raw, req.headers.get('Stripe-Signature'), secret))) {
    return new Response('Bad signature', { status: 400 });
  }

  const event = JSON.parse(raw);
  if (!HANDLED.has(event.type)) return new Response('ignored', { status: 200 });

  // Skip events we already applied (Stripe retries).
  const seen = await fetch(`${env.supabaseUrl}/rest/v1/stripe_events?id=eq.${encodeURIComponent(event.id)}&select=id`, { headers: adminHeaders(env) });
  if (seen.ok && (await seen.json()).length) return new Response('duplicate', { status: 200 });

  try {
    let sub: any = null;
    let userId: string | undefined;

    if (event.type === 'checkout.session.completed') {
      const s = event.data.object;
      if (s.mode !== 'subscription' || !s.subscription) return new Response('not a subscription', { status: 200 });
      userId = s.client_reference_id ?? undefined;
      sub = await stripe(env, 'GET', `subscriptions/${s.subscription}`);
    } else {
      // Fetch the latest state instead of trusting event order.
      sub = await stripe(env, 'GET', `subscriptions/${event.data.object.id}`);
    }

    userId = userId ?? sub?.metadata?.user_id;
    if (!userId) {
      // Fall back to the customer we saved at checkout.
      const cust = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
      const r = await fetch(`${env.supabaseUrl}/rest/v1/entitlements?stripe_customer_id=eq.${encodeURIComponent(cust)}&select=user_id`, { headers: adminHeaders(env) });
      userId = r.ok ? (await r.json())[0]?.user_id : undefined;
    }
    if (!userId) throw new Error(`No Bear College user for subscription ${sub?.id}`);

    await upsertEntitlement(env, { user_id: userId, ...entitlementFromSubscription(sub) });

    await fetch(`${env.supabaseUrl}/rest/v1/stripe_events`, {
      method: 'POST',
      headers: { ...adminHeaders(env), Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ id: event.id, type: event.type }),
    });
    return new Response('ok', { status: 200 });
  } catch (e) {
    console.error('stripe-webhook', event.type, e);
    // 500 makes Stripe retry later.
    return new Response('error', { status: 500 });
  }
});
