"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createClassSchema, firstError } from "@/lib/validation";

export type ActionState = { error?: string; success?: string };

// Жаңа сынып ашу. Код дерекқорда автоматты жасалады (generate_class_code).
export async function createClassAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const profile = await requireRole("teacher");
  const parsed = createClassSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await createClient();

  // Белсенді КТЖ нұсқасын сыныпқа байлау (соңғы жүктелгені)
  const { data: version } = await supabase
    .from("curriculum_versions")
    .select("id")
    .eq("grade", 7)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("classes")
    .insert({ teacher_id: profile.id, name: parsed.data.name, curriculum_version_id: version?.id ?? null })
    .select("code")
    .single();

  if (error) {
    console.error("createClass:", error.message);
    return { error: "Сынып жасалмады. Қайталап көріңіз." };
  }

  revalidatePath("/teacher/classes");
  revalidatePath("/teacher");
  return { success: `«${parsed.data.name}» сыныбы ашылды. Коды: ${data.code}` };
}
