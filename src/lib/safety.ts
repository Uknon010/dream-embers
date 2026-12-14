import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";

const BLOCKED_USERS_KEY = "vesper_blocked_users_v1";
const REPORTS_KEY = "vesper_safety_reports_v1";

export interface SafetyReport {
  id: string;
  targetType: "message" | "post" | "user" | "dm";
  targetId: string;
  targetUsername?: string;
  reason: string;
  createdAt: string;
}

function writeBlockedCache(ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota errors
  }
}

export function getBlockedUserIds(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(BLOCKED_USERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === "string")) : new Set();
  } catch {
    return new Set();
  }
}

export function blockUserId(userId: string): Set<string> {
  const next = getBlockedUserIds();
  next.add(userId);
  writeBlockedCache(next);
  return next;
}

export function unblockUserId(userId: string): Set<string> {
  const next = getBlockedUserIds();
  next.delete(userId);
  writeBlockedCache(next);
  return next;
}

/**
 * Loads the authenticated user's persisted block list from Supabase and syncs
 * the local cache so blocks carry across devices and sessions.
 */
export async function syncBlockedUserIds(currentUserId: string | null | undefined): Promise<Set<string>> {
  const local = getBlockedUserIds();
  if (!currentUserId || !isSupabaseConfigured) return local;

  try {
    const { data, error } = await supabase
      .from("user_blocks")
      .select("blocked_id")
      .eq("blocker_id", currentUserId);

    if (error || !data) return local;

    const synced = new Set<string>(data.map((row) => row.blocked_id));
    writeBlockedCache(synced);
    return synced;
  } catch {
    return local;
  }
}

/**
 * Blocks a user locally for immediate UI hiding and persists the block to
 * public.user_blocks when authenticated with Supabase.
 */
export async function blockUserAccount(
  blockedUserId: string,
  currentUserId?: string | null,
): Promise<{ blockedIds: Set<string>; persisted: boolean; error?: string }> {
  const next = blockUserId(blockedUserId);
  if (!currentUserId || !isSupabaseConfigured || blockedUserId === currentUserId) {
    return { blockedIds: next, persisted: false };
  }

  try {
    const { error } = await supabase
      .from("user_blocks")
      .upsert(
        { blocker_id: currentUserId, blocked_id: blockedUserId },
        { onConflict: "blocker_id,blocked_id" },
      );

    if (error) {
      return { blockedIds: next, persisted: false, error: error.message };
    }
    return { blockedIds: next, persisted: true };
  } catch (err: unknown) {
    return {
      blockedIds: next,
      persisted: false,
      error: err instanceof Error ? err.message : "Could not save block to server",
    };
  }
}

/**
 * Unblocks a user locally and deletes the persisted record from public.user_blocks.
 */
export async function unblockUserAccount(
  blockedUserId: string,
  currentUserId?: string | null,
): Promise<{ blockedIds: Set<string>; persisted: boolean; error?: string }> {
  const next = unblockUserId(blockedUserId);
  if (!currentUserId || !isSupabaseConfigured) {
    return { blockedIds: next, persisted: false };
  }

  try {
    const { error } = await supabase
      .from("user_blocks")
      .delete()
      .eq("blocker_id", currentUserId)
      .eq("blocked_id", blockedUserId);

    if (error) {
      return { blockedIds: next, persisted: false, error: error.message };
    }
    return { blockedIds: next, persisted: true };
  } catch (err: unknown) {
    return {
      blockedIds: next,
      persisted: false,
      error: err instanceof Error ? err.message : "Could not remove block from server",
    };
  }
}

export function submitSafetyReport(report: Omit<SafetyReport, "id" | "createdAt">): SafetyReport {
  const entry: SafetyReport = {
    ...report,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  try {
    const raw = window.localStorage.getItem(REPORTS_KEY);
    const existing: SafetyReport[] = raw ? JSON.parse(raw) : [];
    const next = Array.isArray(existing) ? [entry, ...existing].slice(0, 100) : [entry];
    window.localStorage.setItem(REPORTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

/**
 * Persists an abuse/safety report to public.safety_reports in Supabase so
 * moderation actually receives it, with a local fallback when unconfigured.
 */
export async function submitSafetyReportRemote(
  report: Omit<SafetyReport, "id" | "createdAt">,
  reporterUserId?: string | null,
): Promise<{ entry: SafetyReport; persisted: boolean; error?: string }> {
  const entry = submitSafetyReport(report);
  if (!reporterUserId || !isSupabaseConfigured) {
    return { entry, persisted: false };
  }

  try {
    const { error } = await supabase.from("safety_reports").insert({
      reporter_id: reporterUserId,
      target_type: report.targetType,
      target_id: report.targetId.slice(0, 128),
      target_username: report.targetUsername ? report.targetUsername.slice(0, 64) : null,
      reason: report.reason.trim().slice(0, 500),
      status: "open",
    });

    if (error) {
      return { entry, persisted: false, error: error.message };
    }
    return { entry, persisted: true };
  } catch (err: unknown) {
    return {
      entry,
      persisted: false,
      error: err instanceof Error ? err.message : "Could not submit report",
    };
  }
}

/**
 * Validates that an avatar or external URL uses only safe http/https protocols
 * (blocks javascript:, data:, vbscript:, etc.).
 */
export function sanitizeSafeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
