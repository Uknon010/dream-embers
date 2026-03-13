
## Root Cause Identified

The blank screen is caused by **a CSS conflict between the custom `.animate-fade-in` class in `index.css` and Tailwind's `animate-fade-in` animation utility**.

### The Problem (Two Layers)

**Layer 1 — The `opacity: 0` trap:**
In `src/index.css` inside `@layer utilities`:
```css
.animate-fade-in {
  animation: fadeIn 0.5s ease-out forwards;
  opacity: 0;   /* ← THIS is the killer */
}
```
The `opacity: 0` is set as a base style on the class. The animation uses `forwards` fill mode to end at `opacity: 1`. But on mobile Chrome/Android, CSS animations that rely on `forwards` fill to reveal content can sometimes not fire at all (due to GPU compositing being skipped, low-power mode, or the animation being throttled). When this happens, the element stays permanently invisible at `opacity: 0`.

The entire hero content `div` in `Landing.tsx` has `animate-fade-in`:
```tsx
<div className="relative container text-center max-w-4xl animate-fade-in px-4">
```
If the animation doesn't run → entire hero is invisible. Same issue on `AuthPage.tsx`.

**Layer 2 — `prefers-reduced-motion` disables animation but keeps `opacity: 0`:**
```css
@media (prefers-reduced-motion: reduce) {
  .animate-fade-in {
    animation: none !important;  /* animation killed */
    /* BUT opacity: 0 is still inherited from the class! */
  }
}
```
Any user with "Reduce Motion" enabled on their Android phone (common for battery saving) sees a completely blank screen because the animation is disabled but the `opacity: 0` stays.

### The Fix

Three targeted changes:

**1. `src/index.css`** — Fix `.animate-fade-in` to not use `opacity: 0` as a base style. Instead, the initial frame is already set in `@keyframes fadeIn`. Also fix the `prefers-reduced-motion` rule to explicitly set `opacity: 1`:

```css
/* BEFORE (broken) */
.animate-fade-in {
  animation: fadeIn 0.5s ease-out forwards;
  opacity: 0;  /* ← remove this */
}

/* AFTER (fixed) */
.animate-fade-in {
  animation: fadeIn 0.5s ease-out forwards;
}

@media (prefers-reduced-motion: reduce) {
  .animate-fade-in {
    animation: none !important;
    opacity: 1 !important;  /* ← add this */
    transform: none !important;
  }
}
```

**2. `src/pages/Landing.tsx`** — The hero container uses `animate-fade-in`. As a safety net, also add `opacity-100` as a fallback or switch to using the Tailwind animation token `animate-fade-in` consistently.

**3. `src/pages/AuthPage.tsx`** — Same fix: the auth card wrapper uses `animate-fade-in` — ensure visibility is not blocked.

### Files to Change
- `src/index.css` — primary fix (remove `opacity: 0` from `.animate-fade-in`, fix `prefers-reduced-motion` block)
- `src/pages/Landing.tsx` — add `opacity-100` fallback style on the hero div as a safety net
- `src/pages/AuthPage.tsx` — same safety net on the form container

These are surgical 3-line fixes. No routing, no auth, no structural changes needed.
