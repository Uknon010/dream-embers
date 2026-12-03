import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowRight,
  Brain,
  Clapperboard,
  Coffee,
  Clock,
  Cpu,
  Flame,
  Gamepad2,
  Globe,
  Moon,
  Music2,
  Plus,
  Search,
  Sunset,
} from "lucide-react";

const ROOMS = [
  { id: "philosophy", name: "Philosophy", description: "Questions, ideas, and thoughtful disagreement without the debate-club atmosphere.", icon: Brain },
  { id: "night-music", name: "Night Music", description: "Share what you're listening to, trade recommendations, and talk about the records you keep replaying.", icon: Music2 },
  { id: "anime", name: "Anime & Manga", description: "Seasonal shows, enduring classics, manga picks, and spoiler-friendly discussions.", icon: Clapperboard },
  { id: "late-night", name: "Late Night Thoughts", description: "The unfinished thoughts, small worries, and unexpected ideas that surface after dark.", icon: Moon },
  { id: "gaming", name: "Gaming Sanctum", description: "Co-op plans, strategy, RPGs, and indie finds across every platform.", icon: Gamepad2 },
  { id: "tech", name: "Deep Tech", description: "Programming, new tools, AI, and careful conversations about where technology is heading.", icon: Cpu },
  { id: "coffee", name: "Slow Mornings", description: "Coffee, tea, breakfast, and the small routines that make a morning feel manageable.", icon: Coffee },
  { id: "trending", name: "Trending Topics", description: "A general room for current events and the subjects people want to talk through together.", icon: Flame },
  { id: "after-hours", name: "After Hours", description: "Unwind after school or work: small wins, low energy, and nothing that needs a deep take.", icon: Sunset },
];

const INTERESTS = ["All", "Philosophy", "Music", "Anime", "Gaming", "Tech", "Lifestyle"];

