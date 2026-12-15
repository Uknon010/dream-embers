import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Hash, Compass, Bell, User, Menu, X, Bot, Mail } from "lucide-react";
import { VesperMark } from "@/components/VesperMark";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { EXIT_QUICK, SPRING_SETTLE, SPRING_SNAPPY } from "@/lib/motion";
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
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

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
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3.5 focus:py-2 focus:font-ui focus:text-xs focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* Top Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 h-14 sm:h-16 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="container h-full flex items-center justify-between gap-4 max-w-6xl mx-auto">
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap group"
            aria-label="Vesper home"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/35 bg-primary/5 text-primary transition-colors duration-200 group-hover:border-primary/60 group-hover:bg-primary/10">
              <VesperMark className="h-4 w-4" aria-hidden="true" />
            </span>
            <span translate="no" className="font-display text-xl leading-none tracking-tight">Vesper</span>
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
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2 px-3 py-2 rounded-md font-ui text-xs whitespace-nowrap shrink-0 transition-colors duration-200",
                    active
                      ? "text-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/45",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-active"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-md bg-secondary/90"
                    />
                  )}
                  <item.icon className="relative z-10 h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="relative z-10">{item.label}</span>
                  {badge > 0 && (
                    <span className="relative z-10 ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground font-ui text-[10px] tabular-nums flex items-center justify-center font-semibold">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              asChild
              variant={pathname === "/bot" ? "gothic" : "gothic-outline"}
              size="sm"
              className="hidden sm:inline-flex"
            >
              <Link to="/bot">
                <Bot className="w-3.5 h-3.5" aria-hidden="true" />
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
              className="flex md:hidden h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors duration-200 hover:bg-secondary/70 hover:text-foreground"
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-drawer"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0, transition: SPRING_SETTLE }}
            exit={{ opacity: 0, y: -8, transition: EXIT_QUICK }}
            className="fixed inset-0 top-14 z-40 bg-background/95 backdrop-blur-md md:hidden px-4 py-5 overflow-y-auto overscroll-contain"
          >
          <nav className="flex flex-col divide-y divide-border/60 border-y border-border/60" aria-label="Mobile menu">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.path || pathname.startsWith(item.path + "/");
              const badge = getBadge(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3.5 px-2 py-3.5 min-h-[48px] font-ui text-sm transition-colors duration-200",
                    active ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {badge > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-primary-foreground font-ui text-[10px] tabular-nums flex items-center justify-center font-semibold">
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
                "flex items-center gap-3.5 px-2 py-3.5 min-h-[48px] font-ui text-sm transition-colors duration-200",
                pathname === "/bot" ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Bot className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              <span>Aether AI</span>
            </Link>
            <Link
              to="/about"
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-3.5 px-2 py-3.5 min-h-[48px] font-ui text-sm transition-colors duration-200",
                pathname === "/about" ? "text-primary font-medium" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <VesperMark className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>About Vesper</span>
            </Link>
            {!user && (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3.5 px-2 py-3.5 min-h-[48px] font-ui text-sm font-medium text-primary"
              >
                <span>Sign in / Create account</span>
              </Link>
            )}
          </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      <main
        id="main-content"
        className={cn(
          "flex-1 pt-14 sm:pt-16 flex flex-col min-h-0",
          noPadding ? "pb-16 md:pb-0" : "pb-20 md:pb-6",
        )}
      >
        {children}
      </main>

      {/* Mobile Bottom Bar (valid semantic Links, 44px+ hitboxes, calm active indicator) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-border/85 bg-card/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))", paddingTop: "0.25rem" }}
      >
        <div className="flex items-stretch justify-around px-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.path || pathname.startsWith(item.path + "/");
            const badge = getBadge(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex-1 flex flex-col items-center justify-center gap-1 px-1 py-1.5 min-h-[46px] transition-colors duration-200 relative",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-active"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-6 bg-primary rounded-full"
                  />
                )}
                <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 1.9 : 1.5} aria-hidden="true" />
                <span className="font-ui text-[10px] leading-none tracking-tight">{item.label}</span>
                {badge > 0 && (
                  <span className="absolute top-1 right-[16%] min-w-[15px] h-[15px] px-1 rounded-full bg-primary text-primary-foreground font-ui text-[9px] tabular-nums flex items-center justify-center font-semibold">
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
