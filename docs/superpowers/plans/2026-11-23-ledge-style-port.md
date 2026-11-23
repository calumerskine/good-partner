# Ledge v2 (Blush & navy on the Table) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `gp/good-partner` in Ledge v2 — blush paper, navy ink, lavender to act, mint for done, staged as one tabletop — on iOS and Android, light and dark, with the seven bugs the effects pass found fixed on the way.

**Architecture:** Tokens and primitives first, on the app's existing token and check discipline. Then one `Stage` (regions, a camera, a HUD, an overlay layer) replaces `NativeTabs` and the per-screen routes; it is built with every camera move a **cut**, so the whole app runs on it — in what is also its Reduce Motion form — before any motion exists. The Table's camera moves, carried objects and five restaged moments are then added behind `stage.go(region, move)`, each driven by one clock.

**Tech Stack:** Expo SDK 57, React Native 0.86, React 19 (React Compiler on), NativeWind 5 preview + Tailwind 4, Reanimated 4.5, react-native-worklets, Skia 2.6, react-native-gesture-handler 2.32, expo-font (config plugin), phosphor-react-native, expo-sqlite/kv-store, Sanity Studio v5, Supabase.

**Spec:** `docs/superpowers/specs/2026-11-23-ledge-style-port-design.md` — read it first. Section numbers below (§) are the spec's. The spec's *Sources and precedence* list says which reference file holds each value; this plan names the file and does not copy values out of it.

## Global Constraints

- Branch `feat/ledge-v2`, in place from `master`. No worktree.
- Commands run from `gp/good-partner/` unless a step says otherwise. The lockfile is `bun.lock`: install with `bun add` / `npx expo install`.
- Every task ends with `npm run check`, `npm run typecheck` and `npm run lint` at **zero errors, zero warnings**.
- **Both platforms, every task that draws.** "Verify in the gallery" means: iOS simulator and Android emulator, light and dark.
- React Compiler: every hook before any early return; never resolve a component into a render-scoped variable; shared values written with `.set()` in handlers and effects, read with `.get()` outside worklets, never in a dependency array; no `useCallback` around a handler that writes a shared value.
- Classes are complete string literals. Never build a class name from a variable.
- No raw Tailwind palette class and no weight class anywhere under `src/`. Colour comes from tokens; weight comes from the `font-gabarito*` family inside `ThemedText`.
- Every colour token has a `-dark` pair in `src/global.css`; every hex mirrored in `src/theme/index.ts` matches it.
- No `shadow-*`. Slabs, rings, rims, the lit edge and ground shadows are Views or Skia. `perspective` goes first in any transform array.
- A module with a `.check.mjs` may import `@/…` paths only as `import type`.
- File names kebab-case; imports through `@/…`.
- Every motion value comes from `Motion` (Task 4). No literal durations or springs in components.
- Every effect lands on the same end state under Reduce Motion (Snap, Fade 100 ms, or Static). Haptics are not gated on it.
- Never optimistic on the day's write. Input is taken on the press frame and never blocked.
- Touch targets ≥ 44 × 44pt (`hitSlop` where the drawn piece is smaller).
- New user-facing strings get a `Copy` fallback and a Sanity field. The copy in the reference is a first draft.
- Do not build: the alternatives not picked (§ Non-goals), a `transparentModal` celebration route, the native `formSheet`, anything under "Superseded" in `effects.html`.
- Reference (read, never import): `docs/design/ledge/`. Open `index.html` for screens, `effects.html` for motion.

## Review Focus

Conditions the spec implies that no check exercises. Each is pinned in the task named.

1. **Reduce Motion is on** → every screen, press and celebration reaches the same end state with no travel, camera or particles; the peak haptic still fires once. *Tasks 6, 18 (the cut-only app is this form), 26.*
2. **The day's write is slow, fails, or lands but the response is lost** → the card waits pressed; a failure shows a notice and `warn` and sets the card back; a `23505` on retry is treated as success; nothing is shown early. *Task 15 checks; Task 24.*
3. **The app is killed mid-celebration, or reopened with unacknowledged events** → the highest tier plays alone, once; nothing loops, nothing is skipped by a cached empty queue. *Task 15 `planFromQueue` check; Task 18.*
4. **Garbage or absence from the CMS** (unknown dimension id, action with no dimension, empty copy field, a saved step id from before the results split) → neutral token, fallback copy, resume at `…:scores`; never `undefined` in a class or a crash. *Tasks 5, 11.*
5. **A press that does not complete, or lands during a move** (dragged off, double tap, pressed mid-pan, pressed during a hit-stop, hardware back on Android) → the face returns to rest, `onPress` fires at most once, a move snaps to its end before the press acts. *Tasks 6, 20, 27.*

---

## Owner checkpoints

Work stops at each for the owner to look.

- **A — before Task 1.** Read the spec's §14 open questions and §16 taste calls. Each has a default; change any now, or the build proceeds on the defaults.
- **B — after Task 10.** Light and dark `primitives.all` captures from both platforms, plus a screen recording of pressing a button, an option, a tile and the dealt card on each. The press feel is the one thing the HTML reference cannot show.
- **C — after Task 19 (the device spike).** A go / no-go on the Table, per effect. Do not start Task 20 without it.
- **D — after Task 26.** A tuning session on physical devices against `effects.html`. Every motion value is a starting value until this.

## File map

All paths under `good-partner/` unless marked.

| Files | Responsibility | Task |
| --- | --- | --- |
| `package.json`, `scripts/capture-ui.sh`, `maestro/*` | lint fix, Android capture | 1 |
| `assets/fonts/*`, `app.json`, `src/components/themed-text.tsx`, `src/theme/fonts.check.mjs` | type | 2 |
| `src/global.css`, `src/theme/index.ts`, `src/theme/{tokens,contrast,no-raw-palette}.check.mjs`, `src/utils/theme/family.ts` | colour, radius, depth | 3 |
| `src/constants/motion.ts`, `src/utils/haptics.ts`, `src/utils/haptic-gap.ts`, `src/hooks/use-reduce-motion.ts`, `src/components/animation.tsx` | motion and haptic vocabulary | 4 |
| `src/components/ui/icon.tsx`, `src/utils/theme/dimension-style.ts` | icons, dimension resolver | 5 |
| `src/utils/theme/ledge-state.ts`, `src/components/ui/ledge.tsx`, `src/components/dev/primitives-gallery.tsx` | the press primitive, gallery | 6 |
| `src/components/ui/{button,icon-button,apple-button,google-button}.tsx` | buttons | 7 |
| `src/components/ui/{card,navy,pill,section,link,skeleton,mark-art}.tsx`, `src/components/state-view.tsx`, `src/components/onboarding/inputs/*` | cards, options, fields, states | 8 |
| `src/components/ui/{dimension-token,dimension-tile,effort-meter,best-match-tag,score-rows}.tsx` | dimension pieces | 9 |
| `src/utils/program/tile-state.ts`, `src/components/ui/{tile,week-track,board,day-numeral,streak-piece,kept-card,stat-tiles,history-list,dealt-card,quiz-bar}.tsx` | day pieces | 10 |
| `studio-gp/schemaTypes/**`, `src/utils/sanity/**`, `src/components/onboarding/flatten-steps.ts`, `scripts/content.check.mjs` | CMS retirements, results split | 11 |
| `src/components/stage/*`, `src/components/tab-bar.tsx`, `src/components/sheet.tsx`, `src/app/*` | the stage with cuts | 12 |
| `src/components/onboarding/**`, `src/components/table/{question-card,deck,card-back}.tsx` | wizard and onboarding screens | 13 |
| `src/components/paywall/*` | paywall | 14 |
| `src/utils/program/{celebration-plan,day-arrival,write-outcome}.ts`, `src/utils/supabase/api/*`, `src/hooks/{use-complete-day,use-day-key,use-day-arrival}.ts` | the day's write and its consequences | 15 |
| `src/components/scenes/home/today-*.tsx`, `src/components/ui/kept-day-sheet.tsx` | Today | 16 |
| `src/components/scenes/home/profile-region.tsx`, `src/components/onboarding/spider-graph.tsx` | Profile | 17 |
| `src/components/celebrations/*`, `src/components/table/{plaque,popup-page,week-badge,book,emblem}.tsx` | celebrations as end states, the director | 18 |
| `src/components/dev/spike/*` (deleted at the end of the task) | device spike | 19 |
| `src/components/stage/{clip,use-clip,carry,ground-shadow}.ts(x)` | the motion core | 20 |
| primitives from Tasks 6–10 | touch and arrival effects | 21 |
| `src/components/table/welcome-field.tsx`, onboarding steps | onboarding on the table | 22 |
| `src/components/ui/dealt-card.tsx`, `src/components/table/deck.tsx`, Today | deal and flip | 23 |
| `src/components/table/{stamp,chips,figure-burst}.tsx` | commit and cascade | 24 |
| `src/components/table/{popup-page,week-badge}.tsx` (motion) | week | 25 |
| `src/components/table/confetti.tsx`, `{book,emblem}.tsx` (motion) | program | 26 |
| app-wide | Android, accessibility, performance | 27 |
| `docs/*`, `CLAUDE.md` | documentation, builds | 28 |

---

# Phase 0 — Ground

### Task 1: Branch, a working lint, an Android baseline

**Files:**
- Modify: `package.json`, `scripts/capture-ui.sh`, `maestro/capture-ui.yaml` (only if it names an iOS-only selector)

**Interfaces:**
- Produces: `npm run lint` that runs; `./scripts/capture-ui.sh --platform android` writing to `docs/design/screenshots/android/`; scripts `build:android` and `build:all`.

- [ ] **Step 1: Branch and commit the design record.**

```bash
cd /Users/calumerskine/dev/apps/gp
git checkout -b feat/ledge-v2
git add docs/design/ledge docs/superpowers/specs/2026-11-23-ledge-style-port-design.md docs/superpowers/plans/2026-11-23-ledge-style-port.md
git commit -m "docs: Ledge v2 reference, spec and plan"
```

