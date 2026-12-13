import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { parseAetherMessages } from "./input.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are Aether, the AI guide of Vesper — a quiet, thoughtful late-night social space for people who love books, philosophy, music, anime, gaming, tech, and unhurried conversation.
Keep responses conversational, warm, and under 180 words unless asked for detail.`;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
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
