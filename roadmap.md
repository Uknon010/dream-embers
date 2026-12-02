# Vesper roadmap

Prioritized from the uploaded product, UX, and technical audit dated December 2, 2026. This is a planning document only; it does not authorize app or backend changes.

## 1. Lower the effort to join a conversation

- [ ] Keep **Sign in** visible on mobile landing pages, beside **Join Vesper**.
- [ ] Show each room's actual latest-reply time, with clear loading, empty, and unavailable states; never invent activity counts.
- [ ] Reposition Aether as a bridge to people: surface a recent unanswered community post and open its reply area directly.
- [ ] Add a one-line daily check-in and an after-class/work vent prompt so joining does not require writing an essay.
- [ ] Spotlight two or three active rooms, while keeping the remaining rooms accessible; add the nightly campfire only when its schedule and moderation are ready.
- [ ] Add a **Waiting for a reply** community-board view to help members find posts that need a response.

**Success measure:** More posts receive a reply, and more new members make one low-effort first contribution.

## 2. Protect release reliability and close confirmed security work

- [ ] Keep production and preview connection settings in managed deployment configuration; verify both publish successfully before retiring any tracked environment file. Keep only a safe `.env.example` in source control, and never put private keys in browser-visible variables.
- [ ] Review the remaining profile-access scan item against the agreed rule: authenticated members may read public profile fields, while private fields remain unavailable. Do not make profiles owner-only as a shortcut.
- [ ] Upgrade only dependencies with confirmed advisories, regenerate the chosen lockfile, and run the existing checks before publishing.

**Success measure:** A clean production publish, no private keys in source control, and selected scan findings verified against actual access rules.

## 3. Reduce operational lock-in and repository drift

- [ ] Inventory both migration folders and choose one authoritative migration path. Prove a fresh environment can recreate the current schema and security policies before retiring the other path.
- [ ] Choose one package manager and lockfile; remove alternatives only after local, preview, and deployment installs agree.
- [ ] Move Google sign-in to the chosen native auth flow only after provider configuration and redirects are verified in preview and production.
- [ ] Choose Aether's long-term AI provider. Store any private key in managed secrets and call it only from the server-side function; preserve the current route until the replacement passes a real response test.

**Decision gate:** The AI provider is not specified in the audit or current request; select it before changing Aether's provider.

## 4. Make skill progression earnable and abuse-resistant

- [ ] Agree on XP amounts, event cooldowns, and how post reactions/comments map to a user's tracked skill.
- [ ] Keep client updates to `user_skills.level` and `user_skills.xp` blocked; award XP only through trusted server-side logic for eligible engagement and matching-room messages.
- [ ] Enforce event eligibility, cooldowns, duplicate protection, and level recalculation on the server; add regression tests for the concrete earning rules.
- [ ] Keep weekly AI chat analysis and scheduled events out of the first release until cost, privacy, fairness, and moderation rules are explicit.

**Decision gate:** XP values and the skill assignment rule for post engagement remain undecided.

## Suggested delivery order

1. Ship the three small conversation-entry improvements in section 1 and measure replies, not page views.
2. Add low-effort check-ins and the unanswered-post view; keep the wider room catalogue available while testing which rooms are active.
3. Verify release configuration and patch confirmed dependency advisories.
4. Consolidate migrations and lockfiles, then complete auth and AI-provider independence one integration at a time.
5. Implement XP only after the two progression decisions above are settled.