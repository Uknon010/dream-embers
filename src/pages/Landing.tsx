import { Link, Navigate } from "react-router-dom";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import {
  SPRING_SETTLE,
  SPRING_SNAPPY,
  VIEWPORT_ONCE,
  heroItemVariants,
  heroStaggerVariants,
} from "@/lib/motion";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Coffee,
  DoorOpen,
  Gamepad2,
  Hash,
  MessageCircle,
  Moon,
  Music2,
} from "lucide-react";
import { VesperMark } from "@/components/VesperMark";

const ROOMS = [
  {
    id: "philosophy",
    name: "Philosophy",
    description: "A good question, a different perspective, and no rush to reach a conclusion.",
    icon: Brain,
  },
  {
    id: "night-music",
    name: "Night Music",
    description: "What you're listening to, how you found it, and why it stayed with you.",
    icon: Music2,
  },
  {
    id: "gaming",
    name: "Gaming Sanctum",
    description: "Co-op plans, indie recommendations, and the boss fight that took all evening.",
    icon: Gamepad2,
  },
  {
    id: "coffee",
    name: "Slow Mornings",
    description: "Coffee, breakfast, small routines, and an easier start to the day.",
    icon: Coffee,
  },
];

const REPLIES = [
  {
    author: "Theo",
    initial: "T",
    time: "11:49 PM",
    body: "I read it last winter and had the same feeling. The second half completely changed how I understood the first few chapters.",
  },
  {
    author: "Inez",
    initial: "I",
    time: "11:56 PM",
    body: "Adding it to my list. I finished Never Let Me Go last week and want something else that gives me a lot to sit with.",
  },
];

const STEPS = [
  {
    icon: DoorOpen,
    title: "Pick a room",
    body: "Start with something you already care about: a book, a game, a record, or a question you keep turning over.",
  },
  {
    icon: BookOpen,
    title: "Read the thread",
    body: "There is no pressure to jump in immediately. Get a feel for the conversation and reply when you have something to add.",
  },
  {
    icon: Moon,
    title: "Come back later",
    body: "Use the community board for slower thoughts, then return when it suits you. Nothing here is built around keeping you online.",
  },
];

