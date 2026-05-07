import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const SUPABASE_REQUEST_TIMEOUT_MS = 8000;

function isPlaceholderValue(value?: string) {
  if (!value) return true;
  const normalized = value.trim().toLowerCase();
  return (
    normalized.includes("your-project-ref") ||
    normalized.includes("your-service-role-key") ||
    normalized.includes("your-anon-key") ||
    normalized.includes("your-publishable-key") ||
    normalized.includes("example.com")
  );
}

function resolveSupabaseKey(): string {
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceRole && !isPlaceholderValue(serviceRole)) {
    return serviceRole;
  }

  const candidates = [
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  ];

  for (const raw of candidates) {
    const key = raw?.trim();
    if (key && !isPlaceholderValue(key)) {
      return key;
    }
  }

  throw new Error(
    "Missing Supabase API key. Set SUPABASE_SERVICE_ROLE_KEY (recommended for server writes) or SUPABASE_ANON_KEY / SUPABASE_PUBLISHABLE_KEY in .env.local."
  );
}

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SUPABASE_REQUEST_TIMEOUT_MS);

  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timeout);
  });
}

export function getSupabaseServerClient() {
  if (!supabaseUrl) {
    throw new Error("Missing Supabase environment variable SUPABASE_URL.");
  }
  if (isPlaceholderValue(supabaseUrl)) {
    throw new Error(
      "Supabase SUPABASE_URL is a placeholder. Update it in .env.local with your project URL."
    );
  }

  const supabaseKey = resolveSupabaseKey();

  return createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
    global: { fetch: fetchWithTimeout },
  });
}
