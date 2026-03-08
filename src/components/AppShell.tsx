import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Hash, Compass, Bell, User, Menu, X, Bot } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import vesperLogo from "@/assets/vesper-logo.png";

interface AppShellProps {
  children: React.ReactNode;
  noPadding?: boolean;
}

const NAV_ITEMS = [
  { path: "/rooms", label: "Rooms", icon: Hash },
  { path: "/community", label: "Board", icon: MessageCircle },
  { path: "/discover", label: "Discover", icon: Compass },
  { path: "/notifications", label: "Alerts", icon: Bell },
  { path: "/profile", label: "Profile", icon: User },
];

export default function AppShell({ children, noPadding = false }: AppShellProps) {
  const { pathname } = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
              return (
                <Link key={item.path} to={item.path}>
                  <button
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg font-ui text-sm transition-all duration-200",
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    <item.icon className={cn("w-4 h-4", active && "drop-shadow-[0_0_4px_hsl(270_40%_55%/0.6)]")} />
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
              return (
                <Link key={item.path} to={item.path} onClick={() => setMobileMenuOpen(false)}>
                  <button
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-ui text-base transition-all duration-200",
                      active
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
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
            <Link to="/" className="mt-4">
              <Button variant="gothic-outline" className="w-full" onClick={() => setMobileMenuOpen(false)}>
                Sign Out
              </Button>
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
            return (
              <Link key={item.path} to={item.path}>
                <button
                  className={cn(
                    "flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-all duration-200",
                    active ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  <item.icon
                    className={cn(
                      "w-5 h-5",
                      active && "drop-shadow-[0_0_6px_hsl(270_40%_55%/0.6)]"
                    )}
                  />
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
