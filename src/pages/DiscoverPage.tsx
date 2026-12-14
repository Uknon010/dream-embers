import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Compass, Shuffle, MessageCircle, User, Sparkles, Moon, Coffee, Music, Brain, Gamepad2, BookOpen, Search, UserPlus, UserCheck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link, useNavigate } from "react-router-dom";
import SkillBadge from "@/components/SkillBadge";
import TierBanner from "@/components/TierBanner";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { SKILLS } from "@/lib/skillSystem";
import { useAuth } from "@/contexts/AuthContext";
import { getBlockedUserIds, syncBlockedUserIds } from "@/lib/safety";

const FALLBACK_PROMPTS = [
  "What's a book, record, or game you wish you could experience again for the first time?",
  "What quiet habit has made your nights noticeably better lately?",
  "If you could ask a room of strangers one honest question tonight, what would it be?",
];

type Profile = {
  user_id: string;
  username: string;
  bio: string | null;
  interests: string[] | null;
};

type UserSkill = {
  user_id: string;
  skill_name: string;
  level: number;
  xp: number;
};

const INTEREST_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Philosophy: Brain,
  Music: Music,
  Gaming: Gamepad2,
  "Late Night": Moon,
  Coffee: Coffee,
  Anime: Sparkles,
  Tech: BookOpen,
  Poetry: Sparkles,
  Technology: BookOpen,
};

const colorForUser = (userId: string) => {
  const colors = ["#b37a6d", "#81947f", "#a49478", "#91867a", "#7f9096", "#b08a76", "#d4845a", "#9b8868"];
  const idx = userId.charCodeAt(0) % colors.length;
  return colors[idx];
};

