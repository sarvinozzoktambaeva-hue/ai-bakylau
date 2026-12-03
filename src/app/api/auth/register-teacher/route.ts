import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { firstError, teacherRegisterSchema } from "@/lib/validation";

// Мұғалімді тіркеу: email + құпиясөз (+ шақыру коды, егер бапталса).
// Пайдаланушы мен профиль серверде жасалады, сондықтан ешкім өзіне рөл тағайындай алмайды.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = teacherRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const { fullName, email, password, inviteCode } = parsed.data;

  const requiredCode = process.env.TEACHER_INVITE_CODE?.trim();
  if (requiredCode && inviteCode !== requiredCode) {
    return NextResponse.json({ error: "Мұғалімнің шақыру коды қате" }, { status: 403 });
  }

  const admin = createAdminClient();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (createError || !created.user) {
    const msg = createError?.message ?? "";
    if (/already|registered|exists/i.test(msg)) {
      return NextResponse.json({ error: "Бұл email бұрын тіркелген. «Кіру» бетін қолданыңыз." }, { status: 409 });
    }
    console.error("register-teacher createUser:", msg);
    return NextResponse.json({ error: "Тіркелу сәтсіз аяқталды. Кейінірек қайталаңыз." }, { status: 500 });
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    role: "teacher",
    full_name: fullName,
    email,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    console.error("register-teacher profile:", profileError.message);
    return NextResponse.json({ error: "Профиль сақталмады. Дерекқор схемасы орнатылғанын тексеріңіз." }, { status: 500 });
  }

  // Бірден жүйеге кіргізу (сессия cookie-ге жазылады)
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email, password });

  return NextResponse.json({ redirect: "/teacher" }, { status: 201 });
}
