import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, MessageCircle, Moon, Ban, Flag } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  blockUserAccount,
  getBlockedUserIds,
  submitSafetyReportRemote,
  syncBlockedUserIds,
} from "@/lib/safety";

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
  otherUserId: string;
  otherUsername: string;
  lastMessage: string;
  lastTime: string;
  unread: number;
};

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = (userId.charCodeAt(0) || 0) % colors.length;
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

function DMConversation({ username }: { username: string }) {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<DM[]>([]);
  const [otherUser, setOtherUser] = useState<{ id: string; username: string } | null>(null);
  const [userNotFound, setUserNotFound] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => getBlockedUserIds());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    void syncBlockedUserIds(user.id).then((synced) => {
      if (active) setBlockedIds(synced);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    const loadConversation = async () => {
      setLoading(true);
      setUserNotFound(false);

      const { data: profileData } = await supabase
        .from("profiles")
        .select("user_id, username")
        .eq("username", username)
        .maybeSingle();

      if (!active) return;
      if (!profileData) {
        setOtherUser(null);
        setUserNotFound(true);
        setLoading(false);
        return;
      }

      setOtherUser({ id: profileData.user_id, username: profileData.username });

      const { data } = await supabase
        .from("direct_messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${profileData.user_id}),and(sender_id.eq.${profileData.user_id},receiver_id.eq.${user.id})`,
        )
        .order("created_at", { ascending: true })
        .limit(100);

      if (!active) return;
      if (data) {
        setMessages(data);
        const unread = data.filter((m) => m.receiver_id === user.id && !m.read).map((m) => m.id);
        if (unread.length) {
          await supabase.from("direct_messages").update({ read: true }).in("id", unread);
        }
      }
      setLoading(false);
    };

    void loadConversation();
    return () => {
      active = false;
    };
  }, [username, user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!user || !otherUser || !isSupabaseConfigured) return;
    const channel = supabase
      .channel(`dm:${[user.id, otherUser.id].sort().join("-")}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "direct_messages",
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          const msg = payload.new as DM;
          if (msg.sender_id === otherUser.id) {
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
            void supabase.from("direct_messages").update({ read: true }).eq("id", msg.id);
          }
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, otherUser]);

  const sendMessage = async () => {
    if (!input.trim() || !user || !otherUser || sending) return;
    setSending(true);
    const senderUsername = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { data, error } = await supabase
      .from("direct_messages")
      .insert({
        sender_id: user.id,
        receiver_id: otherUser.id,
        sender_username: senderUsername,
        content: input.trim(),
      })
      .select()
      .single();

    if (error) {
      toast({ title: "Failed to send", description: error.message, variant: "destructive" });
    } else {
      if (data) {
        setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      }
      setInput("");
    }
    setSending(false);
  };

  if (!loading && userNotFound) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
        <Moon className="w-10 h-10 mb-4 opacity-30" />
        <h2 className="font-display text-2xl text-foreground mb-2">Wanderer not found</h2>
        <p className="font-body text-sm mb-5">We couldn&apos;t find a user named &ldquo;{username}&rdquo;.</p>
        <Button asChild variant="gothic-outline" size="sm">
          <Link to="/messages">Back to Messages</Link>
        </Button>
      </div>
    );
  }

  const isBlocked = otherUser ? blockedIds.has(otherUser.id) : false;

  return (
    <div className="flex flex-col flex-1 min-h-0 max-w-3xl mx-auto w-full">
      {/* Header */}
      <div className="glass border-b border-border/30 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/messages" aria-label="Back to messages">
            <Button variant="gothic-ghost" size="icon-sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <Link
            to={`/profile/${encodeURIComponent(otherUser?.username ?? username)}`}
            className="flex items-center gap-2.5 min-w-0 hover:opacity-90"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-display text-xs font-semibold shrink-0"
              style={{
                backgroundColor: `${colorForUser(otherUser?.id ?? username)}20`,
                color: colorForUser(otherUser?.id ?? username),
                border: `1px solid ${colorForUser(otherUser?.id ?? username)}30`,
              }}
            >
              {(otherUser?.username ?? username)[0]?.toUpperCase() ?? "?"}
            </div>
            <span className="font-ui text-sm font-medium truncate">{otherUser?.username ?? username}</span>
          </Link>
        </div>
        {otherUser && (
          <div className="flex items-center gap-1">
            <Button
              variant="gothic-ghost"
              size="icon-sm"
              title="Report conversation"
              aria-label="Report conversation"
              onClick={async () => {
                const result = await submitSafetyReportRemote(
                  {
                    targetType: "dm",
                    targetId: otherUser.id,
                    targetUsername: otherUser.username,
                    reason: "Reported direct message conversation",
                  },
                  user?.id,
                );
                if (result.error) {
                  toast({
                    title: "Could not send report",
                    description: result.error,
                    variant: "destructive",
                  });
                  return;
                }
                toast({ title: "Conversation reported" });
              }}
            >
              <Flag className="w-4 h-4 text-muted-foreground hover:text-destructive" />
            </Button>
            <Button
              variant="gothic-ghost"
              size="icon-sm"
              title={`Block ${otherUser.username}`}
              aria-label={`Block ${otherUser.username}`}
              onClick={async () => {
                const result = await blockUserAccount(otherUser.id, user?.id);
                setBlockedIds(result.blockedIds);
                toast({
                  title: `Blocked ${otherUser.username}`,
                  description: result.error
                    ? "Hidden on this device, but couldn't sync to your account yet."
                    : undefined,
                });
              }}
            >
              <Ban className="w-4 h-4 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className={`flex gap-3 ${i % 2 === 0 ? "flex-row-reverse" : ""}`}>
                <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                <div className="h-10 bg-muted rounded-2xl animate-pulse" style={{ width: `${40 + i * 15}%` }} />
              </div>
            ))}
          </div>
        )}

        {!loading && isBlocked && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="font-body text-sm">You have blocked {otherUser?.username}.</p>
          </div>
        )}

        {!loading && !isBlocked && messages.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <MessageCircle className="w-10 h-10 mx-auto mb-4 opacity-20" />
            <p className="font-body text-sm">Start a conversation with {otherUser?.username}.</p>
          </div>
        )}

        {!isBlocked &&
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            const color = colorForUser(msg.sender_id);
            return (
              <div key={msg.id} className={`flex gap-3 animate-fade-in ${isMe ? "flex-row-reverse" : ""}`}>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs font-semibold"
                  style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                >
                  {(msg.sender_username[0] || "?").toUpperCase()}
                </div>
                <div className={`max-w-[75%] flex flex-col gap-1 ${isMe ? "items-end" : "items-start"}`}>
                  <div
                    className={`px-4 py-2.5 rounded-2xl font-body text-sm leading-relaxed break-words ${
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
      <div
        className="glass border-t border-border/30 px-4 py-3"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder={
                isBlocked ? "User is blocked" : `Message ${otherUser?.username ?? username}...`
              }
              disabled={!user || !otherUser || isBlocked || sending}
              className="bg-muted/50 border-border/50 focus:border-primary/50 font-body"
            />
          </div>
          <Button
            variant="gothic"
            size="icon-sm"
            onClick={sendMessage}
            disabled={!input.trim() || !user || !otherUser || isBlocked || sending}
            className="h-9 w-9"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function DMInbox() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const loadConversations = async () => {
      setLoading(true);
      const blockedIds = await syncBlockedUserIds(user.id);
      const { data } = await supabase
        .from("direct_messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false })
        .limit(200);

      if (data) {
        const convMap = new Map<string, Conversation>();
        const partnerIdSet = new Set<string>();
        for (const msg of data) {
          const otherId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
          if (blockedIds.has(otherId)) continue;
          partnerIdSet.add(otherId);
          if (!convMap.has(otherId)) {
            const unread = data.filter(
              (m) => m.sender_id === otherId && m.receiver_id === user.id && !m.read,
            ).length;
            convMap.set(otherId, {
              otherUserId: otherId,
              otherUsername: "...",
              lastMessage: msg.content,
              lastTime: msg.created_at,
              unread,
            });
          }
        }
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

    void loadConversations();

    const channel = supabase
      .channel(`dm-inbox:${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${user.id}` },
        () => void loadConversations(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user]);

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
              <Button variant="gothic-outline" size="sm">
                Find someone to talk to
              </Button>
            </Link>
          </div>
        )}

        <div className="space-y-2">
          {conversations.map((conv) => {
            const color = colorForUser(conv.otherUserId);
            return (
              <Link key={conv.otherUserId} to={`/messages/${encodeURIComponent(conv.otherUsername)}`}>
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
