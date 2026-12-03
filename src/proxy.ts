import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// Next.js 16-да бұрынғы middleware.ts файлы proxy.ts деп аталады.
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Статикалық файлдар мен API маршруттарынан басқа барлық беттер
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
