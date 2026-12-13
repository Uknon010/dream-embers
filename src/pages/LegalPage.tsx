import { Link } from "react-router-dom";
import { ArrowLeft, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LegalPageProps {
  doc: "terms" | "privacy";
}

export default function LegalPage({ doc }: LegalPageProps) {
  const isTerms = doc === "terms";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="container max-w-3xl flex items-center justify-between py-4">
          <Link to="/" className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-primary" strokeWidth={1.6} />
            <span className="font-display text-xl">Vesper</span>
          </Link>
          <Button asChild variant="gothic-ghost" size="sm">
            <Link to="/">
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
              Home
            </Link>
          </Button>
        </div>
      </header>

      <main className="container max-w-3xl py-12 space-y-8">
        <div>
          <p className="font-ui text-xs uppercase tracking-[0.2em] text-primary mb-2">
            {isTerms ? "Community Standards" : "Data & Privacy"}
          </p>
          <h1 className="font-display text-4xl mb-3">
            {isTerms ? "Terms of Service" : "Privacy Policy"}
          </h1>
          <p className="font-ui text-xs text-muted-foreground">Last updated: December 2026</p>
        </div>

        {isTerms ? (
          <div className="space-y-6 font-body text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">1. Respectful Conversation</h2>
              <p>
                Vesper is built for unhurried, thoughtful late-night conversation. Harassment, hate speech,
                doxxing, impersonation, spam, and illegal content are strictly prohibited across all rooms,
                board posts, and direct messages.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">2. Age & Account Responsibility</h2>
              <p>
                You must be at least 16 years old (or the minimum digital consent age in your jurisdiction) to
                create an account. You are responsible for keeping your credentials secure and for activity
                posted under your username.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">3. Safety Controls & Moderation</h2>
              <p>
                You can block any user or report messages and posts directly inside rooms, the community board,
                and direct messages. We reserve the right to remove content or suspend accounts that violate
                these guidelines.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">4. AI Companion (Aether)</h2>
              <p>
                Aether is an AI guide powered by Google Gemini. Responses are generated automatically and should
                not be relied upon for medical, legal, mental health, or emergency advice.
              </p>
            </section>
          </div>
        ) : (
          <div className="space-y-6 font-body text-sm leading-relaxed text-muted-foreground">
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">1. What We Collect</h2>
              <p>
                When you create an account, we store your email address (for authentication), your chosen
                username, profile bio, interests, avatar, and the messages or posts you choose to publish.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">2. How Data Is Used</h2>
              <p>
                We use your data solely to operate Vesper—authenticating your session, displaying your rooms and
                messages, and powering optional Aether AI conversations when you message Aether. We do not sell
                your personal data or run ad-tracking feeds.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">3. Aether AI Processing</h2>
              <p>
                Messages you send to Aether are relayed securely from our server to Google&apos;s Gemini API to
                generate replies. Avoid sharing sensitive personal identifiers in AI prompts.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-display text-xl text-foreground">4. Your Controls</h2>
              <p>
                You can edit your profile, delete your posts, clear notifications, or sign out at any time.
                Local preferences (such as blocked user filters and custom room shortcuts) are stored in your
                browser.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
