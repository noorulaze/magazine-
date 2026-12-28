export function getSupabaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();
}

export function getSupabasePublishableKey(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ""
  ).trim();
}

export function getSupabaseServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("Supabase service credentials must never be accessed in browser code.");
  }
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
}

export function getSupabaseStorageBucket(): string {
  return (process.env.SUPABASE_STORAGE_BUCKET || "al-irshad-media").trim();
}

export function isSupabaseUrlAndAnonConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

export function isSupabaseStorageConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

export function isSupabasePostgresUrl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  return lower.includes(".supabase.co") || lower.includes(".pooler.supabase.com");
}

declare global {
  var __alIrshadEnvValidated: boolean | undefined;
}

export interface EnvValidationReport {
  valid: boolean;
  missingCritical: string[];
  missingOptional: string[];
}

export function validateServerEnvironment(): EnvValidationReport {
  if (typeof window !== "undefined") {
    return { valid: true, missingCritical: [], missingOptional: [] };
  }

  const isVercel = process.env.VERCEL === "1";
  const hasPg = Boolean(
    process.env.DATABASE_URL_POOLED ||
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.POSTGRES_PRISMA_URL
  );
  const missingCritical: string[] = [];
  const missingOptional: string[] = [];

  if (isVercel && !hasPg) {
    missingCritical.push("DATABASE_URL");
  }
  if (isVercel && !(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16)) {
    missingCritical.push("SESSION_SECRET");
  }
  if (
    isVercel &&
    !(process.env.ADMIN_PASSWORD_HASH || process.env.ADMIN_PASSWORD)
  ) {
    missingCritical.push("ADMIN_PASSWORD_HASH");
  }

  if (!getSupabaseUrl()) missingOptional.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!getSupabasePublishableKey()) {
    missingOptional.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (!getSupabaseServiceRoleKey()) {
    missingOptional.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)) {
    missingOptional.push("RESEND_API_KEY/EMAIL_FROM");
  }

  if (!global.__alIrshadEnvValidated) {
    global.__alIrshadEnvValidated = true;
    if (missingCritical.length > 0 && isVercel) {
      console.error(
        `[MALABAR ENV] Missing critical production server environment variables: ${missingCritical.join(", ")}`
      );
    }
  }

  return {
    valid: missingCritical.length === 0,
    missingCritical,
    missingOptional,
  };
}
