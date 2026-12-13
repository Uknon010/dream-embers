import { useState, useEffect } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Bell, MessageCircle, Heart, Users, Sparkles, CheckCheck, Moon, Trash2 } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

type Notification = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  read: boolean | null;
  created_at: string;
};

const iconForType = (type: string) => {
  switch (type) {
    case "message": return MessageCircle;
    case "like": return Heart;
    case "mention": return Sparkles;
    case "invite": return Users;
    case "follow": return Users;
    default: return Bell;
  }
};

const colorForType = (type: string) => {
  switch (type) {
    case "message": return "#d4845a";
    case "like": return "#b37a6d";
    case "mention": return "#a49478";
    case "invite": return "#81947f";
    case "follow": return "#7f9096";
    default: return "#91867a";
  }
};

const timeAgo = (dateStr: string) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    void loadNotifications();
    const channel = supabase
      .channel(`notifications-realtime:${user.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        const incoming = payload.new as Notification;
        setNotifications((prev) => (prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]));
      })
        .on("postgres_changes", {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        }, (payload) => {
          setNotifications((prev) =>
            prev.map((n) => n.id === payload.new.id ? { ...n, ...payload.new } as Notification : n)
          );
        })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user]);

  const loadNotifications = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (data) setNotifications(data);
    setLoading(false);
  };

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast({ title: "All notifications marked as read ✨" });
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await supabase.from("notifications").delete().eq("id", id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearAll = async () => {
    if (!user) return;
    await supabase.from("notifications").delete().eq("user_id", user.id);
    setNotifications([]);
    toast({ title: "All notifications cleared" });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === "all" ? notifications : notifications.filter((n) => !n.read);

  if (!user) {
    return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center text-muted-foreground">
          <Bell className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
          <p className="font-body">Sign in to see your notifications.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-start justify-between mb-8 gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold mb-1">Notifications</h1>
            <p className="font-body text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
          <div className="flex gap-2 flex-shrink-0 flex-wrap justify-end">
            {unreadCount > 0 && (
              <Button variant="gothic-outline" size="sm" onClick={markAllRead}>
                <CheckCheck className="w-3 h-3 mr-1" />
                Mark all read
              </Button>
            )}
            {notifications.length > 0 && (
              <Button variant="gothic-ghost" size="sm" onClick={clearAll} className="text-muted-foreground hover:text-destructive">
                <Trash2 className="w-3 h-3 mr-1" />
                Clear all
              </Button>
            )}
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: "all", label: "All" },
            { id: "unread", label: `Unread${unreadCount > 0 ? ` (${unreadCount})` : ""}` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-4 py-1.5 rounded-full font-ui text-xs transition-all duration-200 ${
                filter === tab.id
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "glass text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Loading skeleton */}
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass rounded-2xl p-4 animate-pulse">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-muted flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Notifications List */}
        {!loading && (
          <div className="space-y-2">
            {visible.map((notif) => {
              const Icon = iconForType(notif.type);
              const color = colorForType(notif.type);
              return (
                <div
                  key={notif.id}
                  onClick={() => markRead(notif.id)}
                  className={`glass rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:glow-border flex gap-4 items-start group ${
                    !notif.read ? "border-l-2 border-l-primary bg-primary/5" : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ backgroundColor: `${color}15`, border: `1px solid ${color}25` }}
                  >
                    <Icon className="w-5 h-5" style={{ color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-ui text-sm font-medium leading-snug">{notif.title}</p>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!notif.read && (
                          <div className="w-2 h-2 rounded-full bg-primary mt-1" />
                        )}
                        <button
                          onClick={(e) => deleteNotification(notif.id, e)}
                          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all duration-200"
                          title="Delete notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {notif.body && (
                      <p className="font-body text-sm text-muted-foreground mt-0.5 line-clamp-2">{notif.body}</p>
                    )}
                    <p className="font-ui text-xs text-muted-foreground/60 mt-1">{timeAgo(notif.created_at)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!loading && visible.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <Moon className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
            <p className="font-body">{filter === "unread" ? "No unread notifications." : "The silence is peaceful."}</p>
            {filter === "unread" && notifications.length > 0 && (
              <button onClick={() => setFilter("all")} className="mt-3 font-ui text-xs text-primary hover:underline">
                View all notifications
              </button>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
