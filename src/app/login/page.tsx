"use client";

import Link from "next/link";
import { useState } from "react";
import { useSubmit } from "@/components/useSubmit";

type Role = "teacher" | "student";

export default function LoginPage() {
  const [role, setRole] = useState<Role>("student");
  const { submit, error, loading } = useSubmit("/api/auth/login");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    submit({
      role,
      identifier: String(f.get("identifier") ?? ""),
      password: String(f.get("password") ?? ""),
    });
  }

  const tab = (r: Role, label: string) => (
    <button
      type="button"
      onClick={() => setRole(r)}
      className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
        role === r ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="mx-auto max-w-md">
      <div className="card">
        <h1 className="text-2xl font-semibold">Кіру</h1>

        <div className="mt-5 flex gap-1 rounded-lg bg-slate-100 p-1">
          {tab("student", "Оқушы")}
          {tab("teacher", "Мұғалім")}
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4" key={role}>
          <div>
            <label className="label" htmlFor="identifier">
              {role === "student" ? "Логин" : "Email"}
            </label>
            <input
              id="identifier"
              name="identifier"
              className="input"
              type={role === "student" ? "text" : "email"}
              autoComplete="username"
              autoCapitalize="none"
              placeholder={role === "student" ? "мысалы: aruzhan.s" : "teacher@mektep.kz"}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Құпиясөз
            </label>
            <input id="password" name="password" className="input" type="password" autoComplete="current-password" required />
          </div>

          {error && <p className="alert-error">{error}</p>}

          <button type="submit" className="btn btn-primary w-full" disabled={loading}>
            {loading ? "Тексерілуде…" : "Кіру"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600">
          Тіркелгіңіз жоқ па?{" "}
          <Link
            href={role === "student" ? "/register/student" : "/register/teacher"}
            className="font-medium text-brand-700 hover:underline"
          >
            {role === "student" ? "Оқушы ретінде тіркелу" : "Мұғалім ретінде тіркелу"}
          </Link>
        </p>
        {role === "student" && (
          <p className="hint text-center">Құпиясөзді ұмытсаңыз, мұғаліміңізге айтыңыз.</p>
        )}
      </div>
    </div>
  );
}
