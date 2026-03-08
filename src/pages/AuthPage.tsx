import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Moon, Star, Eye, EyeOff, Mail, Lock, User, AlertCircle, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { lovable } from "@/integrations/lovable/index";

interface AuthPageProps {
  mode: "login" | "signup";
}

export default function AuthPage({ mode }: AuthPageProps) {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ email: "", password: "", username: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    if (mode === "signup") {
      if (!form.username.trim()) {
        setError("Please choose a username.");
        setLoading(false);
        return;
      }
      const { error } = await signUp(form.email, form.password, form.username.trim());
      if (error) { setError(error.message); setLoading(false); return; }
      navigate("/rooms");
    } else {
      const { error } = await signIn(form.email, form.password);
      if (error) { setError("Invalid email or password."); setLoading(false); return; }
      navigate("/rooms");
    }
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result && "error" in result && result.error) {
        setError(result.error instanceof Error ? result.error.message : "Google sign-in failed");
        setGoogleLoading(false);
      }
    } catch {
      setError("Google sign-in failed. Please try again.");
      setGoogleLoading(false);
    }
  };


  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 30%, hsl(270 40% 20% / 0.3) 0%, transparent 70%)" }} />

      {/* Floating stars */}
      {[...Array(8)].map((_, i) => (
        <Star
          key={i}
          className="absolute text-primary/20 animate-star-twinkle"
          style={{
            width: `${6 + (i % 3) * 4}px`,
            height: `${6 + (i % 3) * 4}px`,
            top: `${8 + (i * 11) % 84}%`,
            left: `${4 + (i * 13) % 92}%`,
            animationDelay: `${i * 0.5}s`,
          }}
        />
      ))}

      <div className="w-full max-w-md relative animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Moon className="w-6 h-6 text-primary animate-pulse-glow" />
            <span className="font-display text-2xl gradient-text">Vesper</span>
          </Link>
          <h1 className="font-display text-3xl font-semibold mb-2">
            {mode === "login" ? "Welcome Back" : "Begin Your Journey"}
          </h1>
          <p className="font-body text-muted-foreground">
            {mode === "login" ? "The night missed you." : "A quiet place awaits."}
          </p>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-8 shadow-elevated">
          {/* Error message */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 mb-5 font-ui text-sm text-destructive">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username (signup only) */}
            {mode === "signup" && (
              <div className="space-y-2">
                <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">
                  Username
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="drifting_soul"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="pl-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">
                Email
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="pl-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="pl-10 pr-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="gothic"
              className="w-full"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Entering the night...
                </span>
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  {mode === "login" ? "Sign In" : "Create Account"}
                </>
              )}
            </Button>
          </form>

          {mode === "login" && (
            <p className="text-center font-ui text-xs text-muted-foreground mt-4">
              <a href="#" className="hover:text-primary transition-colors">Forgot your password?</a>
            </p>
          )}
        </div>

        {/* Switch mode */}
        <p className="text-center font-ui text-sm text-muted-foreground mt-6">
          {mode === "login" ? (
            <>New to Vesper?{" "}<Link to="/signup" className="text-primary hover:underline">Create an account</Link></>
          ) : (
            <>Already a wanderer?{" "}<Link to="/login" className="text-primary hover:underline">Sign in</Link></>
          )}
        </p>
      </div>
    </div>
  );
}
