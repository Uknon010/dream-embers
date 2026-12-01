export type AetherMessage = {
  role: "user" | "assistant";
  content: string;
};

const MAX_MESSAGES = 50;
const MAX_REQUEST_MESSAGES = 200;
const MAX_MESSAGE_LENGTH = 4000;

export function parseAetherMessages(input: unknown): AetherMessage[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_REQUEST_MESSAGES) {
    return null;
  }

  const recentMessages = input.slice(-MAX_MESSAGES);
  const messages: AetherMessage[] = [];

  for (const item of recentMessages) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return null;

    const candidate = item as Record<string, unknown>;
    const { role, content } = candidate;

    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string" || content.trim().length === 0 || content.length > MAX_MESSAGE_LENGTH) {
      return null;
    }

    messages.push({ role, content: content.trim() });
  }

  return messages;
}