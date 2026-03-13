
## Issues Identified Across the App

### 1. Input box hidden behind bottom nav bar (PRIMARY ISSUE)
In `AppShell.tsx`, the mobile bottom bar is `fixed bottom-0` and roughly **56px tall** (icon + label + padding). But pages with chat inputs (BotPage, ChatRoom, DMConversation) use `h-[calc(100vh-4rem)]` for their flex containers — this does NOT account for the bottom bar height on mobile. So the input row sits beneath the bottom bar and is unreachable.

**Fix:** When `noPadding` is true (chat pages), the `main` element should still account for the bottom bar. The height calculation needs `calc(100vh - 4rem - 3.5rem)` on mobile, or the bottom bar needs to be excluded from overlapping on those pages.

### 2. Icons not responsive / too small on mobile bottom bar
The bottom bar packs 6 items (`Rooms`, `Board`, `Discover`, `DMs`, `Alerts`, `Profile`) into a 393px screen. Each gets ~65px which makes the icons+labels cramped. On smaller phones they clip. Also icon touch targets are `px-1 py-1` — way too small for mobile (should be at least 44px).

**Fix:** Increase touch target sizes, optionally hide labels on very small screens, and ensure minimum tap areas.

### 3. DMConversation input has no safe-area padding
`DMConversation` input area `<div className="glass border-t border-border/30 px-4 py-3">` has no `env(safe-area-inset-bottom)` padding — on iPhone the input gets clipped by the home indicator.

### 4. `noPadding` pages don't subtract bottom bar height
`<main className={cn("flex-1 pt-16", noPadding ? "" : "pb-20 md:pb-4")}>` — when `noPadding` is true, NO bottom padding is applied at all. On mobile with bottom bar, the last content is hidden under the bar.

**Fix:** `noPadding` should still add `pb-14 md:pb-0` to ensure content isn't clipped.

### 5. Chat room height calc broken on mobile
`h-[calc(100vh-4rem)]` in ChatRoom, BotPage, and DMConversation doesn't subtract the mobile bottom bar (~56px). Correct calculation is `h-[calc(100vh-4rem)]` on desktop but `h-[calc(100vh-4rem-3.5rem)]` on mobile. Using CSS custom property approach or a wrapper that uses flex properly.

**Fix:** Use `h-[calc(100svh-4rem)]` and let the AppShell main container handle bottom padding. Alternatively compute with a CSS variable for the bottom bar height.

### 6. Bottom bar touch targets too small
Current: `px-1 py-1` = ~8px padding around a 5px icon. Apple HIG minimum is 44×44pt. 
**Fix:** Increase to `py-2 px-1`, ensure each item has `min-h-[44px]`.

### 7. Mobile overflow menu (hamburger) overlaps behind bottom bar
The hamburger full-screen overlay goes `pt-16` (top nav height) but the bottom navigation bar overlaps the last item.
**Fix:** Add `pb-16` to the mobile menu overlay nav container.

### 8. CommunityPage has no bottom padding for mobile keyboard
When the comment composer appears, the textarea can be obscured by the software keyboard + bottom bar stack.
**Fix:** Add `pb-safe` (already defined in CSS) to the page container when on mobile.

### 9. Share icon on Community posts does nothing / confuses users
The `<Share>` button in community posts has no handler and gives no feedback. Should show a toast with a "Link copied" message.

### 10. `animate-fade-in` on chat messages causes flicker on rapid message inserts
Each new message gets `animate-fade-in` which starts from opacity 0 via the keyframe. Rapid AI streaming messages cause flickering as each update re-triggers the class. Should only animate on initial mount, not on content updates.

## Plan

### Files to change:

**1. `src/components/AppShell.tsx`** — Core layout fix
- Change `main` from `noPadding ? "" : "pb-20 md:pb-4"` to always include `pb-14 md:pb-0` when on mobile to prevent content going under bottom bar, regardless of `noPadding`
- Increase mobile bottom bar touch targets: `py-2` instead of `py-1`, ensure `min-h-[56px]` on the nav, `min-h-[44px]` on each button
- Add `pb-16` to mobile overlay menu so last item isn't hidden behind bottom bar
- Consolidate 6 nav items labels to hide text labels on very small screens (`<375px`) using `hidden xs:block` or conditional text visibility

**2. `src/pages/BotPage.tsx`** — Fix chat height calculation
- Change `h-[calc(100vh-4rem)]` → `h-[calc(100svh-4rem)]` and remove the top-level div height, instead rely on `flex-1` within the AppShell
- The outer `div` should be `flex flex-col` with `min-h-0 flex-1` so it fills available space (AppShell already gives it `flex-1 pt-16 pb-14`)
- Input area: keep existing `env(safe-area-inset-bottom)` padding

**3. `src/pages/ChatRoom.tsx`** — Same height fix
- Same as BotPage: `h-[calc(100vh-4rem)]` → use flex-1 approach
- Input area already has `env(safe-area-inset-bottom)`

**4. `src/pages/DMPage.tsx`** — Same height fix + safe area on input
- `DMConversation` function: fix height calc
- Add `paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))"` to the input div

**5. `src/pages/CommunityPage.tsx`** — Fix Share button
- Wire the Share button to copy post URL to clipboard and show a toast: "Link copied!"

### Key approach for the height/input fix:
Instead of fighting `calc(100vh - ...)` values, the cleanest fix is:
1. `AppShell`'s `<main>` always adds `pb-14 md:pb-0` (bottom bar height) so ALL page content clears the bottom bar
2. Chat pages use `flex-1 flex flex-col min-h-0` instead of hard-coded `h-[calc(...)]` so they fill the available space naturally
3. The flex chain: `AppShell div(flex col) → main(flex-1 pt-16 pb-14) → chat page(flex-1 flex col min-h-0) → message list(flex-1 overflow-y-auto) + input(flex-shrink-0)`

This is the standard React/CSS pattern for chat UIs that works on all screen sizes.

### Files to change (summary):
1. `src/components/AppShell.tsx` — layout, touch targets, menu padding
2. `src/pages/BotPage.tsx` — height calc fix
3. `src/pages/ChatRoom.tsx` — height calc fix
4. `src/pages/DMPage.tsx` — height calc fix + DM input safe area
5. `src/pages/CommunityPage.tsx` — Share button functionality
