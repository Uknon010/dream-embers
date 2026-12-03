import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Send, Bot, RefreshCw, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type Message = {
  id: number;
  role: "user" | "bot";
  content: string;
  time: string;
};

const SUGGESTED_PROMPTS = [
  "What room suits a quiet night?",
  "Give me a low-effort conversation starter",
  "Help me write a one-line post",
  "Something warm to think about tonight?",
  "Who might need a reply today?",
];

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/aether-chat`;

export default function BotPage() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [unansweredPost, setUnansweredPost] = useState<{ id: string; content: string; username: string } | null>(null);
  const [isLoadingUnansweredPost, setIsLoadingUnansweredPost] = useState(true);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "bot",
      content: "Hi, I'm Aether. I can help you find a room, shape a quick reply, or think something through. If you'd rather talk to a person, there's a conversation below that could use you.",
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    const loadUnansweredPost = async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, content, username")
        .eq("comment_count", 0)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active) return;
      if (!error) setUnansweredPost(data);
      setIsLoadingUnansweredPost(false);
    };

    void loadUnansweredPost();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isStreaming) return;

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      content,
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setIsStreaming(true);

    // Build conversation history for AI
    const history = messages.slice(-49).map((m) => ({ role: m.role === "bot" ? "assistant" : "user", content: m.content }));
    history.push({ role: "user", content });

    const controller = new AbortController();
    abortRef.current = controller;

    let assistantSoFar = "";
    const botId = Date.now() + 1;
    const botTime = new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: history }),
        signal: controller.signal,
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({ error: "AI unavailable" }));
        if (resp.status === 429) {
          toast({ title: "Rate limit reached", description: "Please wait a moment before trying again.", variant: "destructive" });
        } else if (resp.status === 402) {
          toast({ title: "AI credits exhausted", description: "Please add credits to continue using Aether.", variant: "destructive" });
        } else {
          toast({ title: "Aether is resting", description: errData.error || "Try again in a moment.", variant: "destructive" });
        }
        setIsStreaming(false);
        return;
      }

      // Create placeholder bot message
      setMessages((m) => [...m, { id: botId, role: "bot", content: "", time: botTime }]);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const chunk = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (chunk) {
              assistantSoFar += chunk;
              setMessages((m) =>
                m.map((msg) => msg.id === botId ? { ...msg, content: assistantSoFar } : msg)
              );
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (const raw of textBuffer.split("\n")) {
          if (!raw || !raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const chunk = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (chunk) {
              assistantSoFar += chunk;
              setMessages((m) =>
                m.map((msg) => msg.id === botId ? { ...msg, content: assistantSoFar } : msg)
              );
            }
          } catch { /* ignore */ }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        toast({ title: "Connection lost", description: "Could not reach Aether. Try again.", variant: "destructive" });
        setMessages((m) => m.filter((msg) => msg.id !== botId || msg.content));
      }
    } finally {
      setIsStreaming(false);
      // Re-focus input after response
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([{
      id: 0,
      role: "bot",
      content: "Chat cleared. We can start fresh, or find a conversation waiting below.",
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    }]);
  };

  const displayName = profile?.username ?? "You";

  return (
    <AppShell noPadding>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-sm font-medium">Aether AI</h2>
            <p className="font-ui text-xs text-muted-foreground flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
              Powered by Gemini — Always awake
            </p>
          </div>
          <Button
            variant="gothic-ghost"
            size="icon-sm"
            onClick={clearChat}
            title="Clear chat"
            disabled={isStreaming}
          >
            <RefreshCw className={`w-4 h-4 ${isStreaming ? "animate-spin opacity-50" : ""}`} />
          </Button>
        </div>

        {/* Suggested prompts */}
        <div className="px-4 py-2.5 border-b border-border/20 flex gap-2 overflow-x-auto scrollbar-gothic">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              disabled={isStreaming}
              className="flex-shrink-0 font-ui text-xs px-3 py-1.5 rounded-full glass text-muted-foreground hover:text-primary hover:border-primary/40 border border-border/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {p}
            </button>
          ))}
        </div>

        {/* A bridge from Aether to a real conversation */}
        {!isLoadingUnansweredPost && (
          <div className="flex items-center gap-3 border-b border-border/30 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-ui text-xs font-medium text-primary">Find someone to reply to</p>
              {unansweredPost ? (
                <p className="mt-1 break-words font-body text-sm leading-5 text-muted-foreground">
                  <span className="text-foreground">{unansweredPost.username}:</span>{" "}
                  {unansweredPost.content.length > 160
                    ? `${unansweredPost.content.slice(0, 157).trimEnd()}…`
                    : unansweredPost.content}
                </p>
              ) : (
                <p className="mt-1 font-body text-sm leading-5 text-muted-foreground">
                  No unanswered posts right now — the board is still worth a look.
                </p>
              )}
            </div>
            <Button asChild variant="gothic-outline" size="sm" className="shrink-0">
              <Link to={unansweredPost ? `/community?post=${encodeURIComponent(unansweredPost.id)}` : "/community"}>
                {unansweredPost ? "Reply" : "Visit board"}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 animate-fade-in ${msg.role === "user" ? "flex-row-reverse" : ""}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  msg.role === "bot"
                    ? "bg-primary/15 border border-primary/25"
                    : "bg-secondary/50 border border-border/30"
                }`}
              >
                {msg.role === "bot" ? (
                  <Bot className="w-4 h-4 text-primary" />
                ) : (
                  <span className="font-display text-xs text-muted-foreground">
                    {displayName[0].toUpperCase()}
                  </span>
                )}
              </div>
              <div className={`max-w-[78%] flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === "user"
                      ? "bg-primary/20 border border-primary/20 rounded-tr-sm"
                      : "glass border border-border/30 rounded-tl-sm"
                  }`}
                >
                  {msg.content || (
                    <div className="flex gap-1 items-center h-4">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce"
                          style={{ animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <span className="font-ui text-xs text-muted-foreground/50 px-1">{msg.time}</span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div
          className="glass border-t border-border/30 px-4 py-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="Ask Aether anything..."
                disabled={isStreaming}
                className="bg-muted/50 border-border/50 focus:border-primary/50 font-body"
              />
            </div>
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isStreaming}
              className="h-9 w-9 flex-shrink-0"
              title="Send message"
            >
              {isStreaming ? (
                <div className="w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="font-ui text-xs text-muted-foreground/40 text-center mt-2 flex items-center justify-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            Powered by Google Gemini
          </p>
        </div>
      </div>
    </AppShell>
  );
}
