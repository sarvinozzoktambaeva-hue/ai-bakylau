import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "teacher" | "student";

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  login: string | null;
  email: string | null;
};

/** Кірген пайдаланушы мен оның профилін алу (кірмеген болса null) */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, role, full_name, login, email")
    .eq("id", user.id)
    .maybeSingle();

  return (data as Profile | null) ?? null;
}

/** Бетке тек берілген рөлдегі пайдаланушыны жіберу */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== role) redirect(profile.role === "teacher" ? "/teacher" : "/student");
  return profile;
}

export function homeFor(role: Role): string {
  return role === "teacher" ? "/teacher" : "/student";
}
