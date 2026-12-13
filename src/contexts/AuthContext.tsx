import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";

export interface UserProfile {
  username: string;
  bio: string | null;
  interests: string[] | null;
  avatar_url: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, username: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  profile: UserProfile | null;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const fetchProfile = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured) return null;
    const { data } = await supabase
      .from("profiles")
      .select("username, bio, interests, avatar_url")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) setProfile(data);
    return data;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user || !isSupabaseConfigured) return;
    await fetchProfile(user.id);
  }, [user, fetchProfile]);

  const defaultUsername = (u: User) => {
    const metadata = u.user_metadata ?? {};
    const raw = metadata.user_name ?? metadata.preferred_username ?? metadata.name ?? u.email?.split("@")[0];
    const cleaned = (raw ?? "")
      .toLowerCase()
      .replace(/[^a-z0-9_.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 24);
    if (cleaned.length >= 3) return cleaned;
    return `wanderer-${u.id.slice(0, 6)}`;
  };

  const ensureProfile = useCallback(
    async (u: User) => {
      if (!isSupabaseConfigured) return;
      const existing = await fetchProfile(u.id);
      if (existing) return;
      const base = defaultUsername(u);
      const candidates = [
        base,
        `${base}-${u.id.slice(0, 6)}`,
        `${base}-${u.id.slice(-6)}`,
        `wanderer-${u.id.slice(0, 6)}`,
      ];
      for (const username of candidates) {
        const { data, error } = await supabase
          .from("profiles")
          .insert({ user_id: u.id, username })
          .select("username, bio, interests, avatar_url")
          .single();
        if (!error && data) {
          setProfile(data);
          return;
        }
        if (error && error.code !== "23505") return;
        const created = await fetchProfile(u.id);
        if (created) return;
      }
    },
    [fetchProfile],
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data: { session: initialSession } }) => {
        if (!active) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        setLoading(false);
        if (initialSession?.user) void ensureProfile(initialSession.user);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
      if (nextSession?.user) {
        setTimeout(() => void ensureProfile(nextSession.user), 0);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [ensureProfile]);

  const signUp = async (email: string, password: string, username: string) => {
    if (!isSupabaseConfigured) {
      return { error: new Error("Supabase authentication is not configured for this environment yet.") };
    }
    const cleanedUsername = username.trim();
    const { data: taken } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("username", cleanedUsername)
      .maybeSingle();

    if (taken) {
      return { error: new Error("That username is already taken. Please choose another.") };
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/rooms`,
        data: { user_name: cleanedUsername },
      },
    });
    if (!error && data.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ user_id: data.user.id, username: cleanedUsername }, { onConflict: "user_id" });
      if (profileError && profileError.code === "23505") {
        return { error: new Error("Account created, but that username was taken. You can pick one in Profile.") };
      }
    }
    return { error: error as Error | null };
  };

  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: new Error("Supabase authentication is not configured for this environment yet.") };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut, refreshProfile, profile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
