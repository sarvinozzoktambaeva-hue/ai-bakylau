"use client";

import Link from "next/link";
import { useSubmit } from "@/components/useSubmit";

export default function TeacherRegisterPage() {
  const { submit, error, loading } = useSubmit("/api/auth/register-teacher");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    submit({
      fullName: String(f.get("fullName") ?? ""),
      email: String(f.get("email") ?? ""),
      password: String(f.get("password") ?? ""),
      inviteCode: String(f.get("inviteCode") ?? ""),
    });
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card">
        <h1 className="text-2xl font-semibold">Мұғалім ретінде тіркелу</h1>
        <p className="mt-1 text-sm text-slate-600">Тіркелгеннен кейін сынып ашып, тапсырма генерациялай аласыз.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="fullName">Аты-жөні</label>
            <input id="fullName" name="fullName" className="input" autoComplete="name" required />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" name="email" type="email" className="input" autoComplete="email" required />
          </div>
          <div>
            <label className="label" htmlFor="password">Құпиясөз</label>
            <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={8} required />
            <p className="hint">Кемінде 8 таңба.</p>
          </div>
          <div>
            <label className="label" htmlFor="inviteCode">Шақыру коды</label>
            <input id="inviteCode" name="inviteCode" className="input" autoComplete="off" />
            <p className="hint">Жүйе әкімшісі берген код (бапталмаған болса, бос қалдырыңыз).</p>
          </div>

          {error && <p className="alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Тіркелуде…" : "Тіркелу"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Тіркелгіңіз бар ма?{" "}
          <Link href="/login" className="font-medium text-brand-700 hover:underline">Кіру</Link>
        </p>
      </div>
    </div>
  );
}
