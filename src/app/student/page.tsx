import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function StudentDashboard() {
  const profile = await requireRole("student");
  const supabase = await createClient();

  const { data: memberships } = await supabase
    .from("class_members")
    .select("joined_at, classes(name)")
    .eq("student_id", profile.id);

  const classNames = ((memberships ?? []) as unknown as { classes: { name: string } | null }[])
    .map((m) => m.classes?.name)
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Сәлем, {profile.full_name}!</h1>
        <p className="text-slate-600">
          Логин: <span className="font-mono">{profile.login}</span>
          {classNames.length > 0 && <> · Сынып: {classNames.join(", ")}</>}
        </p>
      </div>

      <div className="card">
        <h2 className="font-semibold">Тағайындалған жұмыстар</h2>
        <p className="mt-2 text-sm text-slate-600">
          Әзірге жұмыс жоқ. Мұғалім тапсырма бергенде осы жерде пайда болады.
        </p>
      </div>
    </div>
  );
}
