import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Send, Bot, RefreshCw, Sparkles, RotateCcw, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";

type Message = {
  id: number;
  role: "user" | "bot";
  content: string;
  time: string;
  error?: boolean;
};

const SUGGESTED_PROMPTS = [
  "What room suits a quiet night?",
  "Give me a low-effort conversation starter",
  "Help me write a one-line post",
  "Something warm to think about tonight?",
  "Who might need a reply today?",
];

const CHAT_URL = "/api/aether-chat";
const SUPABASE_CHAT_URL = import.meta.env.VITE_SUPABASE_URL
  ? `${import.meta.env.VITE_SUPABASE_URL.replace(/\/$/, "")}/functions/v1/aether-chat`
  : null;

function formatNow() {
  return new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });
}

export default function BotPage() {
  const { toast } = useToast();
  const { user, profile, session } = useAuth();
  const requiresAuth = isSupabaseConfigured && !user;
  const [unansweredPost, setUnansweredPost] = useState<{
    id: string;
    content: string;
    username: string;
  } | null>(null);
  const [isLoadingUnansweredPost, setIsLoadingUnansweredPost] = useState(isSupabaseConfigured);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "bot",
      content:
        "Hi, I'm Aether. I can help you find a room, shape a quick reply, or think something through. Pull up a chair — what's keeping you awake?",
      time: formatNow(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsLoadingUnansweredPost(false);
      return;
    }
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
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string, isRetry = false) => {
    const content = (text ?? input).trim();
    if (!content || isStreaming) return;
    if (isSupabaseConfigured && !session?.access_token) {
      toast({
        title: "Sign in required",
        description: "Please sign in to chat with Aether.",
        variant: "destructive",
      });
      return;
    }

    setLastFailedPrompt(null);

    const historyBase = messages
      .filter((m) => !m.error && m.content.trim().length > 0)
      .slice(-49)
      .map((m) => ({
        role: m.role === "bot" ? ("assistant" as const) : ("user" as const),
        content: m.content,
      }));

    if (!isRetry) {
      const userMsg: Message = {
        id: Date.now(),
        role: "user",
        content,
        time: formatNow(),
      };
      setMessages((m) => [...m.filter((msg) => !msg.error), userMsg]);
      setInput("");
      historyBase.push({ role: "user", content });
    } else {
      setMessages((m) => m.filter((msg) => !msg.error));
      const lastMsg = historyBase[historyBase.length - 1];
      if (!lastMsg || lastMsg.role !== "user" || lastMsg.content !== content) {
        historyBase.push({ role: "user", content });
      }
    }

    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let assistantSoFar = "";
    const botId = Date.now() + 1;
    const botTime = formatNow();

    try {
      const authHeaders: Record<string, string> = session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {};

      let resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders,
        },
        body: JSON.stringify({ messages: historyBase }),
        signal: controller.signal,
      });

      // Fallback to Supabase Edge Function if hosted statically without /api/aether-chat
      if ((resp.status === 404 || resp.status === 405) && isSupabaseConfigured && SUPABASE_CHAT_URL && session?.access_token) {
        resp = await fetch(SUPABASE_CHAT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ messages: historyBase }),
          signal: controller.signal,
        });
      }

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({ error: "Aether is temporarily unavailable." }));
        const errMessage = errData.error || "Try again in a moment.";
        toast({
          title: resp.status === 429 ? "Rate limit reached" : "Aether couldn't respond",
          description: errMessage,
          variant: "destructive",
        });
        setLastFailedPrompt(content);
        setMessages((m) => [
          ...m,
          { id: botId, role: "bot", content: errMessage, time: botTime, error: true },
        ]);
        setIsStreaming(false);
        return;
      }

      setMessages((m) => [...m, { id: botId, role: "bot", content: "", time: botTime }]);

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      const processLine = (rawLine: string) => {
        const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        if (!line || line.startsWith(":") || !line.startsWith("data: ")) return;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === "[DONE]") {
          streamDone = true;
          return;
        }
        try {
          const parsed = JSON.parse(jsonStr) as {
            text?: string;
            error?: string;
            choices?: Array<{ delta?: { content?: string } }>;
          };
          if (parsed.error) {
            setLastFailedPrompt(content);
            setMessages((m) =>
              m.map((msg) =>
                msg.id === botId ? { ...msg, content: parsed.error || "Stream error", error: true } : msg,
              ),
            );
            streamDone = true;
            return;
          }
          const chunk = parsed.text ?? parsed.choices?.[0]?.delta?.content;
          if (chunk) {
            assistantSoFar += chunk;
            setMessages((m) =>
              m.map((msg) => (msg.id === botId ? { ...msg, content: assistantSoFar } : msg)),
            );
          }
        } catch {
          // Ignore malformed partial SSE frame
        }
      };

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          const line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          processLine(line);
          if (streamDone) break;
        }
      }

      if (textBuffer.trim()) {
        for (const raw of textBuffer.split("\n")) {
          processLine(raw);
        }
      }

      if (!assistantSoFar) {
        setLastFailedPrompt(content);
        setMessages((m) =>
          m.map((msg) =>
            msg.id === botId && !msg.error
              ? { ...msg, content: "No response came back. Tap retry to try again.", error: true }
              : msg,
          ),
        );
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        const msg = "Could not reach Aether. Check your connection and try again.";
        toast({ title: "Connection lost", description: msg, variant: "destructive" });
        setLastFailedPrompt(content);
        setMessages((m) => [
          ...m.filter((item) => item.id !== botId),
          { id: botId, role: "bot", content: msg, time: botTime, error: true },
        ]);
      }
    } finally {
      setIsStreaming(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setLastFailedPrompt(null);
    setMessages([
      {
        id: Date.now(),
        role: "bot",
        content: "Chat cleared. We can start fresh whenever you're ready.",
        time: formatNow(),
      },
    ]);
  };

  const displayName = profile?.username ?? "You";

  return (
    <AppShell noPadding>
      <div className="flex flex-col flex-1 min-h-0 max-w-3xl mx-auto w-full">
        {/* Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center">
              <Bot className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-display text-base font-medium">Aether</h2>
              <p className="font-ui text-xs text-muted-foreground flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                Powered by Gemini — Always awake
              </p>
            </div>
          </div>
          <Button
            variant="gothic-ghost"
            size="icon-sm"
            onClick={clearChat}
            title="Clear chat"
            aria-label="Clear chat"
          >
            <RefreshCw className={`w-4 h-4 ${isStreaming ? "animate-spin opacity-50" : ""}`} />
          </Button>
        </div>

        {/* Suggested prompts */}
        <div className="px-4 py-2.5 border-b border-border/20 flex gap-2 overflow-x-auto scrollbar-gothic">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={isStreaming || requiresAuth}
              className="flex-shrink-0 px-3 py-1 rounded-full glass border border-border/40 hover:border-primary/40 font-ui text-xs text-muted-foreground hover:text-foreground transition-all duration-200 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Human conversation handoff banner */}
        {!isLoadingUnansweredPost && isSupabaseConfigured && (
          <div className="mx-4 mt-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-ui text-[11px] uppercase tracking-wider text-primary">
                {unansweredPost ? `Waiting for a reply from ${unansweredPost.username}` : "Human conversations"}
              </p>
              <p className="font-body text-sm text-foreground/90 truncate">
                {unansweredPost
                  ? unansweredPost.content
                  : "Join a live conversation on the community board."}
              </p>
            </div>
            <Button asChild variant="gothic-outline" size="sm" className="shrink-0 self-start sm:self-center">
              <Link
                to={
                  unansweredPost
                    ? `/community?post=${encodeURIComponent(unansweredPost.id)}`
                    : "/community"
                }
              >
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
              <div
                className={`max-w-[78%] flex flex-col gap-1 ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.error
                      ? "bg-destructive/10 border border-destructive/30 text-destructive rounded-tl-sm"
                      : msg.role === "user"
                        ? "bg-primary/20 border border-primary/20 rounded-tr-sm"
                        : "glass border border-border/30 rounded-tl-sm"
                  }`}
                >
                  {msg.error ? (
                    <div className="flex flex-col gap-2">
                      <span className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{msg.content}</span>
                      </span>
                      {lastFailedPrompt && (
                        <Button
                          variant="gothic-outline"
                          size="sm"
                          onClick={() => sendMessage(lastFailedPrompt, true)}
                          className="self-start h-7 text-xs"
                        >
                          <RotateCcw className="w-3 h-3 mr-1" />
                          Retry
                        </Button>
                      )}
                    </div>
                  ) : (
                    msg.content || (
                      <div className="flex gap-1 items-center h-4">
                        {[0, 1, 2].map((i) => (
                          <div
                            key={i}
                            className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }}
                          />
                        ))}
                      </div>
                    )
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
          {requiresAuth ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-1">
              <p className="font-body text-sm text-muted-foreground">
                Sign in to chat with Aether.
              </p>
              <Button asChild variant="gothic" size="sm">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                  placeholder="Ask Aether anything…"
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
                aria-label="Send message"
              >
                {isStreaming ? (
                  <div className="w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          )}
          <p className="font-ui text-xs text-muted-foreground/40 text-center mt-2 flex items-center justify-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            Powered by Google Gemini
          </p>
        </div>
      </div>
    </AppShell>
  );
}
