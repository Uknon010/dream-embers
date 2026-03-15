
## Root Cause: The `@keyframes fadeIn` `from` state still starts at `opacity: 0`

Every previous "fix" has only addressed the *class* `.animate-fade-in` but the underlying `@keyframes fadeIn` still has `from { opacity: 0; transform: translateY(16px) }` defined in BOTH `index.css` (line 228) AND `tailwind.config.ts` (line 104).

When the browser processes `.animate-fade-in { opacity: 1; animation: fadeIn 0.5s ease-out forwards; }`, here is what happens:

1. **Base style:** `opacity: 1` ✓  
2. **Animation starts playing:** The `from` keyframe immediately overrides `opacity` to `0` — the element disappears  
3. **If animation completes:** `forwards` fill mode holds it at `opacity: 1` ✓  
4. **If animation is throttled/skipped on mobile:** The element is frozen at `opacity: 0` from step 2 ✗

Setting `opacity: 1` on the class itself doesn't help because animations override element styles during playback. The `from { opacity: 0 }` keyframe is the true villain.

### The real fix

**Two changes to `src/index.css`:**

1. Remove `opacity: 0` from the `@keyframes fadeIn` `from` state — change it to only animate `transform` (the translateY slide-up). Opacity is still set to 1 always.

```css
/* BEFORE */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

/* AFTER — opacity stays at 1, only transform animates */
@keyframes fadeIn {
  from { transform: translateY(16px); }
  to { transform: translateY(0); }
}
```

2. Update `.animate-fade-in` to not override with opacity at all — just animate the transform:

```css
.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}
```

**One change to `tailwind.config.ts`:**

Update the `fadeIn` keyframe definition there too (removes `opacity` from both `from` and `to`) to stay consistent:

```ts
fadeIn: {
  from: { transform: "translateY(16px)" },
  to: { transform: "translateY(0)" },
},
```

This approach is **bulletproof**: the element is always visible (opacity controlled by CSS not animation), and only the subtle slide-up transform is animated. If the animation doesn't run, content is still 100% visible.

### Files to change
1. `src/index.css` — fix `@keyframes fadeIn` to remove `opacity` from keyframe frames; simplify `.animate-fade-in`  
2. `tailwind.config.ts` — fix `fadeIn` keyframe definition to remove `opacity`
