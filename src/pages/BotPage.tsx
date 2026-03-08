import { useState, useRef, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Bot, Sparkles, Moon, RefreshCw, X } from "lucide-react";

type Message = {
  id: number;
  role: "user" | "bot";
  content: string;
  time: string;
};

const BOT_RESPONSES = [
  "That's a fascinating perspective. In philosophy, the question of consciousness has puzzled thinkers from Descartes to contemporary neuroscientists. What draws you to this topic?",
  "I love your curiosity! The community here tends to have deep conversations about exactly this. Have you tried the Philosophy room yet?",
  "Interesting thought. I'd suggest exploring the Late Night Thoughts room — conversations there often go in unexpected and beautiful directions.",
  "That reminds me of something Camus wrote: 'In the midst of winter, I found there was, within me, an invincible summer.' What do you think he meant?",
  "Great question! The community has discussed this a lot. The Discover page has some brilliant wanderers who share your interest.",
  "I'm Aether, Vesper's companion. I'm here to help you navigate, suggest conversation starters, or just talk. What's on your mind tonight?",
  "Sometimes the most profound realizations come not from answers, but from sitting with the questions. Have you tried the daily prompt today?",
  "Philosophy, late nights, and honest conversation — you're in the right place. Is there a specific room I can guide you to?",
];

const SUGGESTED_PROMPTS = [
  "What rooms would you recommend for me?",
  "Give me a conversation starter",
  "What's popular in the community today?",
  "Help me write a post for the board",
  "Tell me about the tier/level system",
];

export default function BotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: "bot",
      content: "Welcome to Vesper 🌙 I'm Aether, your guide through the night. Ask me anything — about the platform, conversation starters, or just talk. I'm here.",
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = (text?: string) => {
    const content = (text ?? input).trim();
    if (!content) return;

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      content,
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setIsTyping(true);

    // Simulate bot thinking (replace with real AI call later)
    setTimeout(() => {
      const response = getBotResponse(content);
      const botMsg: Message = {
        id: Date.now() + 1,
        role: "bot",
        content: response,
        time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((m) => [...m, botMsg]);
      setIsTyping(false);
    }, 800 + Math.random() * 700);
  };

  const getBotResponse = (input: string): string => {
    const lower = input.toLowerCase();
    if (lower.includes("room") || lower.includes("chat")) {
      return "There are 8 rooms available: Philosophy, Night Music, Anime & Manga, Late Night Thoughts, Gaming Sanctum, Deep Tech, Slow Mornings, and Trending. What are your interests?";
    }
    if (lower.includes("skill") || lower.includes("level") || lower.includes("tier")) {
      return "The Vesper skill system lets you level up skills from 1 to 20 across areas like Anime, Gaming, Music, Philosophy, and more. Tiers go: 🌱 Initiate → 📖 Bachelor → 🎓 Scholar → ⚔️ Master → 👑 Legend. Level up in your Profile page!";
    }
    if (lower.includes("starter") || lower.includes("conversation")) {
      const starters = [
        "\"If you could have any superpower but only use it once, what would you choose?\"",
        "\"What's a song that perfectly captures a memory you hold dear?\"",
        "\"If you had to describe your inner world as a landscape, what would it look like?\"",
        "\"What's something you believed until recently that turned out to be wrong?\"",
      ];
      return starters[Math.floor(Math.random() * starters.length)];
    }
    if (lower.includes("post") || lower.includes("board")) {
      return "For the Community Board, short genuine thoughts work best here. Try something like: a question you've been sitting with, a small beautiful moment from your week, or a quote that's been on your mind.";
    }
    if (lower.includes("profile") || lower.includes("edit")) {
      return "You can edit your profile from the Profile page — update your bio, select interests, track skills, and level them up. Your highest skill level determines your Tier (Bachelor, Scholar, Master, or Legend)!";
    }
    return BOT_RESPONSES[Math.floor(Math.random() * BOT_RESPONSES.length)];
  };

  const clearChat = () => {
    setMessages([{
      id: 0,
      role: "bot",
      content: "Chat cleared. I'm still here — what's on your mind? 🌙",
      time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
    }]);
  };

  return (
    <AppShell noPadding>
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary" />
          </div>
          <div className="flex-1">
            <h2 className="font-display text-sm font-medium">Aether AI</h2>
            <p className="font-ui text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Always awake
            </p>
          </div>
          <Button variant="gothic-ghost" size="icon-sm" onClick={clearChat} title="Clear chat">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        {/* Suggested prompts */}
        <div className="px-4 py-2 border-b border-border/20 flex gap-2 overflow-x-auto scrollbar-gothic">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="flex-shrink-0 font-ui text-xs px-3 py-1.5 rounded-full glass text-muted-foreground hover:text-primary hover:border-primary/40 border border-border/30 transition-all duration-200"
            >
              {p}
            </button>
          ))}
        </div>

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
                  <span className="font-display text-xs text-muted-foreground">Y</span>
                )}
              </div>
              <div className={`max-w-[78%] flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-primary/20 border border-primary/20 rounded-tr-sm"
                      : "glass border border-border/30 rounded-tl-sm"
                  }`}
                >
                  {msg.content}
                </div>
                <span className="font-ui text-xs text-muted-foreground/50 px-1">{msg.time}</span>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="glass px-4 py-3 rounded-2xl rounded-tl-sm border border-border/30">
                <div className="flex gap-1 items-center h-4">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="glass border-t border-border/30 px-4 py-3">
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="Ask Aether anything..."
                className="bg-muted/50 border-border/50 focus:border-primary/50 font-body"
              />
            </div>
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isTyping}
              className="h-9 w-9"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="font-ui text-xs text-muted-foreground/40 text-center mt-2">
            Aether is a conversational guide. Real AI features coming soon.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
