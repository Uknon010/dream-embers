import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, ArrowLeft, MessageCircle, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type DM = {
  id: string;
  sender_id: string;
  receiver_id: string;
  sender_username: string;
  content: string;
  read: boolean;
  created_at: string;
};

type Conversation = {
  otherUserId: string;
  otherUsername: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
};

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = userId.charCodeAt(0) % colors.length;
  return colors[idx];
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
};

// --- DM Conversation View ---
function DMConversation({ username }: { username: string }) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<DM[]>([]);
  const [otherUser, setOtherUser] = useState<{ id: string; username: string } | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadConversation();
  }, [username, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!user || !otherUser) return;
    const channel = supabase
      .channel(`dm:${[user.id, otherUser.id].sort().join("-")}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "direct_messages",
      }, (payload) => {
        const msg = payload.new as DM;
        const isRelevant =
          (msg.sender_id === user.id && msg.receiver_id === otherUser.id) ||
          (msg.sender_id === otherUser.id && msg.receiver_id === user.id);
        if (isRelevant) {
          setMessages((prev) => [...prev, msg]);
          if (msg.receiver_id === user.id) {
            supabase.from("direct_messages").update({ read: true }).eq("id", msg.id);
          }
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, otherUser]);

  const loadConversation = async () => {
    if (!user) return;
    setLoading(true);

    const { data: profileData } = await supabase
      .from("profiles")
      .select("user_id, username")
      .eq("username", username)
      .maybeSingle();

    if (!profileData) {
      setLoading(false);
      return;
    }
    setOtherUser({ id: profileData.user_id, username: profileData.username });

    const { data } = await supabase
      .from("direct_messages")
      .select("*")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${profileData.user_id}),and(sender_id.eq.${profileData.user_id},receiver_id.eq.${user.id})`
      )
      .order("created_at", { ascending: true })
      .limit(100);

    if (data) {
      setMessages(data);
      const unread = data.filter((m) => m.receiver_id === user.id && !m.read).map((m) => m.id);
      if (unread.length) {
        await supabase.from("direct_messages").update({ read: true }).in("id", unread);
      }
    }
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || !user || !otherUser) return;
    const senderUsername = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { error } = await supabase.from("direct_messages").insert({
      sender_id: user.id,
      receiver_id: otherUser.id,
      sender_username: senderUsername,
      content: input.trim(),
    });
    if (error) {
      toast({ title: "Failed to send", description: error.message, variant: "destructive" });
    } else {
      setInput("");
    }
  };

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p className="font-body">Sign in to send messages.</p>
      </div>
    );
  }

  if (!loading && !otherUser) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground gap-4">
        <Moon className="w-10 h-10 opacity-30" />
        <p className="font-body">User not found.</p>
        <Link to="/messages">
          <Button variant="gothic-outline" size="sm">Back to Messages</Button>
        </Link>
      </div>
    );
  }

  const otherColor = otherUser ? colorForUser(otherUser.id) : "#d4845a";

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
        <Link to="/messages">
          <Button variant="gothic-ghost" size="icon-sm">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center font-display text-sm flex-shrink-0"
          style={{ backgroundColor: `${otherColor}20`, color: otherColor, border: `1px solid ${otherColor}30` }}
        >
          {otherUser?.username[0].toUpperCase() ?? "?"}
        </div>
        <div className="flex-1">
          <h2 className="font-display text-sm font-medium">{otherUser?.username ?? username}</h2>
          <p className="font-ui text-xs text-muted-foreground">Direct message</p>
        </div>
        <Link to={`/profile/${otherUser?.username}`}>
          <Button variant="gothic-ghost" size="sm" className="text-xs">View Profile</Button>
        </Link>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex gap-3 ${i % 2 === 0 ? "flex-row-reverse" : ""}`}>
                <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                <div className="h-10 bg-muted rounded-2xl animate-pulse" style={{ width: `${40 + i * 20}%` }} />
              </div>
            ))}
          </div>
        )}
        {!loading && messages.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <MessageCircle className="w-10 h-10 mx-auto mb-4 opacity-20" />
            <p className="font-body text-sm">Start a conversation with {otherUser?.username}.</p>
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.sender_id === user?.id;
          const color = colorForUser(msg.sender_id);
          return (
            <div key={msg.id} className={`flex gap-3 animate-fade-in ${isMe ? "flex-row-reverse" : ""}`}>
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs font-semibold"
                style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
              >
                {msg.sender_username[0].toUpperCase()}
              </div>
              <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? "items-end" : "items-start"}`}>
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

      {/* Input */}
      <div className="glass border-t border-border/30 px-4 py-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder={`Message ${otherUser?.username ?? username}...`}
              disabled={!user}
              className="bg-muted/50 border-border/50 focus:border-primary/50 font-body"
            />
          </div>
          <Button
            variant="gothic"
            size="icon-sm"
            onClick={sendMessage}
            disabled={!input.trim() || !user}
            className="h-9 w-9"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// --- DM Inbox ---
