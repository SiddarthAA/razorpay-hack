// Supabase wiring. In the base we run in DEMO MODE (no keys) and read from the
// in-memory data layer. When env vars are present these factories return real
// clients — swap the data-layer calls in the API routes for Supabase queries.

import { createBrowserClient, createServerClient } from "@supabase/ssr";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return Boolean(URL && ANON);
}

/** Browser client (client components). Returns null in demo mode. */
export function getBrowserSupabase() {
  if (!isSupabaseConfigured()) return null;
  return createBrowserClient(URL!, ANON!);
}

/**
 * Server client. Pass Next's cookie store from a route/server component.
 * Returns null in demo mode.
 */
export function getServerSupabase(cookies: {
  getAll: () => { name: string; value: string }[];
  set?: (name: string, value: string, options?: Record<string, unknown>) => void;
}) {
  if (!isSupabaseConfigured()) return null;
  return createServerClient(URL!, ANON!, {
    cookies: {
      getAll: () => cookies.getAll(),
      setAll: (toSet) => toSet.forEach(({ name, value, options }) => cookies.set?.(name, value, options)),
    },
  });
}
