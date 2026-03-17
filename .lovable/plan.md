
## Root Cause: `backdrop-filter` on fixed/absolute elements causes invisible content on Android Chrome

The user says the **background colour IS visible** but **all content is invisible**. This is the key clue. This is NOT an opacity/animation bug — those were red herrings.

The real culprit is `backdrop-filter: blur()` on elements with `position: fixed` or `position: absolute`.

On Android Chrome (especially mid-range devices), `backdrop-filter` on fixed-position elements creates a new **GPU compositing layer**. A known bug in Android Chrome causes these compositing layers to sometimes render as fully transparent/blank, making all content within the blurred container invisible while the background behind it still shows.

**The evidence:**
- Background (body `bg-background` dark colour) IS visible ✓
- Nav, hero text, buttons, cards — all invisible
- The `<nav>` in Landing.tsx: `class="fixed top-0 left-0 right-0 z-50 glass"` — has `backdrop-filter: blur(8px)`
- The hero section absolute overlay divs also use glass
- `AppShell` header: `class="fixed top-0 ... glass"` — same issue
- All `.glass` elements with `backdrop-filter` sit above the content in z-order

**Why content is invisible:** The `glass` utility is:
```css
.glass {
  background: hsl(var(--surface-glass) / 0.8);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
```
On the problematic Android Chrome version, the composited layer for the fixed nav renders blank/transparent. Since the nav is `z-50`, it covers content. The background bleeds through because it's the body-level background, not a composited child.

**The fix:** On mobile (max-width 768px), disable `backdrop-filter` entirely and use a solid background instead. This is the safest mobile-first approach:

```css
@media (max-width: 768px) {
  .glass {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    background: hsl(var(--surface-glass) / 0.95); /* more opaque without blur */
  }
}
```

### Files to change

**1. `src/index.css`** — Update the mobile `@media (max-width: 768px)` block for `.glass` to completely remove `backdrop-filter` on mobile and use a more opaque solid background instead:

```css
/* BEFORE */
@media (max-width: 768px) {
  .glass {
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
  }
}

/* AFTER */
@media (max-width: 768px) {
  .glass {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    background: hsl(var(--surface-glass) / 0.97);
  }
  .glass-subtle {
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    background: hsl(var(--surface-glass) / 0.85);
  }
}
```

This is a single targeted change in one file. No JSX changes needed. The app will look nearly identical on mobile (slightly less blurry nav, which is barely noticeable on small screens) but will work correctly on all Android Chrome versions.
