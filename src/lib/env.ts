export function requiredEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

export function optionalEnv(name: string, fallback = ""): string {
  return process.env[name] || fallback;
}

export const env = {
  supabaseUrl: () => requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: () => requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: () => optionalEnv("SUPABASE_SERVICE_ROLE_KEY"),
  appOrigin: () => optionalEnv("NEXT_PUBLIC_APP_ORIGIN", "http://localhost:3000"),
};