export default function RoomsPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [lastReplyByRoom, setLastReplyByRoom] = useState<Record<string, string | null>>({});
  const [activityState, setActivityState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;

    const loadRoomActivity = async () => {
      try {
        const activity = await Promise.all(
          ROOMS.map(async (room) => {
            const { data, error } = await supabase
              .from("messages")
              .select("created_at")
              .eq("room_slug", room.id)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();

            return { roomId: room.id, createdAt: data?.created_at ?? null, failed: Boolean(error) };
          }),
        );

        if (!active) return;
        if (activity.some((item) => item.failed)) {
          setActivityState("error");
          return;
        }

        setLastReplyByRoom(Object.fromEntries(activity.map(({ roomId, createdAt }) => [roomId, createdAt])));
        setActivityState("ready");
      } catch {
        if (active) setActivityState("error");
      }
    };

    void loadRoomActivity();
    return () => { active = false; };
  }, []);

  const activityLabel = (roomId: string) => {
    if (activityState === "loading") return "Checking activity…";
    if (activityState === "error") return "Activity unavailable";

    const lastReply = lastReplyByRoom[roomId];
    if (!lastReply) return "Quiet for now";

    const elapsed = Math.max(0, Date.now() - new Date(lastReply).getTime());
    if (elapsed < 60_000) return "Last reply just now";
    if (elapsed < 3_600_000) return `Last reply ${Math.floor(elapsed / 60_000)}m ago`;
    if (elapsed < 86_400_000) return `Last reply ${Math.floor(elapsed / 3_600_000)}h ago`;
    return `Last reply ${Math.floor(elapsed / 86_400_000)}d ago`;
  };

  const filtered = ROOMS.filter((room) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = room.name.toLowerCase().includes(query) || room.description.toLowerCase().includes(query);
    const matchesFilter = activeFilter === "All"
      || room.name.toLowerCase().includes(activeFilter.toLowerCase())
      || room.description.toLowerCase().includes(activeFilter.toLowerCase())
      || (activeFilter === "Lifestyle" && (room.id === "coffee" || room.id === "after-hours"));
    return matchesSearch && matchesFilter;
  });

  const spotlightRooms = activityState === "ready"
    ? ROOMS
      .map((room) => ({ room, lastReply: lastReplyByRoom[room.id] ?? null }))
      .filter((item) => Boolean(item.lastReply))
      .sort((a, b) => new Date(b.lastReply as string).getTime() - new Date(a.lastReply as string).getTime())
      .slice(0, 3)
    : [];

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
        <div className="mb-8 max-w-2xl">
          <p className="mb-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">Conversations by topic</p>
          <h1 className="font-display text-4xl leading-tight sm:text-5xl">Find a room.</h1>
          <p className="mt-3 font-body text-base text-muted-foreground">
            Browse a subject, read the thread, and join in when you&apos;re ready. Every room is open to everyone.
          </p>
        </div>

        <div className="relative mb-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search rooms"
            placeholder="Search by room or topic"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="border-border bg-card pl-10 font-ui placeholder:text-muted-foreground/70 focus-visible:ring-primary/60"
          />
        </div>

        <div className="mb-8 flex flex-wrap gap-2" aria-label="Filter rooms by interest">
          {INTERESTS.map((interest) => (
            <button
              key={interest}
              type="button"
              aria-pressed={activeFilter === interest}
              onClick={() => setActiveFilter(interest)}
              className={`rounded-md border px-3.5 py-1.5 font-ui text-xs transition-colors ${
                activeFilter === interest
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {interest}
            </button>
          ))}
        </div>

        {spotlightRooms.length > 0 && (
          <section className="mb-8" aria-label="Recently active rooms">
            <h2 className="mb-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">Lately active</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {spotlightRooms.map(({ room, lastReply }) => (
                <Link key={room.id} to={`/rooms/${room.id}`} className="group block h-full min-w-0">
                  <article className="flex h-full flex-col rounded-lg border border-primary/25 bg-card p-4 transition-colors group-hover:border-primary/55 group-hover:bg-secondary/35">
                    <div className="flex items-center gap-2.5">
                      <room.icon className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} aria-hidden="true" />
                      <h3 className="min-w-0 truncate font-ui text-sm font-medium">{room.name}</h3>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 font-ui text-xs text-muted-foreground" aria-label={`${room.name} activity`}>
                      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                      {activityLabel(room.id)}
                    </p>
                  </article>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`} className="group block h-full min-w-0">
              <article className="flex h-full flex-col rounded-lg border border-border bg-card p-5 transition-colors group-hover:border-primary/55 group-hover:bg-secondary/35">
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-primary">
                    <room.icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-ui text-base font-medium">{room.name}</h2>
                    <p className="mt-2 font-body text-sm leading-6 text-muted-foreground">
                      {room.description}
                    </p>
                    <p className="mt-3 flex items-center gap-1.5 font-ui text-xs text-muted-foreground" aria-label={`${room.name} activity`}>
                      <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                      {activityLabel(room.id)}
                    </p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/70 pt-4 font-ui text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    Public room
                  </span>
                  <span className="flex items-center gap-1.5 text-foreground/75 transition-colors group-hover:text-primary">
                    Enter room
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </article>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="border-y border-border py-16 text-center text-muted-foreground">
            <Search className="mx-auto mb-4 h-8 w-8 opacity-50" strokeWidth={1.4} aria-hidden="true" />
            <p className="font-body">No rooms match that search.</p>
            <button
              type="button"
              onClick={() => { setSearch(""); setActiveFilter("All"); }}
              className="mt-4 font-ui text-xs text-primary underline-offset-4 hover:underline"
            >
              Clear search and filters
            </button>
          </div>
        )}

        <div className="mt-10 rounded-lg border border-dashed border-border bg-card/50 p-6 text-center">
          <h2 className="font-ui text-base font-medium">Have a different topic in mind?</h2>
          <p className="mx-auto mt-2 max-w-md font-body text-sm text-muted-foreground">
            Start a room for the conversation you would like to have.
          </p>
          <Button variant="gothic-outline" className="mt-5">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create a room
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
