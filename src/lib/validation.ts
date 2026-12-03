import { z } from "zod";

// Тіркелу және кіру формаларының тексерісі (сервер де, клиент те қолданады).

export const LOGIN_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;

export const loginField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    LOGIN_PATTERN,
    "Логин 3–30 таңбадан тұрады: кіші латын әріптері, сандар, нүкте, «_» немесе «-». Мысалы: aruzhan.s",
  );

export const fullNameField = z
  .string()
  .trim()
  .min(2, "Аты-жөніңізді толық жазыңыз")
  .max(120, "Аты-жөні тым ұзын");

export const teacherRegisterSchema = z.object({
  fullName: fullNameField,
  email: z.string().trim().toLowerCase().email("Email дұрыс емес"),
  password: z
    .string()
    .min(8, "Құпиясөз кемінде 8 таңба болуы керек")
    .max(72, "Құпиясөз тым ұзын"),
  inviteCode: z.string().trim().optional().default(""),
});

export const studentRegisterSchema = z.object({
  fullName: fullNameField,
  login: loginField,
  password: z
    .string()
    .min(6, "Құпиясөз кемінде 6 таңба болуы керек")
    .max(72, "Құпиясөз тым ұзын"),
  classCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, "Сынып коды 6 таңбадан тұрады (мұғалімнен сұраңыз)"),
});

export const loginSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("teacher"),
    identifier: z.string().trim().toLowerCase().email("Email дұрыс емес"),
    password: z.string().min(1, "Құпиясөзді енгізіңіз"),
  }),
  z.object({
    role: z.literal("student"),
    identifier: loginField,
    password: z.string().min(1, "Құпиясөзді енгізіңіз"),
  }),
]);

export const createClassSchema = z.object({
  name: z.string().trim().min(1, "Сынып атауын жазыңыз").max(60, "Атауы тым ұзын"),
});

/** Zod қатесінен бірінші түсінікті хабарды алу */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Деректер дұрыс емес";
}

/** Оқушы логинінен Supabase Auth үшін ішкі email жасау (оқушыға email қажет емес) */
export function studentEmailFromLogin(login: string): string {
  const domain = (process.env.STUDENT_EMAIL_DOMAIN || "oqushy.local").trim();
  return `${login.trim().toLowerCase()}@${domain}`;
}
