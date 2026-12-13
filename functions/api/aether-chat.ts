// Cloudflare Pages Function for POST /api/aether-chat
// Works natively on Cloudflare Pages when GEMINI_API_KEY is set in
// Cloudflare Pages > Settings > Environment Variables.

interface Env {
  GEMINI_API_KEY?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const AETHER_SYSTEM_PROMPT = `You are Aether, the AI guide of Vesper — a quiet, thoughtful late-night space for people who love books, philosophy, music, anime, gaming, tech, and unhurried conversation.
You are warm, empathetic, concise, and intellectually curious. Keep responses conversational, grounded, and under 180 words unless the user asks for depth.`;

const MAX_MESSAGES = 40;
const MAX_REQUEST_MESSAGES = 200;
const MAX_MESSAGE_LENGTH = 4000;

function parseMessages(input: unknown): ChatMessage[] | null {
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
    const payload = (await context.request.json().catch(() => null)) as Record<string, unknown> | null;
    const messages = parseMessages(payload?.messages);
    if (!messages) {
      return new Response(JSON.stringify({ error: "Please send at least one valid chat message." }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const apiKey = context.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY is not configured in Cloudflare Pages environment variables." }),
        { status: 503, headers: { "Content-Type": "application/json" } },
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
      return new Response(JSON.stringify({ error }), {
        status: status >= 400 ? status : 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (err: unknown) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
