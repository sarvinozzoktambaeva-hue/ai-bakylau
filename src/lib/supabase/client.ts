import { createBrowserClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

// Браузердегі Supabase клиенті (тек ашық кілтпен; RLS барлық жолды тексереді).
export function createClient() {
  return createBrowserClient(supabaseUrl(), supabasePublishableKey());
}