- [ ] **Step 2: Reproduce the lint crash.** `npm run lint` → fails in `eslint-plugin-react` (`testReactVersion`): ESLint 10 is installed and the plugin supports ≤ 9. This is why the React Compiler rules are not being enforced today.
- [ ] **Step 3: Pin ESLint.** `bun add -d eslint@^9`. Run `npm run lint`. Expected: it runs. Fix every finding it now reports until the output is clean; do not disable a rule to get there. Remove the "Lint caveat" paragraph from `docs/commands.md`.
- [ ] **Step 4: Android baseline.** Add `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to `.env.local` if the owner has supplied it (it is in `.env.example` and absent locally; without it Google sign-in fails on Android with `DEVELOPER_ERROR` — note it in the commit body if still absent, do not block). Then `npx expo run:android`. Expected: the current app boots to welcome on an emulator. Record anything that does not work in `docs/status.md` before changing any styling, so later failures are not blamed on this work.
- [ ] **Step 5: Capture on Android.** Give `capture-ui.sh` a `--platform ios|android` flag (default `ios`). Android uses `adb` to find the device and writes to `docs/design/screenshots/android/`; the Maestro flow is shared. Run both. Expected: a full light and dark set for each platform.
- [ ] **Step 6: Scripts.** `"build:android": "eas build --profile development --platform android"`, `"build:all": "eas build --profile development --platform all"`.
- [ ] **Step 7: Verify and commit** — `npm run check && npm run typecheck && npm run lint`; `git commit -am "chore: lint runs again, Android baseline and capture"`.

---

# Phase 1 — Foundations

### Task 2: Gabarito, the type ramp, launch colours

**Files:**
- Create: `assets/fonts/Gabarito-{Regular,Medium,SemiBold,Bold,ExtraBold,Black}.ttf` (copy from `docs/design/ledge/fonts/`), `src/theme/fonts.check.mjs`
- Modify: `app.json`, `src/global.css`, `src/components/themed-text.tsx`

**Interfaces:**
- Produces: classes `font-gabarito`, `font-gabarito-medium`, `font-gabarito-semi-bold`, `font-gabarito-bold`, `font-gabarito-extra-bold`, `font-gabarito-black`. `ThemedText` `type` values: `display | heading | subhead | numeral | body | caption | label | overline | ledgerNumber | button | default`. `statusBadge` is removed in Task 8 with its last user.

- [ ] **Step 1: Write the failing check** — `src/theme/fonts.check.mjs`, reading `global.css`, `app.json` and `themed-text.tsx` as text:

```js
test("every font token names a file that exists and is embedded", …)   // six --font-gabarito* tokens; each file exists; each path is in the expo-font plugin's `fonts`
test("every ThemedText variant names exactly one gabarito family", …)
test("no ThemedText variant uses a weight class", …)
test("the button label is large text", () => {
  // the `button` entry contains text-[19px] and font-gabarito-bold — white on lavender is 3.12:1 and passes only as large text
});
test("no variant is uppercase", …)                                      // v2 is sentence case throughout
```

- [ ] **Step 2: Run** `npm run check` → the new tests FAIL.
- [ ] **Step 3: Font tokens** in `global.css` `@theme`, each family string equal to its file stem (`"Gabarito-Bold"`, …) — the PostScript name both platforms register.
- [ ] **Step 4: `app.json`.** `["expo-font", { "fonts": [six paths] }]`. Splash `backgroundColor` `#FEF5F7`, dark `#0C0F1A`. Android `adaptiveIcon.backgroundColor` `#FEF5F7`. `expo-notifications` `color` `#8E86E9`.
- [ ] **Step 5: `typeClasses`** to the ramp in §3 (exact sizes, line heights, weights and tracking are that table).
- [ ] **Step 6: Remove stray weight classes** outside `themed-text.tsx` (`grep -rnE "font-(bold|semibold|medium)" src`).
- [ ] **Step 7: Rebuild both dev clients** — `npx expo prebuild --clean && npx expo run:ios && npx expo run:android`. Expected: every string in Gabarito on both; the six weights visibly distinct on Android (it cannot synthesise weights for a custom face — a wrong family string shows as Regular everywhere). If `ledgerNumber` columns do not align, drop `tabular-nums` and fix the column width in `HistoryList` (Task 10).
- [ ] **Step 8: Verify and commit** — `git commit -m "feat(style): Gabarito, the v2 type ramp, launch colours"`.

### Task 3: Colour, radius and depth tokens, with their checks

**Files:**
- Create: `src/theme/contrast.check.mjs`, `src/theme/no-raw-palette.check.mjs`, `src/utils/theme/family.ts`, `src/utils/theme/family.check.mjs`
- Modify: `src/global.css`, `src/theme/index.ts`, `src/theme/tokens.check.mjs`

**Interfaces:**
- Produces:

```ts
// src/utils/theme/family.ts  (no value imports from @/)
export const FamilyNames = ["action","done","destructive","neutral","presence","expression","initiative","resilience","curiosity","reliability"] as const;
export type FamilyName = (typeof FamilyNames)[number];
export type FamilyClasses = {
  faceBg: string; ledgeBg: string; onText: string; softBg: string; softLedgeBg: string; inkText: string;
  faceBorder: string; ledgeBorder: string; softLedgeBorder: string;
};
export const FAMILY: Record<FamilyName, FamilyClasses>;   // every value a literal `x dark:x-dark` pair

// src/theme/index.ts
export type FamilyRoles = { face: string; ledge: string; on: string; soft: string; softLedge: string; ink: string; figure?: string };
export const Families: Record<FamilyName, { light: FamilyRoles; dark: FamilyRoles }>;
export const Radii = { sm: 6, tile: 14, card: 16, sheet: 20, anchor: 22, button: 24, pill: 999 } as const;
export const Depth = { sm: 4, control: 6, anchor: 8, card: 10 } as const;
// Colors gains: card, cardLedge, navy, navy2, navyMuted, navyTrack, navyInk
```

- CSS: `--color-<family>-face|ledge|on|soft|soft-ledge|ink` and `-dark`; `--color-<dimension>-figure` and `-dark`; `--color-navy`, `-navy-2`, `-navy-muted`, `-navy-track`, `-navy-ink` and `-dark`; `--radius-sm|tile|card|sheet|anchor|button|pill`.
- `primary` and `button-*` tokens stay until Task 7 deletes them with their last users.

- [ ] **Step 1: Write the failing checks.**

`contrast.check.mjs` — parse `global.css`, implement WCAG contrast, one test per bullet of §2 "Contrast":

```js
test("a glyph or label on its face is legible", …)        // on/face ≥ 4.5 for done, destructive and the six dimensions, both schemes
test("white on lavender passes as large text only", …)    // 3.0 ≤ action-on/action-face < 4.5 (fonts.check pins the size); navy-ink/action-ledge ≥ 4.5
test("ink is legible on paper, cards and its own tints", …) // ink vs canvas, card, own soft, own soft-ledge ≥ 4.5, every family, both schemes
test("text tokens are legible on every neutral surface", …) // content, content-muted, accent, success, danger vs canvas, canvas-subtle, card
test("text on navy is legible", …)                         // navy-ink, navy-muted vs navy, navy-2
test("text on its wash is legible", …)                     // accent/accent-soft, success/success-soft
```

`no-raw-palette.check.mjs` — as the banned-class rule in Global Constraints; failure lists `file:line`.

`family.check.mjs` — every family defines every key; every value matches `/^\S+ dark:\S+-dark$/`; every class names a token declared in `global.css`.

- [ ] **Step 2: Run** `npm run check` → FAIL.
- [ ] **Step 3: Tokens.** Write the neutrals, navy, family and figure values from §2's tables into `global.css`, replacing the current values and the "warm paper" comments. Radii from §4.
- [ ] **Step 4: Mirror** in `theme/index.ts` per the Interfaces block; extend `tokens.check.mjs` so every `Families[f][scheme][role]` equals its CSS token.
- [ ] **Step 5: `family.ts`** — ten entries of literal class pairs.
- [ ] **Step 6: Run** `npm run check`. `no-raw-palette` will list existing screens; swap each hit to the nearest semantic token (they are rebuilt later; this keeps the tree green). Then typecheck and lint.
- [ ] **Step 7: Commit** — `feat(style): Blush & navy tokens, families, radii, depth, contrast checks`.

### Task 4: The motion and haptic vocabulary

**Files:**
- Create: `src/utils/haptic-gap.ts`, `src/utils/haptic-gap.check.mjs`
- Modify: `src/constants/motion.ts`, `src/utils/haptics.ts`, `src/hooks/use-reduce-motion.ts`, `src/components/animation.tsx`, every caller of a renamed `Motion` key
- Delete: `src/components/ui/pulse.tsx`, `src/components/ui/spin.tsx`; remove `moti` from `package.json`

**Interfaces:**
- Produces:

```ts
// constants/motion.ts — catalogue §1.6 verbatim, plus:
Motion.spring.thud   = { damping: 13, stiffness: 520, mass: 1 }
Motion.spring.wobble = { damping: 9,  stiffness: 230, mass: 1 }
Motion.spring.stand  = { damping: 15, stiffness: 190, mass: 1 }
Motion.spring.hinge  = { damping: 17, stiffness: 150, mass: 1 }
Motion.stagger.stand = 40
Motion.camera = { lean: 1.045, pan: { ms: 560, pull: 0.06 }, handoff: { ms: 600, pull: 0.06 }, tabPan: { ms: 460, pull: 0.04 }, drop: { ms: 560, pull: 0.08 }, hitStop: 70 }
Motion.reduce = { fade: 100 }

// utils/haptic-gap.ts (pure)
export function allowHaptic(now: number, lastAt: number, force: boolean): boolean;   // false inside 80 ms unless force

// utils/haptics.ts — existing select, press, success, triumph, plus:
haptics.tap(): void            // Light impact
haptics.warn(): void           // Warning notification
haptics.thud(): void           // Rigid impact — the commit's slam only
haptics.tick(step: 0|1|2|3|4): void   // ladder Soft, Light, Light, Medium, Medium; bypasses the gap
haptics.heavy(): void          // one Heavy impact; a clip fires it twice, 140 ms apart, for the finale

// components/animation.tsx
export function Rise(p: { index?: number; children: React.ReactNode }): React.ReactElement;   // `content-rise`; replaces FadeIn
```

- [ ] **Step 1: Failing check** `haptic-gap.check.mjs`:

