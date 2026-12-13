import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Heart,
  Inbox,
  MessageCircle,
  Share,
  PenLine,
  Sparkles,
  TrendingUp,
  Clock,
  Moon,
  ChevronDown,
  ChevronUp,
  Send,
  Trash2,
  Flag,
  Ban,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { blockUserId, getBlockedUserIds, submitSafetyReport } from "@/lib/safety";

type Post = {
  id: string;
  user_id: string;
  username: string;
  content: string;
  tags: string[] | null;
  like_count: number | null;
  comment_count: number | null;
  created_at: string;
};

type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  username: string;
  content: string;
  created_at: string;
};

type Reaction = {
  emoji: string;
  count: number;
  reacted: boolean;
};

const REACTION_EMOJIS = ["🔥", "❤️", "💭", "✨", "👻", "🌙"];

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = ((userId.charCodeAt(0) || 0) + (userId.charCodeAt(1) || 0)) % colors.length;
  return colors[idx];
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

const FALLBACK_PROMPT = "What's one small thing that brought you unexpected joy this week?";
const COMPOSER_CHIPS = [
  { label: "One-line check-in", text: "Daily check-in, one line: today feels " },
  { label: "After class/work vent", text: "One-line vent after class/work: " },
];

export default function CommunityPage() {
  const { hash } = useLocation();
  const [searchParams] = useSearchParams();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [newPost, setNewPost] = useState("");
  const [composing, setComposing] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [activeTab, setActiveTab] = useState<"community" | "waiting" | "trending" | "recent">("community");
  const [dailyPrompt, setDailyPrompt] = useState(FALLBACK_PROMPT);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [reactions, setReactions] = useState<Record<string, Record<string, Reaction>>>({});
  const [openReactionPickerId, setOpenReactionPickerId] = useState<string | null>(null);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => getBlockedUserIds());

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    void loadPosts();
    void loadDailyPrompt();
    if (user) void loadLikes();
  }, [user]);

  useEffect(() => {
    if (loading || !isSupabaseConfigured) return;
    const postId = hash ? decodeURIComponent(hash.slice(1)) : searchParams.get("post");
    if (!postId || !posts.some((post) => post.id === postId)) return;

    let active = true;
    setExpandedComments((current) => (current.has(postId) ? current : new Set(current).add(postId)));

    if (!comments[postId]) {
      supabase
        .from("post_comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true })
        .then(({ data }) => {
          if (active && data) {
            setComments((current) => (current[postId] ? current : { ...current, [postId]: data }));
          }
        });
    }

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(postId)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
    };
  }, [hash, searchParams, loading, posts, comments]);

  const loadDailyPrompt = async () => {
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase.from("prompts").select("question").eq("active_date", today).maybeSingle();
    if (data?.question) setDailyPrompt(data.question);
  };

  const loadReactions = async (postIds: string[]) => {
    const { data } = await supabase.from("post_reactions").select("*").in("post_id", postIds);
    if (!data) return;
    const map: Record<string, Record<string, Reaction>> = {};
    for (const row of data) {
      if (!map[row.post_id]) map[row.post_id] = {};
      if (!map[row.post_id][row.emoji]) {
        map[row.post_id][row.emoji] = { emoji: row.emoji, count: 0, reacted: false };
      }
      map[row.post_id][row.emoji].count += 1;
      if (user && row.user_id === user.id) {
        map[row.post_id][row.emoji].reacted = true;
      }
    }
    setReactions(map);
  };

  const loadPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) {
      toast({ title: "Couldn't load community posts", description: error.message, variant: "destructive" });
    } else if (data) {
      setPosts(data);
      if (data.length > 0) void loadReactions(data.map((p) => p.id));
    }
    setLoading(false);
  };

  const loadLikes = async () => {
    if (!user) return;
    const { data } = await supabase.from("post_likes").select("post_id").eq("user_id", user.id);
    if (data) setLikedIds(new Set(data.map((l) => l.post_id)));
  };

  const toggleLike = async (post: Post) => {
    if (!user) {
      toast({ title: "Sign in to like posts" });
      return;
    }
    if (likedIds.has(post.id)) {
      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", user.id);
      if (error) {
        toast({ title: "Could not update like", description: error.message, variant: "destructive" });
        return;
      }
      setLikedIds((s) => {
        const next = new Set(s);
        next.delete(post.id);
        return next;
      });
      setPosts((ps) =>
        ps.map((p) => (p.id === post.id ? { ...p, like_count: Math.max(0, (p.like_count ?? 0) - 1) } : p)),
      );
    } else {
      const { error } = await supabase.from("post_likes").insert({ post_id: post.id, user_id: user.id });
      if (error) {
        toast({ title: "Could not like post", description: error.message, variant: "destructive" });
        return;
      }
      setLikedIds((s) => new Set(s).add(post.id));
      setPosts((ps) => ps.map((p) => (p.id === post.id ? { ...p, like_count: (p.like_count ?? 0) + 1 } : p)));
    }
  };

  const toggleReaction = async (postId: string, emoji: string) => {
    if (!user) return;
    setOpenReactionPickerId(null);
    const current = reactions[postId]?.[emoji];
    if (current?.reacted) {
      const { error } = await supabase
        .from("post_reactions")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .eq("emoji", emoji);
      if (error) {
        toast({ title: "Could not remove reaction", description: error.message, variant: "destructive" });
        return;
      }
      setReactions((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          [emoji]: { emoji, count: Math.max(0, (current.count || 1) - 1), reacted: false },
        },
      }));
    } else {
      const { error } = await supabase
        .from("post_reactions")
        .insert({ post_id: postId, user_id: user.id, emoji });
      if (error) {
        toast({ title: "Could not add reaction", description: error.message, variant: "destructive" });
        return;
      }
      setReactions((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          [emoji]: { emoji, count: (current?.count ?? 0) + 1, reacted: true },
        },
      }));
    }
  };

  const submitPost = async () => {
    if (!newPost.trim() || !user || submittingPost) return;
    setSubmittingPost(true);
    const username = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { data, error } = await supabase
      .from("posts")
      .insert({
        user_id: user.id,
        username,
        content: newPost.trim(),
        tags: [],
      })
      .select()
      .single();
    if (error) {
      toast({ title: "Could not publish post", description: error.message, variant: "destructive" });
    } else if (data) {
      setPosts([data, ...posts]);
      setReactions((r) => ({ ...r, [data.id]: {} }));
      setNewPost("");
      setComposing(false);
      toast({ title: "Posted to the board" });
    }
    setSubmittingPost(false);
  };

  const deletePost = async (postId: string) => {
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) {
      toast({ title: "Could not delete post", description: error.message, variant: "destructive" });
      return;
    }
    setPosts((ps) => ps.filter((p) => p.id !== postId));
    toast({ title: "Post deleted" });
  };

  const toggleComments = async (postId: string) => {
    const isOpen = expandedComments.has(postId);
    if (isOpen) {
      setExpandedComments((s) => {
        const n = new Set(s);
        n.delete(postId);
        return n;
      });
    } else {
      setExpandedComments((s) => new Set(s).add(postId));
      if (!comments[postId]) {
        const { data } = await supabase
          .from("post_comments")
          .select("*")
          .eq("post_id", postId)
          .order("created_at", { ascending: true });
        if (data) setComments((c) => ({ ...c, [postId]: data }));
      }
    }
  };

  const submitComment = async (postId: string) => {
    const content = (commentInputs[postId] ?? "").trim();
    if (!content || !user) return;
    const username = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { data, error } = await supabase
      .from("post_comments")
      .insert({
        post_id: postId,
        user_id: user.id,
        username,
        content,
      })
      .select()
      .single();
    if (error) {
      toast({ title: "Could not send reply", description: error.message, variant: "destructive" });
      return;
    }
    if (data) {
      setComments((c) => ({ ...c, [postId]: [...(c[postId] ?? []), data] }));
      setCommentInputs((ci) => ({ ...ci, [postId]: "" }));
      setPosts((ps) =>
        ps.map((p) => (p.id === postId ? { ...p, comment_count: (p.comment_count ?? 0) + 1 } : p)),
      );
    }
  };

  const visiblePosts = posts.filter((p) => !blockedIds.has(p.user_id));

  const sortedPosts =
    activeTab === "waiting"
      ? visiblePosts.filter((post) => (post.comment_count ?? 0) === 0)
      : activeTab === "trending"
        ? [...visiblePosts].sort((a, b) => (b.like_count ?? 0) - (a.like_count ?? 0))
        : activeTab === "recent"
          ? [...visiblePosts].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
            )
          : visiblePosts;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold mb-2">Community Board</h1>
          <p className="font-body text-muted-foreground">Thoughts that drift through the night.</p>
        </div>

        {/* Daily Prompt */}
        <div className="glass rounded-2xl p-5 mb-6 border border-primary/20 bg-primary/5">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-ui text-xs uppercase tracking-widest text-primary">Daily Prompt</span>
          </div>
          <p className="font-body text-base mb-3 leading-relaxed">&ldquo;{dailyPrompt}&rdquo;</p>
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs text-muted-foreground">{visiblePosts.length} voices today</span>
            <Button
              variant="gothic-outline"
              size="sm"
              onClick={() => {
                if (!user) {
                  toast({ title: "Sign in to respond to the daily prompt" });
                  return;
                }
                setComposing(true);
                setNewPost(dailyPrompt + "\n\n");
              }}
            >
              Respond
            </Button>
          </div>
        </div>

        {/* Compose */}
        {composing ? (
          <div className="glass rounded-2xl p-5 mb-6 border border-primary/20">
            <div className="mb-3 flex flex-wrap gap-2" aria-label="Quick post prompts">
              {COMPOSER_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  aria-pressed={newPost === chip.text}
                  onClick={() => setNewPost(chip.text)}
                  className={`rounded-full border px-3 py-1.5 font-ui text-xs transition-colors ${
                    newPost === chip.text
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
            <Textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="What's on your mind tonight?"
              className="bg-transparent border-0 resize-none font-body text-base focus-visible:ring-0 p-0 min-h-[100px]"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-border/30">
              <Button
                variant="gothic-ghost"
                size="sm"
                onClick={() => {
                  setComposing(false);
                  setNewPost("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="gothic"
                size="sm"
                onClick={submitPost}
                disabled={!newPost.trim() || !user || submittingPost}
              >
                {submittingPost ? "Posting..." : "Post to Board"}
              </Button>
            </div>
          </div>
        ) : user ? (
          <button
            type="button"
            onClick={() => setComposing(true)}
            className="w-full glass rounded-2xl p-4 mb-6 flex items-center gap-3 text-left hover:glow-border transition-all duration-300"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <PenLine className="w-4 h-4 text-primary" />
            </div>
            <span className="font-body text-muted-foreground">Share something with the community...</span>
          </button>
        ) : (
          <div className="glass rounded-2xl p-4 mb-6 text-center">
            <p className="font-body text-sm text-muted-foreground">
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>{" "}
              to post to the board.
            </p>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 mb-6 glass rounded-xl p-1">
          {[
            { id: "community", label: "Community", icon: Moon },
            { id: "waiting", label: "Waiting for a reply", icon: Inbox },
            { id: "trending", label: "Trending", icon: TrendingUp },
            { id: "recent", label: "Recent", icon: Clock },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg font-ui text-xs transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <tab.icon className="w-3 h-3" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Posts */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-2xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-24 mb-3" />
                <div className="h-3 bg-muted rounded w-full mb-2" />
                <div className="h-3 bg-muted rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {sortedPosts.map((post) => {
              const color = colorForUser(post.user_id);
              const liked = likedIds.has(post.id);
              const commentsOpen = expandedComments.has(post.id);
              const postComments = (comments[post.id] ?? []).filter((c) => !blockedIds.has(c.user_id));
              const isMyPost = user?.id === post.user_id;
              const postReactions = reactions[post.id] ?? {};
              const activeReactions = Object.values(postReactions).filter((r) => r.count > 0);
              const pickerOpen = openReactionPickerId === post.id;

              return (
                <div
                  id={post.id}
                  key={post.id}
                  className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Link to={`/profile/${encodeURIComponent(post.username)}`}>
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center font-display text-xs font-semibold hover:scale-110 transition-transform"
                          style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                        >
                          {(post.username[0] || "?").toUpperCase()}
                        </div>
                      </Link>
                      <div>
                        <Link
                          to={`/profile/${encodeURIComponent(post.username)}`}
                          className="hover:text-primary transition-colors"
                        >
                          <p className="font-ui text-sm font-medium">{post.username}</p>
                        </Link>
                        <p className="font-ui text-xs text-muted-foreground">{timeAgo(post.created_at)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isMyPost ? (
                        <Button
                          variant="gothic-ghost"
                          size="icon-sm"
                          onClick={() => deletePost(post.id)}
                          aria-label="Delete post"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="gothic-ghost"
                            size="icon-sm"
                            aria-label="Report post"
                            title="Report post"
                            onClick={() => {
                              submitSafetyReport({
                                targetType: "post",
                                targetId: post.id,
                                targetUsername: post.username,
                                reason: "Reported from community board",
                              });
                              toast({ title: "Post reported" });
                            }}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="gothic-ghost"
                            size="icon-sm"
                            aria-label={`Block ${post.username}`}
                            title={`Block ${post.username}`}
                            onClick={() => {
                              setBlockedIds(blockUserId(post.user_id));
                              toast({ title: `Blocked ${post.username}` });
                            }}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Ban className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <p className="font-body text-base leading-relaxed mb-4 whitespace-pre-wrap break-words">
                    {post.content}
                  </p>

                  {post.tags && post.tags.length > 0 && (
                    <div className="flex gap-2 flex-wrap mb-4">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="font-ui text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Accessible click-toggle emoji reactions row */}
                  <div className="flex flex-wrap items-center gap-1.5 mb-3">
                    {activeReactions.map((r) => (
                      <button
                        key={r.emoji}
                        type="button"
                        onClick={() => user && toggleReaction(post.id, r.emoji)}
                        className={`flex items-center gap-1 px-2 py-0.5 rounded-full font-ui text-xs transition-all duration-150 border ${
                          r.reacted
                            ? "bg-primary/20 border-primary/40 text-primary scale-105"
                            : "bg-muted/50 border-border/30 text-muted-foreground hover:border-primary/30"
                        }`}
                      >
                        <span>{r.emoji}</span>
                        <span>{r.count}</span>
                      </button>
                    ))}
                    {user && (
                      <div className="relative">
                        <button
                          type="button"
                          aria-label="Add reaction"
                          aria-expanded={pickerOpen}
                          onClick={() => setOpenReactionPickerId(pickerOpen ? null : post.id)}
                          className="flex items-center gap-1 px-2 py-0.5 rounded-full font-ui text-xs border border-dashed border-border/40 text-muted-foreground hover:border-primary/40 hover:text-primary transition-all duration-150"
                        >
                          <Sparkles className="w-3 h-3" />
                        </button>
                        {pickerOpen && (
                          <div className="absolute bottom-full left-0 mb-2 flex gap-1 glass rounded-xl p-2 border border-primary/20 z-20 shadow-elevated">
                            {REACTION_EMOJIS.map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleReaction(post.id, emoji)}
                                className={`w-7 h-7 flex items-center justify-center rounded-lg text-base hover:bg-primary/20 transition-all ${
                                  postReactions[emoji]?.reacted ? "bg-primary/20" : ""
                                }`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action row */}
                  <div className="flex items-center gap-4 pt-3 border-t border-border/20">
                    <button
                      type="button"
                      onClick={() => toggleLike(post)}
                      className={`flex items-center gap-1.5 font-ui text-xs transition-all duration-200 ${
                        liked ? "text-accent scale-110" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <Heart className={`w-4 h-4 transition-all ${liked ? "fill-accent text-accent" : ""}`} />
                      {post.like_count}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleComments(post.id)}
                      className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {post.comment_count}
                      {commentsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      aria-label="Copy link to post"
                      onClick={() => {
                        const url = `${window.location.origin}/community?post=${encodeURIComponent(post.id)}`;
                        navigator.clipboard
                          .writeText(url)
                          .then(() => toast({ title: "Link copied" }))
                          .catch(() => toast({ title: "Could not copy link", variant: "destructive" }));
                      }}
                      className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto"
                    >
                      <Share className="w-3.5 h-3.5" />
                      Share
                    </button>
                  </div>

                  {/* Comments */}
                  {commentsOpen && (
                    <div className="mt-4 pt-4 border-t border-border/20 space-y-3">
                      {postComments.length === 0 ? (
                        <p className="font-body text-xs text-muted-foreground">No replies yet.</p>
                      ) : (
                        postComments.map((c) => (
                          <div key={c.id} className="flex gap-2.5 text-sm">
                            <span className="font-ui text-xs font-medium text-primary shrink-0">{c.username}</span>
                            <p className="font-body text-xs text-foreground/90 flex-1 break-words">{c.content}</p>
                            <span className="font-ui text-[10px] text-muted-foreground/60 shrink-0">
                              {timeAgo(c.created_at)}
                            </span>
                          </div>
                        ))
                      )}
                      {user && (
                        <div className="flex gap-2 pt-1">
                          <input
                            value={commentInputs[post.id] ?? ""}
                            onChange={(e) =>
                              setCommentInputs((ci) => ({ ...ci, [post.id]: e.target.value }))
                            }
                            onKeyDown={(e) => e.key === "Enter" && submitComment(post.id)}
                            placeholder="Write a reply..."
                            className="flex-1 bg-muted/50 border border-border/50 rounded-lg px-3 py-1.5 font-body text-xs focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                          />
                          <Button
                            variant="gothic"
                            size="icon-sm"
                            onClick={() => submitComment(post.id)}
                            disabled={!(commentInputs[post.id] ?? "").trim()}
                            className="h-8 w-8"
                            aria-label="Send reply"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {sortedPosts.length === 0 && (
              <div className="text-center py-20 text-muted-foreground">
                {activeTab === "waiting" ? (
                  <>
                    <Inbox className="w-10 h-10 mx-auto mb-4 opacity-30" />
                    <p className="font-body">Every post has a reply. Nicely done.</p>
                  </>
                ) : (
                  <>
                    <Moon className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
                    <p className="font-body">The board is quiet. Be the first to speak.</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
