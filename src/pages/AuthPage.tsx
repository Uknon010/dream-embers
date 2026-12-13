import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Moon, Eye, EyeOff, Mail, Lock, User, AlertCircle, Sparkles, CheckCircle } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";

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
  const [success, setSuccess] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", username: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (mode === "signup") {
      if (!form.username.trim()) {
        setError("Please choose a username.");
        setLoading(false);
        return;
      }
      if (form.username.trim().length < 3) {
        setError("Username must be at least 3 characters.");
        setLoading(false);
        return;
      }
      if (form.password.length < 6) {
        setError("Password must be at least 6 characters.");
        setLoading(false);
        return;
      }
      const { error: signUpErr } = await signUp(form.email.trim(), form.password, form.username.trim());
      if (signUpErr) {
        setError(signUpErr.message);
        setLoading(false);
        return;
      }
      setSuccess(
        "Account created! Check your email and click the confirmation link, then come back to sign in.",
      );
      setLoading(false);
      return;
    }

    const { error: signInErr } = await signIn(form.email.trim(), form.password);
    if (signInErr) {
      setError(signInErr.message || "Invalid email or password. Did you confirm your email?");
      setLoading(false);
      return;
    }
    navigate("/rooms");
    setLoading(false);
  };

  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured) {
      setError("Supabase authentication is not configured for this environment yet.");
      return;
    }
    setGoogleLoading(true);
    setError(null);
    try {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/rooms` },
      });
      if (oauthErr) {
        setError(oauthErr.message || "Google sign-in failed. Please try again.");
        setGoogleLoading(false);
      }
    } catch {
      setError("Google sign-in is not available right now. Please use email and password.");
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {showForgotPassword && <ForgotPasswordModal onClose={() => setShowForgotPassword(false)} />}

      <div className="w-full max-w-md relative animate-fade-in">
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <Moon className="w-6 h-6 text-primary" />
            <span className="font-display text-2xl gradient-text">Vesper</span>
          </Link>
          <h1 className="font-display text-3xl font-semibold mb-2">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="font-body text-muted-foreground">
            {mode === "login" ? "Pick up where you left off." : "Pull up a chair and join the conversation."}
          </p>
        </div>

        <div className="glass rounded-2xl p-8 shadow-elevated">
          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-xl border border-primary/25 bg-primary/5 p-3.5 font-ui text-xs text-muted-foreground">
              Supabase environment variables aren&apos;t set in this preview yet. You can still{" "}
              <Link to="/rooms" className="text-primary underline">
                browse rooms
              </Link>{" "}
              or{" "}
              <Link to="/bot" className="text-primary underline">
                chat with Aether AI
              </Link>
              .
            </div>
          )}

          {success && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 mb-5">
              <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-ui text-sm text-emerald-400 font-medium mb-1">Check your inbox</p>
                <p className="font-body text-sm text-emerald-400/80">{success}</p>
                <Link to="/login" className="font-ui text-xs text-emerald-400 underline mt-2 inline-block">
                  Go to Sign In →
                </Link>
              </div>
            </div>
          )}

          {!success && (
            <>
              <Button
                type="button"
                variant="gothic-outline"
                className="w-full mb-5 h-11 font-ui text-sm"
                onClick={handleGoogleSignIn}
                disabled={loading || googleLoading}
              >
                {googleLoading ? (
                  <div className="w-4 h-4 border border-foreground/30 border-t-foreground rounded-full animate-spin" />
                ) : (
                  <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                Continue with Google
              </Button>

              <div className="relative mb-5">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border/50" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 font-ui text-muted-foreground">or continue with email</span>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 mb-5 font-ui text-sm text-destructive">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {mode === "signup" && (
                  <div className="space-y-2">
                    <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">
                      Username
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                      <Input
                        placeholder="drifting_soul"
                        value={form.username}
                        onChange={(e) => setForm({ ...form, username: e.target.value })}
                        className="pl-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                        required
                        minLength={3}
                        autoComplete="username"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="pl-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                      required
                      autoComplete="email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-ui text-xs text-muted-foreground uppercase tracking-wider">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="pl-10 pr-10 bg-muted/50 border-border/50 focus:border-primary/50 font-ui"
                      required
                      minLength={6}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" variant="gothic" className="w-full" size="lg" disabled={loading || googleLoading}>
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      {mode === "login" ? "Signing in..." : "Creating account..."}
                    </span>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {mode === "login" ? "Sign In" : "Create Account"}
                    </>
                  )}
                </Button>
              </form>

              {mode === "signup" && (
                <p className="text-center font-ui text-[11px] text-muted-foreground mt-4 leading-relaxed">
                  By creating an account, you agree to our{" "}
                  <Link to="/terms" className="text-primary hover:underline">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy" className="text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              )}

              {mode === "login" && (
                <p className="text-center font-ui text-xs text-muted-foreground mt-4">
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="hover:text-primary transition-colors underline-offset-2 hover:underline"
                  >
                    Forgot your password?
                  </button>
                </p>
              )}
            </>
          )}
        </div>

        <p className="text-center font-ui text-sm text-muted-foreground mt-6">
          {mode === "login" ? (
            <>
              New to Vesper?{" "}
              <Link to="/signup" className="text-primary hover:underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already a wanderer?{" "}
              <Link to="/login" className="text-primary hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
