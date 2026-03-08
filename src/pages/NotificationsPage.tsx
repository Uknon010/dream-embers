import { useState } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Bell, MessageCircle, Heart, Users, Sparkles, Check, CheckCheck, Moon } from "lucide-react";

const NOTIFICATIONS = [
  { id: 1, type: "message", icon: MessageCircle, color: "hsl(270 40% 55%)", title: "stargazer_77 replied in Philosophy", body: "\"That's exactly what I mean — the discomfort is the signal...\"", time: "2 min ago", read: false },
  { id: 2, type: "like", icon: Heart, color: "hsl(330 40% 50%)", title: "midnight_bloom liked your post", body: "\"The best conversations happen after midnight...\"", time: "15 min ago", read: false },
  { id: 3, type: "mention", icon: Sparkles, color: "hsl(220 50% 55%)", title: "nocturn_e mentioned you", body: "\"@drifting_soul had a great point about Camus...\"", time: "1 hour ago", read: false },
  { id: 4, type: "invite", icon: Users, color: "hsl(160 40% 45%)", title: "Room invite: Gaming Sanctum", body: "velvet_echo invited you to join", time: "3 hours ago", read: true },
  { id: 5, type: "message", icon: MessageCircle, color: "hsl(270 40% 55%)", title: "New message from velvet_echo", body: "\"Hey, what do you think about the new Elden Ring DLC?\"", time: "5 hours ago", read: true },
  { id: 6, type: "like", icon: Heart, color: "hsl(330 40% 50%)", title: "3 people liked your comment", body: "In the Late Night Thoughts room", time: "Yesterday", read: true },
  { id: 7, type: "prompt", icon: Sparkles, color: "hsl(200 45% 50%)", title: "Daily prompt is live", body: "\"What's one small thing that brought you unexpected joy...\"", time: "Yesterday", read: true },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => setNotifications(notifications.map((n) => ({ ...n, read: true })));
  const markRead = (id: number) => setNotifications(notifications.map((n) => n.id === id ? { ...n, read: true } : n));

  const visible = filter === "all" ? notifications : notifications.filter((n) => !n.read);

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold mb-1">Notifications</h1>
            <p className="font-body text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <Button variant="gothic-outline" size="sm" onClick={markAllRead}>
              <CheckCheck className="w-3 h-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6">
          {[
            { id: "all", label: "All" },
            { id: "unread", label: `Unread ${unreadCount > 0 ? `(${unreadCount})` : ""}` },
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

        {/* Notifications List */}
        <div className="space-y-2">
          {visible.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markRead(notif.id)}
              className={`glass rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:glow-border flex gap-4 items-start ${
                !notif.read ? "border-l-2 border-l-primary bg-primary/3" : "opacity-70 hover:opacity-100"
              }`}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                style={{ backgroundColor: `${notif.color}15`, border: `1px solid ${notif.color}25` }}
              >
                <notif.icon className="w-5 h-5" style={{ color: notif.color }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-ui text-sm font-medium leading-snug">{notif.title}</p>
                  {!notif.read && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1" />
                  )}
                </div>
                <p className="font-body text-sm text-muted-foreground mt-0.5 truncate">{notif.body}</p>
                <p className="font-ui text-xs text-muted-foreground/60 mt-1">{notif.time}</p>
              </div>
            </div>
          ))}
        </div>

        {visible.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <Moon className="w-10 h-10 mx-auto mb-4 opacity-30 animate-float" />
            <p className="font-body">The silence is peaceful.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
