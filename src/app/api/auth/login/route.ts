import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { firstError, loginSchema, studentEmailFromLogin } from "@/lib/validation";

// Кіру: мұғалім — email арқылы, оқушы — логин арқылы.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const { role, identifier, password } = parsed.data;
  const email = role === "student" ? studentEmailFromLogin(identifier) : identifier;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    const wrong = role === "student" ? "Логин немесе құпиясөз қате" : "Email немесе құпиясөз қате";
    return NextResponse.json({ error: wrong }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut();
    return NextResponse.json({ error: "Профиль табылмады. Қайта тіркеліңіз немесе мұғаліммен хабарласыңыз." }, { status: 403 });
  }
  if (profile.role !== role) {
    await supabase.auth.signOut();
    const hint = profile.role === "teacher" ? "«Мұғалім» қойындысын" : "«Оқушы» қойындысын";
    return NextResponse.json({ error: `Бұл тіркелгі үшін ${hint} таңдаңыз.` }, { status: 403 });
  }

  return NextResponse.json({ redirect: role === "teacher" ? "/teacher" : "/student" });
}
