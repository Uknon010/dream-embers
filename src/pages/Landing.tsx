import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { MessageCircle, Users, Sparkles, Moon, Star, Compass, BookOpen, Bell } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const FEATURES = [
  {
    icon: MessageCircle,
    title: "Soulful Chat Rooms",
    description: "Join intimate rooms built around shared passions — music, philosophy, gaming, and more.",
  },
  {
    icon: Users,
    title: "Meet Kindred Spirits",
    description: "Discover people who understand you. No follower counts, no popularity contests.",
  },
  {
    icon: Sparkles,
    title: "Daily Prompts",
    description: "Never run out of things to say. Curated conversation starters spark real dialogue.",
  },
  {
    icon: Compass,
    title: "Wander & Discover",
    description: "Explore random conversations, stumble upon interesting people, let serendipity guide you.",
  },
  {
    icon: BookOpen,
    title: "Community Board",
    description: "Share thoughts, short stories, or questions on a calm community board free of algorithms.",
  },
  {
    icon: Bell,
    title: "Gentle Nudges",
    description: "Simple notifications that respect your peace — only what matters, nothing more.",
  },
];

const ROOMS = [
  { name: "Philosophy", members: "2.1k", color: "hsl(270 40% 55%)" },
  { name: "Night Music", members: "1.8k", color: "hsl(220 50% 50%)" },
  { name: "Anime & Manga", members: "3.4k", color: "hsl(330 35% 45%)" },
  { name: "Deep Tech", members: "1.2k", color: "hsl(200 45% 45%)" },
  { name: "Late Night Thoughts", members: "4.1k", color: "hsl(280 35% 50%)" },
  { name: "Gaming Sanctum", members: "2.7k", color: "hsl(160 35% 40%)" },
];

