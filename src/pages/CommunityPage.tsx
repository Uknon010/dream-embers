import { useState } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Heart, MessageCircle, Share, MoreHorizontal, PenLine, Sparkles, TrendingUp, Clock, Moon } from "lucide-react";

const POSTS = [
  {
    id: 1,
    author: "midnight_bloom",
    avatar: "M",
    color: "hsl(220 50% 55%)",
    time: "2h ago",
    content: "There's something deeply comforting about the way music can make you feel understood by a stranger who lived a century ago. Mozart knew.",
    likes: 47,
    comments: 12,
    liked: false,
    tags: ["music", "thoughts"],
  },
  {
    id: 2,
    author: "stargazer_77",
    avatar: "S",
    color: "hsl(270 40% 55%)",
    time: "4h ago",
    content: "Question for the community: Do you think it's possible to truly understand someone's inner world, or are we all fundamentally alone in our experience?",
    likes: 83,
    comments: 29,
    liked: false,
    tags: ["philosophy", "question"],
  },
  {
    id: 3,
    author: "drifting_soul",
    avatar: "D",
    color: "hsl(160 40% 45%)",
    time: "6h ago",
    content: "Just finished re-watching Neon Genesis Evangelion for the 4th time. The ending still wrecks me. Some art just refuses to let you go.",
    likes: 61,
    comments: 18,
    liked: true,
    tags: ["anime"],
  },
  {
    id: 4,
    author: "nocturn_e",
    avatar: "N",
    color: "hsl(330 40% 50%)",
    time: "8h ago",
    content: "The best conversations I've ever had happened between midnight and 3am with near strangers. There's something about that hour that strips away pretense.",
    likes: 129,
    comments: 34,
    liked: false,
    tags: ["late-night", "thoughts"],
  },
  {
    id: 5,
    author: "velvet_echo",
    avatar: "V",
    color: "hsl(200 45% 50%)",
    time: "1d ago",
    content: "Daily reminder: you're allowed to have an unproductive day. Rest is not laziness. The world will still be here tomorrow.",
    likes: 218,
    comments: 9,
    liked: false,
    tags: ["wellness"],
  },
];

const DAILY_PROMPT = {
  question: "What's one small thing that brought you unexpected joy this week?",
  responses: 142,
};

export default function CommunityPage() {
  const [posts, setPosts] = useState(POSTS);
  const [newPost, setNewPost] = useState("");
  const [composing, setComposing] = useState(false);
  const [activeTab, setActiveTab] = useState<"community" | "trending" | "recent">("community");

  const toggleLike = (id: number) => {
    setPosts(posts.map((p) =>
      p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p
    ));
  };

  const submitPost = () => {
    if (!newPost.trim()) return;
    const post = {
      id: Date.now(),
      author: "You",
      avatar: "Y",
      color: "hsl(250 45% 60%)",
      time: "just now",
      content: newPost.trim(),
      likes: 0,
      comments: 0,
      liked: false,
      tags: [],
    };
    setPosts([post, ...posts]);
    setNewPost("");
    setComposing(false);
  };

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
          <p className="font-body text-base mb-3 leading-relaxed">"{DAILY_PROMPT.question}"</p>
          <div className="flex items-center justify-between">
            <span className="font-ui text-xs text-muted-foreground">{DAILY_PROMPT.responses} responses</span>
            <Button variant="gothic-outline" size="sm" onClick={() => { setComposing(true); setNewPost(DAILY_PROMPT.question + "\n\n"); }}>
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
              <Button variant="gothic" size="sm" onClick={submitPost} disabled={!newPost.trim()}>
                Post to Board
              </Button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setComposing(true)}
            className="w-full glass rounded-2xl p-4 mb-6 flex items-center gap-3 text-left hover:glow-border transition-all duration-300"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <PenLine className="w-4 h-4 text-primary" />
            </div>
            <span className="font-body text-muted-foreground">Share something with the community...</span>
          </button>
        )}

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
        <div className="space-y-4">
          {posts.map((post) => (
            <div key={post.id} className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300">
              {/* Author */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center font-display text-xs font-semibold"
                    style={{ backgroundColor: `${post.color}20`, color: post.color, border: `1px solid ${post.color}30` }}
                  >
                    {post.avatar}
                  </div>
                  <div>
                    <p className="font-ui text-sm font-medium">{post.author}</p>
                    <p className="font-ui text-xs text-muted-foreground">{post.time}</p>
                  </div>
                </div>
                <Button variant="gothic-ghost" size="icon-sm">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </div>

              {/* Content */}
              <p className="font-body text-base leading-relaxed mb-4">{post.content}</p>

              {/* Tags */}
              {post.tags.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-4">
                  {post.tags.map((tag) => (
                    <span key={tag} className="font-ui text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-4 pt-3 border-t border-border/20">
                <button
                  onClick={() => toggleLike(post.id)}
                  className={`flex items-center gap-1.5 font-ui text-xs transition-colors ${
                    post.liked ? "text-accent" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${post.liked ? "fill-accent" : ""}`} />
                  {post.likes}
                </button>
                <button className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors">
                  <MessageCircle className="w-4 h-4" />
                  {post.comments}
                </button>
                <button className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto">
                  <Share className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
