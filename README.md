# Vesper

Vesper is a quiet social app for late-night conversations about books, music, games, philosophy, and whatever is keeping you awake. The interface uses a warm-ember editorial theme with matte charcoal surfaces, bone text, and restrained accents.

## Features

- Topic-based rooms with realtime chat
- Community posts, replies, likes, and reactions
- Direct messages and notifications
- Profiles, interests, discovery, and read-only skill progress
- Aether conversation guide backed by a Supabase Edge Function
- Email/password and Google authentication

## Stack

- React 18 and TypeScript
- Vite 6
- Tailwind CSS 3 and shadcn/ui (Radix primitives)
- Supabase Auth, Postgres, Realtime, and Edge Functions
- Vitest and Testing Library
- Supabase CLI for migrations

## Local setup

### Requirements

- Node.js 20 or newer (Node 22 recommended)
- npm (the repository uses `package-lock.json`; no Bun lockfile is needed)
- A Supabase project for live data and authentication

### Install and run

```sh
git clone https://github.com/Uknon010/dream-embers.git
cd dream-embers
npm ci
cp .env.example .env
# Edit .env with your Supabase project values.
npm run dev
```

The Vite development server listens on port `8080` by default.

### Environment variables

`.env.example` contains placeholders only. Do not put a service-role key in a `VITE_` variable or expose it to the browser.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL, for example `https://your-project-ref.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public publishable/anon key used by the browser client and Edge Function requests |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project reference for local tooling and OAuth setup documentation |

The browser client reads the URL and publishable key directly. The Aether Edge Function uses a separate `GEMINI_API_KEY` secret; set it with `supabase secrets set GEMINI_API_KEY=...` and never expose it through a `VITE_` variable.

## Google OAuth setup

Google sign-in uses Supabase Auth directly (`supabase.auth.signInWithOAuth({ provider: "google" })`) and redirects successful browser sessions back to `/rooms`.

1. In Google Cloud Console, create or choose a project, then create an **OAuth client ID** of type **Web application**.
2. Add your app origins to **Authorized JavaScript origins**:
   - Local development: `http://localhost:8080`
   - Production: your deployed site origin, for example `https://your-app.example.com`
3. Add Supabase's Google callback to **Authorized redirect URIs**:
   - `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. In Supabase Studio, open **Authentication → Providers → Google**, enable it, and paste the Google **Client ID** and **Client secret**.
5. In **Authentication → URL Configuration**, add the app redirect URLs Supabase may return to:
   - `http://localhost:8080/rooms`
   - `https://your-app.example.com/rooms`

First-time Google users receive a default `profiles` row: the database trigger created in the initial migration runs on new auth users, and the client also ensures a profile exists using Google metadata or the email prefix when a signed-in user has no row.

## Verification commands

```sh
npm run lint
CI=true npm test
npm run build
npm audit
```

Additional development commands:

```sh
npm run dev          # Start Vite
npm run preview      # Preview the production build
npm run test:watch   # Run Vitest in watch mode
```

The test suite includes Aether input validation, social-access policy checks, and user-skill security checks. Run all tests after changing queries, authentication, migrations, or Edge Function inputs.

## Migrations

All schema and security migrations live in `supabase/migrations/` and are applied in timestamp order by the Supabase CLI. A fresh database receives the complete schema and the later hardening series in one run:

- `20260308…`–`20260310…`: application schema, policies, and baseline policy refinements
- `20261201000001`: server-maintained engagement counters and restricted avatar reads
- `20261201000002`: removal of an unnecessary counter-refresh trigger
- `20261201000003`: scoped social reads and owner-only writes
- `20261201000004`: social records validated against real profiles
- `20261201000005`: Level 1 / 0 XP skill insertion and removal of direct client updates to progress

Apply them to a linked project with `supabase db push`.

## Security notes

Client-supplied derived values and external request fields are untrusted. Preserve database constraints, row-level security, owner checks, and Edge Function validation at their respective boundaries. Product UI changes must not relax these rules.
