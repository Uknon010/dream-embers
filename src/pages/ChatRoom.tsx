import { useState, useRef, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Send,
  Users,
  ArrowLeft,
  Hash,
  MoreVertical,
  Smile,
  X,
  Flag,
  Ban,
  Link2,
  ShieldAlert,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { findRoomById } from "@/lib/rooms";
import { blockUserId, getBlockedUserIds, submitSafetyReport } from "@/lib/safety";

type Message = {
  id: string;
  user_id: string;
  username: string;
  content: string;
  created_at: string;
};

const EMOJI_SHORTCUTS = ["😊", "❤️", "🔥", "✨", "🌙", "👻", "💭", "🎵"];

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = (userId.charCodeAt(0) || 0) % colors.length;
  return colors[idx];
};

export default function ChatRoom() {
  const { roomId = "philosophy" } = useParams();
  const room = useMemo(() => findRoomById(roomId), [roomId]);
  const { user, profile } = useAuth();
  const { toast } = useToast();

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const [showEmojiHint, setShowEmojiHint] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => getBlockedUserIds());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!room || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    const loadMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("room_slug", room.id)
        .order("created_at", { ascending: true })
        .limit(50);

      if (!active) return;
      if (error) {
        toast({
          title: "Couldn't load messages",
          description: error.message,
          variant: "destructive",
        });
      } else if (data) {
        setMessages(data);
      }
      setLoading(false);
    };

    void loadMessages();

    const channel = supabase
      .channel(`room:${room.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `room_slug=eq.${room.id}` },
        (payload) => {
          const incoming = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [room, toast]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const visibleMessages = useMemo(
    () => messages.filter((m) => !blockedIds.has(m.user_id)),
    [messages, blockedIds],
  );

  const activeParticipants = useMemo(() => {
    const map = new Map<string, { userId: string; username: string; count: number }>();
    for (const msg of visibleMessages) {
      const existing = map.get(msg.user_id);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(msg.user_id, { userId: msg.user_id, username: msg.username, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [visibleMessages]);

  if (!room) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto px-4 py-20 text-center">
          <Hash className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" />
          <h1 className="font-display text-3xl mb-2">Room not found</h1>
          <p className="font-body text-sm text-muted-foreground mb-6">
            The room &ldquo;{roomId}&rdquo; doesn&apos;t exist yet. Browse existing rooms or create a new one.
          </p>
          <Button asChild variant="gothic-outline">
            <Link to="/rooms">Back to Rooms</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || !user || sending || !isSupabaseConfigured) return;

    setSending(true);
    const username = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { data, error } = await supabase
      .from("messages")
      .insert({
        room_slug: room.id,
        user_id: user.id,
        username,
        content,
      })
      .select()
      .single();

    if (error) {
      toast({
        title: "Message failed to send",
        description: error.message,
        variant: "destructive",
      });
    } else {
      if (data) {
        setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      }
      if (!text) setInput("");
    }
    setSending(false);
  };

  const handleCopyLink = () => {
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => toast({ title: "Room link copied" }))
      .catch(() => toast({ title: "Could not copy link", variant: "destructive" }));
    setShowMenu(false);
  };

  const handleReportMessage = (msg: Message) => {
    submitSafetyReport({
      targetType: "message",
      targetId: msg.id,
      targetUsername: msg.username,
      reason: `Reported from room ${room.id}`,
    });
    toast({
      title: "Message reported",
      description: `Thanks for helping keep ${room.name} respectful.`,
    });
  };

  const handleBlockUser = (userId: string, username: string) => {
    const next = blockUserId(userId);
    setBlockedIds(next);
    toast({
      title: `Blocked ${username}`,
      description: "Their messages are now hidden from your view.",
    });
  };

  return (
    <AppShell noPadding>
      <div className="flex flex-col flex-1 min-h-0 relative">
        {/* Room Header */}
        <div className="glass border-b border-border/30 px-4 py-3 flex items-center gap-3">
          <Link to="/rooms" aria-label="Back to rooms">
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
            <h2 className="font-display text-sm font-medium truncate">{room.name}</h2>
            <p className="font-ui text-xs text-muted-foreground truncate">{room.shortDescription}</p>
          </div>
          <Button
            variant={showMembers ? "gothic" : "gothic-ghost"}
            size="icon-sm"
            title="Active speakers"
            aria-label="Toggle active speakers"
            onClick={() => {
              setShowMembers((s) => !s);
              setShowMenu(false);
            }}
          >
            <Users className="w-4 h-4" />
          </Button>
          <div className="relative">
            <Button
              variant="gothic-ghost"
              size="icon-sm"
              title="More options"
              aria-label="Room options"
              onClick={() => {
                setShowMenu((s) => !s);
                setShowMembers(false);
              }}
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
            {showMenu && (
              <div className="absolute right-0 top-10 z-30 w-48 glass rounded-xl p-1.5 shadow-elevated border border-border">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg font-ui text-xs text-foreground hover:bg-secondary text-left"
                >
                  <Link2 className="w-3.5 h-3.5 text-muted-foreground" />
                  Copy room link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowGuidelines(true);
                    setShowMenu(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg font-ui text-xs text-foreground hover:bg-secondary text-left"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-muted-foreground" />
                  Room guidelines
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Daily Prompt Banner */}
        <div className="px-4 py-3 bg-primary/5 border-b border-primary/10">
          <p className="font-body text-xs text-primary/90 italic">
            Today&apos;s prompt: {room.prompts[new Date().getDay() % room.prompts.length]}
          </p>
        </div>

        {/* Active Speakers Drawer */}
        {showMembers && (
          <div className="border-b border-border bg-card/95 px-4 py-3 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <p className="font-ui text-xs uppercase tracking-wider text-muted-foreground">
                Recent speakers ({activeParticipants.length})
              </p>
              <button
                type="button"
                onClick={() => setShowMembers(false)}
                aria-label="Close speakers list"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {activeParticipants.length === 0 ? (
              <p className="font-body text-xs text-muted-foreground">No one has spoken yet tonight.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {activeParticipants.map((p) => (
                  <Link
                    key={p.userId}
                    to={`/profile/${encodeURIComponent(p.username)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary border border-border font-ui text-xs hover:border-primary/50 transition-colors"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: colorForUser(p.userId) }}
                    />
                    <span>{p.username}</span>
                    <span className="text-muted-foreground">({p.count})</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-gothic">
          {loading && (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-muted" />
                  <div className="h-10 bg-muted rounded-2xl w-1/2" />
                </div>
              ))}
            </div>
          )}

          {!loading && visibleMessages.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Hash className="w-10 h-10 mx-auto mb-4 opacity-20" />
              <p className="font-body">Be the first to speak in {room.name}.</p>
            </div>
          )}

          {visibleMessages.map((msg) => {
            const isMe = msg.user_id === user?.id;
            const color = colorForUser(msg.user_id);
            return (
              <div key={msg.id} className={`group flex gap-3 animate-fade-in ${isMe ? "flex-row-reverse" : ""}`}>
                <Link
                  to={`/profile/${encodeURIComponent(msg.username)}`}
                  className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs font-semibold"
                  style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                >
                  {(msg.username[0] || "?").toUpperCase()}
                </Link>
                <div className={`max-w-[75%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                  {!isMe && (
                    <div className="flex items-center gap-2 px-1">
                      <Link
                        to={`/profile/${encodeURIComponent(msg.username)}`}
                        className="font-ui text-xs text-muted-foreground hover:text-primary transition-colors"
                      >
                        {msg.username}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleReportMessage(msg)}
                        title="Report message"
                        aria-label={`Report message from ${msg.username}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground/70 hover:text-destructive transition-opacity"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBlockUser(msg.user_id, msg.username)}
                        title={`Block ${msg.username}`}
                        aria-label={`Block ${msg.username}`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-muted-foreground/70 hover:text-destructive transition-opacity"
                      >
                        <Ban className="w-3 h-3" />
                      </button>
                    </div>
                  )}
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

        {/* Input Area */}
        <div
          className="glass border-t border-border/30 px-4 py-3"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          {showEmojiHint && user && (
            <div className="flex gap-1 mb-2 overflow-x-auto scrollbar-gothic pb-1">
              {EMOJI_SHORTCUTS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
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
                aria-label="Toggle emoji shortcuts"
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
                placeholder={user ? `Speak your mind in ${room.name}...` : "Sign in to join the conversation"}
                disabled={!user || sending}
                maxLength={2000}
                className="bg-muted/50 border-border/50 focus:border-primary/50 font-body pr-4"
              />
            </div>
            <Button
              variant="gothic"
              size="icon-sm"
              onClick={() => sendMessage()}
              disabled={!input.trim() || !user || sending}
              className="h-9 w-9 flex-shrink-0"
              title="Send message"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          {!user && (
            <p className="font-ui text-xs text-muted-foreground text-center mt-2">
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>{" "}
              to join the conversation
            </p>
          )}
        </div>

        {/* Room Guidelines Modal */}
        {showGuidelines && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setShowGuidelines(false)}
          >
            <div className="absolute inset-0 bg-background/85" onClick={() => setShowGuidelines(false)} />
            <div className="relative glass rounded-2xl p-6 w-full max-w-md shadow-elevated animate-fade-in">
              <h3 className="font-display text-2xl mb-2">Vesper Room Guidelines</h3>
              <ul className="space-y-2 font-body text-sm text-muted-foreground mb-5 list-disc pl-5">
                <li>Keep conversation thoughtful and respectful—no harassment, hate speech, or spam.</li>
                <li>Protect your privacy; never share sensitive personal or financial information.</li>
                <li>Use the flag or block buttons next to any message to hide disruptive users.</li>
              </ul>
              <Button variant="gothic-outline" size="sm" onClick={() => setShowGuidelines(false)} className="w-full">
                Got it
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
