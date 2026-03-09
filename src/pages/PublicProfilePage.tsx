import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { MessageCircle, ArrowLeft, Trophy, BookOpen, Moon, Music, Brain, Gamepad2, Coffee, Sparkles, UserPlus, UserCheck, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import SkillBadge from "@/components/SkillBadge";
import TierBanner from "@/components/TierBanner";
import { SKILLS, getTierForLevel } from "@/lib/skillSystem";
import { useAuth } from "@/contexts/AuthContext";

type Profile = {
  username: string;
  bio: string;
  interests: string[];
  avatar_url: string | null;
  user_id: string;
};

type UserSkill = {
  id: string;
  skill_name: string;
  level: number;
  xp: number;
};

const INTEREST_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  philosophy: Brain,
  music: Music,
  gaming: Gamepad2,
  night: Moon,
  coffee: Coffee,
  anime: Sparkles,
  tech: BookOpen,
  poetry: Moon,
};

const colorForUsername = (username: string) => {
  const hues = [270, 220, 330, 250, 160, 200, 30, 15];
  const idx = (username.charCodeAt(0) + (username.charCodeAt(1) || 0)) % hues.length;
  return `hsl(${hues[idx]} 40% 55%)`;
};

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  useEffect(() => {
    if (username) loadProfile();
  }, [username]);

  const loadProfile = async () => {
    setLoading(true);
    const { data: profileData } = await supabase
      .from("profiles")
      .select("username, bio, interests, avatar_url, user_id")
      .eq("username", username)
      .maybeSingle();

    if (!profileData) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setProfile(profileData);

    const [skillsRes, followersRes, followingRes] = await Promise.all([
      supabase
        .from("user_skills")
        .select("*")
        .eq("user_id", profileData.user_id)
        .order("level", { ascending: false }),
      supabase
        .from("user_follows")
        .select("id", { count: "exact", head: true })
        .eq("following_id", profileData.user_id),
      supabase
        .from("user_follows")
        .select("id", { count: "exact", head: true })
        .eq("follower_id", profileData.user_id),
    ]);

    if (skillsRes.data) setSkills(skillsRes.data);
    setFollowerCount(followersRes.count ?? 0);
    setFollowingCount(followingRes.count ?? 0);

    // Check if current user follows this profile
    if (user && user.id !== profileData.user_id) {
      const { data: followData } = await supabase
        .from("user_follows")
        .select("id")
        .eq("follower_id", user.id)
        .eq("following_id", profileData.user_id)
        .maybeSingle();
      setIsFollowing(!!followData);
    }

    setLoading(false);
  };

  const toggleFollow = async () => {
    if (!user || !profile) return;
    setFollowLoading(true);
    if (isFollowing) {
      await supabase
        .from("user_follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("following_id", profile.user_id);
      setIsFollowing(false);
      setFollowerCount((c) => Math.max(0, c - 1));
    } else {
      await supabase
        .from("user_follows")
        .insert({ follower_id: user.id, following_id: profile.user_id });
      setIsFollowing(true);
      setFollowerCount((c) => c + 1);
    }
    setFollowLoading(false);
  };

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 py-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass rounded-2xl p-6 animate-pulse">
              <div className="h-4 bg-muted rounded w-32 mb-3" />
              <div className="h-3 bg-muted rounded w-full" />
            </div>
          ))}
        </div>
      </AppShell>
    );
  }

  if (notFound || !profile) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center text-muted-foreground">
          <Moon className="w-12 h-12 mx-auto mb-4 opacity-30 animate-float" />
          <h2 className="font-display text-2xl mb-2">Wanderer Not Found</h2>
          <p className="font-body">This soul hasn't joined Vesper yet.</p>
          <Link to="/discover" className="mt-6 inline-block">
            <Button variant="gothic-outline">Browse Wanderers</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const highestLevel = skills.length > 0 ? Math.max(...skills.map((s) => s.level)) : 1;
  const avatarColor = colorForUsername(profile.username);
  const tier = getTierForLevel(highestLevel);
  const isOwnProfile = user?.id === profile.user_id;

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link to="/discover">
          <Button variant="gothic-ghost" size="sm" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back
          </Button>
        </Link>

        {/* Profile header */}
        <div className="glass rounded-2xl mb-6 overflow-hidden">
          <div
            className="h-24 relative"
            style={{ background: `linear-gradient(135deg, ${avatarColor}20, ${tier.color}15)` }}
          >
            <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 30% 50%, ${avatarColor}20, transparent 70%)` }} />
          </div>
          <div className="px-6 pb-6 -mt-12 relative">
            <div className="flex items-end justify-between mb-4">
              <div
                className="w-20 h-20 rounded-full border-4 border-background flex items-center justify-center font-display text-3xl"
                style={{
                  backgroundColor: `${avatarColor}20`,
                  color: avatarColor,
                  boxShadow: skills.length > 0 ? `0 0 20px ${tier.glowColor}` : undefined,
                }}
              >
                {profile.username[0].toUpperCase()}
              </div>
              <div className="flex gap-2 mb-2">
                {!isOwnProfile && user && (
                  <Button
                    variant={isFollowing ? "gothic" : "gothic-outline"}
                    size="sm"
                    onClick={toggleFollow}
                    disabled={followLoading}
                  >
                    {isFollowing ? (
                      <><UserCheck className="w-3.5 h-3.5 mr-1.5" /> Following</>
                    ) : (
                      <><UserPlus className="w-3.5 h-3.5 mr-1.5" /> Follow</>
                    )}
                  </Button>
                )}
                {!isOwnProfile && (
                  <Link to={`/messages/${profile.username}`}>
                    <Button variant="gothic-outline" size="sm">
                      <MessageCircle className="w-3.5 h-3.5 mr-1.5" /> Message
                    </Button>
                  </Link>
                )}
                {isOwnProfile && (
                  <Link to="/profile">
                    <Button variant="gothic-outline" size="sm">Edit Profile</Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
              <h1 className="font-display text-2xl">{profile.username}</h1>
              {skills.length > 0 && (
                <TierBanner highestLevel={highestLevel} username={profile.username} size="sm" />
              )}
            </div>

            <div className="flex gap-5 mt-3">
              {[
                { label: "Followers", value: followerCount },
                { label: "Following", value: followingCount },
                { label: "Skills", value: skills.length },
                { label: "Max Level", value: skills.length > 0 ? highestLevel : "—" },
              ].map((s) => (
                <div key={s.label}>
                  <p className="font-display text-xl font-semibold">{s.value}</p>
                  <p className="font-ui text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <div className="glass rounded-2xl p-6 mb-6">
            <h3 className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3">About</h3>
            <p className="font-body text-base leading-relaxed text-muted-foreground">{profile.bio}</p>
          </div>
        )}

        {/* Interests */}
        {profile.interests && profile.interests.length > 0 && (
          <div className="glass rounded-2xl p-6 mb-6">
            <h3 className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4">Interests</h3>
            <div className="flex flex-wrap gap-2">
              {profile.interests.map((interest) => {
                const Icon = INTEREST_ICONS[interest] ?? Sparkles;
                return (
                  <span
                    key={interest}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs bg-secondary/50 text-muted-foreground border border-border/30 capitalize"
                  >
                    <Icon className="w-3 h-3" />
                    {interest}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Skills */}
        <div className="glass rounded-2xl p-6 mb-6">
          <h3 className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
            <Trophy className="w-3 h-3" /> Skills & Levels
          </h3>
          {skills.length === 0 ? (
            <p className="font-body text-sm text-muted-foreground">No skills tracked yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => {
                const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                if (!skillDef) return null;
                return (
                  <SkillBadge
                    key={skill.id}
                    skillName={skillDef.label}
                    skillEmoji={skillDef.emoji}
                    skillColor={skillDef.color}
                    level={skill.level}
                    size="sm"
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
