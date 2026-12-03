"use client";

import { useActionState } from "react";
import { createClassAction, type ActionState } from "./actions";

export default function CreateClassForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(createClassAction, {});

  return (
    <form action={action} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input name="name" className="input" placeholder="Мысалы: 7 «А»" maxLength={60} required />
        <button type="submit" className="btn btn-primary shrink-0" disabled={pending}>
          {pending ? "Ашылуда…" : "Сынып ашу"}
        </button>
      </div>
      {state.error && <p className="alert-error">{state.error}</p>}
      {state.success && <p className="alert-success">{state.success}</p>}
    </form>
  );
}
