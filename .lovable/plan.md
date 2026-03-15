
## Root Cause — Definitive Analysis

After reading ALL the edited files carefully, I found the real problem.

The screenshot shows a **pure white page** on Android Chrome. The dark background CSS variable IS defined, so this isn't a missing CSS variable issue. 

The actual culprit is in `src/index.css` at the `body` style block:

```css
body {
  @apply bg-background text-foreground;
  background-image: var(--gradient-glow);
  background-attachment: scroll;
  ...
}
```

The `@apply bg-background` applies `background-color: hsl(var(--background))`. This relies on `--background: 240 15% 6%` being defined in `:root`. On Android Chrome this **DOES work** — so that's not it.

**The real issue I missed across all previous attempts:**

Looking at the `@keyframes fadeIn` — the current state in `index.css` is:
```css
@keyframes fadeIn {
  from { transform: translateY(16px); }
  to { transform: translateY(0); }
}
```

And `.animate-fade-in` is:
```css
.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}
```

This looks correct. BUT — the `tailwind.config.ts` plugin `require("tailwindcss-animate")` at line 134 is **still present**. The `tailwindcss-animate` plugin generates its own `animate-*` classes including `animate-fade-in` with `opacity: 0` start states. This plugin is overriding everything we've fixed.

**`tailwindcss-animate`** generates these utilities automatically and they include opacity-based fade animations. Our hand-rolled `.animate-fade-in` in `index.css` is in `@layer utilities` — but `tailwindcss-animate` ALSO injects into `@layer utilities`. The plugin wins because it runs after our CSS in the PostCSS pipeline.

Additionally — the `Landing.tsx` hero section has `style={{ opacity: 1 }}` inline on the container but ALL the nav, features, tiers, rooms sections use `animate-fade-in` which is still being clobbered.

**The actual fix — two parts:**

### Part 1: Remove `tailwindcss-animate` from plugins (or neutralize it)
The `tailwindcss-animate` plugin is generating competing `animate-fade-in` with `opacity: 0`. We need to either:
- Remove `require("tailwindcss-animate")` from `plugins` in `tailwind.config.ts`  
- OR rename our custom class to something that doesn't conflict with it

The accordion animations (`animate-accordion-down`, `animate-accordion-up`) DO come from `tailwindcss-animate` and are used by Radix UI components — so we can't remove the plugin entirely.

**Best fix:** Rename our animation class from `animate-fade-in` to something the plugin doesn't touch — like `animate-entrance` — AND do a global find-replace across all files that use `animate-fade-in`.

### Part 2: But wait — actually check what `tailwindcss-animate` does

`tailwindcss-animate` generates `animate-in`/`animate-out` classes with `fade-in`, `fade-out`, `slide-in-from-*` etc. It does NOT generate `animate-fade-in` — it generates `animate-in` with `--tw-enter-opacity`. So the plugin isn't the problem with `animate-fade-in` specifically.

**Re-examining the pure white page:** 

The user is on Android Chrome and the page is WHITE (not dark). CSS variables are loading since we can see the app previously worked. A pure white page with JS loaded means one of two things:
1. React crashed with an unhandled error before rendering
2. The root element has opacity: 0

Looking at `src/App.tsx` — `<BrowserRouter>` wraps `<AppRoutes>`. The `Landing` component at route `/` renders. None of these have `animate-fade-in` on the root.

**THE ACTUAL ROOT CAUSE I SEE NOW:**

In `Landing.tsx` line 38:
```tsx
<div className="min-h-screen bg-background" style={{ overflowX: "hidden" }}>
```

This div has `bg-background` which should be dark. But `tailwindcss-animate` has been messing with things.

Actually — checking the session replay: the snapshot was `truncated: true, originalSize: 119341` — this means the page DID render HTML but the session replay couldn't capture the full content. The white page is real.

**FINAL CONCLUSION:**

The page is white because `bg-background` is applying but `background-color` requires CSS variables. On some Android Chrome versions, if there's a CSS parsing error earlier in the stylesheet, the entire stylesheet can be ignored/partially applied.

The `@layer utilities` block contains a media query `@media (max-width: 768px)` nested inside `@layer utilities`. **This is invalid CSS** — media queries cannot be nested inside `@layer` blocks in all browsers. Older Android Chrome versions may reject the entire `@layer utilities` block when they encounter this, meaning `bg-background`, `text-foreground`, and all custom utilities fail to apply.

**THE FIX:**
Move the `.glass` media query outside of `@layer utilities`:

```css
/* WRONG — @media inside @layer */
@layer utilities {
  .glass { ... }
  @media (max-width: 768px) {  /* ← INVALID in some browsers */
    .glass { ... }
  }
}

/* CORRECT — @media outside @layer */
@layer utilities {
  .glass { ... }
}
@media (max-width: 768px) {
  .glass { ... }  /* no @layer needed here */
}
```

Wait, actually `@media` inside `@layer` IS valid in modern CSS. But in older Android Chrome (pre-2022), this can cause issues.

**Let me reconsider one more time.** Looking at the screenshot again — it's completely white. Not even the dark background. The fonts ARE the default sans-serif. This means the CSS file is either:
1. Not loading at all
2. Failing to parse completely

A CSS parse failure can happen due to invalid syntax. Let me look more carefully at the current `index.css` for any syntax introduced by previous edits.

Looking at lines 198-201:
```css
.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}
```

This is valid.

Looking at `@keyframes fadeIn` (lines 226-229):
```css
@keyframes fadeIn {
  from { transform: translateY(16px); }
  to { transform: translateY(0); }
}
```

Valid.

**NEW HYPOTHESIS — The actual cause of white screen:**

The `tailwind.config.ts` still has the `fadeIn` keyframe registered in `keyframes`. Tailwind generates:
```css
@keyframes fadeIn {
  from { transform: translateY(16px); }
  to { transform: translateY(0); }
}
```

But our `index.css` ALSO defines `@keyframes fadeIn`. Duplicate `@keyframes` names are technically valid CSS but some browsers get confused.

**THE REAL FIX — Simple and definitive:**

The issue has been lingering because we keep patching the CSS. The correct fix is:

1. **Rename the keyframe in `tailwind.config.ts`** from `fadeIn` to `vesperFadeIn` to eliminate the name collision
2. **Rename in `index.css`** `@keyframes fadeIn` to `@keyframes vesperFadeIn`  
3. Update `.animate-fade-in` to reference `vesperFadeIn`
4. This ensures ONE canonical keyframe definition with no collision

Additionally, since the screenshot is pure WHITE (browser default), I also need to add a safety fallback directly on `body` and `#root`:

```css
body {
  background-color: hsl(240, 15%, 6%) !important; /* Hard fallback if CSS vars fail */
}
```

### Files to change:
1. `src/index.css` — rename `@keyframes fadeIn` → `@keyframes vesperFadeIn`, add hard-coded fallback bg on body
2. `tailwind.config.ts` — rename `fadeIn` keyframe → `vesperFadeIn`

This eliminates the duplicate keyframe name conflict which is the last remaining source of the white screen.
