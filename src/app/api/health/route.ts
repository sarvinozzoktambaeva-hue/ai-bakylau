import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// /api/health — сайт пен дерекқордың жұмысын тексереді.
// Vercel Cron күніне бір рет шақырады (vercel.json), сондықтан Supabase тегін
// жобасы белсенділік болмағандықтан тоқтап қалмайды.
export const dynamic = "force-dynamic";

export async function GET() {
  const started = Date.now();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { ok: false, database: "not_configured", message: "Supabase айнымалылары бапталмаған" },
      { status: 500 },
    );
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("health_ping");

  if (error) {
    return NextResponse.json(
      { ok: false, database: "error", message: error.message },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    database: "ok",
    curriculum_versions: data,
    ms: Date.now() - started,
    time: new Date().toISOString(),
  });
}
