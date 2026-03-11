import { useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Users, Globe, Moon, Flame, Music, BookOpen, Gamepad2, Brain, Coffee, Sparkles, ArrowRight } from "lucide-react";

const ROOMS = [
  { id: "philosophy", name: "Philosophy", description: "Deep thoughts, existential questions, big ideas", members: 2143, active: 12, icon: Brain, color: "hsl(270 40% 55%)" },
  { id: "night-music", name: "Night Music", description: "Late night listening sessions and music appreciation", members: 1820, active: 8, icon: Music, color: "hsl(220 50% 55%)" },
  { id: "anime", name: "Anime & Manga", description: "All things anime — seasonal discussions, classics, recommendations", members: 3412, active: 24, icon: Sparkles, color: "hsl(330 40% 50%)" },
  { id: "late-night", name: "Late Night Thoughts", description: "The thoughts that keep you awake at 3am", members: 4103, active: 31, icon: Moon, color: "hsl(250 35% 55%)" },
  { id: "gaming", name: "Gaming Sanctum", description: "Strategy, RPGs, indie gems — all platforms welcome", members: 2719, active: 19, icon: Gamepad2, color: "hsl(160 40% 45%)" },
  { id: "tech", name: "Deep Tech", description: "Technology, programming, AI, and the future", members: 1248, active: 7, icon: BookOpen, color: "hsl(200 50% 50%)" },
  { id: "coffee", name: "Slow Mornings", description: "Coffee, tea, and the art of doing nothing", members: 891, active: 4, icon: Coffee, color: "hsl(30 40% 45%)" },
  { id: "trending", name: "Trending", description: "What the community is buzzing about right now", members: 5231, active: 47, icon: Flame, color: "hsl(15 60% 50%)" },
];

const INTERESTS = ["All", "Philosophy", "Music", "Anime", "Gaming", "Tech", "Lifestyle"];

export default function RoomsPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const filtered = ROOMS.filter((r) => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) || r.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = activeFilter === "All" || r.name.toLowerCase().includes(activeFilter.toLowerCase()) || r.description.toLowerCase().includes(activeFilter.toLowerCase());
    return matchesSearch && matchesFilter;
  });

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-10">
          <h1 className="font-display text-3xl font-semibold mb-2">Chat Rooms</h1>
          <p className="font-body text-muted-foreground">Find your people. Every room is a sanctuary.</p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search rooms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-muted/50 border-border/50 font-ui"
          />
        </div>

        {/* Interest filters */}
        <div className="flex gap-2 flex-wrap mb-8 overflow-x-auto pb-1 scrollbar-gothic">
          {INTERESTS.map((interest) => (
            <button
              key={interest}
              onClick={() => setActiveFilter(interest)}
              className={`px-4 py-1.5 rounded-full font-ui text-xs transition-all duration-200 flex-shrink-0 ${
                activeFilter === interest
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "glass text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              {interest}
            </button>
          ))}
        </div>

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((room) => (
            <Link key={room.id} to={`/rooms/${room.id}`}>
              <div className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300 cursor-pointer group h-full">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: `${room.color}20`, border: `1px solid ${room.color}30` }}
                  >
                    <room.icon className="w-6 h-6" style={{ color: room.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-display text-sm font-medium truncate">{room.name}</h3>
                      <Globe className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    </div>
                    <p className="font-body text-xs text-muted-foreground mb-3 leading-relaxed line-clamp-2">
                      {room.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 font-ui text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {room.members.toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500/80 animate-pulse" />
                          {room.active} online
                        </span>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all duration-200" />
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-muted-foreground">
            <Moon className="w-10 h-10 mx-auto mb-4 opacity-30" />
            <p className="font-body">No rooms found. Try a different search.</p>
            <button
              onClick={() => { setSearch(""); setActiveFilter("All"); }}
              className="mt-4 font-ui text-xs text-primary hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Create Room CTA */}
        <div className="mt-10 glass rounded-2xl p-6 text-center border border-dashed border-border/40">
          <h3 className="font-display text-lg mb-2">Start a New Sanctuary</h3>
          <p className="font-body text-sm text-muted-foreground mb-4">Create a room for your niche community.</p>
          <Button variant="gothic-outline">
            <Sparkles className="w-3.5 h-3.5 mr-1.5" />
            Create Room
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
