import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Camera, Edit3, Save, X, Moon, Sparkles, Music, Brain, Gamepad2, Coffee, BookOpen, Plus, Trash2, Trophy, Star, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import SkillBadge from "@/components/SkillBadge";
import TierBanner from "@/components/TierBanner";
import { SKILLS, getTierForLevel, TIERS } from "@/lib/skillSystem";

const ALL_INTERESTS = [
  { id: "philosophy", label: "Philosophy", icon: Brain },
  { id: "music", label: "Music", icon: Music },
  { id: "gaming", label: "Gaming", icon: Gamepad2 },
  { id: "anime", label: "Anime", icon: Sparkles },
  { id: "tech", label: "Technology", icon: BookOpen },
  { id: "coffee", label: "Slow Living", icon: Coffee },
  { id: "poetry", label: "Poetry", icon: Moon },
  { id: "night", label: "Late Night", icon: Moon },
];

type UserSkill = {
  id: string;
  skill_name: string;
  level: number;
  xp: number;
};

export default function ProfilePage() {
  const { user, profile: authProfile, signOut } = useAuth();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "skills" | "perks">("overview");
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [addingSkill, setAddingSkill] = useState(false);
  const [selectedNewSkill, setSelectedNewSkill] = useState(SKILLS[0].name);
  const [postCount, setPostCount] = useState<number>(0);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [profile, setProfile] = useState({
    username: authProfile?.username ?? "",
    bio: authProfile?.bio ?? "",
    interests: (authProfile?.interests ?? []) as string[],
  });
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    if (authProfile) {
      const p = {
        username: authProfile.username,
        bio: authProfile.bio ?? "",
        interests: (authProfile.interests ?? []) as string[],
      };
      setProfile(p);
      setDraft(p);
    }
  }, [authProfile]);

  useEffect(() => {
    if (user) {
      loadSkills();
      loadPostCount();
    }
  }, [user]);

  const loadSkills = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_skills")
      .select("*")
      .eq("user_id", user.id)
      .order("level", { ascending: false });
    if (data) setUserSkills(data);
  };

  const loadPostCount = async () => {
    if (!user) return;
    const [postsRes, followersRes, followingRes] = await Promise.all([
      supabase.from("posts").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("user_follows").select("id", { count: "exact", head: true }).eq("following_id", user.id),
      supabase.from("user_follows").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
    ]);
    setPostCount(postsRes.count ?? 0);
    setFollowerCount(followersRes.count ?? 0);
    setFollowingCount(followingRes.count ?? 0);
  };

  const addSkill = async () => {
    if (!user) return;
    const existing = userSkills.find((s) => s.skill_name === selectedNewSkill);
    if (existing) {
      toast({ title: "Skill already tracked", description: "You're already tracking this skill." });
      return;
    }
    const { data, error } = await supabase
      .from("user_skills")
      .insert({ user_id: user.id, skill_name: selectedNewSkill, level: 1, xp: 0 })
      .select()
      .single();
    if (!error && data) {
      setUserSkills([...userSkills, data]);
      setAddingSkill(false);
      toast({ title: "Skill added!", description: `${selectedNewSkill} tracking started at Level 1.` });
    }
  };

  const removeSkill = async (skillId: string) => {
    await supabase.from("user_skills").delete().eq("id", skillId);
    setUserSkills(userSkills.filter((s) => s.id !== skillId));
  };

  const levelUpSkill = async (skill: UserSkill) => {
    if (skill.level >= 20) {
      toast({ title: "Max level reached!", description: "You've achieved Legend status in this skill!" });
      return;
    }
    const newLevel = skill.level + 1;
    const { error } = await supabase
      .from("user_skills")
      .update({ level: newLevel, xp: 0 })
      .eq("id", skill.id);
    if (!error) {
      setUserSkills(userSkills.map((s) => s.id === skill.id ? { ...s, level: newLevel, xp: 0 } : s));
      const tier = getTierForLevel(newLevel);
      toast({
        title: `Level Up! ${tier.badge} ${tier.name}`,
        description: `${skill.skill_name} is now Level ${newLevel}!`,
      });
    }
  };

  const highestLevel = userSkills.length > 0 ? Math.max(...userSkills.map((s) => s.level)) : 1;

  const toggleInterest = (id: string) => {
    setDraft((d) => ({
      ...d,
      interests: d.interests.includes(id) ? d.interests.filter((i) => i !== id) : [...d.interests, id],
    }));
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ username: draft.username, bio: draft.bio, interests: draft.interests })
      .eq("user_id", user.id);
    if (error) {
      toast({ title: "Error saving profile", description: error.message, variant: "destructive" });
    } else {
      setProfile(draft);
      toast({ title: "Profile saved ✨" });
      setEditing(false);
    }
    setSaving(false);
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })
    : "Recently";

  const availableSkills = SKILLS.filter((s) => !userSkills.find((us) => us.skill_name === s.name));

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Profile Header Card */}
        <div className="glass rounded-2xl mb-6 relative overflow-hidden">
          <div className="h-20 bg-gradient-to-r from-primary/20 via-primary/10 to-accent/10 relative">
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 30% 50%, hsl(270 40% 40% / 0.3) 0%, transparent 70%)" }} />
          </div>

          <div className="px-6 pb-6 -mt-10 relative">
            <div className="flex items-end justify-between mb-4">
              {/* Avatar */}
              <div className="relative">
                <div
                  className="w-20 h-20 rounded-full bg-primary/20 border-4 border-background flex items-center justify-center font-display text-3xl text-primary transition-all duration-300"
                  style={{
                    boxShadow: userSkills.length > 0 ? `0 0 20px ${getTierForLevel(highestLevel).glowColor}` : undefined,
                  }}
                >
                  {profile.username ? profile.username[0].toUpperCase() : "?"}
                </div>
                {editing && (
                  <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary border-2 border-background flex items-center justify-center">
                    <Camera className="w-3 h-3 text-primary-foreground" />
                  </button>
                )}
              </div>

              {/* Actions */}
              {!editing ? (
                <div className="flex gap-2 mb-2">
                  <Button variant="gothic-outline" size="sm" onClick={() => setEditing(true)}>
                    <Edit3 className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button variant="gothic-ghost" size="sm" onClick={signOut}>Sign Out</Button>
                </div>
              ) : (
                <div className="flex gap-2 mb-2">
                  <Button variant="gothic-ghost" size="sm" onClick={() => { setDraft(profile); setEditing(false); }} disabled={saving}>
                    <X className="w-3 h-3" />
                  </Button>
                  <Button variant="gothic" size="sm" onClick={save} disabled={saving}>
                    {saving ? <div className="w-3 h-3 border border-primary-foreground/50 border-t-primary-foreground rounded-full animate-spin" /> : <><Save className="w-3 h-3 mr-1" />Save</>}
                  </Button>
                </div>
              )}
            </div>

            {/* Name + tier */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
              {editing ? (
                <Input
                  value={draft.username}
                  onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                  className="font-display text-xl bg-muted/50 border-border/50 max-w-[200px]"
                />
              ) : (
                <h1 className="font-display text-2xl">{profile.username || "Wanderer"}</h1>
              )}
              {userSkills.length > 0 && (
                <TierBanner highestLevel={highestLevel} username={profile.username} size="sm" />
              )}
            </div>

            <p className="font-ui text-xs text-muted-foreground mb-3">Member since {memberSince}</p>

            {/* Stats row */}
            <div className="flex gap-5 flex-wrap">
              {[
                { label: "Posts", value: postCount.toString() },
                { label: "Followers", value: followerCount.toString() },
                { label: "Following", value: followingCount.toString() },
                { label: "Skills", value: userSkills.length.toString() },
                { label: "Max Level", value: userSkills.length > 0 ? highestLevel.toString() : "—" },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="font-display text-xl font-semibold">{stat.value}</p>
                  <p className="font-ui text-xs text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 mb-6 glass rounded-xl p-1">
          {[
            { id: "overview", label: "Overview" },
            { id: "skills", label: `Skills ${userSkills.length > 0 ? `(${userSkills.length})` : ""}` },
            { id: "perks", label: "Perks & Tiers" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 py-2 px-3 rounded-lg font-ui text-xs transition-all duration-200 ${
                activeTab === tab.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Bio */}
            <div className="glass rounded-2xl p-6">
              <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3 block">About</Label>
              {editing ? (
                <Textarea
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  className="bg-muted/50 border-border/50 font-body resize-none"
                  rows={4}
                  placeholder="Tell the community about yourself..."
                />
              ) : (
                <p className="font-body text-base leading-relaxed text-muted-foreground">
                  {profile.bio || "No bio yet. Tell the community about yourself."}
                </p>
              )}
            </div>

            {/* Interests */}
            <div className="glass rounded-2xl p-6">
              <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 block">Interests</Label>
              <div className="flex flex-wrap gap-2">
                {ALL_INTERESTS.map((interest) => {
                  const active = (editing ? draft : profile).interests.includes(interest.id);
                  return (
                    <button
                      key={interest.id}
                      onClick={() => editing && toggleInterest(interest.id)}
                      disabled={!editing}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs transition-all duration-200 ${
                        active ? "bg-primary/20 text-primary border border-primary/40" : "bg-secondary/50 text-muted-foreground border border-border/30"
                      } ${editing ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
                    >
                      <interest.icon className="w-3 h-3" />
                      {interest.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Top skills preview */}
            {userSkills.length > 0 && (
              <div className="glass rounded-2xl p-6">
                <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 block">Top Skills</Label>
                <div className="flex flex-wrap gap-2">
                  {userSkills.slice(0, 4).map((skill) => {
                    const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                    if (!skillDef) return null;
                    return (
                      <SkillBadge
                        key={skill.id}
                        skillName={skillDef.label}
                        skillEmoji={skillDef.emoji}
                        skillColor={skillDef.color}
                        level={skill.level}
                        xp={skill.xp}
                        size="sm"
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* SKILLS TAB */}
        {activeTab === "skills" && (
          <div className="space-y-4">
            {/* Add skill */}
            {addingSkill ? (
              <div className="glass rounded-2xl p-5 border border-primary/20">
                <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3 block">Add New Skill</Label>
                <div className="flex gap-2 flex-wrap mb-4">
                  {availableSkills.map((skill) => (
                    <button
                      key={skill.name}
                      onClick={() => setSelectedNewSkill(skill.name)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs transition-all duration-200 border ${
                        selectedNewSkill === skill.name
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border/30 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span>{skill.emoji}</span>
                      {skill.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="gothic" size="sm" onClick={addSkill}>
                    <Plus className="w-3 h-3 mr-1" /> Add Skill
                  </Button>
                  <Button variant="gothic-ghost" size="sm" onClick={() => setAddingSkill(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              availableSkills.length > 0 && (
                <button
                  onClick={() => setAddingSkill(true)}
                  className="w-full glass rounded-2xl p-4 flex items-center gap-3 hover:glow-border transition-all duration-300 border border-dashed border-border/40"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                    <Plus className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-body text-muted-foreground text-sm">Track a new skill...</span>
                </button>
              )
            )}

            {/* Skills list */}
            {userSkills.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Trophy className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
                <p className="font-body">No skills tracked yet. Start your journey!</p>
              </div>
            ) : (
              userSkills.map((skill) => {
                const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                if (!skillDef) return null;
                const tier = getTierForLevel(skill.level);
                return (
                  <div key={skill.id} className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <SkillBadge
                        skillName={skillDef.label}
                        skillEmoji={skillDef.emoji}
                        skillColor={skillDef.color}
                        level={skill.level}
                        xp={skill.xp}
                        size="md"
                        showProgress
                      />
                      <div className="flex gap-1 flex-shrink-0">
                        {skill.level < 20 && (
                          <Button
                            variant="gothic-outline"
                            size="sm"
                            onClick={() => levelUpSkill(skill)}
                            className="text-xs h-7"
                          >
                            <Star className="w-3 h-3 mr-1" /> Level Up
                          </Button>
                        )}
                        <Button
                          variant="gothic-ghost"
                          size="icon-sm"
                          onClick={() => removeSkill(skill.id)}
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    {/* Unlocked perks at this level */}
                    <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-border/20">
                      {tier.perks.slice(0, 2).map((perk) => (
                        <span key={perk} className="font-ui text-[10px] px-2 py-0.5 rounded-full" style={{ backgroundColor: `${tier.color}15`, color: tier.color, border: `1px solid ${tier.color}30` }}>
                          ✓ {perk}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* PERKS TAB */}
        {activeTab === "perks" && (
          <div className="space-y-4">
            <p className="font-body text-sm text-muted-foreground mb-2">
              Level up your skills to unlock new perks and titles. Each tier has exclusive benefits.
            </p>
            {TIERS.map((tier) => {
              const isUnlocked = highestLevel >= tier.minLevel;
              return (
                <div
                  key={tier.name}
                  className={`glass rounded-2xl p-5 transition-all duration-300 ${isUnlocked ? "border border-primary/10" : "opacity-50"}`}
                  style={isUnlocked ? { boxShadow: `0 0 20px ${tier.glowColor}` } : undefined}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-2xl">{tier.badge}</span>
                    <div>
                      <h3 className="font-display text-base font-semibold" style={{ color: tier.color }}>{tier.name}</h3>
                      <p className="font-ui text-xs text-muted-foreground">Levels {tier.minLevel}–{tier.maxLevel}</p>
                    </div>
                    {isUnlocked && (
                      <span className="ml-auto font-ui text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: `${tier.color}20`, color: tier.color }}>
                        Unlocked ✓
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {tier.perks.map((perk) => (
                      <div key={perk} className="flex items-center gap-2 font-ui text-xs text-muted-foreground">
                        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: tier.color }} />
                        {perk}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
