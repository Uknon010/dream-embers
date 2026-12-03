import { useState, useRef, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Users, ArrowLeft, Hash, MoreVertical, Smile } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const ROOM_DATA: Record<string, { name: string; description: string; color: string }> = {
  "philosophy": { name: "Philosophy", description: "Deep thoughts, big ideas", color: "#91867a" },
  "night-music": { name: "Night Music", description: "Late night listening sessions", color: "#a49478" },
  "anime": { name: "Anime & Manga", description: "All things anime", color: "#b37a6d" },
  "late-night": { name: "Late Night Thoughts", description: "3am conversations", color: "#89959b" },
  "gaming": { name: "Gaming Sanctum", description: "All platforms welcome", color: "#81947f" },
  "tech": { name: "Deep Tech", description: "Technology & the future", color: "#7f9096" },
  "coffee": { name: "Slow Mornings", description: "Coffee & calm", color: "#b08a76" },
  "trending": { name: "Trending Topics", description: "Current events and general discussion", color: "#d4845a" },
  "after-hours": { name: "After Hours", description: "Unwinding after school or work", color: "#9b8868" },
};

const PROMPTS = [
  "What's a belief you hold that most people around you don't?",
  "If you could ask one question to humanity, what would it be?",
  "What idea has most changed how you see the world?",
];

const ROOM_PROMPTS: Record<string, string[]> = {
  "philosophy": [
    "Name one thought you can't shake tonight.",
    "What's a question you don't have an answer to yet?",
    "Share a take you're only about 60% sure of.",
  ],
  "night-music": [
    "What song is on repeat for you right now?",
    "Drop the last song you played — no context needed.",
    "What's a song that fits this exact hour?",
  ],
  "anime": [
    "What are you watching right now, even casually?",
    "Any show or manga that suits a low-energy night?",
    "Name a scene that stayed with you.",
  ],
  "late-night": [
    "What's keeping you up tonight, big or small?",
    "Say the thought you'd normally keep to yourself.",
    "What would you tell 2am you right now?",
  ],
  "gaming": [
    "What are you playing right now, even a little?",
    "Any cozy or low-effort games worth recommending?",
    "Did anything funny happen in your last session?",
  ],
  "tech": [
    "What tool or shortcut made your day easier?",
    "Working on anything small tonight?",
    "What's a tech take you'd defend gently?",
  ],
  "coffee": [
    "How did this morning actually go?",
    "Coffee, tea, or something else today?",
    "Share one small ritual that helps you start.",
  ],
  "trending": [
    "What's something worth talking about today?",
    "Any small moment online you can't stop thinking about?",
    "How are you feeling about today's internet?",
  ],
  "after-hours": [
    "How was your day, in one line?",
    "What's helping you unwind right now?",
    "School or work is done — what's next for you tonight?",
  ],
};

type Message = {
  id: string;
  user_id: string;
  username: string;
  content: string;
  created_at: string;
};

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = userId.charCodeAt(0) % colors.length;
  return colors[idx];
};

export default function ChatRoom() {
  const { roomId = "philosophy" } = useParams();
  const room = ROOM_DATA[roomId] ?? ROOM_DATA["philosophy"];
  const prompts = ROOM_PROMPTS[roomId] ?? PROMPTS;
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [showEmojiHint, setShowEmojiHint] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const EMOJI_SHORTCUTS = ["😊", "❤️", "🔥", "✨", "🌙", "👻", "💭", "🎵"];

  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .eq("room_slug", roomId)
        .order("created_at", { ascending: true })
        .limit(50);
      if (data) setMessages(data);
    };
    loadMessages();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `room_slug=eq.${roomId}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || !user) return;
    const username = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    await supabase.from("messages").insert({
      room_slug: roomId,
      user_id: user.id,
      username,
      content,
    });
    if (!text) setInput("");
  };

  return (
    <AppShell noPadding>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Room Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
          <Link to="/rooms">
            <Button variant="gothic-ghost" size="icon-sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${room.color}20`, border: `1px solid ${room.color}30` }}
          >
            <Hash className="w-4 h-4" style={{ color: room.color }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-display text-sm font-medium">{room.name}</h2>
            <p className="font-ui text-xs text-muted-foreground">{room.description}</p>
          </div>
          <Button variant="gothic-ghost" size="icon-sm" title="Members">
            <Users className="w-4 h-4" />
          </Button>
          <Button variant="gothic-ghost" size="icon-sm" title="More options">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>

        {/* Daily Prompt Banner */}
        <div className="px-4 py-3 bg-primary/5 border-b border-primary/10">
          <p className="font-body text-xs text-primary/80 italic">
            💭 Today's prompt: {prompts[new Date().getDay() % prompts.length]}
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
          {messages.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Hash className="w-10 h-10 mx-auto mb-4 opacity-20" />
              <p className="font-body">Be the first to speak in {room.name}.</p>
            </div>
          )}
          {messages.map((msg) => {
            const isMe = msg.user_id === user?.id;
            const color = colorForUser(msg.user_id);
            return (
              <div key={msg.id} className={`flex gap-3 animate-fade-in ${isMe ? "flex-row-reverse" : ""}`}>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs font-semibold"
                  style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                >
                  {msg.username[0].toUpperCase()}
                </div>
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  {!isMe && (
                    <span className="font-ui text-xs text-muted-foreground px-1">{msg.username}</span>
                  )}
                  <div
                    className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed ${
                      isMe
                        ? "bg-primary/20 border border-primary/20 rounded-tr-sm"
                        : "glass border border-border/30 rounded-tl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="font-ui text-xs text-muted-foreground/50 px-1">
                    {new Date(msg.created_at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div
          className="glass border-t border-border/30 px-4 py-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          {/* Emoji shortcuts row */}
          {showEmojiHint && user && (
            <div className="flex gap-1 mb-2 overflow-x-auto scrollbar-gothic pb-1">
              {EMOJI_SHORTCUTS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => setInput((prev) => prev + emoji)}
                  className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-primary/20 text-base transition-colors"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-2 items-end">
            {user && (
              <Button
                variant="gothic-ghost"
                size="icon-sm"
                onClick={() => setShowEmojiHint(!showEmojiHint)}
                title="Emoji shortcuts"
                className={showEmojiHint ? "text-primary" : ""}
              >
                <Smile className="w-4 h-4" />
              </Button>
            )}
            <div className="flex-1 relative">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder={user ? `Speak your mind in ${room.name}...` : "Sign in to chat"}
                disabled={!user}
                className="bg-muted/50 border-border/50 focus:border-primary/50 font-body pr-4"
              />
            </div>
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={() => sendMessage()}
              disabled={!input.trim() || !user}
              className="h-9 w-9 flex-shrink-0"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          {!user && (
            <p className="font-ui text-xs text-muted-foreground text-center mt-2">
              <Link to="/login" className="text-primary hover:underline">Sign in</Link> to join the conversation
            </p>
          )}
        </div>
      </div>
    </AppShell>
  );
}
