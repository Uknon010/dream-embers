import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Hash, Compass, Bell, User, Menu, X, Bot, Mail, Flame } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface AppShellProps {
  children: React.ReactNode;
  noPadding?: boolean;
}

const NAV_ITEMS = [
  { path: "/rooms", label: "Rooms", icon: Hash },
  { path: "/community", label: "Board", icon: MessageCircle },
  { path: "/discover", label: "Discover", icon: Compass },
  { path: "/messages", label: "DMs", icon: Mail },
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/profile", label: "Profile", icon: User },
];

export default function AppShell({ children, noPadding = false }: AppShellProps) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadDMs, setUnreadDMs] = useState(0);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) return;

    const loadCounts = async () => {
      const [{ count: notifCount }, { count: dmCount }] = await Promise.all([
        supabase
          .from("notifications")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("read", false),
        supabase
          .from("direct_messages")
          .select("*", { count: "exact", head: true })
          .eq("receiver_id", user.id)
          .eq("read", false),
      ]);
      setUnreadNotifs(notifCount ?? 0);
      setUnreadDMs(dmCount ?? 0);
    };

    void loadCounts();

    const channel = supabase
      .channel(`shell-badges:${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => void loadCounts(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${user.id}` },
        () => void loadCounts(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user]);

  const getBadge = (path: string) => {
    if (path === "/notifications" && unreadNotifs > 0) return unreadNotifs;
    if (path === "/messages" && unreadDMs > 0) return unreadDMs;
    return 0;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="container h-full flex items-center justify-between max-w-7xl mx-auto px-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="Vesper home">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/40 bg-primary/5 text-primary">
              <Flame className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <span className="font-display text-xl tracking-tight">Vesper</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.path || pathname.startsWith(item.path + "/");
              const badge = getBadge(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "relative flex items-center gap-2 px-3 py-2 rounded-lg font-ui text-xs transition-colors",
                    active
                      ? "bg-secondary text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span>{item.label}</span>
                  {badge > 0 && (
                    <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground font-ui text-[10px] flex items-center justify-center font-bold">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <Button
              asChild
              variant={pathname === "/bot" ? "gothic" : "gothic-outline"}
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/bot">
                <Bot className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                Aether AI
              </Link>
            </Button>

            {!user && (
              <Button asChild variant="gothic-ghost" size="sm" className="hidden sm:inline-flex">
                <Link to="/login">Sign in</Link>
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 top-16 z-40 bg-background/95 backdrop-blur-sm md:hidden p-4 overflow-y-auto">
          <nav className="flex flex-col gap-2" aria-label="Mobile menu">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.path || pathname.startsWith(item.path + "/");
              const badge = getBadge(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-4 px-5 py-4 rounded-xl font-ui text-base transition-all duration-200",
                    active
                      ? "bg-secondary text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
                  )}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {badge > 0 && (
                    <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground font-ui text-[10px] flex items-center justify-center font-bold">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </Link>
              );
            })}
            <Link
              to="/bot"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-4 px-5 py-4 rounded-xl font-ui text-base transition-all duration-200",
                pathname === "/bot"
                  ? "bg-primary/15 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
              )}
            >
              <Bot className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              <span>Aether AI</span>
            </Link>
            {!user && (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-4 px-5 py-4 rounded-xl font-ui text-base text-primary hover:bg-primary/10 transition-all duration-200"
              >
                <span>Sign in / Create account</span>
              </Link>
            )}
          </nav>
        </div>
      )}

      {/* Content */}
      <main
        className={cn(
          "flex-1 pt-16 flex flex-col min-h-0",
          noPadding ? "pb-16 md:pb-0" : "pb-20 md:pb-4",
        )}
      >
        {children}
      </main>

      {/* Mobile Bottom Bar (valid semantic Links, no nested buttons) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card md:hidden"
        style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))", paddingTop: "0.375rem" }}
      >
        <div className="flex items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.path || pathname.startsWith(item.path + "/");
            const badge = getBadge(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex-1 flex flex-col items-center gap-0.5 px-1 py-2 min-h-[44px] rounded-lg transition-all duration-200 relative",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <item.icon className="h-5 w-5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                <span className="font-ui text-[9px] leading-none">{item.label}</span>
                {badge > 0 && (
                  <span className="absolute top-1 right-[15%] w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground font-ui text-[9px] flex items-center justify-center font-bold">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
