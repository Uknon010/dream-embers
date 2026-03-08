import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, MessageCircle, Share, MoreHorizontal, PenLine, Sparkles, TrendingUp, Clock, Moon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type Post = {
  id: string;
  user_id: string;
  username: string;
  content: string;
  tags: string[];
  like_count: number;
  comment_count: number;
  created_at: string;
  liked?: boolean;
};

const colorForUser = (userId: string) => {
  const hues = [270, 220, 330, 250, 160, 200, 30, 15];
  const idx = (userId.charCodeAt(0) + userId.charCodeAt(1)) % hues.length;
  return `hsl(${hues[idx]} 40% 55%)`;
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
};

const DAILY_PROMPT = "What's one small thing that brought you unexpected joy this week?";

export default function CommunityPage() {
  const { user, profile } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [newPost, setNewPost] = useState("");
  const [composing, setComposing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"community" | "trending" | "recent">("community");

  useEffect(() => {
    loadPosts();
    if (user) loadLikes();
  }, [user]);

  const loadPosts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (data) setPosts(data);
    setLoading(false);
  };

  const loadLikes = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("post_likes")
      .select("post_id")
      .eq("user_id", user.id);
    if (data) setLikedIds(new Set(data.map((l) => l.post_id)));
  };

  const toggleLike = async (post: Post) => {
    if (!user) return;
    const liked = likedIds.has(post.id);
    if (liked) {
      await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", user.id);
      await supabase.from("posts").update({ like_count: Math.max(0, post.like_count - 1) }).eq("id", post.id);
      setLikedIds((s) => { const n = new Set(s); n.delete(post.id); return n; });
      setPosts((ps) => ps.map((p) => p.id === post.id ? { ...p, like_count: Math.max(0, p.like_count - 1) } : p));
    } else {
      await supabase.from("post_likes").insert({ post_id: post.id, user_id: user.id });
      await supabase.from("posts").update({ like_count: post.like_count + 1 }).eq("id", post.id);
      setLikedIds((s) => new Set(s).add(post.id));
      setPosts((ps) => ps.map((p) => p.id === post.id ? { ...p, like_count: p.like_count + 1 } : p));
    }
  };

  const submitPost = async () => {
    if (!newPost.trim() || !user) return;
    const username = profile?.username ?? user.email?.split("@")[0] ?? "wanderer";
    const { data, error } = await supabase.from("posts").insert({
      user_id: user.id,
      username,
      content: newPost.trim(),
      tags: [],
    }).select().single();
    if (!error && data) {
      setPosts([data, ...posts]);
      setNewPost("");
      setComposing(false);
    }
  };

  const sortedPosts = activeTab === "trending"
    ? [...posts].sort((a, b) => b.like_count - a.like_count)
    : activeTab === "recent"
    ? [...posts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    : posts;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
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
          <p className="font-body text-base mb-3 leading-relaxed">"{DAILY_PROMPT}"</p>
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs text-muted-foreground">{posts.length} voices today</span>
            <Button variant="gothic-outline" size="sm" onClick={() => { setComposing(true); setNewPost(DAILY_PROMPT + "\n\n"); }}>
              Respond
            </Button>
          </div>
        </div>

        {/* Compose */}
        {composing ? (
          <div className="glass rounded-2xl p-5 mb-6 border border-primary/20">
            <Textarea
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder="What's on your mind tonight?"
              className="bg-transparent border-0 resize-none font-body text-base focus-visible:ring-0 p-0 min-h-[100px]"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-border/30">
              <Button variant="gothic-ghost" size="sm" onClick={() => { setComposing(false); setNewPost(""); }}>
                Cancel
              </Button>
              <Button variant="gothic" size="sm" onClick={submitPost} disabled={!newPost.trim() || !user}>
                Post to Board
              </Button>
            </div>
          </div>
        ) : user ? (
          <button
            onClick={() => setComposing(true)}
            className="w-full glass rounded-2xl p-4 mb-6 flex items-center gap-3 text-left hover:glow-border transition-all duration-300"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <PenLine className="w-4 h-4 text-primary" />
            </div>
            <span className="font-body text-muted-foreground">Share something with the community...</span>
          </button>
        ) : null}

        {/* Tabs */}
        <div className="flex gap-1 mb-6 glass rounded-xl p-1">
          {[
            { id: "community", label: "Community", icon: Moon },
            { id: "trending", label: "Trending", icon: TrendingUp },
            { id: "recent", label: "Recent", icon: Clock },
          ].map((tab) => (
            <button
              key={tab.id}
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
              return (
                <div key={post.id} className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center font-display text-xs font-semibold"
                        style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                      >
                        {post.username[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-ui text-sm font-medium">{post.username}</p>
                        <p className="font-ui text-xs text-muted-foreground">{timeAgo(post.created_at)}</p>
                      </div>
                    </div>
                    <Button variant="gothic-ghost" size="icon-sm">
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </div>
                  <p className="font-body text-base leading-relaxed mb-4">{post.content}</p>
                  {post.tags.length > 0 && (
                    <div className="flex gap-2 flex-wrap mb-4">
                      {post.tags.map((tag) => (
                        <span key={tag} className="font-ui text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">#{tag}</span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-4 pt-3 border-t border-border/20">
                    <button
                      onClick={() => toggleLike(post)}
                      className={`flex items-center gap-1.5 font-ui text-xs transition-colors ${liked ? "text-accent" : "text-muted-foreground hover:text-foreground"}`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? "fill-accent text-accent" : ""}`} />
                      {post.like_count}
                    </button>
                    <button className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors">
                      <MessageCircle className="w-4 h-4" />
                      {post.comment_count}
                    </button>
                    <button className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto">
                      <Share className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {sortedPosts.length === 0 && (
              <div className="text-center py-20 text-muted-foreground">
                <Moon className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
                <p className="font-body">The board is quiet. Be the first to speak.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