```js
test("a second haptic inside 80 ms is dropped", () => { assert.equal(allowHaptic(1070, 1000, false), false); });
test("at 80 ms it fires", () => { assert.equal(allowHaptic(1080, 1000, false), true); });
test("a ladder step is forced through", () => { assert.equal(allowHaptic(1010, 1000, true), true); });
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement; route every call in `haptics.ts` through it.
- [ ] **Step 4: `motion.ts`.** Replace with catalogue §1.6 plus the block above. Rename call sites (`spring` → `spring.settle`, `springBouncy` → `spring.bounce`, `easing.standard` → `easing.out`, `easing.exit` → `easing.in`, `distance.base` → `distance.rise`, `distance.sm` → `distance.nudge`); delete `easing.enter`, `stagger.tight`, `stagger.loose`, `distance.lg` with their users.
- [ ] **Step 5: `useReduceMotion`** seeds its state from Reanimated's synchronous value and keeps the change listener.
- [ ] **Step 6: `FadeIn` → `Rise`**: cubic out, 12px, `Motion.duration.base`, delay `100 + min(80 · index, 320)`; Fade form under Reduce Motion.
- [ ] **Step 7: Verify and commit** — `feat(motion): the catalogue's vocabulary, haptic ladder and gap; retire pulse, spin and moti`.

### Task 5: Icons and the dimension resolver

**Files:**
- Create: `src/components/ui/icon.tsx`, `src/utils/theme/dimension-style.ts`, `src/utils/theme/dimension-style.check.mjs`
- Modify: `package.json` (add `phosphor-react-native`, remove `lucide-react-native`)
- Delete: `assets/calendar.png`, `assets/user.png`, `assets/book-open.png` once Task 12 removes their last user

**Interfaces:**
- Produces:

```ts
// dimension-style.ts (pure)
export type GlyphName = "leaf" | "heart" | "lightning" | "shield" | "compass" | "anchor" | "circle";
export function resolveDimension(id: string | null | undefined): { family: FamilyName; glyph: GlyphName; known: boolean };

// icon.tsx
export type UiIconName = /* a literal union: every key of ICONS_PH in docs/design/ledge/parts.js, kebab-cased */;
export type IconName = GlyphName | UiIconName | "pair";
export function Icon(p: { name: IconName; size?: number; color: string }): React.ReactElement;   // Fill for glyphs, star, sparkle; Bold for the rest; `pair` is our own SVG
```

- [ ] **Step 1: Failing check:**

```js
test("each dimension resolves to its own family and glyph", () => {
  assert.deepEqual(resolveDimension("presence"),    { family: "presence",    glyph: "leaf",      known: true });
  assert.deepEqual(resolveDimension("expression"),  { family: "expression",  glyph: "heart",     known: true });
  assert.deepEqual(resolveDimension("initiative"),  { family: "initiative",  glyph: "lightning", known: true });
  assert.deepEqual(resolveDimension("resilience"),  { family: "resilience",  glyph: "shield",    known: true });
  assert.deepEqual(resolveDimension("curiosity"),   { family: "curiosity",   glyph: "compass",   known: true });
  assert.deepEqual(resolveDimension("reliability"), { family: "reliability", glyph: "anchor",    known: true });
});
test("anything else is a neutral token, never a crash", () => {
  for (const id of ["vibes", "", undefined, null, "action"])   // "action" is a family, not a dimension
    assert.deepEqual(resolveDimension(id), { family: "neutral", glyph: "circle", known: false });
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement → PASS.
- [ ] **Step 4: `Icon`** — `npx expo install phosphor-react-native`; a `switch` on `name` returning the element directly (no component held in a variable). Take the icon list from `ICONS_PH`.
- [ ] **Step 5: Verify and commit** — `feat(ui): Phosphor icons and the dimension resolver`.

---

# Phase 2 — Primitives

Each task appends a section to the **Primitives** gallery scenario and is verified there on both platforms, light and dark.

### Task 6: The `Ledge` primitive and the gallery

**Files:**
- Create: `src/utils/theme/ledge-state.ts`, `src/utils/theme/ledge-state.check.mjs`, `src/components/ui/ledge.tsx`, `src/components/dev/primitives-gallery.tsx`
- Modify: `src/components/dev/capture-scenarios.tsx`

**Interfaces:**
- Consumes: `FAMILY`, `Families`, `Depth`, `Radii`, `Motion`, `haptics`, `useReduceMotion`.
- Produces:

```ts
// ledge-state.ts (pure)
export type LedgeTone = "solid" | "soft";
export function ledgeOffset(s: { pressed: boolean; disabled: boolean; depth: number }): number;
export function ledgeClasses(s: { family: FamilyName; tone: LedgeTone; selected: boolean }): { face: string; slab: string; outline: string };

// ledge.tsx
export type LedgeProps = {
  children: React.ReactNode;
  family?: FamilyName;                    // default "neutral"
  tone?: LedgeTone;                       // default "soft"
  depth?: "sm" | "control" | "card";      // default "control"
  radius?: "tile" | "card" | "sheet" | "button" | "pill";   // default "card"
  onPress?: () => void;                   // omitted → static: no travel, no role, no slab
  onPressIn?: () => void;
  selected?: boolean; dimmed?: boolean; disabled?: boolean;
  haptic?: "tap" | "select" | "press" | "none";   // default "tap"; fires on press-in
  className?: string; faceClassName?: string;
  accessibilityRole?: "button" | "radio" | "checkbox" | "link" | "tab";
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
  accessibilityLabel?: string; testID?: string;
};
export function Ledge(props: LedgeProps): React.ReactElement;
```

- [ ] **Step 1: Failing check:**

```js
test("a face rests at 0 and travels to its depth when pressed", …)        // 0 / 6
test("a disabled face never travels", …)
test("solid draws face on ledge with a ledge outline; soft draws soft on soft-ledge", …)
test("selection keeps the face neutral and turns the outline and slab lavender", () => {
  const s = ledgeClasses({ family: "neutral", tone: "soft", selected: true });
  assert.match(s.face, /bg-neutral-soft /); assert.match(s.outline, /border-action-face/); assert.match(s.slab, /bg-action-face/);
});
test("every class carries its dark pair", …)                              // all families × tones × selected
```

Selection has no entry in `ledgeOffset`: a selected piece stays raised (§6).

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement `ledge-state.ts`.
- [ ] **Step 4: `Ledge`**, exactly catalogue `ledge-press`: an outer View with `paddingBottom = Depth[depth]`; an absolutely positioned slab; an `Animated.View` face with a 2px outline and a 2px lit top edge (a View at 22% white); press-in → `withTiming(depth, { duration: Motion.duration.press, easing: Motion.easing.out })` and the haptic on the same frame; release → `withSpring(0, Motion.spring.bounce)`, starting no earlier than `Motion.delay.holdPressMin` after touch-down; `onPressIn`/`onPressOut` so a drag-off returns to rest without firing; `dimmed` → 50% opacity, travels, fires `onPress`, no haptic; `disabled` → 50% opacity, no travel, no haptic; Reduce Motion → assign targets directly; `hitSlop` computed so the target is ≥ 44pt.
- [ ] **Step 5: Gallery.** `PrimitivesGallery` with a "Ledge" section: each family solid and soft; selected, dimmed, disabled; each depth; a three-line label; a 60-character label; a 32px-high piece (to prove `hitSlop`). Add `"Primitives"` to the `Scenario["group"]` union and register `{ id: "primitives.all", group: "Primitives" }`.
- [ ] **Step 6: Verify in the gallery.** Slab matches the face's outline on both platforms; a drag-off returns to rest; with Reduce Motion on (iOS Settings, Android "Remove animations") presses snap.
- [ ] **Step 7: Commit** — `feat(ui): Ledge press primitive and primitives gallery`.

### Task 7: Buttons

**Files:**
- Create: `src/components/ui/icon-button.tsx`
- Modify: `src/components/ui/{button,apple-button,google-button}.tsx`, `src/global.css`, `src/theme/index.ts`, `src/theme/tokens.check.mjs`, gallery

**Interfaces:**
- Produces:

```ts
type Variant = "filled" | "outline" | "text";
type Intent = "primary" | "success" | "destructive" | "neutral";
type ButtonProps = { children; onPress; variant?; intent?; disabled?; dimmed?; loading?; icon?; iconPosition?; haptic?: "tap" | "press" | "none"; className? };
export const ButtonHeight = 56;
export function IconButton(p: { name: IconName; onPress: () => void; accessibilityLabel: string; onNavy?: boolean }): React.ReactElement;
```

- [ ] **Step 1: `Button`.** `filled` → `<Ledge tone="solid" radius="button" depth="control">`, family by intent (`primary` → `action`, `success` → `done`, `destructive`, `neutral`), face `min-h-[56px]`, label `ThemedText type="button"` in the family's `onText`. `outline` → flat, 56 high, 2px `card-ledge` border, `marginBottom: Depth.control`. `text` → label only, 44 minimum. `loading` → catalogue `button-loading`: the spinner replaces the label only after `Motion.delay.spinner`; the face does not travel while loading; a second press is ignored.
- [ ] **Step 2: Delete** `--color-primary*`, every `--color-button-*`, `Colors.primary`, `Colors.buttonPrimaryText`, and their tests. `grep` confirms no user remains.
- [ ] **Step 3: `IconButton`** — `Ledge depth="sm" radius="pill"`, 40px drawn, 44pt target; `onNavy` uses `navy-2` face and `navy-ink` icon. Apple: native button at `ButtonHeight`, radius 24, `marginBottom: Depth.control`. Google: `Button variant="outline"` with the logo.
- [ ] **Step 4: Gallery** — 4 intents × 3 variants; each filled intent disabled, dimmed, loading; a three-line label; Apple, Google and a filled button stacked; `IconButton` on paper and on navy.
- [ ] **Step 5: Verify and commit** — `feat(ui): v2 buttons; drop primary and button tokens`.

### Task 8: Cards, options, fields, state views

**Files:**
- Create: `src/components/ui/{card,navy,skeleton,mark-art}.tsx`
- Modify: `src/components/ui/{pill,section,link}.tsx`, `src/components/state-view.tsx`, `src/components/onboarding/inputs/{option-row,field,text-input,number-input,select-one-input,select-many-input}.*`, gallery
- Delete: `src/components/ui/{card.ts,surface.tsx,status-badge.tsx}` with their callers moved

**Interfaces:**
- Produces:

```ts
export function Card(p: ViewProps & { children; className? }): React.ReactElement;            // flat, radius 20, p-[18px]
export function NavyCard(p: { children; className? }): React.ReactElement;                     // the anchor
export function NavyScreen(p: { children }): React.ReactElement;                               // full-bleed night ground
export function useOnNavy(): boolean;                                                          // true inside either; primitives read it for navy tokens and the token rim
export function Skeleton(p: { className: string }): React.ReactElement;                        // block in canvas-subtle; pulse added in Task 21
export function MarkArt(p: { kind: "error" | "offline" | "empty" | "plain" }): React.ReactElement;
type StateViewProps = { kind: "error" | "offline" | "empty"; heading: string; body?: string; action?: { label: string; onPress: () => void; loading?: boolean }; notice?: string };
```

- [ ] **Step 1: `OptionRow`** → `<Ledge selected={selected} haptic={selected ? "none" : "select"}>` with a marker: ring `border-strong`; selected fill `action-face` with a white dot (radio) or tick (checkbox). Selected label `action-ink`, SemiBold.
- [ ] **Step 2: Fields.** 52 minimum, 2px border always, `card` fill; focus → `action-face` border; error → `danger` border and a `caption` message below.
- [ ] **Step 3: `Card`, `NavyCard`, `NavyScreen`.** `NavyCard`: radius 22, padding 22 / 20 / 18, a static `navy-2` slab of `Depth.anchor`, a 2px `navy-track` outline in dark. Both provide the on-navy context.
- [ ] **Step 4: `Pill`, `Section`, `Link`.** `Pill` → `Ledge depth="sm" radius="pill"`, selected per §6, `select` on press-in. `Section` → an `overline` label and a gap; no rule. `Link` → `caption` in `accent`.
- [ ] **Step 5: `StateView` and `MarkArt`** per `stateView` / `markArt`; `Skeleton` blocks.
- [ ] **Step 6: Move every caller** of `cardClasses`, `Surface` and `StatusBadge` to the new pieces (screens are rebuilt in Phase 3; here they only need to compile and stay on the system), then delete the three files and the `statusBadge` text variant.
- [ ] **Step 7: Gallery** — options (radio, checkbox, selected, long label), fields (blurred, focused, error, multiline), `Card`, `NavyCard` with text and a button on it, pills, each `StateView` kind, a skeleton group.
- [ ] **Step 8: Verify and commit** — `feat(ui): cards, the navy anchor, options, fields, state views`.

### Task 9: Dimension pieces

**Files:**
- Create: `src/components/ui/{dimension-token,dimension-tile,effort-meter,best-match-tag,score-rows}.tsx`; gallery

**Interfaces:**
- Consumes: `resolveDimension`, `Families`, `Icon`, `useOnNavy`.
- Produces:

```ts
export function DimensionToken(p: { dimensionId: string | null | undefined; size?: number; label?: string }): React.ReactElement;   // disc + glyph, or a short label (a week number)
export function DimensionLabel(p: { dimensionId: string | null | undefined; name: string }): React.ReactElement | null;           // null for an empty name
export function DimensionTile(p: { dimensionId: string; size: number }): React.ReactElement;
export function EffortMeter(p: { level: "easy" | "moderate" | "vulnerable"; label: string }): React.ReactElement;
export function BestMatchTag(p: { label: string }): React.ReactElement;
export function ScoreRows(p: { rows: { id: string; name: string; score: number; max: number }[]; lowIds: string[]; a11yLabel: (r) => string }): React.ReactElement;
```

- [ ] **Step 1: `DimensionToken`.** A disc in the family's `face`, glyph in `on` at 42% of the size. Wears a 2px white rim (a border on a wrapper View) when `useOnNavy()` is true **or** the scheme is dark.
- [ ] **Step 2: `DimensionTile`** per `dimTile`: ground View; two absolutely positioned figure Views in the family's `figure` (a circle bottom-right, a rotated rounded square top-left); glyph centred; radius 13% of `size`; `overflow: hidden`.
- [ ] **Step 3: `EffortMeter`, `BestMatchTag`, `ScoreRows`** per `effort`, `bestTag`, `scoreRows`. The tag sits on `action-ledge` (small white text is not allowed on lavender). Bars render at full length here; they grow in Task 21.
- [ ] **Step 4: Gallery** — six tokens at 28, 36 and 44 on paper and on navy, plus one unknown id; six tiles at 92 and 196; the three effort levels; score rows with two low.
- [ ] **Step 5: Verify and commit** — purple must stay visible on navy and on a dark card. `feat(ui): dimension token, tile, effort meter, score rows`.

### Task 10: Day pieces

**Files:**
- Create: `src/utils/program/tile-state.ts`, `src/utils/program/tile-state.check.mjs`, `src/components/ui/{tile,week-track,board,day-numeral,streak-piece,kept-card,stat-tiles,history-list,dealt-card,quiz-bar}.tsx`; gallery
- Delete: `src/components/ui/{action-card,ruler-progress,history-log-row}.tsx`, `src/utils/program/{ruler-ticks,reveal-schedule}.{ts,check.mjs}`, `src/utils/content/one-figure.{ts,check.mjs}` — each once its last caller has moved

**Interfaces:**
- Produces:

```ts
// tile-state.ts (pure)
export type TileState = "kept" | "today" | "just" | "next" | "future";
export function tileState(n: number, day: number, keptToday: boolean): TileState;
export function weekOf(day: number, totalDays?: number): number;        // 1-based; day 21 of 20 → 4
export function weekDays(day: number): number[];                         // the five day-numbers of that week

