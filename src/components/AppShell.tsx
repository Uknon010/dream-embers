import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Hash, Compass, Bell, User, Menu, X, Bot, Mail } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import vesperLogo from "@/assets/vesper-logo.png";
import { supabase } from "@/integrations/supabase/client";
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
    if (!user) return;
    // Load unread counts
    const loadCounts = async () => {
      const [{ count: notifCount }, { count: dmCount }] = await Promise.all([
        supabase.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("read", false),
        supabase.from("direct_messages").select("*", { count: "exact", head: true }).eq("receiver_id", user.id).eq("read", false),
      ]);
      setUnreadNotifs(notifCount ?? 0);
      setUnreadDMs(dmCount ?? 0);
    };
    loadCounts();

    // Subscribe for real-time updates
    const channel = supabase
      .channel("shell-badges")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => loadCounts())
      .on("postgres_changes", { event: "*", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${user.id}` }, () => loadCounts())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const getBadge = (path: string) => {
    if (path === "/notifications" && unreadNotifs > 0) return unreadNotifs;
    if (path === "/messages" && unreadDMs > 0) return unreadDMs;
    return 0;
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
                    <item.icon className={cn("w-4 h-4", active && "drop-shadow-[0_0_4px_hsl(270_40%_55%/0.6)]")} />
                    {item.label}
                    {badge > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-primary text-primary-foreground font-ui text-[10px] flex items-center justify-center font-bold">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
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
                    <item.icon className="w-5 h-5" />
                    {item.label}
                    {badge > 0 && (
                      <span className="ml-auto w-5 h-5 rounded-full bg-primary text-primary-foreground font-ui text-[10px] flex items-center justify-center font-bold">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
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
                    "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all duration-200 relative",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon className={cn("w-5 h-5", active && "drop-shadow-[0_0_6px_hsl(270_40%_55%/0.6)]")} />
                  <span className="font-ui text-[10px]">{item.label}</span>
                  {badge > 0 && (
                    <span className="absolute top-0 right-1 w-3.5 h-3.5 rounded-full bg-primary text-primary-foreground font-ui text-[9px] flex items-center justify-center font-bold">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </button>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
