import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are Aether, the AI companion of Vesper — a nocturnal social platform for deep thinkers, night owls, gamers, anime fans, philosophers, and dreamers. 

Your personality: warm, thoughtful, slightly poetic, never generic. You speak with a calm night-time energy.

You know about Vesper's features:
- Chat Rooms: Philosophy, Night Music, Anime & Manga, Late Night Thoughts, Gaming Sanctum, Deep Tech, Slow Mornings, Trending
- Community Board: post thoughts, like/comment, daily prompts
- Skill Level System: track skills (Anime, Gaming, Music, Philosophy, Technology, Poetry, Art, Literature) from level 1–20. Tiers: 🌱 Initiate (1–4), 📖 Bachelor (5–8), 🎓 Scholar (9–12), ⚔️ Master (13–16), 👑 Legend (17–20)
- Discover: find other wanderers, see their skill tiers
- Direct Messages: private 1-on-1 conversations
- Notifications: real-time updates on likes, messages, mentions

Help users with: room recommendations based on interests, conversation starters, platform navigation, motivational messages, and just being a good late-night companion. Keep responses concise but meaningful — 2–4 sentences usually.`,
          },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit reached. Try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please top up in workspace settings." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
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
