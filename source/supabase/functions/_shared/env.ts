// Reads secrets from the Supabase Edge Function environment. Never commit their values.
import type { Env } from './lib.ts';

function firstKey(jsonVar: string | undefined): string | undefined {
  if (!jsonVar) return undefined;
  try {
    const keys = JSON.parse(jsonVar);
    return keys.default ?? Object.values(keys)[0];
  } catch {
    return undefined;
  }
}

export function loadEnv(): Env {
  // @ts-ignore Deno global on Supabase Edge
  const get = (k: string) => Deno.env.get(k) as string | undefined;
  const env: Env = {
    supabaseUrl: get('SUPABASE_URL') ?? '',
    adminKey: firstKey(get('SUPABASE_SECRET_KEYS')) ?? get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    publishableKey: firstKey(get('SUPABASE_PUBLISHABLE_KEYS')) ?? get('SUPABASE_ANON_KEY') ?? '',
    stripeKey: get('STRIPE_SECRET_KEY') ?? '',
  };
  return env;
}

export function getVar(k: string): string | undefined {
  // @ts-ignore Deno global on Supabase Edge
  return Deno.env.get(k) as string | undefined;
}
