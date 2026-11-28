# Vesper app audit

## Goals
- Determine why the wallpaper can appear without the interface, without assuming a CSS or browser cause.
- Audit major user flows, feature health, mobile usability, and security; report evidence and unverified dependencies.
- This stage is inspection only. No app code or backend configuration will be changed.

## Review steps
1. Reproduce the preview at `/` and the current `/index` path on desktop and phone-sized viewports; inspect runtime errors, route behavior, and rendered content.
2. Trace the main flows in source and verify what can be exercised safely: signup/login and recovery, profile, room membership and chat, community posts/reactions, DMs, notifications, discovery/follows/skill levels, and Aether.
3. Check controls, loading/error states, mobile layout and placeholders; distinguish source-confirmed problems from flows that require configured accounts or providers.
4. Review auth protection, data access policies, storage/function exposure, and dependency advisories. Include the pending deep security result if it arrives; do not treat an incomplete scan as clean.
5. Deliver a prioritized audit with evidence, impact, verified/unverified status, and a proposed repair order.

## Technical notes
- Earlier inspection found `/` renders the landing page, while `/index` falls through to NotFound; this will be retested against the current preview.
- The database security scan did not complete, so it is inconclusive. A deep security scan is running.
- The dependency scan reported production advisories involving React Router redirects, Zod resource exhaustion, and transitive `ws`/Lodash vulnerabilities; impact and safe upgrade paths need review.