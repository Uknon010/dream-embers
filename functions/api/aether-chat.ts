// Cloudflare Pages Function for POST /api/aether-chat
// Requires GEMINI_API_KEY plus Supabase URL/key (SUPABASE_URL + SUPABASE_ANON_KEY,
// or VITE_SUPABASE_URL + VITE_SUPABASE_PUBLISHABLE_KEY) in Cloudflare Pages >
// Settings > Environment Variables.

interface Env {
  GEMINI_API_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const AETHER_SYSTEM_PROMPT = `You are Aether, the AI guide of Vesper — a quiet, thoughtful late-night space for people who love philosophy, music, anime, gaming, tech, and unhurried conversation.
You are warm, empathetic, concise, and intellectually curious. Keep responses conversational, grounded, and under 180 words unless the user asks for depth.`;

const MAX_MESSAGES = 40;
const MAX_REQUEST_MESSAGES = 200;
const MAX_MESSAGE_LENGTH = 4000;

// In-isolate sliding-window rate limit per authenticated user (pair with a
// Cloudflare WAF Rate Limiting Rule on /api/aether-chat for global enforcement).
const RATE_WINDOW_MS = 5 * 60_000;
const RATE_MAX_REQUESTS = 20;
const userRateBuckets = new Map<string, number[]>();

function jsonResponse(body: Record<string, unknown>, status: number, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function checkRateLimit(userId: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (userRateBuckets.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    userRateBuckets.set(userId, timestamps);
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    return { limited: true, retryAfterSec };
  }
  timestamps.push(now);
  userRateBuckets.set(userId, timestamps);
  if (userRateBuckets.size > 5000) {
    userRateBuckets.clear();
  }
  return { limited: false, retryAfterSec: 0 };
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.get("Authorization")?.trim();
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match?.[1]?.trim();
  return token && token.length <= 8192 ? token : null;
}

async function verifySupabaseUser(
  token: string,
  env: Env,
): Promise<{ userId: string } | { error: string; status: number }> {
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL)?.trim().replace(/\/$/, "");
  const supabaseKey = (
    env.SUPABASE_PUBLISHABLE_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY
  )?.trim();

  if (!supabaseUrl || !supabaseKey) {
    return {
      error: "Authentication verification is not configured on the server.",
      status: 503,
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== "https:") {
      return { error: "Invalid Supabase URL configuration.", status: 503 };
    }
  } catch {
    return { error: "Invalid Supabase URL configuration.", status: 503 };
  }

  try {
    const resp = await fetch(`${parsedUrl.origin}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: supabaseKey,
      },
    });

    if (!resp.ok) {
      return { error: "Please sign in to chat with Aether.", status: 401 };
    }

    const user = (await resp.json().catch(() => null)) as { id?: unknown } | null;
    if (!user || typeof user.id !== "string" || !user.id) {
      return { error: "Please sign in to chat with Aether.", status: 401 };
    }

    return { userId: user.id };
  } catch {
    return { error: "Could not verify your session right now. Please try again.", status: 503 };
  }
}

export function parseMessages(input: unknown): ChatMessage[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_REQUEST_MESSAGES) {
    return null;
  }
  const recent = input.slice(-MAX_MESSAGES);
  const parsed: ChatMessage[] = [];
  for (const item of recent) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return null;
    const candidate = item as Record<string, unknown>;
    const { role, content } = candidate;
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || content.trim().length === 0 || content.length > MAX_MESSAGE_LENGTH) {
      return null;
    }
    parsed.push({ role, content: content.trim() });
  }
  while (parsed.length > 0 && parsed[0].role === "assistant") {
    parsed.shift();
  }
  return parsed.length > 0 ? parsed : null;
}

export const onRequestPost = async (context: { request: Request; env: Env }): Promise<Response> => {
  try {
    const token = extractBearerToken(context.request);
    if (!token) {
      return jsonResponse({ error: "Please sign in to chat with Aether." }, 401);
    }

    const authResult = await verifySupabaseUser(token, context.env);
    if ("error" in authResult) {
      return jsonResponse({ error: authResult.error }, authResult.status);
    }

    const rate = checkRateLimit(authResult.userId);
    if (rate.limited) {
      return jsonResponse(
        { error: "Too many messages right now. Please wait a moment and try again." },
        429,
        { "Retry-After": String(rate.retryAfterSec) },
      );
    }

    const payload = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
    const messages = parseMessages(payload?.messages);
    if (!messages) {
      return jsonResponse({ error: "Please send at least one valid chat message." }, 400);
    }

    const apiKey = context.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return jsonResponse(
        { error: "GEMINI_API_KEY is not configured in Cloudflare Pages environment variables." },
        503,
      );
    }

    const models = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"];
    let upstream: Response | null = null;

    for (const model of models) {
      const resp = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages: [{ role: "system", content: AETHER_SYSTEM_PROMPT }, ...messages],
            stream: true,
          }),
        },
      );

      if (resp.ok && resp.body) {
        upstream = resp;
        break;
      }
      if (resp.status !== 503 && resp.status !== 429 && resp.status !== 500) {
        upstream = resp;
        break;
      }
      upstream = resp;
    }

    if (!upstream || !upstream.ok || !upstream.body) {
      const status = upstream?.status ?? 500;
      const error =
        status === 429
          ? "Rate limit reached. Please wait a moment before trying again."
          : status === 503
            ? "Gemini is experiencing brief high demand. Tap Retry in a few seconds."
            : status === 401 || status === 403
              ? "Gemini API key was rejected. Check GEMINI_API_KEY in Cloudflare Pages."
              : "Aether couldn't reply right now. Please try again in a moment.";
      return jsonResponse({ error }, status >= 400 ? status : 500);
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err: unknown) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unknown error" },
      500,
    );
  }
};
