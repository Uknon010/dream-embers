import { useState } from "react";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Compass, Shuffle, MessageCircle, User, Sparkles, Moon, Coffee, Music, Brain, Gamepad2 } from "lucide-react";
import { Link } from "react-router-dom";

const PEOPLE = [
  { id: 1, name: "stargazer_77", bio: "Philosopher by night, coder by day. I believe ideas should disturb you.", interests: ["Philosophy", "Tech", "Late Night"], online: true, color: "hsl(270 40% 55%)" },
  { id: 2, name: "midnight_bloom", bio: "Lost in music and long books. Amateur poet, professional daydreamer.", interests: ["Music", "Poetry", "Anime"], online: false, color: "hsl(220 50% 55%)" },
  { id: 3, name: "velvet_echo", bio: "Just here to have real conversations. No small talk, please.", interests: ["Philosophy", "Gaming", "Tech"], online: true, color: "hsl(200 45% 50%)" },
  { id: 4, name: "nocturn_e", bio: "Night owl. Anime fan. Overthinks everything.", interests: ["Anime", "Late Night", "Music"], online: true, color: "hsl(330 40% 50%)" },
  { id: 5, name: "solstice_x", bio: "Games are just interactive philosophy. Change my mind.", interests: ["Gaming", "Philosophy", "Tech"], online: false, color: "hsl(160 40% 45%)" },
  { id: 6, name: "vale_dusk", bio: "Slow mornings, slow conversations. Here for depth.", interests: ["Coffee", "Music", "Poetry"], online: true, color: "hsl(30 40% 45%)" },
];

const CONVERSATION_STARTERS = [
  "What's a piece of media that quietly changed how you see the world?",
  "If you could have one long conversation with anyone in history, who and why?",
  "What's something you believe that most people around you don't?",
  "Describe your perfect evening in three words.",
  "What's the last thing that genuinely surprised you?",
  "Which fictional world would you actually want to live in?",
];

const INTEREST_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Philosophy: Brain,
  Music: Music,
  Gaming: Gamepad2,
  "Late Night": Moon,
  Coffee: Coffee,
  Anime: Sparkles,
  Tech: Sparkles,
  Poetry: Sparkles,
};

export default function DiscoverPage() {
  const [promptIndex, setPromptIndex] = useState(0);
  const [connectingId, setConnectingId] = useState<number | null>(null);

  const nextPrompt = () => setPromptIndex((i) => (i + 1) % CONVERSATION_STARTERS.length);

  const handleConnect = (id: number) => {
    setConnectingId(id);
    setTimeout(() => setConnectingId(null), 1500);
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-10">
          <h1 className="font-display text-3xl font-semibold mb-2">Discover</h1>
          <p className="font-body text-muted-foreground">Wander. Stumble upon kindred spirits.</p>
        </div>

        {/* Random Conversation Starter */}
        <div className="glass rounded-2xl p-6 mb-10 border border-primary/15 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full -translate-y-20 translate-x-20" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-ui text-xs uppercase tracking-widest text-primary">Conversation Starter</span>
            </div>
            <p className="font-body text-xl leading-relaxed mb-5 italic">
              "{CONVERSATION_STARTERS[promptIndex]}"
            </p>
            <div className="flex gap-3">
              <Button variant="gothic" size="sm" onClick={nextPrompt}>
                <Shuffle className="w-3 h-3 mr-1" />
                New Prompt
              </Button>
              <Button variant="gothic-outline" size="sm">
                <MessageCircle className="w-3 h-3 mr-1" />
                Post to Board
              </Button>
            </div>
          </div>
        </div>

        {/* People Grid */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl">Wanderers Online</h2>
            <Button variant="gothic-outline" size="sm" onClick={() => {}}>
              <Shuffle className="w-3 h-3 mr-1" />
              Shuffle
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {PEOPLE.map((person) => (
              <div key={person.id} className="glass rounded-2xl p-5 hover:glow-border transition-all duration-300 group flex flex-col gap-4">
                {/* Profile */}
                <div className="flex items-start gap-3">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center font-display text-sm font-semibold flex-shrink-0 relative"
                    style={{ backgroundColor: `${person.color}20`, color: person.color, border: `1px solid ${person.color}30` }}
                  >
                    {person.name[0].toUpperCase()}
                    {person.online && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2 border-background" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-ui text-sm font-medium">{person.name}</p>
                    <p className="font-ui text-xs text-muted-foreground">{person.online ? "Online now" : "Recently active"}</p>
                  </div>
                </div>

                {/* Bio */}
                <p className="font-body text-sm text-muted-foreground leading-relaxed">
                  {person.bio}
                </p>

                {/* Interests */}
                <div className="flex flex-wrap gap-1.5">
                  {person.interests.map((interest) => {
                    const Icon = INTEREST_ICONS[interest] ?? Sparkles;
                    return (
                      <span
                        key={interest}
                        className="flex items-center gap-1 font-ui text-xs px-2 py-1 rounded-full bg-secondary/50 text-muted-foreground"
                      >
                        <Icon className="w-2.5 h-2.5" />
                        {interest}
                      </span>
                    );
                  })}
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-auto">
                  <Button
                    variant="gothic"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleConnect(person.id)}
                    disabled={connectingId === person.id}
                  >
                    {connectingId === person.id ? (
                      <><div className="w-3 h-3 border border-primary-foreground/50 border-t-primary-foreground rounded-full animate-spin" /> Connecting...</>
                    ) : (
                      <><MessageCircle className="w-3 h-3" /> Message</>
                    )}
                  </Button>
                  <Link to={`/profile/${person.name}`}>
                    <Button variant="gothic-outline" size="sm">
                      <User className="w-3 h-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Random Chat CTA */}
        <div className="glass rounded-2xl p-6 text-center border border-primary/15">
          <Compass className="w-8 h-8 text-primary mx-auto mb-3 animate-float" />
          <h3 className="font-display text-lg mb-2">Random Encounter</h3>
          <p className="font-body text-sm text-muted-foreground mb-4">
            Match with a random online user. Start a conversation, see where it goes.
          </p>
          <Button variant="gothic" size="default">
            <Shuffle className="w-4 h-4 mr-2" />
            Random Match
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
