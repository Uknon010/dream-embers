import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Copy } from "lucide-react";
import { VesperMark } from "@/components/VesperMark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface MonetizationOption {
  model: string;
  howItWorks: string;
  pros: string;
  ethosRisk: string;
}

const ANTI_GOALS = [
  "No follower counts or popularity leaderboards.",
  "No algorithmic feed engineered around outrage or infinite scroll.",
  "No streak traps, guilt notifications, or dark retention patterns.",
  "No bloated feature sprawl that dilutes live room conversation.",
];

const MONETIZATION_OPTIONS: MonetizationOption[] = [
  {
    model: "Optional Membership",
    howItWorks: "Core rooms stay free; members pay a small monthly fee for quiet extras like custom rooms or archive tools.",
    pros: "Direct, predictable revenue aligned with users rather than advertisers.",
    ethosRisk: "Paywalling core social features too early can split a small community.",
  },
  {
    model: "Curated Cultural Sponsorships",
    howItWorks: "Occasional, clearly labeled placements from aligned indie publishers, music labels, or campus events—zero tracking.",
    pros: "Keeps Vesper 100% free for college students with tight budgets.",
    ethosRisk: "Poorly chosen sponsors quickly break the calm, non-commercial tone.",
  },
  {
    model: "Community Patronage",
    howItWorks: "Voluntary supporter contributions once a loyal nightly core wants to keep the lights on independently.",
    pros: "Highest trust and zero compromise on product simplicity.",
    ethosRisk: "Hard to rely on until a dedicated, high-retention core already exists.",
  },
  {
    model: "Stay Free Until Retention Proves Out",
    howItWorks: "Defer monetization completely while focusing on getting 30–50 returning night owls into one live room.",
    pros: "Zero friction during cold-start; lets real usage guide the business model.",
    ethosRisk: "Operating costs must stay lean and protected against abuse while free.",
  },
];

const OPEN_QUESTIONS = [
  {
    title: "Cold-start density",
    detail:
      "Should Vesper narrow down to 1–2 active rooms—or a nightly 10 PM–3 AM IST window—so every newcomer reliably meets real people instead of empty rooms?",
  },
  {
    title: "Organic Day-2 and Day-7 return",
    detail:
      "What gives a college night owl a genuine reason to come back tomorrow night without relying on push-notification spam or artificial streaks?",
  },
  {
    title: "Sustainable, non-intrusive monetization",
    detail:
      "Once nightly retention is real, which option in the table above keeps Vesper self-sustaining without betraying its quiet, non-performative feel?",
  },
];

function buildFounderNoteMarkdown(origin: string): string {
  const linkLine = origin ? `\nLive app: ${origin}/about\n` : "";
  const antiGoalsMd = ANTI_GOALS.map((item) => `- ${item}`).join("\n");
  const tableRowsMd = MONETIZATION_OPTIONS.map(
    (row) => `| ${row.model} | ${row.howItWorks} | ${row.pros} | ${row.ethosRisk} |`,
  ).join("\n");
  const questionsMd = OPEN_QUESTIONS.map(
    (q, idx) => `${idx + 1}. **${q.title}:** ${q.detail}`,
  ).join("\n");

  return `# Vesper — Founder's Note
${linkLine}
## Why Vesper started
Vesper started without a pitch deck or a grand strategy—just an instinct to build the quiet late-night room I wished already existed. Most of the internet after midnight falls into extremes: performative social feeds optimized for status, chaotic mega-servers where messages vanish in seconds, or sketchy anonymous chat apps. Vesper is an attempt at something calmer: small, topic-led rooms and unhurried threads where you can show up as yourself without performing for an audience.

## Who it's for first
Right now, Vesper is focused on Indian Gen-Z and college night owls (roughly 18–25) who are awake between **10 PM and 3 AM IST**—students in hostels or PGs and young night-shift learners winding down after the day's noise. Starting with one specific timezone and culture is intentional: a conversation app only works when people are actually awake in the same room at the same hour.

## What Vesper refuses to build
To keep the room quiet as we experiment and trim down to what truly works, Vesper holds a few hard anti-goals:

${antiGoalsMd}

## Future business model (open decision)
Monetization is intentionally undecided until a small nightly core keeps coming back on its own. Here are the four paths on the table:

| Model | How it works | Pros | Ethos risk |
| --- | --- | --- | --- |
${tableRowsMd}

## 3 open questions for co-founders, advisors & early testers
${questionsMd}
`;
}

