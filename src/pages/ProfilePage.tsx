import { useState, useEffect, useRef } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Camera,
  Edit3,
  Save,
  X,
  Plus,
  Trophy,
  Trash2,
  BookOpen,
  Music2,
  Clapperboard,
  Gamepad2,
  Cpu,
  Coffee,
  Moon,
  Flame,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import SkillBadge from "@/components/SkillBadge";
import TierBanner from "@/components/TierBanner";
import { SKILLS, TIERS } from "@/lib/skillSystem";
import { sanitizeSafeUrl } from "@/lib/safety";

const ALL_INTERESTS = [
  { id: "philosophy", label: "Philosophy", icon: BookOpen },
  { id: "music", label: "Music", icon: Music2 },
  { id: "anime", label: "Anime", icon: Clapperboard },
  { id: "gaming", label: "Gaming", icon: Gamepad2 },
  { id: "tech", label: "Tech", icon: Cpu },
  { id: "coffee", label: "Coffee", icon: Coffee },
  { id: "late-night", label: "Late Night", icon: Moon },
  { id: "trending", label: "Trending", icon: Flame },
];

type UserSkill = {
  id: string;
  skill_name: string;
  level: number;
  xp: number;
};

export default function ProfilePage() {
  const { user, profile: authProfile, signOut, refreshProfile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "skills" | "perks">("overview");
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [addingSkill, setAddingSkill] = useState(false);
  const [selectedNewSkill, setSelectedNewSkill] = useState(SKILLS[0]?.name ?? "philosophy");
  const [postCount, setPostCount] = useState(0);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const [profile, setProfile] = useState({
    username: authProfile?.username ?? "",
    bio: authProfile?.bio ?? "",
    interests: (authProfile?.interests ?? []) as string[],
    avatar_url: authProfile?.avatar_url ?? null,
  });
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    if (authProfile) {
      const p = {
        username: authProfile.username,
        bio: authProfile.bio ?? "",
        interests: (authProfile.interests ?? []) as string[],
        avatar_url: authProfile.avatar_url ?? null,
      };
      setProfile(p);
      setDraft(p);
    }
  }, [authProfile]);

  useEffect(() => {
    if (user && isSupabaseConfigured) {
      void loadSkills();
      void loadPostCount();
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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !isSupabaseConfigured) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Please choose an image file", variant: "destructive" });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast({ title: "Image must be under 2 MB", variant: "destructive" });
      return;
    }

    setUploadingAvatar(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      toast({ title: "Avatar upload failed", description: uploadError.message, variant: "destructive" });
      setUploadingAvatar(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filePath);
    const safeUrl = sanitizeSafeUrl(urlData?.publicUrl);
    if (safeUrl) {
      setDraft((d) => ({ ...d, avatar_url: safeUrl }));
      toast({ title: "Avatar uploaded — click Save to apply" });
    }
    setUploadingAvatar(false);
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
    if (error) {
      toast({ title: "Could not add skill", description: error.message, variant: "destructive" });
    } else if (data) {
      setUserSkills([...userSkills, data]);
      setAddingSkill(false);
      toast({ title: "Skill added", description: `${selectedNewSkill} tracking started at Level 1.` });
    }
  };

  const removeSkill = async (skillId: string) => {
    const { error } = await supabase.from("user_skills").delete().eq("id", skillId);
    if (error) {
      toast({ title: "Could not remove skill", description: error.message, variant: "destructive" });
      return;
    }
    setUserSkills(userSkills.filter((s) => s.id !== skillId));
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
    const cleanedUsername = draft.username.trim();
    if (cleanedUsername.length < 3) {
      toast({ title: "Username must be at least 3 characters", variant: "destructive" });
      return;
    }

    setSaving(true);
    const safeAvatarUrl = sanitizeSafeUrl(draft.avatar_url);
    const { error } = await supabase
      .from("profiles")
      .update({
        username: cleanedUsername,
        bio: draft.bio.trim(),
        interests: draft.interests,
        avatar_url: safeAvatarUrl,
      })
      .eq("user_id", user.id);

    if (error) {
      toast({ title: "Error saving profile", description: error.message, variant: "destructive" });
    } else {
      const updated = {
        username: cleanedUsername,
        bio: draft.bio.trim(),
        interests: draft.interests,
        avatar_url: safeAvatarUrl,
      };
      setProfile(updated);
      setDraft(updated);
      await refreshProfile();
      toast({ title: "Profile saved" });
      setEditing(false);
    }
    setSaving(false);
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })
    : "Recently";

  const availableSkills = SKILLS.filter((s) => !userSkills.find((us) => us.skill_name === s.name));
  const activeAvatarUrl = sanitizeSafeUrl((editing ? draft : profile).avatar_url);

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarUpload}
          className="hidden"
          aria-label="Upload profile avatar"
        />

        {/* Profile Header Card */}
        <div className="glass rounded-2xl mb-6 relative overflow-hidden">
          <div className="h-20 border-b border-border bg-secondary" />
          <div className="px-6 pb-6 -mt-10 relative">
            <div className="flex items-end justify-between mb-4">
              <div className="relative">
                <div className="w-20 h-20 rounded-full bg-primary/20 border-4 border-background flex items-center justify-center font-display text-3xl text-primary overflow-hidden">
                  {activeAvatarUrl ? (
                    <img
                      src={activeAvatarUrl}
                      alt={`${profile.username || "User"} avatar`}
                      className="w-full h-full object-cover"
                    />
                  ) : profile.username ? (
                    profile.username[0].toUpperCase()
                  ) : (
                    "?"
                  )}
                </div>
                {editing && (
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload avatar image"
                    aria-label="Upload avatar image"
                    className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary border-2 border-background flex items-center justify-center hover:bg-primary/90 disabled:opacity-50"
                  >
                    <Camera className="w-3 h-3 text-primary-foreground" />
                  </button>
                )}
              </div>

              {!editing ? (
                <div className="flex gap-2 mb-2">
                  <Button variant="gothic-outline" size="sm" onClick={() => setEditing(true)}>
                    <Edit3 className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  <Button variant="gothic-ghost" size="sm" onClick={signOut}>
                    Sign Out
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2 mb-2">
                  <Button
                    variant="gothic-ghost"
                    size="sm"
                    onClick={() => {
                      setDraft(profile);
                      setEditing(false);
                    }}
                    disabled={saving}
                    aria-label="Cancel editing"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                  <Button variant="gothic" size="sm" onClick={save} disabled={saving || uploadingAvatar}>
                    {saving ? (
                      <div className="w-3 h-3 border border-primary-foreground/50 border-t-primary-foreground rounded-full animate-spin" />
                    ) : (
                      <>
                        <Save className="w-3 h-3 mr-1" />
                        Save
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
              {editing ? (
                <Input
                  value={draft.username}
                  onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                  className="font-display text-xl bg-muted/50 border-border/50 max-w-[220px]"
                  minLength={3}
                  maxLength={30}
                />
              ) : (
                <h1 className="font-display text-2xl">{profile.username || "Wanderer"}</h1>
              )}
              {userSkills.length > 0 && (
                <TierBanner highestLevel={highestLevel} username={profile.username} size="sm" />
              )}
            </div>
            <p className="font-ui text-xs text-muted-foreground mb-3">Member since {memberSince}</p>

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
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 py-2 px-3 rounded-lg font-ui text-xs transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="glass rounded-2xl p-6">
              <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3 block">
                About
              </Label>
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

            <div className="glass rounded-2xl p-6">
              <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 block">
                Interests
              </Label>
              <div className="flex flex-wrap gap-2">
                {ALL_INTERESTS.map((interest) => {
                  const active = (editing ? draft : profile).interests.includes(interest.id);
                  return (
                    <button
                      key={interest.id}
                      type="button"
                      onClick={() => editing && toggleInterest(interest.id)}
                      disabled={!editing}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs transition-all duration-200 ${
                        active
                          ? "bg-primary/20 text-primary border border-primary/40"
                          : "bg-secondary/50 text-muted-foreground border border-border/30"
                      } ${editing ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
                    >
                      <interest.icon className="w-3 h-3" />
                      {interest.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {userSkills.length > 0 && (
              <div className="glass rounded-2xl p-6">
                <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 block">
                  Top Skills
                </Label>
                <div className="flex flex-wrap gap-2">
                  {userSkills.slice(0, 4).map((skill) => {
                    const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                    if (!skillDef) return null;
                    return (
                      <SkillBadge
                        key={skill.id}
                        skillName={skillDef.label}
                        skillIcon={skillDef.icon}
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
            {addingSkill ? (
              <div className="glass rounded-2xl p-5 border border-primary/20">
                <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3 block">
                  Add New Skill
                </Label>
                <div className="flex gap-2 flex-wrap mb-4">
                  {availableSkills.map((skill) => (
                    <button
                      key={skill.name}
                      type="button"
                      onClick={() => setSelectedNewSkill(skill.name)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full font-ui text-xs transition-all duration-200 border ${
                        selectedNewSkill === skill.name
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-border/30 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <skill.icon className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      {skill.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button variant="gothic" size="sm" onClick={addSkill}>
                    <Plus className="w-3 h-3 mr-1" /> Add Skill
                  </Button>
                  <Button variant="gothic-ghost" size="sm" onClick={() => setAddingSkill(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              availableSkills.length > 0 && (
                <button
                  type="button"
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

            {userSkills.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Trophy className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
                <p className="font-body">No skills tracked yet. Start your journey!</p>
              </div>
            ) : (
              userSkills.map((skill) => {
                const skillDef = SKILLS.find((s) => s.name === skill.skill_name);
                if (!skillDef) return null;
                return (
                  <div key={skill.id} className="glass rounded-2xl p-4 flex items-center justify-between gap-4">
                    <SkillBadge
                      skillName={skillDef.label}
                      skillIcon={skillDef.icon}
                      skillColor={skillDef.color}
                      level={skill.level}
                      xp={skill.xp}
                      showProgress
                      size="md"
                    />
                    <Button
                      variant="gothic-ghost"
                      size="icon-sm"
                      onClick={() => removeSkill(skill.id)}
                      aria-label={`Remove ${skillDef.label}`}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* PERKS TAB */}
        {activeTab === "perks" && (
          <div className="space-y-4">
            {TIERS.map((tier) => {
              const unlocked = highestLevel >= tier.minLevel;
              return (
                <div
                  key={tier.name}
                  className={`glass rounded-2xl p-5 border ${
                    unlocked ? "border-primary/30" : "border-border/30 opacity-65"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-lg" style={{ color: tier.color }}>
                        {tier.numeral}. {tier.name}
                      </span>
                    </div>
                    <span className="font-ui text-xs text-muted-foreground">
                      Lv. {tier.minLevel}–{tier.maxLevel}
                    </span>
                  </div>
                  <ul className="space-y-1 font-body text-sm text-muted-foreground list-disc pl-5">
                    {tier.perks.map((perk) => (
                      <li key={perk}>{perk}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
