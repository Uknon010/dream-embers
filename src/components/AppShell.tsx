import { Link, useLocation, useNavigate } from "react-router-dom";
import { MessageCircle, Hash, Compass, Bell, User, Menu, X, Bot, Mail, LogOut } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import vesperLogo from "@/assets/vesper-logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface AppShellProps {
  children: React.ReactNode;
  noPadding?: boolean;
}

const NAV_ITEMS = [
  { path: "/rooms", label: "Rooms", icon: Hash },
  { path: "/community", label: "Board", icon: MessageCircle },
  { path: "/discover", label: "Discover", icon: Compass },
  { path: "/dm", label: "DMs", icon: Mail },
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/profile", label: "Profile", icon: User },
];

export default function AppShell({ children, noPadding = false }: AppShellProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadDMs, setUnreadDMs] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  useEffect(() => {
    if (!user) return;
    loadUnreadCounts();

    const channel = supabase
      .channel("appshell-counts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${user.id}` },
        () => setUnreadDMs((n) => n + 1))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${user.id}` },
        () => loadUnreadCounts())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => setUnreadNotifs((n) => n + 1))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => loadUnreadCounts())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  // Reset badge when visiting page
  useEffect(() => {
    if (pathname === "/dm" || pathname.startsWith("/dm/")) setUnreadDMs(0);
    if (pathname === "/notifications") setUnreadNotifs(0);
  }, [pathname]);

  const loadUnreadCounts = async () => {
    if (!user) return;
    const [dms, notifs] = await Promise.all([
      supabase.from("direct_messages").select("id", { count: "exact" }).eq("receiver_id", user.id).eq("read", false),
      supabase.from("notifications").select("id", { count: "exact" }).eq("user_id", user.id).eq("read", false),
    ]);
    setUnreadDMs(dms.count ?? 0);
    setUnreadNotifs(notifs.count ?? 0);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const getBadge = (path: string) => {
    if ((path === "/dm" || path.startsWith("/dm/")) && unreadDMs > 0) return unreadDMs;
    if (path === "/notifications" && unreadNotifs > 0) return unreadNotifs;
    return null;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Top Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/30 h-16">
        <div className="container h-full flex items-center justify-between max-w-7xl mx-auto px-4">
          {/* Logo */}
          <Link to="/rooms" className="flex items-center gap-2.5 group">
            <img
              src={vesperLogo}
              alt="Vesper"
              className="w-7 h-7 object-contain transition-all duration-500 group-hover:drop-shadow-[0_0_8px_hsl(270_40%_55%/0.7)]"
            />
            <span className="font-display text-lg gradient-text">Vesper</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.path || pathname.startsWith(item.path + "/");
              const badge = getBadge(item.path);
              return (
                <Link key={item.path} to={item.path}>
                  <button
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg font-ui text-sm transition-all duration-200 relative",
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    <span className="relative">
                      <item.icon className={cn("w-4 h-4", active && "drop-shadow-[0_0_4px_hsl(270_40%_55%/0.6)]")} />
                      {badge !== null && (
                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary text-primary-foreground font-ui text-[9px] flex items-center justify-center">
                          {badge > 9 ? "9+" : badge}
                        </span>
                      )}
                    </span>
                    {item.label}
                  </button>
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <Link to="/bot" className="hidden md:flex">
              <Button variant="gothic-outline" size="sm">
                <Bot className="w-3.5 h-3.5 mr-1.5" />
                Aether AI
              </Button>
            </Link>
            {user && (
              <Button variant="gothic-ghost" size="icon-sm" className="hidden md:flex" onClick={handleSignOut} title="Sign Out">
                <LogOut className="w-4 h-4" />
              </Button>
            )}
            {/* Mobile menu toggle */}
            <Button
              variant="gothic-ghost"
              size="icon-sm"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile Nav Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 glass md:hidden pt-16"
          onClick={() => setMobileMenuOpen(false)}
        >
          <nav className="container py-6 flex flex-col gap-2">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.path || pathname.startsWith(item.path + "/");
              const badge = getBadge(item.path);
              return (
                <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}>
                  <button
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-ui text-base transition-all duration-200 relative",
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    <span className="relative">
                      <item.icon className="w-5 h-5" />
                      {badge !== null && (
                        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary text-primary-foreground font-ui text-[9px] flex items-center justify-center">
                          {badge > 9 ? "9+" : badge}
                        </span>
                      )}
                    </span>
                    {item.label}
                    {badge !== null && <span className="ml-auto font-ui text-xs text-primary">{badge} new</span>}
                  </button>
                </Link>
              );
            })}
            <Link to="/bot" onClick={() => setMobileMenuOpen(false)}>
              <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-ui text-base text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all duration-200">
                <Bot className="w-5 h-5" />
                Aether AI
              </button>
            </Link>
            <button
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-ui text-base text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 mt-4"
              onClick={() => { setMobileMenuOpen(false); handleSignOut(); }}
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </nav>
        </div>
      )}

      {/* Content */}
      <main className={cn("flex-1 pt-16 pb-20 md:pb-0")}>
        {children}
      </main>

      {/* Mobile Bottom Bar */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden glass border-t border-border/30 px-2 py-2 z-40">
        <div className="flex items-center justify-around">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.path || pathname.startsWith(item.path + "/");
            const badge = getBadge(item.path);
            return (
              <Link key={item.path} to={item.path}>
                <button
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all duration-200",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <span className="relative">
                    <item.icon
                      className={cn(
                        "w-5 h-5",
                        active && "drop-shadow-[0_0_6px_hsl(270_40%_55%/0.6)]"
                      )}
                    />
                    {badge !== null && (
                      <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary text-primary-foreground font-ui text-[9px] flex items-center justify-center">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
                  </span>
                  <span className="font-ui text-[10px]">{item.label}</span>
                </button>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