const TESTIMONIALS = [
  {
    text: "Finally a place that feels calm. I've met people who actually talk about things that matter.",
    author: "Aria M.",
    role: "Student",
  },
  {
    text: "The philosophy room changed how I think. Real conversations, no noise.",
    author: "Cael T.",
    role: "Writer",
  },
  {
    text: "I'm an introvert and this is the only social platform I've ever felt comfortable on.",
    author: "Solène V.",
    role: "Artist",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/30">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5 text-primary animate-pulse-glow" />
            <span className="font-display text-lg font-semibold gradient-text">Vesper</span>
          </div>
          <div className="hidden md:flex items-center gap-8 font-ui text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#rooms" className="hover:text-foreground transition-colors">Rooms</a>
            <a href="#community" className="hover:text-foreground transition-colors">Community</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="font-ui text-muted-foreground hover:text-foreground">
                Sign In
              </Button>
            </Link>
            <Link to="/signup">
              <Button variant="gothic" size="sm">Join Free</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        {/* Background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${heroBg})` }}
        />
        <div className="absolute inset-0 bg-background/70" />
        <div className="absolute inset-0" style={{ background: "var(--gradient-glow)" }} />

        {/* Floating stars */}
        {[...Array(12)].map((_, i) => (
          <Star
            key={i}
            className="absolute text-primary/30 animate-star-twinkle"
            style={{
              width: `${8 + (i % 4) * 4}px`,
              height: `${8 + (i % 4) * 4}px`,
              top: `${10 + (i * 7) % 80}%`,
              left: `${5 + (i * 9) % 90}%`,
              animationDelay: `${i * 0.4}s`,
            }}
          />
        ))}

        <div className="relative container text-center max-w-4xl animate-fade-in">
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 mb-8 text-sm font-ui text-muted-foreground">
            <Sparkles className="w-3 h-3 text-primary" />
            A calm space for real connection
          </div>

          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-semibold mb-6 leading-tight">
            Where <span className="gradient-text glow-text">Souls</span>
            <br />
            Find Their Voice
          </h1>

          <p className="font-body text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            A quiet corner of the internet. No algorithms, no popularity races.
            Just thoughtful conversations with people who get it.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/signup">
              <Button variant="gothic" size="xl" className="w-full sm:w-auto animate-pulse-glow">
                <Moon className="w-4 h-4 mr-2" />
                Enter Vesper
              </Button>
            </Link>
            <Link to="/rooms">
              <Button variant="gothic-outline" size="xl" className="w-full sm:w-auto">
                <MessageCircle className="w-4 h-4 mr-2" />
                Browse Rooms
              </Button>
            </Link>
          </div>

          <p className="mt-6 font-ui text-xs text-muted-foreground/60">
            Free forever · No credit card required · Anonymous option available
          </p>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* Features Section */}
      <section id="features" className="py-32 relative">
        <div className="container max-w-6xl">
          <div className="text-center mb-20">
            <p className="font-ui text-xs uppercase tracking-widest text-primary mb-4">The Platform</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold mb-6">
              Built for <span className="gradient-text">Depth</span>
            </h2>
            <p className="font-body text-lg text-muted-foreground max-w-xl mx-auto">
              Every feature is designed to nurture conversation, not consumption.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature, i) => (
              <div
                key={i}
                className="glass rounded-2xl p-6 hover:glow-border transition-all duration-500 group"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-display text-base font-medium mb-2">{feature.title}</h3>
                <p className="font-body text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Rooms Preview */}
      <section id="rooms" className="py-32 relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, hsl(270 30% 12% / 0.5) 0%, transparent 70%)" }} />
        <div className="container max-w-6xl relative">
          <div className="text-center mb-20">
            <p className="font-ui text-xs uppercase tracking-widest text-primary mb-4">Live Rooms</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold mb-6">
              Find Your <span className="gradient-text">Tribe</span>
            </h2>
            <p className="font-body text-lg text-muted-foreground max-w-xl mx-auto">
              Dozens of curated rooms, always welcoming new voices.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ROOMS.map((room, i) => (
              <Link key={i} to="/signup">
                <div className="glass rounded-2xl p-5 hover:glow-border transition-all duration-500 cursor-pointer group flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-3 h-3 rounded-full animate-pulse"
                      style={{ backgroundColor: room.color, boxShadow: `0 0 8px ${room.color}` }}
                    />
                    <span className="font-display text-sm">{room.name}</span>
                  </div>
                  <span className="font-ui text-xs text-muted-foreground">{room.members} drifters</span>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link to="/signup">
              <Button variant="gothic-outline">See All Rooms</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="community" className="py-32">
        <div className="container max-w-5xl">
          <div className="text-center mb-20">
            <p className="font-ui text-xs uppercase tracking-widest text-primary mb-4">Voices</p>
            <h2 className="font-display text-4xl md:text-5xl font-semibold mb-6">
              Words from the <span className="gradient-text">Community</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="glass rounded-2xl p-6">
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-3 h-3 fill-primary text-primary" />
                  ))}
                </div>
                <p className="font-body text-base text-foreground/80 mb-4 leading-relaxed italic">"{t.text}"</p>
                <div>
                  <p className="font-ui text-sm font-medium">{t.author}</p>
                  <p className="font-ui text-xs text-muted-foreground">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 50%, hsl(270 40% 20% / 0.3) 0%, transparent 70%)" }} />
        <div className="container max-w-2xl text-center relative">
          <Moon className="w-12 h-12 text-primary mx-auto mb-6 animate-float" />
          <h2 className="font-display text-4xl md:text-5xl font-semibold mb-6">
            The Night is<br /><span className="gradient-text">Waiting for You</span>
          </h2>
          <p className="font-body text-lg text-muted-foreground mb-10">
            Join thousands of thoughtful people having the conversations that matter.
          </p>
          <Link to="/signup">
            <Button variant="gothic" size="xl" className="animate-pulse-glow">
              Begin Your Journey
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/30 py-12">
        <div className="container max-w-6xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Moon className="w-4 h-4 text-primary" />
            <span className="font-display text-sm gradient-text">Vesper</span>
          </div>
          <p className="font-ui text-xs text-muted-foreground">
            © 2026 Vesper · A quiet place for real connection
          </p>
          <div className="flex gap-6 font-ui text-xs text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