export default function Landing() {
  const { user, loading } = useAuth();

  if (!loading && user) return <Navigate to="/rooms" replace />;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3.5 focus:py-2 focus:font-ui focus:text-xs focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <nav className="sticky top-0 z-50 border-b border-border/80 bg-background/95 backdrop-blur-md" aria-label="Main navigation">
        <div className="container flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-4">
          <Link to="/" className="flex min-w-0 items-center gap-2.5 group whitespace-nowrap shrink-0" aria-label="Vesper home">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/5 text-primary transition-colors duration-200 group-hover:border-primary/60 group-hover:bg-primary/10">
              <VesperMark className="h-4 w-4" aria-hidden="true" />
            </span>
            <span translate="no" className="font-display text-2xl leading-none tracking-tight">Vesper</span>
          </Link>

          <div className="hidden items-center gap-7 font-ui text-sm text-muted-foreground md:flex">
            <Link to="/rooms" className="transition-colors duration-200 hover:text-foreground whitespace-nowrap">Rooms</Link>
            <Link to="/bot" className="transition-colors duration-200 hover:text-foreground whitespace-nowrap">Aether AI</Link>
            <Link to="/about" className="transition-colors duration-200 hover:text-foreground whitespace-nowrap">About</Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:bg-secondary/70 hover:text-foreground">
              <Link to="/login">Sign in</Link>
            </Button>
            <Button asChild variant="gothic" size="sm">
              <Link to="/signup">Join Vesper</Link>
            </Button>
          </div>
        </div>
      </nav>

      <main id="main-content">
        <section className="border-b border-border">
          <div className="container grid max-w-6xl gap-14 py-16 sm:py-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-20 lg:py-28">
            <motion.div
              className="min-w-0"
              variants={heroStaggerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div
                variants={heroItemVariants}
                className="mb-6 flex items-center gap-3 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary"
              >
                <span className="h-px w-8 bg-primary" aria-hidden="true" />
                Conversations, not a feed
              </motion.div>
              <motion.h1
                variants={heroItemVariants}
                className="max-w-xl font-display text-5xl leading-[0.98] sm:text-6xl lg:text-7xl"
              >
                A quieter place to talk.
              </motion.h1>
              <motion.p
                variants={heroItemVariants}
                className="mt-7 max-w-lg font-body text-lg leading-relaxed text-muted-foreground sm:text-xl"
              >
                A quiet corner for late-night conversations about books, music, games, and whatever&apos;s keeping you awake.
              </motion.p>
              <motion.p
                variants={heroItemVariants}
                className="mt-4 max-w-md font-body text-sm leading-relaxed text-muted-foreground"
              >
                Drop into a room, read what people are saying, and add something when you&apos;re ready.
              </motion.p>

              <motion.div variants={heroItemVariants} className="mt-9 flex flex-col gap-3 sm:flex-row">
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className="w-full sm:w-auto"
                >
                  <Button asChild variant="gothic" size="lg" className="w-full sm:w-auto">
                    <Link to="/rooms">
                      Find a room
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </motion.div>
                <motion.div
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className="w-full sm:w-auto"
                >
                  <Button asChild variant="gothic-outline" size="lg" className="w-full sm:w-auto">
                    <Link to="/bot">Talk to Aether AI</Link>
                  </Button>
                </motion.div>
              </motion.div>

              <motion.ul
                variants={heroItemVariants}
                className="mt-7 flex flex-wrap gap-x-5 gap-y-2 font-ui text-xs text-muted-foreground"
              >
                <li>No follower counts</li>
                <li className="sm:before:mr-5 sm:before:text-muted-foreground/50 sm:before:content-['·']">No algorithmic feed</li>
                <li className="sm:before:mr-5 sm:before:text-muted-foreground/50 sm:before:content-['·']">Free to join</li>
              </motion.ul>
              <p className="mt-6 max-w-md border-l border-primary/40 pl-4 font-body text-sm leading-relaxed text-muted-foreground">
                <span className="text-foreground">Aether</span> is an optional AI guide. It can point you to a room, help shape a reply, or keep you company while you think something through.
              </p>
            </motion.div>

            <motion.div
              className="relative min-w-0"
              initial={{ opacity: 0, y: 20, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ ...SPRING_SETTLE, delay: 0.1 }}
            >
              <div
                className="pointer-events-none absolute -inset-x-10 -top-24 bottom-10 -z-0 opacity-90"
                style={{
                  background:
                    "radial-gradient(60% 50% at 70% 20%, hsl(var(--primary) / 0.16), transparent 70%)",
                }}
                aria-hidden="true"
              />
              <div className="relative overflow-hidden rounded-lg surface-elevated shadow-[0_30px_80px_-40px_hsl(var(--primary)/0.35)]">
                <div className="flex items-center justify-between gap-4 border-b border-border/80 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border/80 bg-secondary/75 text-primary">
                      <Hash className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-ui text-sm font-medium">Late Night Thoughts</p>
                      <p className="font-ui text-[11px] text-muted-foreground">Sample room thread</p>
                    </div>
                  </div>
                  <span className="flex shrink-0 items-center gap-1.5 font-ui text-[11px] tracking-wide text-muted-foreground">
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                    Thread
                  </span>
                </div>

                <article className="p-4 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/10 font-display text-sm text-primary">
                      M
                    </span>
                    <div>
                      <p className="font-ui text-sm font-medium leading-tight">Mara</p>
                      <p className="font-ui text-[11px] tabular-nums text-muted-foreground mt-0.5">11:42 PM</p>
                    </div>
                  </div>
                  <p className="mt-4 break-words font-body text-[15px] leading-7 text-foreground/90">
                    I keep thinking about the last chapter of <em>The Left Hand of Darkness</em>. Has anyone else read it more than once? I suspect I missed half of it the first time.
                  </p>
                  <div className="mt-4 flex items-center gap-2 font-ui text-[11px] text-muted-foreground">
                    <BookOpen className="h-3.5 w-3.5 text-primary/90" strokeWidth={1.6} aria-hidden="true" />
                    Books after midnight
                  </div>
                </article>

                <div className="ml-5 border-l border-border/75 pl-4 pr-4 sm:ml-8 sm:pl-6 sm:pr-6">
                  {REPLIES.map((reply, idx) => (
                    <motion.article
                      key={reply.author}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ ...SPRING_SETTLE, delay: 0.24 + idx * 0.1 }}
                      className="border-t border-border/65 py-4 sm:py-5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border/80 bg-secondary font-ui text-[10px] font-medium text-muted-foreground">
                          {reply.initial}
                        </span>
                        <p className="font-ui text-xs font-medium">{reply.author}</p>
                        <span className="font-ui text-[11px] tabular-nums text-muted-foreground">{reply.time}</span>
                      </div>
                      <p className="mt-2.5 break-words font-body text-sm leading-6 text-muted-foreground">
                        {reply.body}
                      </p>
                    </motion.article>
                  ))}
                </div>

                <Link
                  to="/signup"
                  className="group flex items-center gap-3 border-t border-border/80 bg-secondary/40 px-4 py-3.5 transition-colors duration-200 hover:bg-secondary/75 sm:px-5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-dashed border-border font-ui text-[10px] text-muted-foreground">
                    You
                  </span>
                  <span className="min-w-0 flex-1 font-ui text-sm text-muted-foreground group-hover:text-foreground transition-colors duration-200">
                    Join the conversation
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
              <p className="relative mt-3 font-ui text-xs leading-relaxed text-muted-foreground">
                A preview of a Vesper thread: one room, a few replies, and nothing competing for your attention.
              </p>
            </motion.div>
          </div>
        </section>

        <section id="rooms" className="scroll-mt-20 border-b border-border">
          <div className="container max-w-6xl py-16 sm:py-24">
            <div className="grid gap-5 md:grid-cols-2 md:items-end">
              <div>
                <p className="mb-4 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">Rooms</p>
                <h2 className="font-display text-4xl leading-tight sm:text-5xl">Pick a topic. Start anywhere.</h2>
              </div>
              <p className="max-w-md font-body text-base leading-relaxed text-muted-foreground md:justify-self-end">
                Each room has a subject, not a popularity score. Browse what sounds interesting and see where the conversation goes.
              </p>
            </div>

            <div className="mt-12 border-t border-border/80">
              {ROOMS.map((room, idx) => (
                <motion.div
                  key={room.name}
                  initial={{ y: 10 }}
                  whileInView={{ y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ ...SPRING_SETTLE, delay: idx * 0.05 }}
                  whileTap={{ scale: 0.992 }}
                >
                  <Link
                    to={`/rooms/${room.id}`}
                    className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border/80 py-5 transition-colors duration-200 hover:bg-card/75 sm:gap-5 sm:px-3"
                  >
                    <room.icon className="h-5 w-5 text-primary/90 transition-colors duration-200 group-hover:text-primary" strokeWidth={1.5} aria-hidden="true" />
                    <div className="min-w-0">
                      <h3 className="font-ui text-sm font-medium sm:text-base">{room.name}</h3>
                      <p className="mt-1 font-body text-sm leading-6 text-muted-foreground">{room.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 group-hover:translate-x-1 group-hover:text-primary" aria-hidden="true" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-20 border-b border-border bg-card">
          <div className="container max-w-6xl py-16 sm:py-24">
            <div className="max-w-2xl">
              <p className="mb-4 font-ui text-[11px] font-medium uppercase tracking-[0.2em] text-primary">How it works</p>
              <h2 className="font-display text-4xl leading-tight sm:text-5xl text-balance">A social app with fewer moving parts.</h2>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {STEPS.map((step, idx) => (
                <motion.div
                  key={step.title}
                  initial={{ y: 10 }}
                  whileInView={{ y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  transition={{ ...SPRING_SETTLE, delay: idx * 0.06 }}
                  className="flex flex-col gap-4 rounded-lg border border-border/80 bg-background p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-primary/35 bg-primary/5 text-primary">
                    <step.icon className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-2xl leading-tight">{step.title}</h3>
                  <p className="font-body text-sm leading-6 text-muted-foreground">{step.body}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section>
          <motion.div
            initial={{ y: 10 }}
            whileInView={{ y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={SPRING_SETTLE}
            className="container flex max-w-6xl flex-col items-start gap-7 py-16 sm:py-20 md:flex-row md:items-center md:justify-between"
          >
            <div>
              <h2 className="font-display text-4xl sm:text-5xl">The room is open.</h2>
              <p className="mt-3 font-body text-base text-muted-foreground">Make an account and join the conversation.</p>
            </div>
            <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }} transition={SPRING_SNAPPY} className="w-full shrink-0 sm:w-auto">
              <Button asChild variant="gothic" size="lg" className="w-full shrink-0 sm:w-auto">
                <Link to="/signup">
                  Create your account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="container flex max-w-6xl flex-col gap-4 py-8 font-ui text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-foreground">
            <VesperMark className="h-4 w-4 text-primary" aria-hidden="true" />
            <span translate="no" className="font-display text-lg">Vesper</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/about" className="hover:text-foreground transition-colors">About</Link>
            <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
            <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <p className="font-ui text-xs">© 2026 Vesper. Built for unhurried conversation.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
