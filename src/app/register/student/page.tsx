"use client";

import Link from "next/link";
import { useSubmit } from "@/components/useSubmit";

export default function StudentRegisterPage() {
  const { submit, error, loading } = useSubmit("/api/auth/register-student");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    submit({
      fullName: String(f.get("fullName") ?? ""),
      login: String(f.get("login") ?? ""),
      password: String(f.get("password") ?? ""),
      classCode: String(f.get("classCode") ?? ""),
    });
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="card">
        <h1 className="text-2xl font-semibold">Оқушы ретінде тіркелу</h1>
        <p className="mt-1 text-sm text-slate-600">Email қажет емес. Сынып кодын мұғаліміңізден алыңыз.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="classCode">Сынып коды</label>
            <input
              id="classCode"
              name="classCode"
              className="input font-mono uppercase tracking-widest"
              maxLength={6}
              autoComplete="off"
              placeholder="ABC234"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="fullName">Аты-жөні</label>
            <input id="fullName" name="fullName" className="input" placeholder="Аружан Сәкенова" required />
          </div>
          <div>
            <label className="label" htmlFor="login">Логин</label>
            <input
              id="login"
              name="login"
              className="input"
              autoCapitalize="none"
              autoComplete="username"
              placeholder="aruzhan.s"
              required
            />
            <p className="hint">Кіші латын әріптері, сандар, нүкте, «_» немесе «-». Логиніңізді жазып алыңыз!</p>
          </div>
          <div>
            <label className="label" htmlFor="password">Құпиясөз</label>
            <input id="password" name="password" type="password" className="input" autoComplete="new-password" minLength={6} required />
            <p className="hint">Кемінде 6 таңба.</p>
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
