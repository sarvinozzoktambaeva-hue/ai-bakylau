import Link from "next/link";
import { requireRole } from "@/lib/auth";

// Мұғалім бөлімінің мәзірі. stage — бөлім қай кезеңде іске қосылатыны.
const NAV: { href: string; label: string; stage: number }[] = [
  { href: "/teacher", label: "Панель", stage: 1 },
  { href: "/teacher/curriculum", label: "Оқу бағдарламасы", stage: 2 },
  { href: "/teacher/generator", label: "Генератор", stage: 2 },
  { href: "/teacher/tasks", label: "Тапсырмалар банкі", stage: 3 },
  { href: "/teacher/classes", label: "Сыныптар", stage: 1 },
  { href: "/teacher/assignments", label: "Тағайындаулар", stage: 4 },
  { href: "/teacher/results", label: "Нәтижелер", stage: 4 },
  { href: "/teacher/quality", label: "Сапа статистикасы", stage: 5 },
];

const CURRENT_STAGE = 1;

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  await requireRole("teacher");

  return (
    <div className="grid gap-6 md:grid-cols-[220px_1fr]">
      <aside className="md:sticky md:top-4 md:self-start">
        <nav className="card flex flex-row flex-wrap gap-1 p-2 md:flex-col">
          {NAV.map((item) =>
            item.stage <= CURRENT_STAGE ? (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href}
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-slate-400"
                title={`${item.stage}-кезеңде қосылады`}
              >
                {item.label}
                <span className="rounded bg-slate-100 px-1.5 text-[10px]">{item.stage}-кезең</span>
              </span>
            ),
          )}
        </nav>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
