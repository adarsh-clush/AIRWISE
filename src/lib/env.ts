import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().or(z.literal("")),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().or(z.literal("")),
  GEMINI_API_KEY: z.string().optional().or(z.literal("")),
  GEMINI_MODEL: z.string().default("gemini-2.5-flash"),
  OPENAQ_API_KEY: z.string().optional().or(z.literal("")),
  NEXT_PUBLIC_APP_URL: z.string().url().optional().or(z.literal("")),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    GEMINI_API_KEY: process.env.GEMINI_API_KEY ?? "",
    GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    OPENAQ_API_KEY: process.env.OPENAQ_API_KEY ?? "",
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "",
  });

  if (!parsed.success) {
    console.warn("[AIRWISE env] Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    cachedEnv = {
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      GEMINI_API_KEY: "",
      GEMINI_MODEL: "gemini-2.5-flash",
      OPENAQ_API_KEY: "",
      NEXT_PUBLIC_APP_URL: "",
    };
    return cachedEnv;
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export interface CredentialStatus {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  geminiConfigured: boolean;
  openaqConfigured: boolean;
  openMeteoAvailable: boolean;
}

export function getCredentialStatus(): CredentialStatus {
  const env = getServerEnv();
  return {
    supabaseConfigured: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    supabaseAdminConfigured: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
    geminiConfigured: Boolean(env.GEMINI_API_KEY),
    openaqConfigured: Boolean(env.OPENAQ_API_KEY),
    openMeteoAvailable: true,
  };
}
