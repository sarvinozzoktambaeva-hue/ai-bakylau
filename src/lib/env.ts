// Айнымалыларды бір жерден оқу. Мән жоқ болса, түсінікті қазақша қате шығады.
// NEXT_PUBLIC_ айнымалылары браузерге де жетуі үшін оларды толық атауымен жазу керек.

function required(name: string, value: string | undefined): string {
  if (!value || value.trim() === "") {
    throw new Error(
      `${name} айнымалысы бапталмаған. Vercel → Settings → Environment Variables бөлімінде қосып, жобаны қайта жариялаңыз (Redeploy).`,
    );
  }
  return value.trim();
}

export function supabaseUrl(): string {
  return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function supabasePublishableKey(): string {
  return required(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
