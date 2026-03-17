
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
- All `.glass` elements with