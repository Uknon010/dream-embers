import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { parseAetherMessages } from "./input.ts";

const DEFAULT_ALLOWED_ORIGINS = ["https://vesperapp.cv", "https://www.vesperapp.cv", "http://localhost:3000", "http://localhost:5173"];

function buildCorsHeaders(req: Request): Record<string, string> {
  const configured = (Deno.env.get("ALLOWED_ORIGINS") || Deno.env.get("APP_URL") || "")
    .split(",")
    .map((o) => o.trim().replace(/\/$/, ""))
    .filter(Boolean);
  const allowed = new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]);
  const origin = req.headers.get("Origin")?.trim().replace(/\/$/, "") ?? "";
  const matchedOrigin = origin && allowed.has(origin) ? origin : configured[0] || DEFAULT_ALLOWED_ORIGINS[0];

  return {
    "Access-Control-Allow-Origin": matchedOrigin,
    Vary: "Origin",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };
}

const SYSTEM_PROMPT = `You are Aether, the AI guide of Vesper — a quiet, thoughtful late-night social space for people who love philosophy, music, anime, gaming, tech, and unhurried conversation.
Keep responses conversational, warm, and under 180 words unless asked for detail.`;

async function verifyCallerJwt(req: Request): Promise<{ userId: string } | { error: string; status: number }> {
  const authHeader = req.headers.get("Authorization")?.trim();
  const match = authHeader ? /^Bearer\s+(.+)$/i.exec(authHeader) : null;
  const token = match?.[1]?.trim();
  if (!token) {
    return { error: "Please sign in to chat with Aether.", status: 401 };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim().replace(/\/$/, "");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return { error: "Authentication verification is not configured.", status: 503 };
  }

  const resp = await fetch(`${supabaseUrl}/auth/v1/user`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: supabaseAnonKey,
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
}

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const auth = await verifyCallerJwt(req);
    if ("error" in auth) {
      return new Response(JSON.stringify({ error: auth.error }), {
        status: auth.status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload: unknown = await req.json().catch(() => null);
    const rawMessages =
      typeof payload === "object" && payload !== null && "messages" in payload
        ? payload.messages
        : undefined;
    const messages = parseAetherMessages(rawMessages);

    if (!messages) {
      return new Response(JSON.stringify({ error: "Invalid chat messages." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Ensure conversation begins with a user turn
    const normalized = [...messages];
    while (normalized.length > 0 && normalized[0].role === "assistant") {
      normalized.shift();
    }
    if (normalized.length === 0) {
      return new Response(JSON.stringify({ error: "At least one user message is required." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY is not configured." }), {
        status: 503,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GEMINI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gemini-4-hydrogen",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...normalized],
          stream: true,
        }),
      },
    );

    if (!response.ok) {
      const status = response.status;
      const errText = await response.text().catch(() => "");
      console.error("Gemini API error:", status, errText);
      const message =
        status === 429
          ? "Rate limit reached. Please wait a moment before trying again."
          : status === 401 || status === 403
            ? "Gemini API key was rejected. Check your GEMINI_API_KEY secret."
            : "Gemini API error";
      return new Response(JSON.stringify({ error: message }), {
        status: status === 429 ? 429 : 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("aether-chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
