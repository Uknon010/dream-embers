import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase, isSupabaseConfigured } from "@/integrations/supabase/client";
import { getAllRooms, saveCustomRoom, slugifyRoomName, type RoomDefinition } from "@/lib/rooms";
import { EXIT_QUICK, SPRING_SETTLE, SPRING_SNAPPY } from "@/lib/motion";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, Bot, ChevronDown, Clock, Globe, Plus, Search, X } from "lucide-react";

const INTERESTS = ["All", "Philosophy", "Music", "Anime", "Gaming", "Tech", "Lifestyle"];

function RoomCard({
  room,
  activityText,
  index = 0,
}: {
  room: RoomDefinition;
  activityText: string;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING_SETTLE, delay: Math.min(index * 0.035, 0.22) }}
      whileHover={{ y: -2, transition: SPRING_SNAPPY }}
      whileTap={{ scale: 0.985, transition: SPRING_SNAPPY }}
      className="h-full min-w-0"
    >
      <Link to={`/rooms/${room.id}`} className="group block h-full min-w-0">
        <article className="flex h-full flex-col rounded-lg border border-border/80 bg-card p-5 transition-[border-color,background-color] duration-200 group-hover:border-primary/50 group-hover:bg-secondary/40">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border/80 bg-secondary/75 text-primary/90 transition-colors duration-200 group-hover:border-primary/40 group-hover:text-primary">
              <room.icon className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-ui text-base font-medium leading-snug">{room.name}</h3>
              <p className="mt-1.5 font-body text-sm leading-6 text-muted-foreground">
                {room.description}
              </p>
              <p
                className="mt-3 flex items-center gap-1.5 font-ui text-xs tabular-nums text-muted-foreground"
                aria-label={`${room.name} activity`}
              >
                <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {activityText}
              </p>
            </div>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/65 pt-3.5 font-ui text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              {room.isCustom ? "Custom room" : "Public room"}
            </span>
            <span className="flex items-center gap-1.5 text-foreground/80 transition-colors duration-200 group-hover:text-primary">
              Enter room
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </div>
        </article>
      </Link>
    </motion.div>
  );
}

