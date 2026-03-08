import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, ArrowLeft, User, MessageCircle, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type DM = {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_username: string;
  content: string;
  read: boolean | null;
  created_at: string;
};

type Conversation = {
  user_id: string;
  username: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
};

function timeAgo(dateStr: string) {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(dateStr).toLocaleDateString("en", { month: "short", day: "numeric" });
}

const colorForUser = (id: string) => {
  const hues = [220, 270, 160, 330, 30, 200, 350, 240];
  let h = 0;
  for (let i = 0; i < id.length; i++) h += id.charCodeAt(i);
  return `hsl(${hues[h % hues.length]} 40% 55%)`;
};

// ---- Conversation list view ----
function ConversationList() {
  const { user, profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadConversations();
  }, [user]);

  const loadConversations = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("direct_messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (!data) { setLoading(false); return; }

    // Build unique conversation map
    const map = new Map<string, Conversation>();
    for (const dm of data as DM[]) {
      const otherId = dm.sender_id === user.id ? dm.receiver_id : dm.sender_id;
      const otherUsername = dm.sender_id === user.id ? "—" : dm.sender_username;
      if (!map.has(otherId)) {
        map.set(otherId, {
          user_id: otherId,
          username: otherUsername,
          lastMessage: dm.content,
          lastTime: dm.created_at,
          unread: (!dm.read && dm.receiver_id === user.id) ? 1 : 0,
        });
      } else {
        const c = map.get(otherId)!;
        if (!dm.read && dm.receiver_id === user.id) c.unread += 1;
      }
    }

    // Fetch usernames for people we messaged
    const convArr = Array.from(map.values());
    const ids = convArr.map((c) => c.user_id);
    if (ids.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("user_id, username").in("user_id", ids);
      if (profiles) {
        for (const p of profiles) {
          const c = map.get(p.user_id);
          if (c) c.username = p.username;
        }
      }
    }

    setConversations(convArr);
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold mb-1">Messages</h1>
            <p className="font-body text-muted-foreground">Your private conversations.</p>
          </div>
        </div>

        {loading && (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="glass rounded-2xl p-4 flex gap-4 animate-pulse">
                <div className="w-12 h-12 rounded-full bg-muted/50" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted/50 rounded w-1/3" />
                  <div className="h-2 bg-muted/30 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && conversations.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <MessageCircle className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
            <p className="font-body mb-2">No conversations yet.</p>
            <p className="font-ui text-sm">Visit the Discover page to find someone to talk to.</p>
            <Link to="/discover" className="mt-4 inline-block">
              <Button variant="gothic-outline" size="sm">Go to Discover</Button>
            </Link>
          </div>
        )}

        <div className="space-y-2">
          {conversations.map((conv) => {
            const color = colorForUser(conv.user_id);
            return (
              <Link key={conv.user_id} to={`/dm/${conv.user_id}`}>
                <div className="glass rounded-2xl p-4 flex gap-4 items-center hover:glow-border transition-all duration-200 cursor-pointer">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-display text-sm font-semibold flex-shrink-0 relative"
                    style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                  >
                    {conv.username[0]?.toUpperCase() ?? "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-ui text-sm font-medium">{conv.username}</p>
                      <p className="font-ui text-xs text-muted-foreground/60">{timeAgo(conv.lastTime)}</p>
                    </div>
                    <p className="font-body text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                  </div>
                  {conv.unread > 0 && (
                    <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center font-ui text-xs text-primary-foreground flex-shrink-0">
                      {conv.unread}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

// ---- Single chat view ----
function ChatView() {
  const { userId } = useParams<{ userId: string }>();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<DM[]>([]);
  const [otherProfile, setOtherProfile] = useState<{ username: string } | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || !userId) return;
    loadMessages();
    loadOtherProfile();

    const channel = supabase
      .channel(`dm-${user.id}-${userId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages" },
        (payload) => {
          const dm = payload.new as DM;
          if (
            (dm.sender_id === user.id && dm.receiver_id === userId) ||
            (dm.sender_id === userId && dm.receiver_id === user.id)
          ) {
            setMessages((prev) => [...prev, dm]);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadOtherProfile = async () => {
    if (!userId) return;
    const { data } = await supabase.from("profiles").select("username").eq("user_id", userId).single();
    if (data) setOtherProfile(data);
  };

  const loadMessages = async () => {
    if (!user || !userId) return;
    const { data } = await supabase
      .from("direct_messages")
      .select("*")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${user.id})`
      )
      .order("created_at", { ascending: true })
      .limit(100);
    if (data) setMessages(data as DM[]);

    // Mark incoming as read
    await supabase
      .from("direct_messages")
      .update({ read: true })
      .eq("sender_id", userId)
      .eq("receiver_id", user.id)
      .eq("read", false);
  };

  const sendMessage = async () => {
    if (!input.trim() || !user || !userId || sending) return;
    setSending(true);
    const { error } = await supabase.from("direct_messages").insert({
      sender_id: user.id,
      receiver_id: userId,
      sender_username: profile?.username ?? "unknown",
      content: input.trim(),
      read: false,
    });
    if (error) {
      toast({ title: "Send failed", description: error.message, variant: "destructive" });
    } else {
      setInput("");
    }
    setSending(false);
  };

  const otherColor = userId ? colorForUser(userId) : "hsl(270 40% 55%)";

  return (
    <AppShell noPadding>
      <div className="flex flex-col h-[calc(100vh-4rem)]">
        {/* Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
          <Button variant="gothic-ghost" size="icon-sm" onClick={() => navigate("/dm")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center font-display text-sm font-semibold flex-shrink-0"
            style={{ backgroundColor: `${otherColor}20`, color: otherColor, border: `1px solid ${otherColor}30` }}
          >
            {otherProfile?.username?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="flex-1">
            <h2 className="font-display text-sm font-medium">{otherProfile?.username ?? "..."}</h2>
            <p className="font-ui text-xs text-muted-foreground">Private message</p>
          </div>
          <Link to={`/profile/${otherProfile?.username ?? ""}`}>
            <Button variant="gothic-ghost" size="icon-sm">
              <User className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 scrollbar-gothic">
          {messages.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Moon className="w-8 h-8 mx-auto mb-3 opacity-30 animate-float" />
              <p className="font-body text-sm">The conversation begins here.</p>
            </div>
          )}
          {messages.map((msg) => {
            const isMine = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex gap-2 animate-fade-in ${isMine ? "flex-row-reverse" : ""}`}>
                {!isMine && (
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center font-display text-xs flex-shrink-0"
                    style={{ backgroundColor: `${otherColor}20`, color: otherColor, border: `1px solid ${otherColor}30` }}
                  >
                    {msg.sender_username[0]?.toUpperCase()}
                  </div>
                )}
                <div className={`max-w-[75%] ${isMine ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  <div
                    className={`px-3 py-2 rounded-2xl font-body text-sm leading-relaxed ${
                      isMine
                        ? "bg-primary/25 border border-primary/20 rounded-tr-sm"
                        : "glass border border-border/30 rounded-tl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="font-ui text-xs text-muted-foreground/50 px-1">{timeAgo(msg.created_at)}</span>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="glass border-t border-border/30 px-4 py-3">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder={`Message ${otherProfile?.username ?? ""}...`}
              className="bg-muted/50 border-border/50 focus:border-primary/50 font-body"
              disabled={!user}
            />
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={sendMessage}
              disabled={!input.trim() || sending}
              className="h-9 w-9"
            >
              {sending ? (
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function DMPage() {
  const { userId } = useParams<{ userId?: string }>();
  return userId ? <ChatView /> : <ConversationList />;
}
