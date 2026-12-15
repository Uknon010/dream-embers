import { useState, useRef, useEffect, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EXIT_QUICK, SPRING_SETTLE, SPRING_SNAPPY } from "@/lib/motion";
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
  Check,
  ShieldAlert,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { findRoomById } from "@/lib/rooms";
import {
  blockUserAccount,
  getBlockedUserIds,
  submitSafetyReportRemote,
  syncBlockedUserIds,
} from "@/lib/safety";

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
  const [linkCopied, setLinkCopied] = useState(false);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => getBlockedUserIds());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const copyResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLinkCopied(false);
  }, [room?.id]);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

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
    if (!showMenu && !showMembers && !showGuidelines) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowMenu(false);
        setShowMembers(false);
        setShowGuidelines(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showMenu, showMembers, showGuidelines]);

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
    setShowMenu(false);
    if (!navigator.clipboard?.writeText) {
      toast({ title: "Could not copy link", variant: "destructive" });
      return;
    }
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => {
        setLinkCopied(true);
        if (copyResetTimerRef.current !== null) {
          window.clearTimeout(copyResetTimerRef.current);
        }
        copyResetTimerRef.current = window.setTimeout(() => {
          setLinkCopied(false);
        }, 2500);
        toast({ title: "Room link copied" });
      })
      .catch(() => toast({ title: "Could not copy link", variant: "destructive" }));
  };

  const handleReportMessage = async (msg: Message) => {
    if (isSupabaseConfigured && !user) {
      toast({ title: "Sign in to report messages" });
      return;
    }
    const result = await submitSafetyReportRemote(
      {
        targetType: "message",
        targetId: msg.id,
        targetUsername: msg.username,
        reason: `Reported from room ${room.id}`,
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
    toast({
      title: "Message reported",
      description: `Thanks for helping keep ${room.name} respectful.`,
    });
  };

  const handleBlockUser = async (userId: string, username: string) => {
    const result = await blockUserAccount(userId, user?.id);
    setBlockedIds(result.blockedIds);
    toast({
      title: `Blocked ${username}`,
      description: result.error
        ? "Hidden on this device, but couldn't sync to your account yet."
        : "Their messages are now hidden across your devices.",
    });
  };

  const todaysPrompt = room.prompts[new Date().getDay() % room.prompts.length];

  return (
    <AppShell noPadding>
      <div className="flex flex-col flex-1 min-h-0 relative">
        {/* Room Header */}
        <div className="border-b border-border/80 bg-card/90 backdrop-blur-md">
          <div className="max-w-3xl mx-auto px-3 sm:px-5 py-2.5 flex items-center gap-2.5 sm:gap-3">
            <Button asChild variant="gothic-ghost" size="icon-sm" className="shrink-0">
              <Link to="/rooms" aria-label="Back to rooms">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <div
              className="w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0 border border-border/80 bg-secondary/75 text-primary"
              aria-hidden="true"
            >
              <Hash className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-lg sm:text-xl leading-tight truncate">{room.name}</h1>
              <p className="font-ui text-xs text-muted-foreground truncate">{room.shortDescription}</p>
            </div>
            <Button
              variant={showMembers ? "gothic" : "gothic-ghost"}
              size="icon-sm"
              title="Recent speakers"
              aria-label="Toggle recent speakers"
              aria-pressed={showMembers}
              onClick={() => {
                setShowMembers((s) => !s);
                setShowMenu(false);
              }}
            >
              <Users className="w-4 h-4" />
            </Button>
            <div className="relative">
              <Button
                variant={showMenu ? "gothic-outline" : "gothic-ghost"}
                size="icon-sm"
                title="Room options"
                aria-label="Room options"
                aria-expanded={showMenu}
                onClick={() => {
                  setShowMenu((s) => !s);
                  setShowMembers(false);
                }}
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
              <AnimatePresence>
                {showMenu && (
                  <motion.div
                    key="room-options-menu"
                    role="menu"
                    initial={{ opacity: 0, scale: 0.94, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0, transition: SPRING_SNAPPY }}
                    exit={{ opacity: 0, scale: 0.95, y: -4, transition: EXIT_QUICK }}
                    className="absolute right-0 top-11 z-30 w-48 surface-elevated rounded-lg p-1.5 origin-top-right"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopyLink}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-ui text-xs text-foreground hover:bg-secondary/80 text-left transition-colors duration-200"
                    >
                      <Link2 className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                      Copy room link
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowGuidelines(true);
                        setShowMenu(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md font-ui text-xs text-foreground hover:bg-secondary/80 text-left transition-colors duration-200"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                      Room guidelines
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Daily Prompt Banner */}
        <div className="border-b border-border/65 bg-primary/[0.04]">
          <div className="max-w-3xl mx-auto px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
            <p className="font-body text-xs sm:text-sm text-foreground/85 leading-relaxed">
              <span className="font-ui text-[11px] text-primary mr-2">Tonight&apos;s prompt</span>
              <span className="font-display italic text-sm sm:text-[15px]">&ldquo;{todaysPrompt}&rdquo;</span>
            </p>
          </div>
        </div>

        {/* Active Speakers Drawer */}
        <AnimatePresence>
          {showMembers && (
            <motion.div
              key="speakers-drawer"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: SPRING_SETTLE }}
              exit={{ opacity: 0, y: -6, transition: EXIT_QUICK }}
              className="border-b border-border/80 bg-card/95"
            >
            <div className="max-w-3xl mx-auto px-4 sm:px-5 py-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <p className="font-ui text-xs text-muted-foreground tabular-nums">
                  Recent speakers · {activeParticipants.length}
                </p>
                <button
                  type="button"
                  onClick={() => setShowMembers(false)}
                  aria-label="Close speakers list"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/70 hover:text-foreground transition-colors duration-200"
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
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-secondary/65 border border-border/75 font-ui text-xs hover:border-primary/50 hover:text-foreground transition-colors duration-200"
                    >
                      <span>{p.username}</span>
                      <span className="text-muted-foreground tabular-nums">· {p.count}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto overscroll-contain scrollbar-gothic"
          aria-live="polite"
          aria-relevant="additions"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-5 py-5 space-y-5">
            {loading && (
              <div className="space-y-5 py-2" aria-label="Loading conversation">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`flex gap-3 ${i === 1 ? "flex-row-reverse" : ""}`}>
                    <div className="w-8 h-8 rounded-full bg-secondary/80 shrink-0" />
                    <div className={`space-y-2 ${i === 1 ? "w-48" : "w-64"}`}>
                      <div className="h-3 bg-secondary/60 rounded w-20" />
                      <div className="h-12 bg-card border border-border/60 rounded-xl w-full" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && visibleMessages.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING_SETTLE}
                className="py-16 sm:py-24 text-center max-w-md mx-auto space-y-3"
              >
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-border/80 bg-card text-primary/70">
                  <Hash className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <h2 className="font-display text-2xl text-foreground">The room is quiet for now.</h2>
                <p className="font-body text-sm leading-relaxed text-muted-foreground">
                  Start with tonight&apos;s prompt or leave a thought in {room.name} for the next person awake.
                </p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="gothic-outline"
                    size="sm"
                    onClick={handleCopyLink}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        Link copied
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                        Invite a friend
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            )}

            {visibleMessages.map((msg, idx) => {
              const isMe = msg.user_id === user?.id;
              const color = colorForUser(msg.user_id);
              const staggerDelay = idx < 10 ? idx * 0.02 : 0;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, x: isMe ? 12 : -12, y: 10 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ ...SPRING_SETTLE, delay: staggerDelay }}
                  className={`group flex gap-3 ${isMe ? "flex-row-reverse" : ""}`}
                >
                  <Link
                    to={`/profile/${encodeURIComponent(msg.username)}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display text-xs transition-opacity duration-200 hover:opacity-85"
                    style={{ backgroundColor: `${color}1f`, color, border: `1px solid ${color}38` }}
                  >
                    {(msg.username[0] || "?").toUpperCase()}
                  </Link>
                  <div className={`max-w-[82%] sm:max-w-[74%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                    {!isMe && (
                      <div className="flex items-center gap-2 px-1">
                        <Link
                          to={`/profile/${encodeURIComponent(msg.username)}`}
                          className="font-ui text-xs font-medium text-foreground/85 hover:text-primary transition-colors duration-200"
                        >
                          {msg.username}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleReportMessage(msg)}
                          title="Report message"
                          aria-label={`Report message from ${msg.username}`}
                          className="opacity-55 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-opacity duration-200"
                        >
                          <Flag className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBlockUser(msg.user_id, msg.username)}
                          title={`Block ${msg.username}`}
                          aria-label={`Block ${msg.username}`}
                          className="opacity-55 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1 text-muted-foreground hover:text-destructive transition-opacity duration-200"
                        >
                          <Ban className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div
                      className={`px-4 py-2.5 rounded-2xl font-body text-[15px] leading-relaxed break-words ${
                        isMe
                          ? "bg-primary/15 border border-primary/30 text-foreground rounded-tr-sm"
                          : "bg-card border border-border/80 text-foreground/95 rounded-tl-sm"
                      }`}
                    >
                      {msg.content}
                    </div>
                    <span className="font-ui text-[11px] tabular-nums text-muted-foreground/65 px-1">
                      {new Date(msg.created_at).toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div
          className="border-t border-border/80 bg-card/95 backdrop-blur-md"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <div className="max-w-3xl mx-auto px-3 sm:px-5 pt-3">
            <AnimatePresence>
              {showEmojiHint && user && (
                <motion.div
                  key="emoji-tray"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: SPRING_SNAPPY }}
                  exit={{ opacity: 0, y: 6, transition: EXIT_QUICK }}
                  className="flex gap-1 mb-2.5 overflow-x-auto no-scrollbar pb-1"
                >
                  {EMOJI_SHORTCUTS.map((emoji) => (
                    <motion.button
                      key={emoji}
                      type="button"
                      whileTap={{ scale: 0.88 }}
                      transition={SPRING_SNAPPY}
                      aria-label={`Insert ${emoji}`}
                      onClick={() => setInput((prev) => prev + emoji)}
                      className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-md hover:bg-secondary text-base transition-colors duration-200"
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="flex gap-2 items-center">
              {user && (
                <Button
                  variant={showEmojiHint ? "gothic-outline" : "gothic-ghost"}
                  size="icon"
                  onClick={() => setShowEmojiHint(!showEmojiHint)}
                  title="Emoji shortcuts"
                  aria-label="Toggle emoji shortcuts"
                  aria-pressed={showEmojiHint}
                  className={showEmojiHint ? "text-primary border-primary/50 shrink-0" : "shrink-0"}
                >
                  <Smile className="w-4 h-4" aria-hidden="true" />
                </Button>
              )}
              <div className="flex-1 relative">
                <Input
                  name="message"
                  autoComplete="off"
                  aria-label={`Message ${room.name}`}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                  placeholder={user ? `Write in ${room.name}…` : "Sign in to join the conversation"}
                  disabled={!user || sending}
                  maxLength={2000}
                  className="h-11 bg-secondary/45 border-border/80 focus:border-primary/60 font-body text-sm pr-4"
                />
              </div>
              <motion.div
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.03 }}
                transition={SPRING_SNAPPY}
                className="flex-shrink-0"
              >
                <Button
                  variant="gothic"
                  size="icon"
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || !user || sending}
                  className="h-11 w-11"
                  title="Send message"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </Button>
              </motion.div>
            </div>
            {!user && (
              <p className="font-ui text-xs text-muted-foreground text-center mt-2.5">
                <Link to="/login" className="text-primary hover:underline underline-offset-4">
                  Sign in
                </Link>{" "}
                to join the conversation
              </p>
            )}
          </div>
        </div>

        {/* Room Guidelines Modal */}
        <AnimatePresence>
          {showGuidelines && (
            <motion.div
              key="room-guidelines-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="room-guidelines-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.16 } }}
              exit={{ opacity: 0, transition: EXIT_QUICK }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
            >
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close room guidelines"
                className="absolute inset-0 bg-background/85 backdrop-blur-sm cursor-default"
                onClick={() => setShowGuidelines(false)}
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0, transition: SPRING_SETTLE }}
                exit={{ opacity: 0, scale: 0.96, y: 8, transition: EXIT_QUICK }}
                className="relative surface-elevated rounded-lg p-6 w-full max-w-md overscroll-contain"
              >
                <h2 id="room-guidelines-title" className="font-display text-2xl mb-3">Vesper room guidelines</h2>
                <ul className="space-y-2.5 font-body text-sm leading-relaxed text-muted-foreground mb-6 list-disc pl-5">
                  <li>Keep conversation thoughtful and respectful—no harassment, hate speech, or spam.</li>
                  <li>Protect your privacy; never share sensitive personal or financial information.</li>
                  <li>Use the flag or block controls next to any message to hide disruptive users.</li>
                </ul>
                <Button variant="gothic-outline" size="sm" onClick={() => setShowGuidelines(false)} className="w-full">
                  Got it
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}
