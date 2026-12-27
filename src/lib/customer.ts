"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

let client: SupabaseClient | undefined;

export function useCustomer() {
  const [email, setEmail] = useState<string | null | undefined>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      setEmail(null);
      return;
    }
    client ??= createClient(url, key, {
      auth: { storageKey: "ilikeconverter-customer", detectSessionInUrl: false },
    });
    setReady(true);
    const { data } = client.auth.onAuthStateChange((_, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { email, client: ready ? client : undefined };
}
