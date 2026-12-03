"use client";

import { useState } from "react";

// Форманы серверге JSON ретінде жіберіп, жауаптағы бетке өтетін көмекші hook.
export function useSubmit(url: string) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(data: Record<string, unknown>) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; redirect?: string };
      if (!res.ok) {
        setError(json.error ?? "Белгісіз қате. Қайталап көріңіз.");
        return;
      }
      // Толық жүктеу: жаңа сессия cookie-і бүкіл сайтқа бірден қолданылады
      window.location.assign(json.redirect ?? "/");
    } catch {
      setError("Сервермен байланыс жоқ. Интернетті тексеріңіз.");
    } finally {
      setLoading(false);
    }
  }

  return { submit, error, loading };
}
