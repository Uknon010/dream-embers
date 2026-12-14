# Project decisions

- Treat client-supplied derived values and external request fields as untrusted; enforce their integrity at database and edge-function boundaries because both APIs are directly callable.

# Agent workflow rules

- Always run `npm test && npm run build` before committing; fix all failures first.
- Put all schema, seed, and RLS changes in a timestamped SQL file under `supabase/migrations/`.
- Keep Tailwind classes v3-compatible (5-step opacity modifiers, standard durations/tokens).
- Never commit `.env` files, API keys, or secrets; keep `.env.example` placeholder-only.
- Keep `vitest.config.ts` and `vite.config.ts` aligned on `@vitejs/plugin-react`.
- After pushing to `main` and waiting for Cloudflare Pages to deploy, run `npm run verify:live`.
