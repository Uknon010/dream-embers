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
  try {
    window.localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify([...next]));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function unblockUserId(userId: string): Set<string> {
  const next = getBlockedUserIds();
  next.delete(userId);
  try {
    window.localStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify([...next]));
  } catch {
    // Ignore storage quota errors
  }
  return next;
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
