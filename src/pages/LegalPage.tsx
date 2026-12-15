import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { VesperMark } from "@/components/VesperMark";
import { Button } from "@/components/ui/button";

interface LegalPageProps {
  doc: "terms" | "privacy";
}

export default function LegalPage({ doc }: LegalPageProps) {
  const isTerms = doc === "terms";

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
          <Button asChild variant="gothic-ghost" size="sm" className="whitespace-nowrap shrink-0">
            <Link to="/">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Home
            </Link>
          </Button>
        </div>
      </header>

      <main id="main-content" className="container max-w-3xl py-12 sm:py-16">
        <article className="space-y-10">
          <header className="space-y-3 border-b border-border/80 pb-8">
            <div className="flex flex-wrap items-center gap-2 font-ui text-xs text-muted-foreground">
              <span className="text-primary font-medium">
                {isTerms ? "Community Standards" : "Data & Privacy"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Updated December 2026</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl leading-tight">
              {isTerms ? "Terms of Service" : "Privacy Policy"}
            </h1>
          </header>

          {isTerms ? (
            <div className="max-w-2xl divide-y divide-border/75 font-body text-[15px] leading-7 text-muted-foreground">
              <section className="space-y-2.5 pb-7">
                <h2 className="font-display text-2xl text-foreground">01. Respectful conversation</h2>
                <p>
                  Vesper is built for unhurried, thoughtful late-night conversation. Harassment, hate speech,
                  doxxing, impersonation, spam, and illegal content are strictly prohibited across all rooms,
                  board posts, and direct messages.
                </p>
              </section>
              <section className="space-y-2.5 py-7">
                <h2 className="font-display text-2xl text-foreground">02. Age &amp; account responsibility</h2>
                <p>
                  You must be at least 16 years old (or the minimum digital consent age in your jurisdiction) to
                  create an account. You are responsible for keeping your credentials secure and for activity
                  posted under your username.
                </p>
              </section>
              <section className="space-y-2.5 py-7">
                <h2 className="font-display text-2xl text-foreground">03. Safety controls &amp; moderation</h2>
                <p>
                  You can block any user or report messages and posts directly inside rooms, the community board,
                  and direct messages. We reserve the right to remove content or suspend accounts that violate
                  these guidelines.
                </p>
              </section>
              <section className="space-y-2.5 pt-7">
                <h2 className="font-display text-2xl text-foreground">04. AI companion (Aether)</h2>
                <p>
                  Aether is an AI guide powered by Google Gemini. Responses are generated automatically and should
                  not be relied upon for medical, legal, mental health, or emergency advice.
                </p>
              </section>
            </div>
          ) : (
            <div className="max-w-2xl divide-y divide-border/75 font-body text-[15px] leading-7 text-muted-foreground">
              <section className="space-y-2.5 pb-7">
                <h2 className="font-display text-2xl text-foreground">01. What we collect</h2>
                <p>
                  When you create an account, we store your email address (for authentication), your chosen
                  username, profile bio, interests, avatar, and the messages or posts you choose to publish.
                </p>
              </section>
              <section className="space-y-2.5 py-7">
                <h2 className="font-display text-2xl text-foreground">02. How data is used</h2>
                <p>
                  We use your data solely to operate Vesper—authenticating your session, displaying your rooms and
                  messages, and powering optional Aether AI conversations when you message Aether. We do not sell
                  your personal data or run ad-tracking feeds.
                </p>
              </section>
              <section className="space-y-2.5 py-7">
                <h2 className="font-display text-2xl text-foreground">03. Aether AI processing</h2>
                <p>
                  Messages you send to Aether are relayed securely from our server to Google&apos;s Gemini API to
                  generate replies. Avoid sharing sensitive personal identifiers in AI prompts.
                </p>
              </section>
              <section className="space-y-2.5 pt-7">
                <h2 className="font-display text-2xl text-foreground">04. Your controls</h2>
                <p>
                  You can edit your profile, delete your posts, clear notifications, or sign out at any time.
                  Local preferences (such as blocked user filters and custom room shortcuts) are stored in your
                  browser.
                </p>
              </section>
            </div>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border/80 pt-6 font-ui text-xs text-muted-foreground">
            <div className="flex items-center gap-5">
              <Link to="/" className="hover:text-foreground transition-colors duration-200">
                Home
              </Link>
              <Link to="/about" className="hover:text-foreground transition-colors duration-200">
                About
              </Link>
              <Link
                to={isTerms ? "/privacy" : "/terms"}
                className="hover:text-foreground transition-colors duration-200"
              >
                {isTerms ? "Privacy" : "Terms"}
              </Link>
            </div>
            <p className="font-ui text-xs">© 2026 Vesper</p>
          </footer>
        </article>
      </main>
    </div>
  );
}