export default function AboutPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const markdown = buildFounderNoteMarkdown(origin);

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(markdown);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = markdown;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      toast({ title: "Founder's note copied as Markdown" });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        title: "Couldn't copy automatically",
        description: "Please select and copy the text manually.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3.5 focus:py-2 focus:font-ui focus:text-xs focus:font-medium focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-md">
        <div className="container max-w-3xl flex h-14 sm:h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group" aria-label="Vesper home">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary/35 bg-primary/5 text-primary transition-colors duration-200 group-hover:border-primary/60 group-hover:bg-primary/10">
              <VesperMark className="h-4 w-4" aria-hidden="true" />
            </span>
            <span translate="no" className="font-display text-xl leading-none tracking-tight">Vesper</span>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="gothic-outline"
              size="sm"
              onClick={handleCopyMarkdown}
              aria-live="polite"
              className="whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Markdown
                </>
              )}
            </Button>
            <Button asChild variant="gothic-ghost" size="sm" className="whitespace-nowrap shrink-0">
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Home
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="container max-w-3xl py-12 sm:py-16">
        <article className="space-y-12">
          {/* Masthead */}
          <header className="space-y-4 border-b border-border pb-8">
            <div className="flex flex-wrap items-center gap-2 font-ui text-xs text-muted-foreground">
              <span className="text-primary font-medium">Founder&apos;s Note</span>
              <span aria-hidden="true">·</span>
              <span>For co-founders, advisors &amp; early testers</span>
              <span aria-hidden="true">·</span>
              <span>2 min read</span>
            </div>
            <h1 className="font-display text-4xl leading-tight sm:text-5xl text-balance">
              Why Vesper exists, and what we&apos;re figuring out next.
            </h1>
            <p className="max-w-2xl font-body text-base leading-relaxed text-muted-foreground">
              A short, honest brief on why this started, who we are building for first, what we refuse to become, and
              the open questions that actually matter before scaling.
            </p>
          </header>

          {/* 01. Origin */}
          <section className="space-y-4 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground">01. Origin</h2>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              Vesper didn&apos;t begin with a pitch deck or a market thesis—it started out of instinct, building the
              quiet late-night corner I wished already existed. Most of the internet after midnight falls into noisy
              extremes: performative feeds built around status, sprawling mega-servers where thoughtful replies vanish
              in seconds, or chaotic anonymous chat apps.
            </p>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              Vesper is a deliberate step in the opposite direction: calm, topic-led rooms and unhurried threads where
              you can drop in, read what people are thinking, and add your voice without performing for an audience.
            </p>
          </section>

          {/* 02. Initial Target Audience */}
          <section className="space-y-4 max-w-2xl border-t border-border pt-10">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground">
              02. Who it&apos;s for first
            </h2>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              Our first wedge is <strong className="font-medium text-foreground">Indian Gen-Z and college night owls</strong>{" "}
              (roughly ages 18–25) who are awake between <strong className="font-medium text-foreground">10 PM and 3 AM IST</strong>—students
              unwinding in hostels or PGs and young night-owl learners who are tired of endless reels yet still want
              genuine human company.
            </p>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              Focusing on one timezone and culture first is practical, not restrictive. A conversation app fails if
              people arrive hours apart into empty rooms; winning one reliable nightly crowd comes before expanding
              anywhere else.
            </p>
          </section>

          {/* 03. Anti-Goals */}
          <section className="space-y-4 max-w-2xl border-t border-border pt-10">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground">
              03. What Vesper refuses to build
            </h2>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              The rooms and surface area may tighten as we prioritize making conversation feel alive, but the core
              constraints stay fixed:
            </p>
            <ul className="divide-y divide-border border-y border-border font-body text-[15px] text-foreground/90">
              {ANTI_GOALS.map((item) => (
                <li key={item} className="py-3.5 leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </section>

          {/* 04. Future Business Model */}
          <section className="space-y-5 border-t border-border pt-10">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl text-foreground">
                04. Future business model (open decision)
              </h2>
              <p className="font-body text-[15px] leading-7 text-muted-foreground">
                We haven&apos;t locked in a monetization model yet—right now, proving that a small group of night owls
                returns on its own matters far more than revenue projections. Below are the four realistic options on
                the table and their trade-offs:
              </p>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto border-y border-border">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border font-ui text-xs text-muted-foreground">
                    <th className="py-3.5 pr-4 font-medium w-[22%]">Model</th>
                    <th className="py-3.5 px-4 font-medium w-[30%]">How it works</th>
                    <th className="py-3.5 px-4 font-medium w-[24%]">Pros</th>
                    <th className="py-3.5 pl-4 font-medium w-[24%]">Ethos risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-body text-sm">
                  {MONETIZATION_OPTIONS.map((row) => (
                    <tr key={row.model} className="align-top">
                      <td className="py-4 pr-4 font-ui font-medium text-foreground">{row.model}</td>
                      <td className="py-4 px-4 text-muted-foreground leading-relaxed">{row.howItWorks}</td>
                      <td className="py-4 px-4 text-muted-foreground leading-relaxed">{row.pros}</td>
                      <td className="py-4 pl-4 text-muted-foreground leading-relaxed">{row.ethosRisk}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Rows */}
            <div className="md:hidden divide-y divide-border border-y border-border">
              {MONETIZATION_OPTIONS.map((row) => (
                <div key={row.model} className="py-5 space-y-2.5">
                  <h3 className="font-ui text-sm font-medium text-foreground">{row.model}</h3>
                  <dl className="space-y-2 text-sm font-body">
                    <div>
                      <dt className="font-ui text-xs text-muted-foreground">How it works</dt>
                      <dd className="mt-0.5 text-foreground/90 leading-relaxed">{row.howItWorks}</dd>
                    </div>
                    <div>
                      <dt className="font-ui text-xs text-muted-foreground">Pros</dt>
                      <dd className="mt-0.5 text-muted-foreground leading-relaxed">{row.pros}</dd>
                    </div>
                    <div>
                      <dt className="font-ui text-xs text-muted-foreground">Ethos risk</dt>
                      <dd className="mt-0.5 text-muted-foreground leading-relaxed">{row.ethosRisk}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </section>

          {/* 05. Open Questions */}
          <section className="space-y-5 max-w-2xl border-t border-border pt-10">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground">
              05. Three open questions for collaborators
            </h2>
            <p className="font-body text-[15px] leading-7 text-muted-foreground">
              If you&apos;re reading this as a prospective co-founder, advisor, or early tester, these are the three
              decisions where candid pushback helps most right now:
            </p>
            <ol className="divide-y divide-border border-y border-border">
              {OPEN_QUESTIONS.map((item, idx) => (
                <li key={item.title} className="py-5 grid gap-2 sm:grid-cols-[2.25rem_minmax(0,1fr)]">
                  <span className="font-display text-lg italic text-primary tabular-nums">
                    0{idx + 1}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-ui text-sm font-medium text-foreground">{item.title}</h3>
                    <p className="font-body text-sm leading-relaxed text-muted-foreground">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Auth-Aware Footer CTA */}
          <footer className="border-t border-border pt-10 space-y-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2 className="font-display text-2xl sm:text-3xl text-foreground">
                  {user ? "Ready to step inside?" : "Want to test it firsthand?"}
                </h2>
                <p className="font-body text-sm text-muted-foreground">
                  {user
                    ? "Jump straight into the live rooms and see how it feels tonight."
                    : "Sign in to explore the live rooms and share honest feedback."}
                </p>
              </div>
              <Button asChild variant="gothic" size="lg" className="w-full sm:w-auto shrink-0">
                <Link to={user ? "/rooms" : "/login"}>
                  {user ? "Enter Vesper" : "Sign in to join"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6 font-ui text-xs text-muted-foreground">
              <div className="flex items-center gap-5">
                <Link to="/" className="hover:text-foreground transition-colors">
                  Home
                </Link>
                <Link to="/terms" className="hover:text-foreground transition-colors">
                  Terms
                </Link>
                <Link to="/privacy" className="hover:text-foreground transition-colors">
                  Privacy
                </Link>
              </div>
              <p className="font-ui text-xs">© 2026 Vesper</p>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