export default function DiscoverPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [promptIndex, setPromptIndex] = useState(0);
  const [conversationPrompts, setConversationPrompts] = useState<string[]>(FALLBACK_PROMPTS);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [skillsMap, setSkillsMap] = useState<Map<string, UserSkill[]>>(new Map());
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [search, setSearch] = useState("");
  const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
  const [followLoading, setFollowLoading] = useState<Set<string>>(new Set());
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => getBlockedUserIds());

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    void loadPeople();
    void loadConversationPrompts();
    if (user) {
      void loadFollowing();
      void syncBlockedUserIds(user.id).then(setBlockedIds);
    }
  }, [user]);

  const loadConversationPrompts = async () => {
    const { data, error } = await supabase
      .from("prompts")
      .select("question")
      .order("active_date", { ascending: false, nullsFirst: false })
      .limit(30);

    const next = !error && data && data.length > 0 ? data.map((prompt) => prompt.question) : FALLBACK_PROMPTS;
    setConversationPrompts(next);
    setPromptIndex(0);
  };

  const loadPeople = async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    const { data: profileData } = await supabase
      .from("profiles")
      .select("user_id, username, bio, interests")
      .order("created_at", { ascending: false })
      .limit(30);

    if (profileData && profileData.length > 0) {
      const filtered = user ? profileData.filter((p) => p.user_id !== user.id) : profileData;
      setProfiles(filtered);

      const userIds = filtered.map((p) => p.user_id);
      if (userIds.length > 0) {
        const { data: skillsData } = await supabase
          .from("user_skills")
          .select("user_id, skill_name, level, xp")
          .in("user_id", userIds)
          .order("level", { ascending: false });

        if (skillsData) {
          const map = new Map<string, UserSkill[]>();
          for (const s of skillsData) {
            if (!map.has(s.user_id)) map.set(s.user_id, []);
            map.get(s.user_id)!.push(s);
          }
          setSkillsMap(map);
        }
      }
    } else {
      setProfiles([]);
    }
    setLoading(false);
  };

  const loadFollowing = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_follows")
      .select("following_id")
      .eq("follower_id", user.id);
    if (data) setFollowingIds(new Set(data.map((f) => f.following_id)));
  };

  const toggleFollow = async (targetUserId: string) => {
    if (!user) return;
    setFollowLoading((s) => new Set(s).add(targetUserId));
    const isFollowing = followingIds.has(targetUserId);
    if (isFollowing) {
      await supabase.from("user_follows").delete().eq("follower_id", user.id).eq("following_id", targetUserId);
      setFollowingIds((s) => { const n = new Set(s); n.delete(targetUserId); return n; });
    } else {
      await supabase.from("user_follows").insert({ follower_id: user.id, following_id: targetUserId });
      setFollowingIds((s) => new Set(s).add(targetUserId));
    }
    setFollowLoading((s) => { const n = new Set(s); n.delete(targetUserId); return n; });
  };

  const nextPrompt = () => setPromptIndex((i) => (i + 1) % Math.max(conversationPrompts.length, 1));

  const filtered = profiles.filter((p) =>
    !blockedIds.has(p.user_id) && (
      !search ||
      p.username.toLowerCase().includes(search.toLowerCase()) ||
      (p.bio ?? "").toLowerCase().includes(search.toLowerCase())
    )
  );

  const handleRandomMatch = () => {
    if (filtered.length > 0) {
      const random = filtered[Math.floor(Math.random() * filtered.length)];
      navigate(`/messages/${random.username}`);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-10">
          <h1 className="font-display text-3xl font-semibold mb-2">Discover</h1>
          <p className="font-body text-muted-foreground">Wander. Stumble upon kindred spirits.</p>
        </div>

        {/* Conversation Starter */}
        <div className="glass rounded-2xl p-6 mb-10 border border-primary/15 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full -translate-y-20 translate-x-20 pointer-events-none" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-ui text-xs uppercase tracking-widest text-primary">Conversation Starter</span>
            </div>
            <p className="font-body text-xl leading-relaxed mb-5 italic">
              {conversationPrompts.length > 0
                ? `“${conversationPrompts[promptIndex]}”`
                : "A conversation prompt will appear here when one is available."}
            </p>
            <div className="flex gap-3 flex-wrap">
              <Button variant="gothic" size="sm" onClick={nextPrompt} disabled={conversationPrompts.length < 2}>
                <Shuffle className="w-3 h-3 mr-1" /> New Prompt
              </Button>
              <Link to="/community">
                <Button variant="gothic-outline" size="sm">
                  <MessageCircle className="w-3 h-3 mr-1" /> Post to Board
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search wanderers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-muted/50 border-border/50 font-ui"
          />
        </div>

        {/* People Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl">Wanderers</h2>
            <Button variant="gothic-outline" size="sm" onClick={loadPeople} disabled={loading}>
              <Shuffle className="w-3 h-3 mr-1" /> Refresh
            </Button>
          </div>

          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass rounded-2xl p-5 animate-pulse">
                  <div className="flex gap-3 mb-3">
                    <div className="w-12 h-12 rounded-full bg-muted flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-muted rounded w-24" />
                      <div className="h-3 bg-muted rounded w-16" />
                    </div>
                  </div>
                  <div className="h-3 bg-muted rounded w-full mb-1" />
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
              ))}
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="text-center py-20 text-muted-foreground">
              <Moon className="w-10 h-10 mx-auto mb-4 opacity-30" />
              <p className="font-body">{search ? "No wanderers match your search." : "No wanderers here yet. Be the first!"}</p>
              {search && (
                <button onClick={() => setSearch("")} className="mt-3 font-ui text-xs text-primary hover:underline">
                  Clear search
                </button>
              )}
            </div>
          )}

          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((person) => {
                const skills = skillsMap.get(person.user_id) ?? [];
                const highestSkillLevel = skills.length > 0 ? Math.max(...skills.map((s) => s.level)) : 1;
                const color = colorForUser(person.user_id);
                const isFollowing = followingIds.has(person.user_id);
                const isLoadingFollow = followLoading.has(person.user_id);
                return (
                  <div key={person.user_id} className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300 group flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <Link to={`/profile/${person.username}`}>
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center font-display text-sm font-semibold flex-shrink-0 hover:scale-105 transition-transform"
                          style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}30` }}
                        >
                          {person.username[0].toUpperCase()}
                        </div>
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link to={`/profile/${person.username}`} className="hover:text-primary transition-colors">
                            <p className="font-ui text-sm font-medium">{person.username}</p>
                          </Link>
                          {skills.length > 0 && (
                            <TierBanner highestLevel={highestSkillLevel} username={person.username} size="sm" />
                          )}
                        </div>
                        {person.interests && person.interests.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {person.interests.slice(0, 3).map((interest) => {
                              const Icon = INTEREST_ICONS[interest] ?? Sparkles;
                              return (
                                <span key={interest} className="flex items-center gap-0.5 font-ui text-[10px] text-muted-foreground capitalize">
                                  <Icon className="w-2.5 h-2.5" />
                                  {interest}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>

                    {person.bio && (
                      <p className="font-body text-sm text-muted-foreground leading-relaxed line-clamp-2">{person.bio}</p>
                    )}

                    {skills.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {skills.slice(0, 3).map((skill) => {
                          const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                          if (!skillDef) return null;
                          return (
                            <SkillBadge
                              key={skill.skill_name}
                              skillName={skillDef.label}
                              skillIcon={skillDef.icon}
                              skillColor={skillDef.color}
                              level={skill.level}
                              size="sm"
                            />
                          );
                        })}
                      </div>
                    )}

                    <div className="flex gap-2 mt-auto pt-2 border-t border-border/20">
                      {user && (
                        <Button
                          variant={isFollowing ? "gothic" : "gothic-outline"}
                          size="sm"
                          onClick={() => toggleFollow(person.user_id)}
                          disabled={isLoadingFollow}
                          className="flex-shrink-0"
                        >
                          {isLoadingFollow ? (
                            <div className="w-3 h-3 border border-current/30 border-t-current rounded-full animate-spin" />
                          ) : isFollowing ? (
                            <><UserCheck className="w-3 h-3 mr-1" /> Following</>
                          ) : (
                            <><UserPlus className="w-3 h-3 mr-1" /> Follow</>
                          )}
                        </Button>
                      )}
                      <Link to={`/messages/${person.username}`} className="flex-1">
                        <Button variant="gothic" size="sm" className="w-full">
                          <MessageCircle className="w-3 h-3 mr-1" /> Message
                        </Button>
                      </Link>
                      <Link to={`/profile/${person.username}`}>
                        <Button variant="gothic-outline" size="sm">
                          <User className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Random Chat CTA */}
        <div className="glass rounded-2xl p-6 text-center border border-primary/15">
          <Compass className="w-8 h-8 text-primary mx-auto mb-3 animate-float" />
          <h3 className="font-display text-lg mb-2">Random Encounter</h3>
          <p className="font-body text-sm text-muted-foreground mb-4">
            Match with a random wanderer. See where the conversation goes.
          </p>
          <Button
            variant="gothic"
            size="default"
            onClick={handleRandomMatch}
            disabled={filtered.length === 0 || loading}
          >
            <Shuffle className="w-4 h-4 mr-2" />
            Random Match
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
