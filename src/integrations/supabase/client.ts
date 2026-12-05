// AWAITING COMPANY BACKEND CONNECTION.
// The extracted fan app keeps its original data calls, but this client is deliberately
// disconnected: no separate database, no copied records. Every query resolves to
// { data: null, error: BACKEND_PENDING } and sign-in reports the same, until the
// controlled company-owned backend migration replaces this module.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";
import { backendPendingError } from "@/lib/backend/connection";

const pendingResult = { data: null, error: backendPendingError, count: null, status: 503, statusText: "Backend pending" };

function chain(): unknown {
  const fn = () => undefined;
  return new Proxy(fn, {
    get(_t, prop) {
      if (prop === "then") return (resolve: (v: unknown) => unknown) => resolve(pendingResult);
      if (prop === "catch" || prop === "finally") return () => Promise.resolve(pendingResult);
      return chain();
    },
    apply() {
      return chain();
    },
  });
}

const noSession = { data: { session: null, user: null }, error: null };
const auth = new Proxy(
  {
    getSession: async () => noSession,
    getUser: async () => ({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signOut: async () => ({ error: null }),
  } as Record<string, unknown>,
  {
    get(t, prop: string) {
      if (prop in t) return t[prop];
      return async () => ({ data: { session: null, user: null }, error: backendPendingError });
    },
  },
);

export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_t, prop) {
    if (prop === "auth") return auth;
    if (prop === "channel") return () => chain();
    if (prop === "removeChannel" || prop === "removeAllChannels") return async () => "ok";
    return chain();
  },
});
