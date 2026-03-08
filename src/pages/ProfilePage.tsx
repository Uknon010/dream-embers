import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Camera, Edit3, Save, X, Moon, Sparkles, Music, Brain, Gamepad2, Coffee, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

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

const JOINED_ROOMS = [
  { name: "Philosophy", color: "hsl(270 40% 55%)" },
  { name: "Anime & Manga", color: "hsl(330 40% 50%)" },
  { name: "Late Night Thoughts", color: "hsl(250 35% 55%)" },
];

export default function ProfilePage() {
  const { user, profile: authProfile, signOut } = useAuth();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    username: authProfile?.username ?? "",
    bio: authProfile?.bio ?? "",
    interests: authProfile?.interests ?? [],
  });
  const [draft, setDraft] = useState(profile);

  useEffect(() => {
    if (authProfile) {
      const p = {
        username: authProfile.username,
        bio: authProfile.bio ?? "",
        interests: authProfile.interests ?? [],
      };
      setProfile(p);
      setDraft(p);
    }
  }, [authProfile]);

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
      toast({ title: "Profile saved", description: "Your profile has been updated." });
      setEditing(false);
    }
    setSaving(false);
  };

  const cancel = () => {
    setDraft(profile);
    setEditing(false);
  };

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })
    : "Recently";

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="glass rounded-2xl p-6 mb-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-primary/10 to-transparent" />
          <div className="relative flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 rounded-full bg-primary/20 border-2 border-primary/30 flex items-center justify-center font-display text-3xl text-primary">
                {profile.username ? profile.username[0].toUpperCase() : "?"}
              </div>
              {editing && (
                <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary flex items-center justify-center">
                  <Camera className="w-3 h-3 text-primary-foreground" />
                </button>
              )}
            </div>
            <div className="flex-1 min-w-0">
              {editing ? (
                <Input
                  value={draft.username}
                  onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                  className="font-display text-lg bg-muted/50 border-border/50 mb-2"
                />
              ) : (
                <h1 className="font-display text-2xl mb-1">{profile.username || "Wanderer"}</h1>
              )}
              <p className="font-ui text-xs text-muted-foreground mb-3">Member since {memberSince}</p>
              <div className="flex gap-6">
                {[{ label: "Posts", value: "—" }, { label: "Rooms", value: "3" }, { label: "Conversations", value: "—" }].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <p className="font-display text-lg font-semibold">{stat.value}</p>
                    <p className="font-ui text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
            {!editing && (
              <div className="flex flex-col gap-2">
                <Button variant="gothic-outline" size="sm" onClick={() => setEditing(true)}>
                  <Edit3 className="w-3 h-3 mr-1" />
                  Edit
                </Button>
                <Button variant="gothic-ghost" size="sm" onClick={signOut}>
                  Sign Out
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Bio */}
        <div className="glass rounded-2xl p-6 mb-6">
          <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-3 block">About</Label>
          {editing ? (
            <Textarea
              value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
              className="bg-muted/50 border-border/50 font-body resize-none"
              rows={4}
              placeholder="Tell the community who you are..."
            />
          ) : (
            <p className="font-body text-base leading-relaxed text-muted-foreground">
              {profile.bio || "No bio yet. Tell the community about yourself."}
            </p>
          )}
        </div>

        {/* Interests */}
        <div className="glass rounded-2xl p-6 mb-6">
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

        {/* Joined Rooms */}
        <div className="glass rounded-2xl p-6 mb-6">
          <Label className="font-ui text-xs uppercase tracking-widest text-muted-foreground mb-4 block">My Rooms</Label>
          <div className="space-y-2">
            {JOINED_ROOMS.map((room) => (
              <div key={room.name} className="flex items-center gap-3 p-3 rounded-xl bg-secondary/30">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: room.color }} />
                <span className="font-ui text-sm">{room.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Edit actions */}
        {editing && (
          <div className="flex gap-3 justify-end">
            <Button variant="gothic-ghost" onClick={cancel} disabled={saving}>
              <X className="w-4 h-4 mr-1" /> Cancel
            </Button>
            <Button variant="gothic" onClick={save} disabled={saving}>
              {saving ? <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
              Save Profile
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