export default function RoomsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [rooms, setRooms] = useState<RoomDefinition[]>(() => getAllRooms());
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [moreRoomsOpen, setMoreRoomsOpen] = useState(false);
  const [lastReplyByRoom, setLastReplyByRoom] = useState<Record<string, string | null>>({});
  const [activityState, setActivityState] = useState<"loading" | "ready" | "error">(
    isSupabaseConfigured ? "loading" : "ready",
  );

  // Create room modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [roomDesc, setRoomDesc] = useState("");
  const [roomCategory, setRoomCategory] = useState("Lifestyle");

  useEffect(() => {
    if (!createOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCreateOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [createOpen]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setActivityState("ready");
      return;
    }

    let active = true;

    const loadRoomActivity = async () => {
      try {
        const activity = await Promise.all(
          rooms.map(async (room) => {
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

        setLastReplyByRoom(
          Object.fromEntries(activity.map(({ roomId, createdAt }) => [roomId, createdAt])),
        );
        setActivityState("ready");
      } catch {
        if (active) setActivityState("error");
      }
    };

    void loadRoomActivity();
    return () => {
      active = false;
    };
  }, [rooms]);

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

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = roomName.trim();
    const slug = slugifyRoomName(trimmed);
    if (trimmed.length < 3 || !slug) {
      toast({
        title: "Room name too short",
        description: "Please pick a room name with at least 3 characters.",
        variant: "destructive",
      });
      return;
    }

    const created = saveCustomRoom(trimmed, roomDesc, roomCategory);
    setRooms(getAllRooms());
    setCreateOpen(false);
    setRoomName("");
    setRoomDesc("");
    toast({ title: `Room "${created.name}" opened` });
    navigate(`/rooms/${created.id}`);
  };

  const filtered = rooms.filter((room) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      room.name.toLowerCase().includes(query) || room.description.toLowerCase().includes(query);
    const matchesFilter =
      activeFilter === "All" ||
      room.category.toLowerCase() === activeFilter.toLowerCase() ||
      room.name.toLowerCase().includes(activeFilter.toLowerCase()) ||
      room.description.toLowerCase().includes(activeFilter.toLowerCase());
    return matchesSearch && matchesFilter;
  });

  const isFiltering = search.trim().length > 0 || activeFilter !== "All";

  const lateNightRoom = rooms.find((room) => room.id === "late-night");
  const afterHoursRoom = rooms.find((room) => room.id === "after-hours");
  const nightMusicRoom = rooms.find((room) => room.id === "night-music");

  const mainRoom = (() => {
    if (!lateNightRoom && !afterHoursRoom) return rooms[0] ?? null;
    if (!lateNightRoom) return afterHoursRoom ?? null;
    if (!afterHoursRoom) return lateNightRoom;

    if (activityState === "ready") {
      const lateNightReply = lastReplyByRoom[lateNightRoom.id];
      const afterHoursReply = lastReplyByRoom[afterHoursRoom.id];
      if (
        afterHoursReply &&
        (!lateNightReply ||
          new Date(afterHoursReply).getTime() > new Date(lateNightReply).getTime())
      ) {
        return afterHoursRoom;
      }
    }

    return lateNightRoom;
  })();

  const otherPrimaryCandidate =
    mainRoom?.id === "after-hours" ? lateNightRoom : afterHoursRoom;
  const secondaryRooms = [otherPrimaryCandidate, nightMusicRoom].filter(
    (room): room is RoomDefinition => Boolean(room && room.id !== mainRoom?.id),
  );
  const featuredIds = new Set(
    [mainRoom?.id, ...secondaryRooms.map((room) => room.id)].filter(Boolean),
  );
  const moreRooms = rooms.filter((room) => !featuredIds.has(room.id));

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">
              Conversations by topic
            </p>
            <h1 className="font-display text-4xl leading-tight sm:text-5xl">Find a room.</h1>
            <p className="mt-3 font-body text-base text-muted-foreground">
              Browse a subject, read the thread, and join in when you&apos;re ready. Every room is open to everyone.
            </p>
          </div>
          <Button asChild variant="gothic-outline" size="sm" className="self-start sm:self-end shrink-0">
            <Link to="/bot">
              <Bot className="h-4 w-4 text-primary" aria-hidden="true" />
              Ask Aether AI
            </Link>
          </Button>
        </div>

        <div className="relative mb-5">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            name="room-search"
            autoComplete="off"
            aria-label="Search rooms"
            placeholder="Search by room or topic…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-11 border-border/80 bg-card pl-10 font-ui text-sm placeholder:text-muted-foreground/70 focus-visible:border-primary/60 focus-visible:ring-primary/50"
          />
        </div>

        <div
          className="mb-8 flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
          aria-label="Filter rooms by interest"
        >
          {INTERESTS.map((interest) => {
            const isSelected = activeFilter === interest;
            return (
              <motion.button
                key={interest}
                type="button"
                aria-pressed={isSelected}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => setActiveFilter(interest)}
                className={`relative min-h-[38px] whitespace-nowrap shrink-0 rounded-md border px-3.5 py-1.5 font-ui text-xs transition-colors duration-200 ${
                  isSelected
                    ? "border-primary text-primary-foreground font-medium"
                    : "border-border/80 bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="rooms-filter-active"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[5px] bg-primary"
                  />
                )}
                <span className="relative z-10">{interest}</span>
              </motion.button>
            );
          })}
        </div>

        {isFiltering ? (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filtered.map((room, idx) => (
                <RoomCard key={`${activeFilter}-${room.id}`} room={room} activityText={activityLabel(room.id)} index={idx} />
              ))}
            </div>

            {filtered.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING_SETTLE}
                className="border-y border-border py-16 text-center text-muted-foreground"
              >
                <Search className="mx-auto mb-4 h-8 w-8 opacity-50" strokeWidth={1.4} aria-hidden="true" />
                <p className="font-body">No rooms match that search.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setActiveFilter("All");
                  }}
                  className="mt-4 font-ui text-xs text-primary underline-offset-4 hover:underline"
                >
                  Clear search and filters
                </button>
              </motion.div>
            )}
          </>
        ) : (
          <div className="space-y-8">
            {mainRoom && (
              <motion.section
                aria-label="Tonight's main room"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING_SETTLE}
              >
                <p className="mb-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">
                  Tonight&apos;s main room
                </p>
                <article className="group relative rounded-lg border border-primary/35 bg-card p-6 sm:p-7 transition-[border-color,background-color] duration-200 hover:border-primary/60 hover:bg-secondary/35">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-primary/30 bg-secondary/75 text-primary">
                        <mainRoom.icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-2xl sm:text-3xl leading-snug text-foreground">
                          {mainRoom.name}
                        </h2>
                        <p className="mt-2 max-w-2xl font-body text-sm sm:text-base leading-relaxed text-muted-foreground">
                          {mainRoom.description}
                        </p>
                        <p
                          className="mt-4 flex items-center gap-1.5 font-ui text-xs tabular-nums text-muted-foreground"
                          aria-label={`${mainRoom.name} activity`}
                        >
                          <Clock className="h-3.5 w-3.5 shrink-0 text-primary/80" strokeWidth={1.6} aria-hidden="true" />
                          {activityLabel(mainRoom.id)}
                        </p>
                      </div>
                    </div>
                    <Button asChild variant="gothic" className="shrink-0 self-start sm:self-end">
                      <Link to={`/rooms/${mainRoom.id}`} className="after:absolute after:inset-0">
                        Join tonight&apos;s room
                        <ArrowRight
                          className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </Link>
                    </Button>
                  </div>
                </article>
              </motion.section>
            )}

            {secondaryRooms.length > 0 && (
              <section aria-label="Also open tonight">
                <h2 className="mb-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                  Also open tonight
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {secondaryRooms.map((room, idx) => (
                    <motion.div
                      key={room.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.05 + idx * 0.05 }}
                      whileHover={{ y: -2, transition: SPRING_SNAPPY }}
                      whileTap={{ scale: 0.985, transition: SPRING_SNAPPY }}
                      className="h-full min-w-0"
                    >
                      <Link to={`/rooms/${room.id}`} className="group block h-full min-w-0">
                      <article className="flex h-full flex-col justify-between rounded-lg border border-border/80 bg-card p-4 sm:p-5 transition-[border-color,background-color] duration-200 group-hover:border-primary/50 group-hover:bg-secondary/40">
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border/80 bg-secondary/75 text-primary/90 transition-colors duration-200 group-hover:border-primary/40 group-hover:text-primary">
                            <room.icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-ui text-base font-medium leading-snug">{room.name}</h3>
                            <p className="mt-1 font-body text-sm leading-relaxed text-muted-foreground">
                              {room.shortDescription}
                            </p>
                          </div>
                        </div>
                        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/65 pt-3 font-ui text-xs text-muted-foreground">
                          <span
                            className="flex items-center gap-1.5 tabular-nums"
                            aria-label={`${room.name} activity`}
                          >
                            <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                            {activityLabel(room.id)}
                          </span>
                          <span className="flex items-center gap-1 text-foreground/80 transition-colors duration-200 group-hover:text-primary">
                            Enter room
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </div>
                      </article>
                    </Link>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {moreRooms.length > 0 && (
              <section aria-label="More rooms">
                <button
                  type="button"
                  aria-expanded={moreRoomsOpen}
                  aria-controls="more-rooms-grid"
                  onClick={() => setMoreRoomsOpen((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-lg border border-border/80 bg-card/60 px-4 py-3 text-left transition-[border-color,background-color] duration-200 hover:border-primary/50 hover:bg-secondary/40"
                >
                  <span className="font-ui text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                    More rooms{" "}
                    <span className="ml-1 tabular-nums text-muted-foreground/80">
                      ({moreRooms.length})
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 font-ui text-xs text-muted-foreground">
                    {moreRoomsOpen ? "Hide" : "Browse all"}
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        moreRoomsOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {moreRoomsOpen && (
                  <motion.div
                    id="more-rooms-grid"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: SPRING_SETTLE }}
                    className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"
                  >
                    {moreRooms.map((room, idx) => (
                      <RoomCard key={room.id} room={room} activityText={activityLabel(room.id)} index={idx} />
                    ))}
                  </motion.div>
                )}
              </section>
            )}
          </div>
        )}

        <div className="mt-10 rounded-lg border border-dashed border-border bg-card/50 p-6 text-center">
          <h2 className="font-ui text-base font-medium">Have a different topic in mind?</h2>
          <p className="mx-auto mt-2 max-w-md font-body text-sm text-muted-foreground">
            Start a room for the conversation you would like to have.
          </p>
          <Button variant="gothic-outline" className="mt-5" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create a room
          </Button>
        </div>
      </div>

      {/* Create Room Modal */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            key="create-room-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-room-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.16 } }}
            exit={{ opacity: 0, transition: EXIT_QUICK }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 overscroll-contain"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close modal"
              className="absolute inset-0 bg-background/85 backdrop-blur-sm cursor-default"
              onClick={() => setCreateOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: SPRING_SETTLE }}
              exit={{ opacity: 0, scale: 0.96, y: 8, transition: EXIT_QUICK }}
              className="relative surface-elevated rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain"
            >
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              aria-label="Close modal"
              className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary/70 hover:text-foreground transition-colors duration-200"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            <h2 id="create-room-title" className="font-display text-2xl mb-1">Start a room</h2>
            <p className="font-body text-sm text-muted-foreground mb-5">
              Give your room a clear subject so night owls know what to expect.
            </p>
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="room-name" className="font-ui text-xs text-muted-foreground">
                  Room name
                </Label>
                <Input
                  id="room-name"
                  name="room-name"
                  autoComplete="off"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  placeholder="Midnight Poetry or Indie Film Club…"
                  maxLength={50}
                  required
                  className="h-11 bg-secondary/45 border-border/80 focus:border-primary/60 font-ui text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-desc" className="font-ui text-xs text-muted-foreground">
                  Topic description
                </Label>
                <Textarea
                  id="room-desc"
                  name="room-desc"
                  value={roomDesc}
                  onChange={(e) => setRoomDesc(e.target.value)}
                  placeholder="What kind of conversation belongs here…"
                  rows={3}
                  maxLength={200}
                  className="bg-secondary/45 border-border/80 focus:border-primary/60 font-body text-sm resize-none"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-ui text-xs text-muted-foreground">
                  Category
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {INTERESTS.filter((i) => i !== "All").map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={roomCategory === cat}
                      onClick={() => setRoomCategory(cat)}
                      className={`px-3 py-1.5 rounded-md border font-ui text-xs transition-colors duration-200 ${
                        roomCategory === cat
                          ? "border-primary bg-primary text-primary-foreground font-medium"
                          : "border-border/80 bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="gothic-ghost" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="gothic" size="sm" disabled={roomName.trim().length < 3}>
                  Open room
                </Button>
              </div>
            </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
