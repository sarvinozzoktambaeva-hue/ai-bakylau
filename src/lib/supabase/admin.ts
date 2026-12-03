import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/env";

// ӘКІМШІ клиенті (secret / service_role кілті). RLS-ті айналып өтеді,
// сондықтан ТЕК серверде және тек тексерілген әрекеттер үшін қолданылады:
// пайдаланушы жасау, профиль жазу, сыныпқа қосу, журнал жазу.
export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SECRET_KEY айнымалысы бапталмаған. Vercel → Settings → Environment Variables бөлімінде қосыңыз.",
    );
  }
  return createClient(supabaseUrl(), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
