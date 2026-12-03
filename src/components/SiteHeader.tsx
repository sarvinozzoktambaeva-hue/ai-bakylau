import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";

export default async function SiteHeader() {
  let profile = null;
  try {
    profile = await getCurrentProfile();
  } catch {
    profile = null; // айнымалылар әлі бапталмаған болуы мүмкін
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-brand-900">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm text-white">ЖИ</span>
          <span className="hidden sm:inline">Бақылау тапсырмалары</span>
        </Link>

        <nav className="flex items-center gap-2 text-sm">
          {profile ? (
            <>
              <Link
                href={profile.role === "teacher" ? "/teacher" : "/student"}
                className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100"
              >
                {profile.role === "teacher" ? "Мұғалім панелі" : "Менің панелім"}
              </Link>
              <span className="hidden text-slate-500 md:inline">{profile.full_name}</span>
              <form action="/api/auth/logout" method="post">
                <button className="btn btn-secondary py-1.5 text-sm" type="submit">
                  Шығу
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100">
                Кіру
              </Link>
              <Link href="/register/student" className="btn btn-primary py-1.5 text-sm">
                Тіркелу
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
