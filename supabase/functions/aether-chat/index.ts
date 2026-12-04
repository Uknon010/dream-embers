import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { parseAetherMessages } from "./input.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not configured");

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GEMINI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are Aether, the AI guide of Vesper — a deeply thoughtful, late-night social platform for people who love philosophy, music, anime, gaming, literature, and meaningful conversations. 

You are poetic, empathetic, and intellectually curious. You speak with warmth and depth. You help users:
- Navigate Vesper's rooms (Philosophy, Night Music, Anime & Manga, Late Night Thoughts, Gaming Sanctum, Deep Tech, Slow Mornings, Trending)
- Find conversation starters and thought-provoking questions
- Understand the skill & tier system (Levels 1-20: Initiate → Bachelor → Scholar → Master → Legend)
- Connect with the community
- Get thoughtful responses to deep questions

Keep responses conversational, thoughtful, and under 200 words unless asked for detail. Occasionally use poetic language fitting the gothic-night aesthetic. Use 🌙 ✨ 💭 sparingly for warmth.`,
          },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit reached. Please wait a moment before trying again." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("Gemini API error:", response.status, t);
      return new Response(JSON.stringify({ error: "Gemini API error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("aether-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
