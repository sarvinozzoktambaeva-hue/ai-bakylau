import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TeacherDashboard() {
  const profile = await requireRole("teacher");
  const supabase = await createClient();

  const [classes, members, versions, lessons, objectives, bjb] = await Promise.all([
    supabase.from("classes").select("id", { count: "exact", head: true }),
    supabase.from("class_members").select("student_id", { count: "exact", head: true }),
    supabase.from("curriculum_versions").select("id", { count: "exact", head: true }),
    supabase.from("lessons").select("id", { count: "exact", head: true }),
    supabase.from("learning_objectives").select("id", { count: "exact", head: true }),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("is_bjb", true),
  ]);

  const stats = [
    { label: "Сыныптар", value: classes.count ?? 0 },
    { label: "Оқушылар", value: members.count ?? 0 },
  ];

  const checks = [
    { label: "КТЖ нұсқалары", value: versions.count ?? 0, expected: "≥ 1" },
    { label: "Сабақтар", value: lessons.count ?? 0, expected: "34" },
    { label: "Оқу мақсаттары", value: objectives.count ?? 0, expected: "17" },
    { label: "БЖБ сабақтары", value: bjb.count ?? 0, expected: "4" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Сәлеметсіз бе, {profile.full_name}!</h1>
        <p className="text-slate-600">Мұғалім панелі</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-1 text-3xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Бастау</h2>
          <Link href="/teacher/classes" className="btn btn-primary text-sm">
            Сынып ашу
          </Link>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Сынып ашқанда 6 таңбалы код беріледі. Оқушылар сол кодпен тіркеледі. Тапсырма генераторы
          мен оқу бағдарламасы беті келесі кезеңде қосылады.
        </p>
      </div>

      <div className="card">
        <h2 className="font-semibold">Дерекқор тексерісі (оқу бағдарламасы)</h2>
        <p className="mt-1 text-sm text-slate-600">Seed деректері дұрыс жүктелсе, сандар күтілген мәнге тең болады.</p>
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-500">
              <th className="py-2">Көрсеткіш</th>
              <th className="py-2">Дерекқорда</th>
              <th className="py-2">Күтілетін</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.label} className="border-b last:border-0">
                <td className="py-2">{c.label}</td>
                <td className="py-2 font-medium">{c.value}</td>
                <td className="py-2 text-slate-500">{c.expected}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
