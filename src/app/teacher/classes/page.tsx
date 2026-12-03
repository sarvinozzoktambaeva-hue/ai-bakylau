import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import CreateClassForm from "./CreateClassForm";

type ClassRow = {
  id: string;
  name: string;
  code: string;
  created_at: string;
  class_members: { joined_at: string; profiles: { full_name: string; login: string | null } | null }[];
};

export default async function ClassesPage() {
  await requireRole("teacher");
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("classes")
    .select("id, name, code, created_at, class_members(joined_at, profiles(full_name, login))")
    .order("created_at", { ascending: true });

  const classes = (data ?? []) as unknown as ClassRow[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Сыныптар</h1>
        <p className="text-slate-600">Сынып ашып, кодын оқушыларға беріңіз. Олар осы кодпен тіркеледі.</p>
      </div>

      <div className="card">
        <h2 className="mb-3 font-semibold">Жаңа сынып</h2>
        <CreateClassForm />
      </div>

      {error && <p className="alert-error">Сыныптар жүктелмеді: {error.message}</p>}

      {classes.length === 0 && !error ? (
        <p className="text-sm text-slate-500">Әзірге сынып жоқ.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {classes.map((c) => {
            const students = [...c.class_members].sort((a, b) =>
              (a.profiles?.full_name ?? "").localeCompare(b.profiles?.full_name ?? "", "kk"),
            );
            return (
              <div key={c.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{c.name}</h3>
                    <p className="text-sm text-slate-500">Оқушылар: {students.length}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Сынып коды</p>
                    <p className="font-mono text-2xl font-bold tracking-widest text-brand-700">{c.code}</p>
                  </div>
                </div>
                {students.length > 0 && (
                  <ul className="mt-4 divide-y text-sm">
                    {students.map((m, i) => (
                      <li key={i} className="flex justify-between py-1.5">
                        <span>{m.profiles?.full_name}</span>
                        <span className="font-mono text-slate-500">{m.profiles?.login}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
