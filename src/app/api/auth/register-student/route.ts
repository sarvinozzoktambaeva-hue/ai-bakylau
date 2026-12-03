import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { firstError, studentEmailFromLogin, studentRegisterSchema } from "@/lib/validation";

// Оқушыны тіркеу: аты-жөні + логин + құпиясөз + сынып коды. Email талап етілмейді.
// Ішкі жүйеде логиннен «логин@oqushy.local» түріндегі техникалық email жасалады
// (оған хат жіберілмейді, оқушы оны көрмейді).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = studentRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstError(parsed.error) }, { status: 400 });
  }
  const { fullName, login, password, classCode } = parsed.data;
  const admin = createAdminClient();

  // 1) Сынып коды бар ма?
  const { data: cls, error: classError } = await admin
    .from("classes")
    .select("id, name")
    .eq("code", classCode)
    .maybeSingle();
  if (classError) {
    console.error("register-student class:", classError.message);
    return NextResponse.json({ error: "Дерекқорға қосылу қатесі" }, { status: 500 });
  }
  if (!cls) {
    return NextResponse.json({ error: "Мұндай сынып коды табылмады. Мұғаліміңізден қайта сұраңыз." }, { status: 404 });
  }

  // 2) Логин бос па?
  const { data: existing } = await admin.from("profiles").select("id").eq("login", login).maybeSingle();
  if (existing) {
    return NextResponse.json({ error: "Бұл логин бос емес. Басқа логин таңдаңыз (мысалы, соңына сан қосыңыз)." }, { status: 409 });
  }

  // 3) Пайдаланушы жасау
  const email = studentEmailFromLogin(login);
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, login },
  });
  if (createError || !created.user) {
    const msg = createError?.message ?? "";
    if (/already|registered|exists/i.test(msg)) {
      return NextResponse.json({ error: "Бұл логин бос емес. Басқа логин таңдаңыз." }, { status: 409 });
    }
    console.error("register-student createUser:", msg);
    return NextResponse.json({ error: "Тіркелу сәтсіз аяқталды. Кейінірек қайталаңыз." }, { status: 500 });
  }

  // 4) Профиль және сыныпқа қосу (қате болса — пайдаланушыны өшіреміз)
  const userId = created.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    role: "student",
    full_name: fullName,
    login,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    console.error("register-student profile:", profileError.message);
    return NextResponse.json({ error: "Профиль сақталмады. Қайталап көріңіз." }, { status: 500 });
  }

  const { error: memberError } = await admin
    .from("class_members")
    .insert({ class_id: cls.id, student_id: userId });
  if (memberError) {
    await admin.auth.admin.deleteUser(userId); // профиль cascade арқылы өшеді
    console.error("register-student member:", memberError.message);
    return NextResponse.json({ error: "Сыныпқа қосу сәтсіз аяқталды." }, { status: 500 });
  }

  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email, password });

  return NextResponse.json({ redirect: "/student", className: cls.name }, { status: 201 });
}
