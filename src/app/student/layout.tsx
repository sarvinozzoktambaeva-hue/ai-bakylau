import { requireRole } from "@/lib/auth";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  await requireRole("student");
  return <div className="mx-auto max-w-3xl">{children}</div>;
}
