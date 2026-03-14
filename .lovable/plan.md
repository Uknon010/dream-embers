
## Root Cause Found

There are **two compounding bugs** introduced by the recent mobile layout changes that cause a completely blank screen.

### Bug 1 — Duplicate conflicting `animate-fade-in` definition (THE KILLER)

`tailwind.config.ts` line 127 defines:
```
"fade-in": "fadeIn 0.6s ease-out forwards",
```
This generates the Tailwind utility class `animate-fade-in` which starts from `opacity: 0` (via the `fadeIn` keyframe `from` state).

`src/index.css` ALSO defines `.animate-fade-in` inside `@layer utilities`:
```css
.animate-fade-in {
  animation: fadeIn 0.5s ease-out forwards;
}
```

Because both are in `@layer utilities`, CSS specificity rules mean they compete. On mobile Chrome, the Tailwind-generated version wins and it applies `opacity: 0` as the animation start state via `forwards` fill. When animations are throttled or skipped on low-power Android devices, the element stays at `opacity: 0`.

The previous fix removed `opacity: 0` from the CSS file's `.animate-fade-in` class — but the **Tailwind config still generates the same class** from `keyframes.fadeIn` which starts at `opacity: "0"`. So the fix was incomplete.

### Bug 2 — `@keyframes fadeIn` defined in both places

`tailwind.config.ts` defines `fadeIn` keyframes (lines 103–106).  
`index.css` also defines `@keyframes fadeIn` (lines 226–229).

On mobile, the browser may use either, but both start at `opacity: 0`. The animation `forwards` fill is what's supposed to keep it at `opacity: 1` after it completes — but if the animation never fires (throttled/blocked), the element is permanently invisible.

### The Real Fix

**Option A (cleanest):** Remove `animate-fade-in` from `tailwind.config.ts`'s animation map entirely, keeping only the CSS definition in `index.css`. Add an explicit `opacity: 1` fallback using CSS animation `@starting-style` or just set the animation start state to be safe.

**Option B (safest/simplest):** Keep both but add `will-change: opacity` and crucially change the `fadeIn` keyframe `from` state to NOT start at `opacity: 0` at all — instead use `animation-fill-mode: both` with a small delay so it never flashes invisible. **Better:** just make `.animate-fade-in` in the CSS explicitly set `opacity: 1` as a base style and use `animation` to ADD the entrance effect without the invisible-by-default trap.

**Best approach:** 
1. In `src/index.css` — add `opacity: 1` as the base style to `.animate-fade-in` so it's always visible, animation just adds the translateY entrance
2. Remove the duplicate `animate-fade-in` from `tailwind.config.ts` animation map to eliminate the conflict (keep the keyframe, remove just the animation shorthand)
3. Change the `fadeIn` keyframe `from` state in `tailwind.config.ts` to start from `opacity: 0.01` instead of `0` — so even if `forwards` fails, it's near-visible

Actually, the cleanest surgical fix is:
1. **`tailwind.config.ts`** — remove `"fade-in": "fadeIn 0.6s ease-out forwards"` from the `animation` map. This stops Tailwind from generating the competing class.
2. **`src/index.css`** — the `.animate-fade-in` CSS utility is the single source of truth. Keep it, and ensure it has `opacity: 1` as a base style so content is never invisible by default.

### Files to change:
1. `tailwind.config.ts` — remove the `"fade-in"` animation entry (line 127) to eliminate the duplicate class conflict
2. `src/index.css` — add `opacity: 1` as an explicit base on `.animate-fade-in` so even on mobile without animation support, the content is visible

These are 2-line changes that definitively resolve the blank screen.
