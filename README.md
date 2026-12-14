# Bear College

A graduate-school financial audit and LSAT practice lab. Compare what law school, a Ph.D. or a master's really costs, what you'd owe, and when you'd reach $1 million, using 2026-27 figures with a source shown for every school.

Live: https://bear-college.vercel.app

## What's in this repo

| Path | What it is |
|---|---|
| `index.html` | The built app (single file, served by Vercel) |
| `lsat.html` | LSAT Lab (single file) |
| `sw.js`, `manifest.webmanifest` | Offline support and home-screen install |
| `source/` | Source code for the app (Vite + React + TypeScript) |
| `source/supabase/functions/` | Stripe checkout, billing portal and webhook (Supabase Edge Functions) |

Deploy: `index.html` is the whole app, built as a single file. Deploy the repo root as a static site (Vercel: Framework preset "Other", no build command).

## Run it locally

```bash
cd source
npm install
npm run dev        # http://localhost:5173
npx tsc --noEmit && npx vite build   # production build → source/dist/index.html
```

## Bear College Pro (Stripe)

Free: everything except the three Pro features. Pro ($6.99/month or $49.99/year) unlocks the full LSAT Lab, unlimited school comparison and PDF export.

How it stays secure:

- Pro status lives in the `entitlements` table. Users can read only their own row and cannot write to it.
- Only `stripe-webhook` writes to it, and only for events signed with your Stripe webhook secret.
- Card details never touch Bear College; Stripe Checkout handles them.

To run payments on your own copy, set these Supabase Edge Function secrets (never commit them):

| Secret | Value |
|---|---|
| `STRIPE_SECRET_KEY` | Your Stripe secret key (`sk_test_…` while testing) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret of your webhook endpoint (`whsec_…`) |
| `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY` | Optional Stripe price IDs; without them checkout uses $6.99 and $49.99 |
| `SITE_URL` | Optional, defaults to the live site |

Webhook endpoint: `https://<project>.supabase.co/functions/v1/stripe-webhook` with the events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.

## Data

Tuition, stipends, salaries and loan rules were checked against official 2026-27 sources in December 2026. Each school in `source/src/data.ts` carries a `basis` and `source`. Figures not yet posted are labeled as estimates. Corrections with a source link are welcome.

Bear College is a planning model, not financial advice.

## License

Code: GNU Affero General Public License v3.0 (see `LICENSE`). If you run a modified version for others over a network, you must offer them your source.

Not covered by the license: university names and logos in `source/src/assets/logos/` belong to their owners, and the Bear College name and bear mark are not licensed for use in other products.
