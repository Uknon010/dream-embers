import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || "";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

function safeStorage(): Storage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    window.localStorage.getItem("__vesper_probe__");
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export const supabase = createClient<Database>(
  SUPABASE_URL || "https://placeholder.supabase.co",
  SUPABASE_PUBLISHABLE_KEY || "public-placeholder-key",
  {
    auth: {
      storage: safeStorage(),
      persistSession: true,
      autoRefreshToken: isSupabaseConfigured,
    },
  },
);
