import { useState, useRef, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Users, ArrowLeft, Hash, MoreVertical, Smile } from "lucide-react";

const ROOM_DATA: Record<string, { name: string; description: string; color: string }> = {
  "philosophy": { name: "Philosophy", description: "Deep thoughts, big ideas", color: "hsl(270 40% 55%)" },
  "night-music": { name: "Night Music", description: "Late night listening sessions", color: "hsl(220 50% 55%)" },
  "anime": { name: "Anime & Manga", description: "All things anime", color: "hsl(330 40% 50%)" },
  "late-night": { name: "Late Night Thoughts", description: "3am conversations", color: "hsl(250 35% 55%)" },
  "gaming": { name: "Gaming Sanctum", description: "All platforms welcome", color: "hsl(160 40% 45%)" },
  "tech": { name: "Deep Tech", description: "Technology & the future", color: "hsl(200 50% 50%)" },
  "coffee": { name: "Slow Mornings", description: "Coffee & calm", color: "hsl(30 40% 45%)" },
  "trending": { name: "Trending", description: "Community buzz", color: "hsl(15 60% 50%)" },
};

const MOCK_MESSAGES = [
  { id: 1, author: "stargazer_77", avatar: "S", content: "Have you read Nietzsche's take on eternal recurrence? It's haunting once you really sit with it.", time: "11:42 PM", color: "hsl(270 40% 55%)" },
  { id: 2, author: "midnight_bloom", avatar: "M", content: "I have... it changed how I think about choices. Like, would you live this exact life again?", time: "11:44 PM", color: "hsl(220 50% 55%)" },
  { id: 3, author: "drifting_soul", avatar: "D", content: "That concept paralyzed me for a week lol", time: "11:45 PM", color: "hsl(160 40% 45%)" },
  { id: 4, author: "stargazer_77", avatar: "S", content: "It's supposed to! That discomfort is the whole point — forces you to confront what you actually value.", time: "11:46 PM", color: "hsl(270 40% 55%)" },
  { id: 5, author: "nocturn_e", avatar: "N", content: "Anyone here prefer Camus? Absurdism feels more livable to me honestly", time: "11:48 PM", color: "hsl(330 40% 50%)" },
  { id: 6, author: "midnight_bloom", avatar: "M", content: "Camus is comfort philosophy. Nietzsche is challenge philosophy. Both necessary", time: "11:50 PM", color: "hsl(220 50% 55%)" },
];

const PROMPTS = [
  "What's a belief you hold that most people around you don't?",
  "If you could ask one question to humanity, what would it be?",
  "What idea has most changed how you see the world?",
];

export default function ChatRoom() {
  const { roomId = "philosophy" } = useParams();
  const room = ROOM_DATA[roomId] ?? ROOM_DATA["philosophy"];
  const [messages, setMessages] = useState(MOCK_MESSAGES);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUser = { name: "You", avatar: "Y", color: "hsl(250 45% 60%)" };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages([
      ...messages,
      {
        id: Date.now(),
        author: currentUser.name,
        avatar: currentUser.avatar,
        content: input.trim(),
        time: new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }),
        color: currentUser.color,
      },
    ]);
    setInput("");
  };

  return (
    <AppShell noPadding>
      <div className="flex flex-col h-[calc(100vh-4rem)]">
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
          <div className="flex items-center gap-1 font-ui text-xs text-muted-foreground">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500/70 animate-pulse" />
            12 online
          </div>
          <Button variant="gothic-ghost" size="icon-sm">
            <Users className="w-4 h-4" />
          </Button>
          <Button variant="gothic-ghost" size="icon-sm">
            <MoreVertical className="w-4 h-4" />
          </Button>
        </div>

        {/* Daily Prompt Banner */}
        <div className="px-4 py-3 bg-primary/5 border-b border-primary/10">
          <p className="font-body text-xs text-primary/80 italic">
            💭 Today's prompt: {PROMPTS[new Date().getDay() % PROMPTS.length]}
          </p>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
          {messages.map((msg, i) => {
            const isMe = msg.author === "You";
            return (
              <div key={msg.id} className={`flex gap-3 animate-fade-in ${isMe ? "flex-row-reverse" : ""}`}>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs font-semibold"
                  style={{ backgroundColor: `${msg.color}20`, color: msg.color, border: `1px solid ${msg.color}30` }}
                >
                  {msg.avatar}
                </div>
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  {!isMe && (
                    <span className="font-ui text-xs text-muted-foreground px-1">{msg.author}</span>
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
                  <span className="font-ui text-xs text-muted-foreground/50 px-1">{msg.time}</span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="glass border-t border-border/30 px-4 py-3">
          <div className="flex gap-2 items-end">
            <Button variant="gothic-ghost" size="icon-sm">
              <Smile className="w-4 h-4" />
            </Button>
            <div className="flex-1 relative">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder={`Speak your mind in ${room.name}...`}
                className="bg-muted/50 border-border/50 focus:border-primary/50 font-body pr-4"
              />
            </div>
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={sendMessage}
              disabled={!input.trim()}
              className="h-9 w-9"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
