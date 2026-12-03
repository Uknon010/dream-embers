import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  profile: { username: string; bio: string; interests: string[]; avatar_url: string | null } | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("username, bio, interests, avatar_url")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) setProfile(data);
    return data;
  };

  const defaultUsername = (user: User) => {
    const metadata = user.user_metadata ?? {};
    const raw = metadata.user_name ?? metadata.preferred_username ?? metadata.name ?? user.email?.split("@")[0];
    const cleaned = (raw ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9_.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24);
    if (cleaned.length >= 3) return cleaned;
    return `wanderer-${user.id.slice(0, 6)}`;
  };

  const ensureProfile = async (user: User) => {
    const existing = await fetchProfile(user.id);
    if (existing) return;

    const base = defaultUsername(user);
    const candidates = [
      base,
      `${base}-${user.id.slice(0, 6)}`,
      `${base}-${user.id.slice(-6)}`,
      `wanderer-${user.id.slice(0, 6)}`,
    ];

    for (const username of candidates) {
      const { data, error } = await supabase
        .from("profiles")
        .insert({ user_id: user.id, username })
        .select("username, bio, interests, avatar_url")
        .single();
      if (!error && data) {
        setProfile(data);
        return;
      }
      if (error && error.code !== "23505") return;
      const created = await fetchProfile(user.id);
      if (created) return;
    }
  };

  useEffect(() => {
    // Get initial session first, then listen for changes
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) void ensureProfile(session.user);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) {
        // Defer Supabase calls inside onAuthStateChange to avoid deadlocks
        setTimeout(() => void ensureProfile(session.user as User), 0);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, username: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/rooms` },
    });
    if (!error && data.user) {
      // Insert or update profile with chosen username
      await supabase
        .from("profiles")
        .upsert({ user_id: data.user.id, username }, { onConflict: "user_id" });
    }
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut, profile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