function DMInbox() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadConversations();
  }, [user]);

  const loadConversations = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("direct_messages")
      .select("*")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order("created_at", { ascending: false })
      .limit(200);

    if (data) {
      // Group by conversation partner
      const convMap = new Map<string, Conversation>();
      const partnerIdSet = new Set<string>();

      for (const msg of data) {
        const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        partnerIdSet.add(otherId);
        if (!convMap.has(otherId)) {
          const unread = data.filter(
            (m) => m.sender_id === otherId && m.receiver_id === user.id && !m.read
          ).length;
          convMap.set(otherId, {
            otherUserId: otherId,
            otherUsername: "...", // resolve below
            lastMessage: msg.content,
            lastTime: msg.created_at,
            unread,
          });
        }
      }

      // Fetch usernames for all partners
      const partnerIds = Array.from(partnerIdSet);
      if (partnerIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, username")
          .in("user_id", partnerIds);
        if (profiles) {
          for (const p of profiles) {
            const conv = convMap.get(p.user_id);
            if (conv) conv.otherUsername = p.username;
          }
        }
      }

      setConversations(Array.from(convMap.values()).filter((c) => c.otherUsername !== "..."));
    }
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold mb-1">Messages</h1>
          <p className="font-body text-muted-foreground">Your private conversations.</p>
        </div>

        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-2xl p-4 animate-pulse flex gap-4">
                <div className="w-12 h-12 rounded-full bg-muted flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted rounded w-1/3" />
                  <div className="h-3 bg-muted rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && conversations.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <MessageCircle className="w-10 h-10 mx-auto mb-4 opacity-20 animate-float" />
            <p className="font-body mb-4">No messages yet.</p>
            <Link to="/discover">
              <Button variant="gothic-outline" size="sm">Find someone to talk to</Button>
            </Link>
          </div>
        )}

        <div className="space-y-2">
          {conversations.map((conv) => {
            const color = colorForUser(conv.otherUserId);
            return (
              <Link key={conv.otherUserId} to={`/messages/${conv.otherUsername}`}>
                <div className="glass rounded-2xl p-4 hover:glow-border transition-all duration-200 flex gap-4 items-center cursor-pointer">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-display text-base flex-shrink-0"
                    style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                  >
                    {conv.otherUsername[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="font-ui text-sm font-medium">{conv.otherUsername}</p>
                      <span className="font-ui text-xs text-muted-foreground/60">{timeAgo(conv.lastTime)}</span>
                    </div>
                    <p className="font-body text-sm text-muted-foreground truncate mt-0.5">{conv.lastMessage}</p>
                  </div>
                  {conv.unread > 0 && (
                    <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                      <span className="font-ui text-[10px] text-primary-foreground font-bold">{conv.unread}</span>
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

// --- Main Export ---
export default function DMPage() {
  const { username } = useParams<{ username?: string }>();

  if (username) {
    return (
      <AppShell noPadding>
        <DMConversation username={username} />
      </AppShell>
    );
  }

  return <DMInbox />;
}