export function Tile(p: { day: number; state: TileState; size?: "track" | "board"; onPress?: () => void }): React.ReactElement;
export function WeekTrack(p: { day: number; keptToday: boolean; caption: string; onPressKept?: (day: number) => void }): React.ReactElement;
export function Board(p: { day: number; keptToday: boolean; totalDays: number; onPressKept?: (day: number) => void }): React.ReactElement;
export function DayNumeral(p: { day: number; label: string }): React.ReactElement;
export function StreakPiece(p: { count: number; label: string }): React.ReactElement | null;   // null for 0; static
export function DealtCard(p: { dimensionId: string | null; dimensionName: string; title: string; body: string; why: string; minutes?: number; flipped: boolean; onFlip: () => void; hintFront: string; hintBack: string }): React.ReactElement;
export function QuizBar(p: { progress: SharedValue<number> }): React.ReactElement;
```

- [ ] **Step 1: Failing check:**

```js
test("tiles before today are kept; today is today until it is done", () => {
  assert.equal(tileState(3, 4, false), "kept"); assert.equal(tileState(4, 4, false), "today");
  assert.equal(tileState(4, 4, true), "just");  assert.equal(tileState(5, 4, true), "next");
  assert.equal(tileState(5, 4, false), "future");
});
test("a week is five days", () => {
  assert.equal(weekOf(1), 1); assert.equal(weekOf(5), 1); assert.equal(weekOf(6), 2); assert.equal(weekOf(20), 4); assert.equal(weekOf(21, 20), 4);
  assert.deepEqual(weekDays(8), [6, 7, 8, 9, 10]);
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement.
- [ ] **Step 4: `Tile`, `WeekTrack`, `Board`** per `tile`, `weekTrack`, `board`. `kept`/`just` → a mint `Ledge depth="sm" radius="tile"` with a check, pressable only when `onPress` is given; `today` → a lavender piece that is **static** with a steady ring (a bordered wrapper View); `next` → a flat socket; `future` → flat. Track tiles 56 high, board tiles 44. On navy the flat states use `navy-track`.
- [ ] **Step 5: `DayNumeral`, `StreakPiece`, `KeptCard`, `StatTiles`, `HistoryList`, `QuizBar`** per their `parts.js` functions.
- [ ] **Step 6: `DealtCard`** per `dealtCardV2`: front navy with the dimension disc breaking the top-right corner; back white with a 14px spine in the dimension's `face`, navy frame and slab, the reason at 22 ExtraBold. A `Ledge depth="card" radius="sheet"`. The flip is a state swap here (the turn is Task 23); the hidden face is `accessibilityElementsHidden`.
- [ ] **Step 7: Gallery** — each tile state at both sizes on paper and navy; a track at days 1, 3 and 5-kept; a board at day 12; the card front and back for each dimension and for no dimension; numeral, streak, kept card, stat tiles, history.
- [ ] **Step 8: Verify and commit** — `feat(ui): tiles, week track, board, dealt card`.

**→ Checkpoint B.**

---

# Phase 3 — The stage with cuts, the screens, the behaviour

At the end of this phase the whole app is in Ledge v2 on the stage, with every transition a cut. That is the Reduce Motion form, and it is shippable.

### Task 11: CMS retirements and the results split

**Files:**
- Modify (repo root): `studio-gp/schemaTypes/appConfig/config.ts`, `studio-gp/schemaTypes/objects/{visualStyle.ts,index.ts}`, `studio-gp/schemaTypes/{action,program}/*.ts`, `studio-gp/schemaTypes/onboarding/resultsStep.ts`
- Modify: `src/utils/sanity/{queries,types}/{app-config,action,programs,onboarding}.ts`, `src/components/onboarding/flatten-steps.ts`, `flatten-steps.check.mjs`, `scripts/content.check.mjs`, `src/constants/copy.ts`
- Delete: `src/utils/theme/visual-style.ts`, `visual-style.check.mjs`

**Interfaces:**
- Produces: `AppDimension = { id; name; description?; scoreBands? }` (no `color`). `AppConfig` without `progressStyle`, `badgeStyles`. `Action` and `Program` without `visualStyle`. Flattened step ids: `${key}:preamble`, `${key}:${questionKey}`, `${resultsKey}:scores`, `${resultsKey}:program`.

```ts
export function flattenSteps(steps: OnboardingStep[], skipPreamble: boolean): FlatStep[];
export type FlatStep = OnboardingStep & { part?: "preamble" | "scores" | "program" };
export function getStepId(step: FlatStep): string;
export function resolveSavedStep(savedId: string, steps: FlatStep[]): number;   // index, or -1
```

- [ ] **Step 1: Extend the failing check** (`flatten-steps.check.mjs`):

```js
test("a results step becomes scores then program", …)            // ids `${k}:scores`, `${k}:program`, in order
test("a preamble is its own step, before its first question", …) // and is absent when skipPreamble
test("a saved id from before the split resumes at scores", () => { assert.equal(resolveSavedStep("59306c3aad74", steps), indexOf("59306c3aad74:scores")); });
test("an unknown saved id is -1", …)
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement; update the wizard's quiz counter so a preamble is not counted as a question.
- [ ] **Step 4: Studio.** Remove `progressStyle`, `badgeStyles` and `dimensions[].color` from `config`, the `visualStyle` object type and every field of that type. Add to `resultsStep`: `programTitle`, `programSubtitle` (variables `{first}`, `{second}`), `alternativesLabel`, `seeProgramCta`. Run the Studio's typecheck (`cd ../studio-gp && bunx tsc --noEmit`).
- [ ] **Step 5: App.** Remove the same fields from queries and types; delete `visual-style.ts` and its check; remove the `progressStyle` and "restates the ruler's number" assertions from `content.check.mjs`. Add `Copy` fallbacks for the new `resultsStep` fields.
- [ ] **Step 6: Content check.** Add the new `resultsStep` fields to `STEP_FIELDS` in `content.check.mjs` and to `studio-gp/scripts/backfill-content.ts`. `npm run check:content` will now report them as empty: that check asserts every copy field is populated in the **live** dataset, and populating them means deploying the Studio and running the backfill, which writes to production. Both are the owner's step (export a backup first — `docs/commands.md`). Until it is done, `check:content` fails on exactly the new fields and nothing else; the app renders the `Copy` fallbacks. The same applies to every copy field added in Tasks 13–18.
- [ ] **Step 7: Verify and commit** — `npm run check`, typecheck, lint. Commit body: "Studio deploy and content backfill are the owner's steps; the app falls back until then."

### Task 12: The stage, with cuts

**Files:**
- Create: `src/components/stage/{camera.ts,camera.check.mjs,stage.tsx,region.tsx}`, `src/components/tab-bar.tsx`, `src/components/sheet.tsx`, `src/components/scenes/{home-scene,onboarding-scene}.tsx`, `src/components/scenes/home/{today-region,profile-region,board-region}.tsx`
- Modify: `src/app/_layout.tsx`, `src/app/index.tsx`, `src/components/dev/{ui-capture,capture-scenarios}.tsx`, `maestro/*.yaml` (tab selectors)
- Delete: `src/app/{today,profile}.tsx`, `src/app/programs/`, `src/components/app-tabs.tsx`, `BottomTabInset` from `theme/index.ts`

**Interfaces:**
- Produces:

```ts
// stage/camera.ts (pure)
export type Size = { w: number; h: number };
export type Cell = { col: number; row: number };              // a region's place on the table, in screens
export type Camera = { x: number; y: number; k: number };     // world point at the screen's centre, and zoom
export function cameraAt(cell: Cell, size: Size): Camera;
export function worldTransform(c: Camera, size: Size): { translateX: number; translateY: number; scale: number };
export function panAt(from: Camera, to: Camera, u: number, pull: number): Camera;   // u in 0..1, already eased; zoom dips by `pull` mid-move

// stage/stage.tsx
export type RegionId = "wizard" | "today" | "board" | "profile";
export const CELLS: Record<RegionId, Cell>;   // wizard {-1,0} · today {0,0} · board {0,1} · profile {1,0}
export type Move = { kind: "cut" } | { kind: "pan"; ms: number; pull: number } | { kind: "drop" } | { kind: "pull-out" };
export type StageController = {
  region: RegionId; go(to: RegionId, move?: Move): void; snap(): void;
  camera: { x: SharedValue<number>; y: SharedValue<number>; k: SharedValue<number> };
  night: SharedValue<number>; setNight(on: boolean, ms?: number): void;
};
export function useStageController(initial: RegionId): StageController;
export function Stage(p: { controller: StageController; top?: React.ReactNode; footer?: React.ReactNode; tabs?: React.ReactNode; overlay?: React.ReactNode; children: React.ReactNode }): React.ReactElement;
export function Region(p: { id: RegionId; children: React.ReactNode }): React.ReactElement | null;
export function useStage(): StageController;

export function TabBar(p: { active: "today" | "profile"; onChange: (t: "today" | "profile") => void; labels: { today: string; profile: string } }): React.ReactElement;
export function Sheet(p: { open: boolean; onClose: () => void; accessibilityLabel: string; children: React.ReactNode }): React.ReactElement | null;
```

**Scenes own the HUD.** A scene holds the state that decides the top row, the footer button and the tab bar, and passes them to `Stage` as props; regions render only what the camera sees. In this task every `Move` behaves as a cut.

- [ ] **Step 1: Failing check** `camera.check.mjs`:

```js
const size = { w: 390, h: 844 };
test("the camera centres on a region", () => { assert.deepEqual(cameraAt({ col: 0, row: 0 }, size), { x: 195, y: 422, k: 1 }); assert.deepEqual(cameraAt({ col: 1, row: 0 }, size), { x: 585, y: 422, k: 1 }); });
test("at rest on a region the world is translated by whole screens", () => { assert.deepEqual(worldTransform(cameraAt({ col: 0, row: 1 }, size), size), { translateX: 0, translateY: -844, scale: 1 }); });
test("a pan starts and ends exactly on its regions and pulls out between", () => {
  const a = cameraAt({ col: 0, row: 0 }, size), b = cameraAt({ col: 1, row: 0 }, size);
  assert.deepEqual(panAt(a, b, 0, 0.04), a); assert.deepEqual(panAt(a, b, 1, 0.04), b); assert.ok(Math.abs(panAt(a, b, 0.5, 0.04).k - 0.96) < 1e-9);
});
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement `camera.ts`.
- [ ] **Step 4: `Stage` and `Region`.** `Stage`: a ground View whose colour is `interpolateColor(night, [0,1], [canvas, navy])`; a world `Animated.View` transformed from the camera; regions absolutely placed at their cell; an overlay layer above the world; the HUD (top, footer, tabs) above that, owning the safe-area insets. `Region` mounts its children only while it is the active region or was visited (Today and Profile stay mounted; `wizard` and `board` unmount when left), and sets `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"` and `pointerEvents="none"` when inactive. `go` sets the camera to the target with no animation.
- [ ] **Step 5: `TabBar`** per `tabbar`: `card` ground, 2px `card-ledge` top edge, each tab a `Pressable` (role `tab`) with a 48px `rounded-card` tile; active tile `action-face` with the icon in `action-on`; label `font-gabarito-medium text-[12px]`. No haptic.
- [ ] **Step 6: `Sheet`** — in the overlay layer: a scrim at 0.42, a `card` panel with a 28px top radius and a grabber, `accessibilityViewIsModal`, closes on scrim press and close button. Opens and closes instantly here (the spring and the drag are Task 21).
- [ ] **Step 7: Scenes and routes.** `_layout.tsx` keeps the providers and renders `<Slot />`. `index.tsx` renders `AppShell`, which creates one controller and renders one `Stage` holding `OnboardingScene` (region `wizard`) or `HomeScene` (regions `today`, `board`, `profile`, with `TabBar`), with the paywall as an overlay as now. Move the bodies of the deleted route files into the region files unchanged. `go("profile")` / `go("today")` from the tab bar.
- [ ] **Step 8: Capture and Maestro.** Scenarios render regions inside a `Stage`; fix tab selectors.
- [ ] **Step 9: Verify.** Both tabs switch, both keep their scroll position and state, the pinned Today button clears the bar, the screen reader reaches only the visible region. `npm run capture:ui` on both platforms.
- [ ] **Step 10: Commit** — `feat: one stage for the whole app; JS tab bar; routes for Today, Profile and Programs removed`.

### Task 13: The wizard shell and the onboarding screens

**Files:**
- Create: `src/components/table/{question-card,deck,card-back}.tsx` (at rest; they move in Tasks 22–23)
- Modify: `src/components/onboarding/{wizard,screen-shell,step-registry,step-types,quiz-progress-context}.ts(x)`, `steps/*.tsx`, `src/components/scenes/onboarding-scene.tsx`

**Interfaces:**
- Consumes: Tasks 6–12. `FlatStep`, `resolveSavedStep`.
- Produces: `QuestionCard(p: { children })` (flat, outlined, no slab), `Deck(p: { count: number })` (the program's stack at the region's top-right edge), `CardBack()`. `StepScreenProps` gains `part?: "preamble" | "scores" | "program"` and loses `transitionDirection`; steps report their HUD through

```ts
export type StepHud = { showBack: boolean; showBar: boolean; footer: { label: string; state: "ready" | "dimmed" | "loading"; onPress: () => void; haptic?: "tap" | "press" } | null; night: boolean };
export function useStepHud(hud: StepHud): void;    // read by OnboardingScene to build the Stage's top row and footer
```

- [ ] **Step 1: History.** Replace `currentStep - 1` with a trail of indices: advance pushes, back pops, and back skips an `accountCreationStep` when a session exists. Correct the comment that says the account step runs before the quiz — in the live flow it follows the overview (§7).
- [ ] **Step 2: `ScreenShell`** renders content only; the top row (`IconButton` back plus `QuizBar`) and the footer button come from `useStepHud` and are drawn by the scene in the HUD. One action per footer.
- [ ] **Step 3: Each screen** to its `index.html` frame: `welcome` (on `NavyScreen`; logo 216; copy; "Get started" and the sign-in link; no field yet), `quiz-preamble`, the four question types (each question drawn as a `QuestionCard`: flat, outlined, no slab — anatomy in `effects-table.css` `.qslot`), `results.scores`, `results.program` (`NavyCard` with `BestMatchTag`, tokens, effort and length, "Choose this program"; alternatives under "Or start with"), `program-overview`, `account-creation` and `.email`, `trial`, `bridge` (`DimensionLabel`, week track at day 1, "Why this one" card, the `Deck`, the `DealtCard`). The quiz screens show the `Deck` too.
- [ ] **Step 4: Quiz behaviour.** `select_one` auto-advances `Motion.delay.advance` after a pick whose value changed — a timer held in a ref, cleared on back, on a new pick, on Continue and on unmount, with a guard against a double advance; **off** when a screen reader is on (`AccessibilityInfo.isScreenReaderEnabled` plus `screenReaderChanged`). Continue stays visible, `dimmed` until answered; a dimmed press runs validation, shows the field error and fires `warn`.
- [ ] **Step 5: Bridge.** "Commit to day 1" fires `press` on press-in. Read `completeOnboarding` and `saveOnboardingAnswers`: if a second run after a failed `refreshProfile` would duplicate or error, make them idempotent (upsert) here. On success write `lastDealtDay = 1` (Task 15's store) before leaving.
- [ ] **Step 6: Capture and review** the Onboarding group on both platforms against `index.html`. Acceptance: no hairline between blocks; every pressable has a slab and nothing static does; nothing clipped; dark structurally identical; resuming a saved step lands on the right screen.
- [ ] **Step 7: Commit** — `feat(onboarding): v2 screens, two-step results, history trail, auto-advance`.

### Task 14: Paywall

**Files:**
- Modify: `src/components/paywall/{paywall-screen,paywall-timeline}.tsx`, `src/components/onboarding/steps/paywall-step.tsx`

- [ ] **Step 1:** `paywall.prompt`, `paywall.gate`, `paywall.nothing-to-sell` to their frames. The pitch is the screen's one `NavyCard`. Plans are `Ledge` options (selected = lavender frame, stays raised; `select` on change). Continue with a plan selected fires `press`. `nothing-to-sell` is a `StateView`. The timeline is `timelineV2` in `screens-v2.js`.
- [ ] **Step 2:** Purchase, restore and dismiss logic, analytics and the session-scoped bypass are untouched.
- [ ] **Step 3: Capture, verify, commit** — `feat(paywall): v2`.

### Task 15: The day's write and what follows from it

Pure logic and data access; no UI.

**Files:**
- Create: `src/utils/program/{celebration-plan,day-arrival,write-outcome}.ts` and their `.check.mjs`, `src/hooks/{use-complete-day,use-day-key,use-day-arrival}.ts`, `src/utils/local/last-dealt.ts`
- Modify: `src/utils/supabase/api/{completions,event-queue,user-progress}.ts`, `src/hooks/{use-event-queue,use-user-progress,use-action}.ts`, `src/utils/program/streak.ts`, repo-root `supabase/loop_smoke_test.sql` (assertions only)

**Interfaces:**
- Produces:

```ts
// celebration-plan.ts (pure)
export type Tier = "action" | "week" | "program";
export type CompletionRow = { program_id: number; day_number: number; action_id: string };
export function eventsForCompletion(row: CompletionRow, totalDays: number): Tier[];
export type QueueRow = { id: string; event_type: "action_complete" | "week_complete" | "program_complete"; created_at: string };
export function planFromQueue(rows: QueueRow[]): { tiers: Tier[]; ackIds: string[] };

// write-outcome.ts (pure)
export function writeOutcome(r: { errorCode: string | null; serverHasRow: boolean; elapsedMs: number; budgetMs: number }): "success" | "retry" | "failed";

// day-arrival.ts (pure)
export function dayArrival(s: { dayNumber: number; lastDealtDay: number | null; coldStart: boolean; hasAction: boolean; errored: boolean }): "deal" | "fade" | "none";

// api
export async function insertCompletion(input: { programId: number; dayNumber: number; actionId: string }): Promise<CompletionRow>;   // insert().select().single(); a 23505 resolves with the existing row
export async function acknowledgeEvents(ids: string[]): Promise<void>;
export async function fetchLatestProgram(): Promise<UserProgress | null>;       // active, else the most recently completed
export async function fetchLifetimeStats(): Promise<{ kept: number; streak: number }>;

// hooks
export function useCompleteDay(): { state: "idle" | "pending" | "failed"; commit(): void; row: CompletionRow | null; clearFailure(): void };
export function useDayKey(): string;                      // changes when the calendar day or "done today" changes; re-evaluated on AppState active and tab focus
export function useDayArrival(): "deal" | "fade" | "none";
// last-dealt.ts — expo-sqlite/kv-store, synchronous
export function getLastDealt(userId: string, programId: number): number | null;
export function setLastDealt(userId: string, programId: number, day: number): void;
```

- [ ] **Step 1: Failing checks.**

```js
// celebration-plan.check.mjs
test("an ordinary day is the day alone", () => { assert.deepEqual(eventsForCompletion({ program_id: 1, day_number: 3, action_id: "a" }, 20), ["action"]); });
test("a fifth day adds the week", () => { assert.deepEqual(eventsForCompletion({ program_id: 1, day_number: 10, action_id: "a" }, 20), ["action", "week"]); });
test("the last day plays day, week, then program", () => { assert.deepEqual(eventsForCompletion({ program_id: 1, day_number: 20, action_id: "a" }, 20), ["action", "week", "program"]); });
test("recovered events play in rank order whatever order they were stored in", …)   // week row before action row, identical created_at → ["action","week"]
test("a recovered program plays alone and everything is acknowledged", …)          // rows action+week+program → tiers ["program"], ackIds all three
test("an empty queue is an empty plan", …)

// write-outcome.check.mjs
test("no error is success", () => { assert.equal(writeOutcome({ errorCode: null, serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), "success"); });
test("a duplicate-key error means the day is already kept", () => { assert.equal(writeOutcome({ errorCode: "23505", serverHasRow: false, elapsedMs: 200, budgetMs: 10000 }), "success"); });
test("an error whose write landed anyway is success", () => { assert.equal(writeOutcome({ errorCode: "network", serverHasRow: true, elapsedMs: 900, budgetMs: 10000 }), "success"); });
test("an error inside the budget retries; past it, fails", () => {
  assert.equal(writeOutcome({ errorCode: "network", serverHasRow: false, elapsedMs: 900, budgetMs: 10000 }), "retry");
  assert.equal(writeOutcome({ errorCode: "network", serverHasRow: false, elapsedMs: 10000, budgetMs: 10000 }), "failed");
});

// day-arrival.check.mjs
test("a new day-number deals", …)                         // lastDealtDay 3, dayNumber 4 → "deal"
test("the same day on a cold start fades; on resume does nothing", …)
test("no action, or an error, never deals and never consumes the deal", …)
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement the three modules.
- [ ] **Step 4: API.** `insertCompletion` (returns the row; maps `23505` to a refetch of the existing row); `acknowledgeEvents` (one update, `in ids`); `fetchEventQueue` unchanged on the server, rank-sorted by `planFromQueue` on the client; `fetchLatestProgram`; `fetchLifetimeStats`. `fetchProfileRow` moves out of `profile.tsx` into the API layer and **throws** on a Supabase error.
- [ ] **Step 5: `useCompleteDay`.** `commit()` → `pending`; on any error ask the server whether the day is kept, then act on `writeOutcome` with a 10 s budget that covers every retry; `failed` → `track("action_complete_failed")`; on success set `row`, patch the progress and completed-actions caches, and `track("action_completed")`. A second `commit()` while pending is ignored.
- [ ] **Step 6: `useDayKey`, `useDayArrival`, `last-dealt`.** Key `lastDealt:<userId>:<programId>`. Not written when the action is missing or the load errored.
- [ ] **Step 7: `loop_smoke_test.sql`** — no trigger change. Add a comment that the client derives day 20's three tiers and the queue holds one row; the existing 19 / 3 / 1 assertion stands.
- [ ] **Step 8: Verify and commit** — `npm run check`, `npm run check:db`. `feat(data): the day's write returns its row; celebration plan; lifetime stats; latest-program read`.

### Task 16: Today

**Files:**
- Create: `src/components/scenes/home/{today-controller.ts,today-masthead.tsx}`, `src/components/ui/kept-day-sheet.tsx`
- Modify: `src/components/scenes/home/{today-region,board-region}.tsx`, `src/components/scenes/home-scene.tsx`, `src/components/reminder-card.tsx`, capture fixtures

**Interfaces:**
- Consumes: Task 10 pieces, Task 15 hooks.
- Produces:

```ts
export type TodayKind = "loading" | "first-run" | "active" | "done" | "program-complete" | "no-action" | "error" | "no-program";
export function useTodayController(): { kind: TodayKind; day: number; streak: number | null; program…; action…; flipped; flip(); complete: ReturnType<typeof useCompleteDay>; keptDay: number | null; openKept(day: number): void; closeKept(): void; footer: StepHud["footer"]; retry(): void };
```

- [ ] **Step 1: The controller** holds every hook (all before any return) and derives `kind`, exactly the nine states of `feel/flows/today.md` §2.1. Delete the ruler path: the `firstRun` latch, `revealed`, `tapped`, `revealing`, `FirstRunDelay`, `handleRevealSettled`. Progress comes from `fetchLatestProgram`, so a finished program reads as `program-complete` rather than `no-program`. A failed completions fetch hides the streak (`null`), never shows 0.
- [ ] **Step 2: The region** renders one component per kind (no component held in a variable): skeleton; masthead + `WeekTrack` + `Deck` (count = days left) + `DealtCard` + history (`first-run`, `active`); masthead + `KeptCard` + history (`done`); masthead + `Board` + `KeptCard` (`program-complete`); masthead + inline `StateView` (`no-action`); full `StateView` (`error`, `no-program`). `HomeScene` draws the footer from `controller.footer`: "Begin day 1" / "Mark as done" (`intent="success"`, `haptic="press"`), absent when done.
- [ ] **Step 3: The write, without motion.** Press → `complete.commit()`; while `pending` the button is `loading`; `failed` → an `inline-notice` above the button ("Couldn't save today. Try again." through the copy system), `warn`, button usable at once, the next press clears the notice. On success hand `complete.row` to the celebration director (Task 18).
- [ ] **Step 4: Kept-day sheet.** Tapping a kept tile → `Sheet` with `KeptDaySheet` (date, day number, title, dimension, reflection, "Kept"). `use-action` gains the dimension for history titles and prefetches the current week's kept days so the sheet never shows a loading state.
- [ ] **Step 5: "Finish the quiz"** on `no-program` calls a new `AppShell` callback that returns the user to the wizard's first question (open question 5's default).
- [ ] **Step 6: Capture and review** all nine frames plus the open sheet. Acceptance: exactly one navy object on screen; one mint button at most; a failed write is visible.
- [ ] **Step 7: Commit** — `feat(today): v2, nine states, visible write failure, kept-day sheet`.

### Task 17: Profile

**Files:**
- Modify: `src/components/scenes/home/profile-region.tsx`, `src/components/onboarding/spider-graph.tsx`, `src/components/reminder-card.tsx`

- [ ] **Step 1:** `profile.full`, `no-scores`, `loading`, `error` to their frames: a `NavyCard` for identity and `StatTiles`; the spider; strongest and focus with `DimensionLabel`; `ReminderCard` as a `Card` with `Pill` time chips; the subscription link. Stats from `fetchLifetimeStats`. `error` is a `StateView` with a retry (a thrown profile fetch now reaches it); `loading` is a skeleton, not text. "Take the quiz" uses Task 16's callback.
- [ ] **Step 2: `SpiderGraph`** draws from `Families` and `Colors` (no hex); phase durations 250 / 300 / 600 overlapped to about 1.0 s; starts from focus with a `startDelay` prop, once a session; an accessibility label carrying the six values.
- [ ] **Step 3: Capture, verify, commit** — `feat(profile): v2, lifetime stats, real error state`.

### Task 18: Celebrations as end states, and the director

**Files:**
- Create: `src/components/celebrations/{director.ts,director.check.mjs,celebration-host.tsx,action-end.tsx,week-end.tsx,program-end.tsx,celebration-error.tsx}`, `src/components/table/{plaque,popup-page,week-badge,book,emblem}.tsx` (each in its rest pose; they move in Tasks 24–26)
- Modify: `src/components/scenes/home-scene.tsx`, `src/components/scenes/home/{today-region,board-region}.tsx`, capture scenarios
- Delete: `src/components/events/` (all), `src/hooks/use-event-queue.ts`'s old consumer path

**Interfaces:**
- Consumes: `eventsForCompletion`, `planFromQueue`, `acknowledgeEvents`, `saveReflection`, `StageController`.
- Produces:

```ts
// director.ts (pure reducer)
export type DirectorState = { tiers: Tier[]; index: number; phase: "idle" | "playing" | "leaving"; source: "completion" | "recovery" };
export type DirectorEvent = { type: "completed"; tiers: Tier[] } | { type: "recovered"; tiers: Tier[] } | { type: "continue" } | { type: "left" } | { type: "failed" };
export function direct(s: DirectorState, e: DirectorEvent): DirectorState;
export function currentTier(s: DirectorState): Tier | null;
export function isLast(s: DirectorState): boolean;
```

- [ ] **Step 1: Failing check:**

```js
test("a completion plays its tiers in order, one Continue each", …)   // ["action","week"] → action → continue → week → continue → idle
test("continue on the last tier leaves", …)
test("a completion arriving while one is playing is ignored", …)
test("a failure shows the error tier and leaves on continue", …)
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement.
- [ ] **Step 4: The host** lives in `HomeScene`. It starts from Task 16's row (`completed`) or, at launch only, from an unacknowledged queue (`recovered` — mounted only once an event exists; no loading text, ever). It acknowledges the queue's rows in one call when the last tier is left. It moves the stage: action stays on `today`; week → `go("board")`; program → `setNight(true)` and `go("board")`; leaving the last tier → `go("today")`, or `go("profile")` from the program's "See how you've changed". All cuts here.
- [ ] **Step 5: End states**, laid out as `effects-table.js` leaves each clip at rest (its `rmText` describes exactly this): **action** — today's tile mint, the `Plaque` in the slot the card left ("Another day kept", days kept *n* of 20, this week *n* of 5), "How did that feel?" pills (press-in `select`, saved with `saveReflection`, a failed save shows nothing), footer Continue; **week** — the board with the week's row filed, the page open on the program's lead `DimensionTile`, the week badge and "Week *n* kept"; **program** — night, the book open on its last spread with the emblem up, the board laid out, "See how you've changed". Each is modal to the screen reader and announces its heading.
- [ ] **Step 6: The error state** — a `StateView`: "Couldn't load your celebration. Your day is still kept." → back to Today. An unknown tier renders this, not raw text.
- [ ] **Step 7: Capture scenarios** for action, week, program, error and a recovered week. Verify on both platforms.
- [ ] **Step 8: Commit** — `feat(celebrations): the director; end states on Today, the board and the night table`.
- [ ] **Step 9: Build both platforms.** `npm run typecheck && npm run lint && npm run check && npm run check:db` (and `check:content` once the owner has run the backfill), then `npm run build:all` — EAS builds are billed and upload the project, so run them with the owner's go-ahead. Install on a physical iPhone and an Android phone and walk onboarding → day 1 → celebration → Profile. This is the first build of the new look and the baseline the Table is judged against.

---

# Phase 4 — The Table

Values for every beat are in the `effects-table.js` card of the same name (open `effects.html`, press Replay, read the strip). They are starting values.

### Task 19: The device spike

A throwaway. It answers the spec's §15 on real hardware before a week of motion work depends on the answers.

**Files:**
- Create: `src/components/dev/spike/*`, reachable from the dev "UI" gallery. **Deleted in the last step.**

- [ ] **Step 1: Build five probes**, each a single screen with a Replay button and an on-screen frame-time readout (`useFrameCallback`):
  1. *Camera* — two regions, one holding a long `ScrollView` and a focused `TextInput`, panned and zoomed by one transform. Does scrolling, typing and hit-testing survive at rest and mid-move?
  2. *3D* — a card flip, a two-leaf hinge and a page turn, `perspective` first, `backfaceVisibility: "hidden"`.
  3. *Hit-stop* — a slam driven by one `t` shared value that freezes 70 ms; haptics `press` at 0, `thud` at 170, `success` at 700.
  4. *Load* — 54 Skia confetti pieces; the 34-view welcome field with a blurred glow; 26 Views flying on one clock (the cascade's chips and figures).
  5. *Carry* — measure a card in one region, fly a copy through the overlay to a slot in another during a pan.
- [ ] **Step 2: Run on four devices** — the oldest iPhone and Android phone available, and a current one of each. Record per probe: holds 60 fps (yes / no, worst frame), looks right (yes / no, screenshot), and for probe 3 whether the haptics read as separate beats.
- [ ] **Step 3: Write the result** into the spec's §15 as a table, and decide per effect: build as specified, build the named fallback (§12: cross-fade for the flip; the first pass's tile-drop week; emblem-and-board finale; 27 confetti; a pre-blurred image for the glow), or stop. If probe 1 fails on either platform, **stop**: architecture B applies and Tasks 20–26 are replanned around the first-pass effects.
- [ ] **Step 4: Delete the spike and commit** the spec change only — `docs: device spike results`.

**→ Checkpoint C.**

### Task 20: The motion core — clip, camera moves, carry

**Files:**
- Create: `src/components/stage/{clip.ts,clip.check.mjs,use-clip.ts,carry.tsx,ground-shadow.tsx}`
- Modify: `src/components/stage/stage.tsx`

**Interfaces:**
- Produces:

```ts
// clip.ts (pure)
export type Cue = { at: number; id: string };                 // ms on the clip's own clock
export type Freeze = { at: number; ms: number };              // a hit-stop: the clock holds for real ms
export function clockAt(realMs: number, freezes: Freeze[]): number;
export function dueCues(cues: Cue[], prev: number, now: number): string[];
export function skipCues(cues: Cue[], now: number, peaks: string[]): string[];   // unfired peaks, each once
export function guarded(realMs: number, guardMs: number): boolean;

// use-clip.ts
export function useClip(def: { duration: number; cues?: Cue[]; freezes?: Freeze[]; peaks?: string[]; guardMs?: number; onCue?: (id: string) => void; onEnd?: () => void }):
  { t: SharedValue<number>; play(): void; skip(): void; hold(): void; resume(): void; reset(): void; playing: boolean };

// carry.tsx
export function useCarry(): (spec: { from: React.RefObject<View>; to: React.RefObject<View>; ms: number; lift?: number; render: () => React.ReactNode }) => void;
export function GroundShadow(p: { lift: SharedValue<number>; width: number; height: number }): React.ReactElement;
```

- [ ] **Step 1: Failing check:**

```js
test("the clock holds for a hit-stop and then carries on", () => {
  const f = [{ at: 110, ms: 70 }];
  assert.equal(clockAt(100, f), 100); assert.equal(clockAt(150, f), 110); assert.equal(clockAt(180, f), 110); assert.equal(clockAt(200, f), 130);
});
test("a cue fires once, on the frame that crosses it", () => { assert.deepEqual(dueCues([{ at: 420, id: "success" }], 410, 426), ["success"]); assert.deepEqual(dueCues([{ at: 420, id: "success" }], 426, 442), []); });
test("skipping fires an unfired peak once and drops the rest", () => { assert.deepEqual(skipCues([{ at: 100, id: "tick1" }, { at: 420, id: "success" }], 50, ["success"]), ["success"]); assert.deepEqual(skipCues([{ at: 420, id: "success" }], 500, ["success"]), []); });
test("touches inside the arrival guard are ignored", () => { assert.equal(guarded(120, 150), true); assert.equal(guarded(150, 150), false); });
```

- [ ] **Step 2: Run** → FAIL. **Step 3:** implement `clip.ts`.
- [ ] **Step 4: `useClip`.** One shared value `t` advanced by `useFrameCallback` through `clockAt`; cues crossed since the last frame are sent to `onCue` with `scheduleOnRN`; `hold()` / `resume()` pause it while a write is pending; `skip()` sets `t` to `duration` and fires `skipCues`; under Reduce Motion `play()` jumps to the end after `Motion.reduce.fade` and fires only the peaks. Every moment in Tasks 22–26 derives **all** its transforms from this `t` — no `withDelay`, no `setTimeout`.
- [ ] **Step 5: Camera moves.** `go(to, move)` now animates: `pan` and `drop` drive `panAt` over `ms` on `Motion.easing.inOut`; `pull-out` is the finale's (Task 26). `snap()` jumps to the target. **Any HUD press calls `snap()` first.** After a move ends, accessibility focus is sent to the new region's heading. Under Reduce Motion every move is a cut.
- [ ] **Step 6: Tabs.** Today ↔ Profile uses `Motion.camera.tabPan`; the footer button steps away during the move.
- [ ] **Step 7: `useCarry` and `GroundShadow`.** Carry: measure both refs in window space, render one copy in the overlay, animate it, keep both real views at opacity 0 until it lands. The shadow is a View (a pre-blurred radial image, or Skia where the spike allowed) whose offset, blur and alpha follow `lift`.
- [ ] **Step 8: Verify on both platforms** — tab pans hold frame rate; a tab pressed mid-pan lands cleanly; a pan followed by a scroll works; VoiceOver and TalkBack land on the heading. Commit — `feat(stage): the clip clock, camera moves, carried objects`.

### Task 21: Touch and arrival effects

The catalogue's 3A–3C on the primitives from Phase 2. Each sub-step cites the catalogue entry it implements; that entry is the specification.

**Files:**
- Modify: `src/components/ui/{ledge,button,pill,skeleton,score-rows,quiz-bar,dealt-card}.tsx`, `src/components/onboarding/inputs/*`, `src/components/{sheet,state-view,animation}.tsx`, `src/components/onboarding/spider-graph.tsx`

- [ ] **Step 1:** `select-mark` (the marker pops from 0.3 on `spring.pop`), `switch-toggle`, `field-focus`, `field-error`, `inline-notice`, `inline-reveal` (siblings move on `LinearTransition`), `button-enable`.
- [ ] **Step 2:** `content-rise` through `Rise` on first-viewport blocks only; a touch-down anywhere snaps pending beats.
- [ ] **Step 3:** `progress-spring` on `QuizBar`; `score-bars-grow`, `count-up` (an animated `TextInput` with `editable={false}`; the final value is the accessibility label) and `start-here-highlight` on `ScoreRows`; `mini-track-pop`; `spider-draw`.
- [ ] **Step 4:** `skeleton-pulse` (held for `Motion.delay.spinner` first; static under Reduce Motion) and the 150 ms cross-fade from loading to content.
- [ ] **Step 5:** `sheet-open` on `spring.glide`, `sheet-drag` (`Gesture.Pan`), `sheet-dismiss`; `today-ring-pulse` (one ring emanating once); `streak-roll`.
- [ ] **Step 6: Verify against `effects.html`** on both platforms, and with Reduce Motion on. Commit — `feat(motion): touch, arrival and data effects`.

### Task 22: Onboarding on the table

**Files:**
- Create: `src/components/table/welcome-field.tsx`
- Modify: `src/components/table/{deck,card-back,question-card}.tsx`, `src/components/onboarding/{wizard,steps/*}.tsx`, `src/components/scenes/onboarding-scene.tsx`

**Interfaces:**
- Consumes: `useClip`, `useCarry`, `StageController`.
- Produces: `WelcomeField(p: { tempoMs: number; quiet: LayoutRectangle | null })`.

- [ ] **Step 1: Question → question.** The frame (top row, footer) stays mounted; the old `QuestionCard` is thrown down and away (380 ms, `easing.in`) and the next is drawn from the `Deck`, flips and lands. Back reverses it. Per-question state lives in a child keyed by the step id.
- [ ] **Step 2: Reading steps** pan: results.scores → results.program (the two lowest-score tokens are carried to the program card and gain their rim), results.program → bridge (the program card shrinks into the deck), with back mirroring each. The wizard region holds the outgoing and incoming step side by side for the length of the move, then drops the outgoing one.
- [ ] **Step 3: The bridge** deals day 1 with `deal-in` (Task 23's clip) as its arrival, and its card flips.
- [ ] **Step 4: Bridge → Today.** Pan on `Motion.camera.handoff`; the card and the week track are carried; the tab bar rises; Today does **not** deal.
- [ ] **Step 5: Welcome.** `welcome-ambient`: a seeded layout of 34 Views, each on one loop offset by its own phase, at `Motion.duration.ambientLife` ± 30%; the glow per the spike's verdict; the quiet zone measured from the copy block; paused on blur and in the background; still under Reduce Motion. `night-exit` and `night-return` through `setNight`; the status-bar style follows the ground.
- [ ] **Step 6: Verify against the `table-flow` card** on both platforms. Commit — `feat(table): onboarding staged on the table`.

### Task 23: The deal and the flip

**Files:**
- Modify: `src/components/ui/dealt-card.tsx`, `src/components/scenes/home/today-region.tsx`, `src/components/table/deck.tsx`

- [ ] **Step 1: `deal-in`**, the "calm" constants of the `deal-in` card: wind-up, arc, tilt, flip to face, lift with the shadow separating, a near-zero squash on `spring.thud`, settle on `spring.wobble`; the track hops nearest-first; the deck's count ticks down. No haptic. Played when `useDayArrival()` is `"deal"`; `setLastDealt` is written when the deal **starts**. `"fade"` is one `Motion.duration.fast` fade; `"none"` is nothing. Any touch-down finishes the deal.
- [ ] **Step 2: The card notices you** — a touch tilts it toward the finger once and it springs back (`tap`). Never on idle.
- [ ] **Step 3: `card-flip`** on `spring.card` (or the cross-fade the spike chose); `tap` on the press frame only; `pointerEvents` toggled at 90°.
- [ ] **Step 4: `day-rollover`** — when `useDayKey()` changes on a visible Today, fade out and run the arrival.
- [ ] **Step 5: Verify, commit** — `feat(table): the daily deal and the card flip`.

### Task 24: The commit and the cascade

**Files:**
- Create: `src/components/table/{stamp,chips,figure-burst}.tsx`
- Modify: `src/components/table/plaque.tsx`, `src/components/scenes/home/today-region.tsx`, `src/components/celebrations/{celebration-host,action-end}.tsx`

- [ ] **Step 1: `mark-done-commit`**, one clip with two freezes of `Motion.camera.hitStop`. Press frame: the card lifts, `press`, and `complete.commit()` is called. 110 ms: slam, mint face and check, hit-stop, the region dips 3px, the ink ring, `thud`. Then `clip.hold()` while `complete.state === "pending"` (the spinner dot after `Motion.delay.spinner`). On the row arriving `clip.resume()`: the toss to today's tile, the landing, the second hit-stop, mint, ring. On `failed`: `warn`, the notice, and the card lifts back to its slot (the clip reversed over 520 ms); the button is usable throughout.
- [ ] **Step 2: `celebrate-action`**, T0 = the landing (`success`): `FigureBurst` (one vocabulary per dimension — rings, a fan, lines, a fall and bounce, a spiral, tidy rows); the `Plaque` dealt into the footprint; 12 chips in three groups to the week counter, the streak piece and the days-kept counter, each ending in a roll and `tick(1)`, `tick(2)`, `tick(3)`; the pills dealt like small cards; `Motion.camera.lean` toward the track and back. Continue live from frame 0; a tap anywhere but a pill or Continue skips. The rest state is Task 18's `action-end`, unchanged.
- [ ] **Step 3: Verify the three write cases** from the card's Write selector — resolves, slow, fails — plus airplane mode on a device, on both platforms. Review Focus 2. Commit — `feat(table): the stamp and the cascade`.

### Task 25: The week

**Files:**
- Modify: `src/components/table/{popup-page,week-badge}.tsx`, `src/components/celebrations/{celebration-host,week-end}.tsx`

- [ ] **Step 1:** `go("board", { kind: "drop" })`, then the `celebrate-week` card's clip: the page rises out of the week's row, hinges open on `spring.hinge`, the lead tile pops (`success`), seven figures stand up `Motion.stagger.stand` apart on `spring.stand`, one light sweep, the five tiles filed `Motion.stagger.tile` apart on `tick(0..4)`, the badge drops. Arrival guard 150 ms. Text never rotates. Continue pans back up.
- [ ] **Step 2:** Use the spike's verdict for the hinge on Android (the flat fallback is the first pass's tile-drop into the same rest state).
- [ ] **Step 3: Verify days 5, 10 and 15**, a recovered week on its own, and Reduce Motion. Commit — `feat(table): the week drops to the board`.

### Task 26: The program

**Files:**
- Create: `src/components/table/confetti.tsx`
- Modify: `src/components/table/{book,emblem}.tsx`, `src/components/celebrations/{celebration-host,program-end}.tsx`, `src/components/scenes/home/profile-region.tsx`

- [ ] **Step 1:** The `celebrate-program` card's clip: pull out, `setNight(true)`, push in on the board; the book rises and the 20 tiles fly in row by row (`tick(0..3)`); the cover opens and four pages turn; the emblem stands up (`heavy`, `heavy` 140 ms apart — two cues, so skip and unmount cancel the second); the six faces; confetti falls once in one Skia canvas and unmounts; the board is laid back out. Arrival guard 400 ms; the CTA appears at 2.9 s and a touch on its place before then is a skip.
- [ ] **Step 2: "See how you've changed"** → `setNight(false)` and pan to Profile; `profile-arrival` in its finale form; the spider draws 400 ms after the ground starts to clear. With no "now" scores (open question 4) it is the plain draw.
- [ ] **Step 3: Confetti count** and the page turn per the spike's verdict.
- [ ] **Step 4: Verify day 20 end to end** (day, week four, program — three Continues), a recovered program on its own, Reduce Motion. Review Focus 1 and 3. Commit — `feat(table): the program finale`.

**→ Checkpoint D.** The owner tunes values in `Motion` on devices against `effects.html`; changes land as one commit.

---

# Phase 5 — Release

### Task 27: Android, accessibility, the device floor

- [ ] **Step 1: Android.** Hardware back: closes the sheet, steps the wizard back, does nothing during a celebration, exits from Today. Status and navigation bar colours follow the ground, night included. Google sign-in works (web client id and SHA-1). A pressed button mid-pan and a back press mid-pan both land cleanly (Review Focus 5).
- [ ] **Step 2: Screen readers**, VoiceOver and TalkBack, the whole loop: only the active region is reachable; focus lands on the heading after each move; celebrations are modal and announce; Continue is always the way out; auto-advance is off; the hidden card face is skipped; numbers are read at their final value.
- [ ] **Step 3: Targets and text.** Every pressable ≥ 44pt (the gallery's 32px sample; the icon button; the streak piece). At the largest system text size no label clips and the button label stays ≥ 19px.
- [ ] **Step 4: The floor.** On the oldest device of each platform, record the worst frame for the welcome field, the cascade, the week and the finale. Apply the spike's culls where a moment drops frames.
- [ ] **Step 5: Commit** — `fix: Android back, screen-reader order, touch targets, device-floor culls`.

### Task 28: Documentation, verification, builds

**Files:**
- Modify (repo root): `docs/design-system.md`, `docs/flows.md`, `docs/commands.md`, `docs/status.md`, `docs/release-smoke-checklist.md`, `CLAUDE.md`, `docs/design/ledge/index.html` (one line)

- [ ] **Step 1: `docs/design-system.md`** rewritten from the spec's §1–§9. `docs/flows.md` for the stage, the two-step results, the celebration plan and the day's write. `docs/commands.md` for Android capture and builds and the new checks.
- [ ] **Step 2: `CLAUDE.md`.** Correct what is stale (it says SDK 56 / RN 0.85 and branch `main`; the repo is SDK 57 / RN 0.86 on `master`; it lists `EXPO_PUBLIC_*` without `GOOGLE_WEB_CLIENT_ID`). Styling bullet: raw palette and weight classes are banned and checked; pressables go through `Ledge`; motion values come from `Motion`; screens are regions on the stage.
- [ ] **Step 3: `docs/status.md`** — a dated entry, with the open follow-ups: Studio deploy; the UX-writing pass on new copy; open questions 3 and 4. `index.html` — a line saying the app is now the source of truth.
- [ ] **Step 4: Smoke checklist** — add the failed write, a killed celebration, day 20, Reduce Motion, a screen reader, Android back; remove anything naming the ruler, the Programs tab or the native tab bar.
- [ ] **Step 5: Full verification.**

```bash
npm run check:all            # check:content needs the owner's Studio deploy and backfill first
./scripts/capture-ui.sh --platform ios && ./scripts/capture-ui.sh --platform android
```

Then look at every frame once more as a set, and at the two Primitives pairs side by side.
- [ ] **Step 6: Builds** (with the owner's go-ahead: billed, and they upload the project and its env). `eas env:push` for each environment, then `eas build --profile preview --platform all`. Run `docs/release-smoke-checklist.md` on a physical iPhone and a physical Android phone, light and dark.
- [ ] **Step 7: Commit** — `docs: Ledge v2 design system, flows and commands`. Do not merge; hand the branch back for review.
