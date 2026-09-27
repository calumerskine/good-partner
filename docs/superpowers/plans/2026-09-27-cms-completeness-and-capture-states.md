# CMS Completeness, Global Appearance & UI-Capture States — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every user-visible string on a reachable screen comes from a populated Sanity field, app-wide look settings live on the global `config` document, each progress screen shows its day number once, and the `__DEV__` UI-capture tab renders every meaningful state of every screen from fixtures.

**Architecture:** No new architecture. Sanity keeps its current shape (singleton documents read with `*[_type == "x"][0]`). `src/constants/copy.ts` stays as the field-by-field offline fallback, and every key in it gets a matching CMS field that the backfill script fills. The capture tab gets its own throwaway `QueryClient` per scenario. It is seeded with real CMS content plus fixture user state, is disabled by default so nothing refetches, and blocks all mutations. The real screens then render every state with no changes to the screens themselves.

**Tech Stack:** Expo SDK 56 / RN 0.85 / React 19, `@tanstack/react-query` v5, NativeWind, Sanity Studio v6 (`sanity exec` for content scripts), Node 24 `--test` for `*.check.mjs`, Maestro for screenshots.

**Spec:** This plan's own "Audit" section (below) and the user request of 2026-09-27. No separate spec doc exists.

## Global Constraints

- Lint and typecheck stay at **zero errors, zero warnings** (`npm run lint`, `npm run typecheck` in `good-partner/`).
- **No test framework.** Logic checks are `*.check.mjs` files run by `npm run check`. A module under check may import `@/…` **only as `import type`**.
- Hooks are called **before** any early return (React Compiler lint enforces this).
- Styling uses NativeWind semantic tokens with dark variants (`text-content-muted dark:text-content-muted-dark`).
- Relationship-state vocabulary is `thriving` / `drifting` / `strained`.
- Never ship a Sanity write token in the app. Content writes go through `npx sanity exec … --with-user-token` from `studio-gp/`.
- **Writing to the production dataset (Task 7 step "Run") and deploying the Studio need explicit confirmation from the user in the session.** Everything before those steps is local.
- Branch in place. **No worktrees** in this repo, because each one needs a second `node_modules` and native build.
- File names are kebab-case, and imports use the `@/` alias.

## Review Focus

1. **Half-filled CMS document** (a field is `null` in GROQ). Every new field must fall back per field to `Copy`, never per object. GROQ projections return `null` for unset fields, so a spread like `{...Copy.x, ...cms}` is a bug. Use `??` per field. Pinned by: Task 3's `useChrome` shape, and Task 7's content check.
2. **`progressStyle` set to `dots` or `minimalBar` on a celebration or first-run Today.** The reveal animation exists only in the ruler variant. Without a settle callback, the haptic never fires and Today's `revealed` latch never closes. Pinned by: Task 1, step 4 (`settleNow` effect) and its manual verification in the capture tab.
3. **An editor types `{day}` back into a heading next to the numeral.** This brings back the duplicate-number bug through content, not code. Pinned by: Task 7's content check assertions on `actionCompleteState.heading`, `doneTodayHeading` and `weekCompleteState.body`.
4. **A capture scenario writes to the real database.** For example, tapping "Mark as done", "Purchase" or a reflection pill inside the gallery. Pinned by: Task 9's `MutationCache.onMutate` throw. Its manual step taps "Mark as done" inside a capture and confirms no row lands in `user_action_completions`.
5. **Singleton ID migration with an unpublished draft present.** Moving `profilePage` to a fixed `_id` must not silently drop an editor's draft. Pinned by: Task 7's `pinSingletonIds`, which refuses and logs when a draft exists.

---

## Audit (2026-09-27)

### A. What the dataset actually holds (published, `vc59pevj/production`)

| Document | State |
| --- | --- |
| `config` | Dimensions (6 × 3 score bands). `chrome` has only `profileTabLabel: "Me"`. **No `badgeStyles`.** |
| `todayPage` | 9 of 32 fields set. `progressStyle: "dots"`. All celebration states, error, empty and done-today copy are **unset**, so they render from `Copy`. |
| `profilePage` | 7 of 20 fields set. Stats, reminders, empty and error states are unset. |
| `paywallPage` | **Document does not exist.** The paywall renders entirely from `Copy`. |
| `onboardingFlow` | 11 inline steps, with only core titles and CTAs set. |
| `brandTheme` | **Orphan.** It has no schema, the app never reads it, and it holds raw hex values, which contradicts the "named tokens, never hex" rule in `visual-style.ts`. Delete it. |

The Studio has **no structure config**, so singletons appear as type lists. Nothing stops a second `todayPage` from being created, and the app silently reads whichever is `[0]`.

### B. Screens in the UI dev tab and where their copy comes from

| Screen (capture id) | CMS source | Hardcoded strings still in code |
| --- | --- | --- |
| Welcome | `welcomeStep` | "Already have an account? Sign in" |
| Quiz (preamble / types) | `quizStep` | Validation: "Please select an option." ×4 variants. Number placeholder: "Enter a number". Screen-shell defaults: "Continue", "Get Started", "Back" |
| Results | `resultsStep` | "Loading your results…", "Your scores", "Where to start", the lowest-scores sentence, "Your program", "Best match", "Alternative", "Choose this program", "Preview", both match-reason sentences, the program length "N weeks · N daily actions" |
| Program overview | `programOverviewStep` | "Your first action" |
| Account creation | `accountCreationStep` (title/subtitle only) | "or", "Sign in/up with email", "Email", "Password (6+ characters)", "Sign in", "Create account", both toggle links, "Sign in with Google", "Check your email" + body, connection-error text, "Something went wrong", "Try again" |
| Paywall step | `paywallStep` | — (complete) |
| Bridge | `bridgeStep` | "Why this one" (`Copy.bridge.insightLabel`, no field), "Something went wrong / Please try again.", program length |
| Today | `todayPage` | "Loading…" (fields exist but are **unpopulated**) |
| Profile | `profilePage` | "Loading…" (fields exist but are **unpopulated**) |
| Celebrations ×3 | `todayPage.*State` | — (fields exist but are **unpopulated**) |
| **Paywall page** | `paywallPage` | **No document.** "Loading plans…", "Purchase failed…", "No previous purchase found." have no field. **Not in the capture tab at all.** |
| Programs index/detail | **None** | ~10 strings. **Out of scope:** unreachable (delisted), and `docs/status.md` already flags the reinstate-or-delete decision. |
| Wizard / root shell | — | "Loading…", "Something went wrong", "Failed to load app config" |

**These stay local on purpose:** "Failed to load app config" (it renders because config failed), the Android notification channel name (set at import time, before any fetch), the dev-only "Unknown step/event" diagnostics, and the matched Supabase error text `"User already registered"` (a match key, not UI).

**Dead CMS fields (queried, never rendered):** `todayPage.subtitle`, `todayPage.dayCounterLabel`, `todayPage.durationLabel`. Delete them.

### C. Ruler duplication — root cause

`RulerProgress` always draws its own numeral row, `Celebration` draws a second `numeral`, and the default copy restates the number a third time:

| Screen | What renders today |
| --- | --- |
| Program complete | Ruler "20" **and** count-up "20" (the bug report) |
| Week complete | Ruler "05", Celebration "1", heading "Week 1 complete", body "5 days running…" |
| Action complete | Ruler "03", heading "Day 3 done" |
| Today (done) | Ruler "08 of 20", heading "Day 8, kept" |

A second bug sits behind it. `RulerProgress` defaults `variant` to `"dots"` and only Today passes the CMS value, so **every celebration and the bridge draw dots**. The reveal animation and its settle haptic exist only in the ruler variant. `todayPage.progressStyle` is currently `"dots"` too.

**The rule from here on:** one figure per screen. It is the ruler's numeral, and the copy never restates it.

### D. UI dev tab gaps

- Today, Profile and the celebrations render **the signed-in developer's live data**, so you see exactly one state: whatever your account is in today.
- The real paywall, the celebration error, and "more celebrations follow" (the Continue CTA) have no entry.
- There is no light/dark toggle, no way to step between screens, and the Maestro flow hardcodes every id, so each new entry means a YAML edit.

---

## File map

| File | Change |
| --- | --- |
| `studio-gp/schemaTypes/appConfig/config.ts` | groups; `progressStyle`; new `chrome` fields |
| `studio-gp/schemaTypes/pages/today/todayPage.ts` | drop 4 fields; "don't repeat the number" descriptions |
| `studio-gp/schemaTypes/pages/paywall/paywallPage.ts` | 3 store-message fields |
| `studio-gp/schemaTypes/onboarding/{welcome,results,programOverview,accountCreation,bridge}Step.ts`, `onboardingFlow.ts` | new copy fields |
| `studio-gp/structure.ts` (new), `studio-gp/sanity.config.ts` | singleton structure |
| `studio-gp/scripts/backfill-content.ts` | pin IDs, move `progressStyle`, seed every field from `Copy`, create `paywallPage`, delete `brandTheme` |
| `good-partner/src/utils/sanity/{queries,types}/*` | mirror the schema |
| `good-partner/src/constants/copy.ts` | new fallbacks, dedupe defaults, drop dead keys |
| `good-partner/src/hooks/use-app-config.ts` | `useChrome()` |
| `good-partner/src/components/ui/ruler-progress.tsx` | reads global style; `numeral` override; settle on non-ruler |
| `good-partner/src/components/events/*.tsx`, `app/today.tsx` | drop duplicate numerals / variant plumbing |
| `good-partner/src/utils/program/program-length.ts` | returns counts; callers fill a CMS template |
| onboarding step components, `screen-shell.tsx`, `wizard.tsx`, `number-input.tsx`, `google-button.tsx`, `button.tsx`, `paywall-screen.tsx`, `event-queue-consumer.tsx`, `profile.tsx` | read CMS with `Copy` fallback |
| `good-partner/src/components/dev/capture-fixtures.ts` (new) + `.check.mjs` | pure fixture builders |
| `good-partner/src/components/dev/capture-client.ts` (new) | sandboxed QueryClient |
| `good-partner/src/components/dev/capture-scenarios.tsx` (new) | the scenario catalog |
| `good-partner/src/components/dev/ui-capture.tsx` | grouped gallery, theme toggle, prev/next |
| `good-partner/maestro/capture-ui.yaml` | id-agnostic loop |
| `good-partner/scripts/content.check.mjs` | singletons exist, fields populated, no restated numbers |
| `docs/status.md`, `docs/commands.md` | record it |

---

### Task 1: Move progress style to global config; every ruler honours it

**Files:**
- Modify: `studio-gp/schemaTypes/appConfig/config.ts`
- Modify: `studio-gp/schemaTypes/pages/today/todayPage.ts` (delete `subtitle`, `dayCounterLabel`, `progressStyle`, `durationLabel` fields)
- Modify: `good-partner/src/utils/sanity/queries/app-config.ts`, `…/types/app-config.ts`, `…/queries/pages.ts`, `…/types/pages.ts`
- Modify: `good-partner/src/constants/copy.ts` (delete `today.dayCounterLabel`, `today.durationLabel`)
- Modify: `good-partner/src/components/ui/ruler-progress.tsx`, `good-partner/src/app/today.tsx`

**Interfaces:**
- Produces: `AppConfig.progressStyle?: string`. `RulerProgress` loses its `variant` prop and gains `numeral?: number`.

- [ ] **Step 1: Studio schema — groups + `progressStyle` on config**

In `config.ts`, add `groups` to the `defineType` and a `group` to every existing field (`title`/`dimensions` → `content`, `badgeStyles` → `appearance`, `chrome` → `copy`). Then add this field after `badgeStyles`:

```ts
    groups: [
      {name: 'content', title: 'Dimensions', default: true},
      {name: 'appearance', title: 'Appearance'},
      {name: 'copy', title: 'Global Copy'},
    ],
```

```ts
      defineField({
        name: 'progressStyle',
        title: 'Progress Display',
        description:
          'How every progress ruler in the app is drawn — Today, the first-run bridge and ' +
          'every celebration. The ruler marks one tick per day, taller on week ends, and is ' +
          'the only style that animates on a celebration. Dots and the bar drop the week ' +
          'structure — reach for them only if the ruler crowds on a long program.',
        type: 'string',
        options: {
          list: [
            {title: 'Ruler — a tick per day (default)', value: 'ruler'},
            {title: 'Dots', value: 'dots'},
            {title: 'Minimal bar', value: 'minimalBar'},
          ],
          layout: 'radio',
        },
        initialValue: 'ruler',
        group: 'appearance',
      }),
```

In `todayPage.ts`, delete the `subtitle`, `dayCounterLabel`, `progressStyle` and `durationLabel` `defineField` blocks. The `header` group keeps `title`, `streakLabel` and `stepCaption`.

- [ ] **Step 2: Validate the schema**

Run: `cd studio-gp && npx sanity schema validate`
Expected: no errors.

- [ ] **Step 3: App query + types**

`queries/app-config.ts`: add `progressStyle,` after `badgeStyles[] {…},`.
`types/app-config.ts`, in `AppConfig`:

```ts
  /** `ruler` | `dots` | `minimalBar` — validated by `resolveProgressStyle`. */
  progressStyle?: string
```

`queries/pages.ts` (`todayPageQuery`) and `types/pages.ts` (`TodayPage`): delete `subtitle`, `dayCounterLabel`, `progressStyle` and `durationLabel`. `copy.ts`: delete `today.dayCounterLabel` and `today.durationLabel`.

- [ ] **Step 4: `RulerProgress` owns the style**

In `ruler-progress.tsx`:

```tsx
import { useAppConfig } from "@/hooks/use-app-config";
import { resolveProgressStyle } from "@/utils/theme/visual-style";
```

(Replace the `import type { ProgressStyle }` line.) In `RulerProgressProps`, delete `variant?: ProgressStyle;` and add:

```ts
  /** Replaces the figure — the program-complete count-up. Padded like the default. */
  numeral?: number;
```

In the component signature, replace `variant = "dots",` with `numeral,`. Then add this at the top of the body:

```tsx
  // Global, not per-page: one look for every ruler in the app. Config is
  // loaded before the shell renders, so this never waits on a fetch.
  const { data: config } = useAppConfig();
  const variant = resolveProgressStyle(config?.progressStyle);
```

After `const lastRevealedDay = …`:

```tsx
  // Only the ruler animates a reveal. Dots and the bar still owe the caller its
  // settle callback — Today closes its first-run latch on it, and every
  // celebration fires its haptic from it.
  const settleNow = reveal !== undefined && variant !== "ruler";
  useEffect(() => {
    if (settleNow) onRevealSettled?.();
  }, [settleNow, onRevealSettled]);
```

Replace the numeral computation:

```tsx
  // Pad against the widest step so the figure never reflows: "08", not "8".
  const figure = String(Math.max(numeral ?? currentStep, 0)).padStart(
    String(Math.max(totalSteps, 1)).length,
    "0",
  );
```

Then render `{figure}` in place of `{numeral}`.

- [ ] **Step 5: Today drops its plumbing**

In `app/today.tsx`, delete `resolveProgressStyle` from the `visual-style` import, delete `const progressStyle = resolveProgressStyle(c?.progressStyle);`, and delete `variant={progressStyle}`. Change the "Both resolvers are total" comment to "The resolver is total".

- [ ] **Step 6: Verify**

Run: `cd good-partner && npm run typecheck && npm run lint && npm run check`
Expected: all green. `visual-style.check.mjs` still covers `resolveProgressStyle`.

- [ ] **Step 7: Commit**

```bash
git add studio-gp/schemaTypes good-partner/src
git commit -m "feat: progress style is a global config setting, honoured by every ruler"
```

---

### Task 2: One figure per screen

**Files:**
- Modify: `good-partner/src/components/events/celebration.tsx`, `program-complete-event.tsx`, `week-complete-event.tsx`, `action-complete-event.tsx`
- Modify: `good-partner/src/constants/copy.ts`
- Modify: `studio-gp/schemaTypes/pages/today/todayPage.ts` (descriptions only)

**Interfaces:**
- Consumes: `RulerProgress.numeral?: number` (Task 1)
- Produces: `Celebration` no longer accepts `numeral`.

- [ ] **Step 1: `Celebration` loses `numeral`**

Delete the `numeral?: string;` prop, its destructure, and the whole `{numeral ? (<FadeIn …>…</FadeIn>) : null}` block. Replace the prop comment on `visual` and the component doc's first paragraph:

```tsx
  /** The ruler. Its numeral is the screen's one figure — the copy below must
   *  never restate it. */
  visual?: React.ReactNode;
```

```tsx
 * The mark of the moment is the ruler's numeral in the accent — the same
 * figure Today counts to. It appears once: a second numeral, or a heading that
 * repeats it, is the "20 / 20" bug this shell used to invite.
```

- [ ] **Step 2: Events pass the figure to the ruler**

`program-complete-event.tsx`: on `<RulerProgress …>`, add `numeral={count}`. Delete `numeral={progress ? String(count) : undefined}` from `<Celebration>`. Change the leading JSX comment to `{/* The figure is the count of days kept, drawn by the ruler as it fills. */}`.

`week-complete-event.tsx`: delete `numeral={String(weekNumber)}`.

`action-complete-event.tsx`: delete the `// numeral={String(payload.day_number)}` line.

- [ ] **Step 3: Default copy stops restating the figure**

In `copy.ts`:

```ts
    doneTodayHeading: "Kept for today",
```

```ts
    actionComplete: {
      heading: "Another day kept",
      body: "That's one more day of showing up for them.",
    },
    weekComplete: {
      heading: "Week {week} complete",
      body: "{program}, one week deeper. Consistency is the whole trick.",
    },
```

- [ ] **Step 4: Tell editors in the Studio**

In `todayPage.ts`, update these `description`s:

```ts
      // doneTodayHeading
      description: 'The ruler above already shows the day — do not repeat {day} here. Variable: {day}',
      // actionCompleteState
      description: 'The ruler numeral shows the day. The heading must not repeat it. Variable: {day}',
      // weekCompleteState
      description: 'The ruler numeral shows days kept — do not repeat {days}. Variables: {week}, {program}, {days}',
```

- [ ] **Step 5: Verify**

Run: `cd good-partner && npm run typecheck && npm run lint`
Expected: green. The visual check happens in Task 9's capture states `celebration.program`, `celebration.week`, `celebration.action` and `today.done`: each shows exactly one number.

- [ ] **Step 6: Commit**

```bash
git add good-partner/src studio-gp/schemaTypes
git commit -m "fix: celebrations and done-today show their day number once"
```

---

### Task 3: Global copy (`config.chrome`) and `useChrome`

**Files:**
- Modify: `studio-gp/schemaTypes/appConfig/config.ts` (`chrome` fields)
- Modify: `good-partner/src/utils/sanity/queries/app-config.ts`, `…/types/app-config.ts`, `src/constants/copy.ts`, `src/hooks/use-app-config.ts`
- Modify: `src/utils/program/program-length.ts`, `src/app/today.tsx`, `src/app/profile.tsx`, `src/components/events/event-queue-consumer.tsx`, `src/components/onboarding/wizard.tsx`, `src/components/onboarding/screen-shell.tsx`, `src/components/onboarding/steps/bridge-step.tsx`, `src/components/onboarding/steps/results-step.tsx` (program length only), `src/components/ui/button.tsx`

**Interfaces:**
- Produces: `useChrome(): { todayTab, profileTab, retry, loading, genericError: Required<Pick<ScreenState,"heading"|"body"|"cta">>, programLength, continueCta, finishCta, backCta }`. It also produces `programCounts(program): { weeks: number; actions: number }` (this replaces `programLength`).

- [ ] **Step 1: Schema** — append to `chrome.fields`:

```ts
          defineField({name: 'loadingLabel', title: 'Loading', type: 'string', initialValue: 'Loading…'}),
          defineField({
            name: 'genericErrorState',
            title: 'Generic Error',
            description: 'Any failure with no copy of its own — sign-in, starting the program.',
            type: 'screenState',
          }),
          defineField({
            name: 'programLengthLabel',
            title: 'Program Length',
            description: 'Variables: {weeks}, {actions}. On the results and first-run screens.',
            type: 'string',
            initialValue: '{weeks} weeks · {actions} daily actions',
          }),
          defineField({name: 'continueCta', title: 'Onboarding "Continue"', type: 'string', initialValue: 'Continue'}),
          defineField({
            name: 'finishCta',
            title: 'Onboarding Last-Step CTA',
            description: 'Used when a step sets no CTA of its own.',
            type: 'string',
            initialValue: 'Get started',
          }),
          defineField({name: 'backCta', title: 'Onboarding "Back"', type: 'string', initialValue: 'Back'}),
```

Also change the `chrome` description to: `'Loaded before any screen renders, so every field here is free of an extra fetch and of a loading flash. Tab icons are bundled assets and are not editable here.'`

- [ ] **Step 2: Query + type + fallbacks**

`appConfigQuery`: `chrome { todayTabLabel, profileTabLabel, retryCta, loadingLabel, genericErrorState { heading, body, cta }, programLengthLabel, continueCta, finishCta, backCta }`

`AppChrome` (import `ScreenState` type from `@/utils/sanity/types/pages`):

```ts
  loadingLabel?: string
  genericErrorState?: ScreenState
  programLengthLabel?: string
  continueCta?: string
  finishCta?: string
  backCta?: string
```

`Copy.chrome` becomes:

```ts
  chrome: {
    todayTabLabel: "Today",
    profileTabLabel: "Profile",
    retryCta: "Try again",
    loading: "Loading…",
    genericErrorState: {
      heading: "Something went wrong",
      body: "Please try again.",
      cta: "Try again",
    },
    programLengthLabel: "{weeks} weeks · {actions} daily actions",
    continueCta: "Continue",
    finishCta: "Get started",
    backCta: "Back",
  },
```

Rewrite the file's doc comment to match. `Copy.chrome.loading` is now CMS-driven on every screen **after** boot. The only local-only strings are the root "Failed to load app config" and the pre-config boot.

- [ ] **Step 3: `useChrome`** — append to `hooks/use-app-config.ts`:

```ts
import { Copy } from '@/constants/copy'

/**
 * Global copy with a per-field fallback. GROQ returns `null` for an unset
 * field, so a spread over `Copy.chrome` would blank it — every field is `??`.
 */
export function useChrome() {
  const chrome = useAppConfig().data?.chrome
  const err = chrome?.genericErrorState
  return {
    todayTab: chrome?.todayTabLabel ?? Copy.chrome.todayTabLabel,
    profileTab: chrome?.profileTabLabel ?? Copy.chrome.profileTabLabel,
    retry: chrome?.retryCta ?? Copy.chrome.retryCta,
    loading: chrome?.loadingLabel ?? Copy.chrome.loading,
    genericError: {
      heading: err?.heading ?? Copy.chrome.genericErrorState.heading,
      body: err?.body ?? Copy.chrome.genericErrorState.body,
      cta: err?.cta ?? Copy.chrome.genericErrorState.cta,
    },
    programLength: chrome?.programLengthLabel ?? Copy.chrome.programLengthLabel,
    continueCta: chrome?.continueCta ?? Copy.chrome.continueCta,
    finishCta: chrome?.finishCta ?? Copy.chrome.finishCta,
    backCta: chrome?.backCta ?? Copy.chrome.backCta,
  }
}
```

In `app-tabs.tsx`, replace the two `chrome?.… ?? Copy.chrome.…` expressions with `chrome.todayTab` / `chrome.profileTab` from `const chrome = useChrome()`, and drop the now-unused `useAppConfig` and `Copy` imports.

- [ ] **Step 4: `programLength` → `programCounts`**

Replace the body of `program-length.ts` (keep the file name and the `import type`):

```ts
/**
 * Weeks and daily actions in a program — the variables for the CMS
 * `chrome.programLengthLabel` template. Shared by the results step and the
 * first-run bridge so the two screens cannot count the same program differently.
 *
 * ponytail: the template has no plural form, so a one-week program reads
 * "1 weeks". Every published program is four weeks; add a singular field if
 * that ever changes.
 */
export function programCounts(program: Program) {
  return {
    weeks: program.weeks.length,
    actions: program.weeks.reduce((n, w) => n + (w.actions?.length ?? 0), 0),
  };
}
```

Callers (`results-step.tsx:305`, `bridge-step.tsx:134`) become `fill(chrome.programLength, programCounts(program))`, with `const chrome = useChrome();` declared with the other hooks at the top of each component.

- [ ] **Step 5: Replace the hardcoded chrome strings**

| File | Replace | With |
| --- | --- | --- |
| `app/today.tsx` loading branch | `Copy.chrome.loading` | `chrome.loading` |
| `app/profile.tsx` loading branch | `Copy.chrome.loading` | `chrome.loading` |
| `event-queue-consumer.tsx` loading | `Copy.chrome.loading` | `chrome.loading` |
| `wizard.tsx:184` | `Loading…` | `{chrome.loading}` |
| `wizard.tsx:193` fallback | `'Failed to load onboarding flow'` | `chrome.genericError.heading` |
| `wizard.tsx:242-243` | `'Something went wrong'`, `'Please try again.'` | `chrome.genericError.heading`, `chrome.genericError.body` |
| `bridge-step.tsx:67-68` | same pair | same |
| `screen-shell.tsx:38-39` | `"Get Started"`, `"Continue"`, `"Back"` | `chrome.finishCta`, `chrome.continueCta`, `chrome.backCta` |
| `button.tsx:176` | `accessibilityLabel="Loading"` | `accessibilityLabel={chrome.loading}` |

Declare `const chrome = useChrome();` **before every early return** in each file (the React Compiler lint rule).

- [ ] **Step 6: Verify** — `npm run typecheck && npm run lint && npm run check` → green. `cd studio-gp && npx sanity schema validate` → no errors.

- [ ] **Step 7: Commit** — `git commit -am "feat: global copy on config.chrome, read through useChrome"`

---

### Task 4: Onboarding step copy

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/{welcomeStep,resultsStep,programOverviewStep,accountCreationStep,bridgeStep,onboardingFlow}.ts`
- Modify: `good-partner/src/utils/sanity/queries/onboarding.ts`, `…/types/onboarding.ts`, `src/constants/copy.ts`
- Modify: `welcome-step.tsx`, `results-step.tsx`, `program-overview-step.tsx`, `account-creation-step.tsx`, `bridge-step.tsx`, `quiz-step.tsx`, `inputs/number-input.tsx`, `ui/google-button.tsx`

**Interfaces:**
- Consumes: `useChrome()` (Task 3)
- Produces: `GoogleButton` gains `label: string`. `NumberInput` gains `placeholder?: string`. `validateAnswer(question, value, messages)`.

- [ ] **Step 1: Schema fields**, all `type: 'string'` unless stated, each with `initialValue` equal to the fallback below:

- `welcomeStep`: `signInPrompt` ("Already have an account? Sign in").
- `programOverviewStep`: `firstActionLabel` ("Your first action").
- `bridgeStep`: `insightLabel` ("Why this one").
- `resultsStep`: `loadingLabel`, `scoresLabel`, `whereToStartLabel`, `whereToStartBody` (`type: 'text'`, description `'Variables: {first}, {firstScore}, {second}, {secondScore}, {program} — {program} is set in bold.'`), `programsLabel`, `bestMatchLabel`, `alternativeLabel`, `chooseCta`, `previewCta`, `matchReasonWeakest` (description `'Variables: {primary}, {supporting}'`), `matchReasonDefault` (same description).
- `accountCreationStep`: `dividerLabel`, `emailSignUpCta`, `emailSignInCta`, `emailPlaceholder`, `passwordPlaceholder` (description `'Variable: {min}'`), `createAccountCta`, `signInCta`, `toSignInLink`, `toSignUpLink`, `googleCta`, `connectionError`, `confirmEmailState` (`type: 'screenState'`, heading and body used).
- `onboardingFlow` (document level): `quizMessages`, `type: 'object'`, collapsible, with fields `selectOneError`, `selectManyError`, `numberError`, `textError` and `numberPlaceholder`. Description: `'Shown on every quiz step. A question\'s own placeholder wins over numberPlaceholder.'`

- [ ] **Step 2: Fallbacks** — add to `Copy`:

```ts
  welcome: { signInPrompt: "Already have an account? Sign in" },
  quiz: {
    selectOneError: "Please select an option.",
    selectManyError: "Please select at least one option.",
    numberError: "Please enter a number.",
    textError: "Please enter a response.",
    numberPlaceholder: "Enter a number",
  },
  results: {
    loadingLabel: "Loading your results…",
    scoresLabel: "Your scores",
    whereToStartLabel: "Where to start",
    whereToStartBody:
      "{first} ({firstScore}) and {second} ({secondScore}) are your lowest scores. {program} is the program built around them.",
    programsLabel: "Your program",
    bestMatchLabel: "Best match",
    alternativeLabel: "Alternative",
    chooseCta: "Choose this program",
    previewCta: "Preview",
    matchReasonWeakest: "Works {primary}, your lowest score, with {supporting}.",
    matchReasonDefault: "Built around {primary} and {supporting}.",
  },
  overview: { firstActionLabel: "Your first action" },
  account: {
    dividerLabel: "or",
    emailSignUpCta: "Sign up with email",
    emailSignInCta: "Sign in with email",
    emailPlaceholder: "Email",
    passwordPlaceholder: "Password ({min}+ characters)",
    createAccountCta: "Create account",
    signInCta: "Sign in",
    toSignInLink: "Already have an account? Sign in",
    toSignUpLink: "Don't have an account? Sign up",
    googleCta: "Sign in with Google",
    connectionError: "Connection problem. Check your network and try again.",
    confirmEmailState: {
      heading: "Check your email",
      body: "Confirm your account from the email we sent, then sign in.",
    },
  },
```

Remove the "no Sanity field" note on `bridge.insightLabel`.

- [ ] **Step 3: Query + types** — add every field name from Step 1 to the `steps[] { … }` projection under a comment naming its step (use `confirmEmailState { heading, body }`). Add `quizMessages { selectOneError, selectManyError, numberError, textError, numberPlaceholder }` at flow level. Add the matching optional properties to each step type and a `quizMessages?: {…}` property to `OnboardingFlow`.

- [ ] **Step 4: Wire the components** (`s` = the step; `?? Copy.<ns>.<key>` on every read):

- `welcome-step.tsx:40`: `{s.signInPrompt ?? Copy.welcome.signInPrompt}`.
- `program-overview-step.tsx:131`: `{s.firstActionLabel ?? Copy.overview.firstActionLabel}`.
- `bridge-step.tsx:151`: `{step.insightLabel ?? Copy.bridge.insightLabel}`.
- `quiz-step.tsx`: `const { data: flow } = useOnboardingFlow();` at the top, then `const messages = { ...` build each of the four keys with `flow?.quizMessages?.x ?? Copy.quiz.x` `}`. Change `validateAnswer(question, value, messages)` so it returns `messages.selectOneError` and the rest in place of the literals. Pass `placeholder={question.placeholder ?? flow?.quizMessages?.numberPlaceholder ?? Copy.quiz.numberPlaceholder}` to `NumberInput`.
- `number-input.tsx`: add `placeholder?: string` to `Props` and use `placeholder={placeholder}`.
- `google-button.tsx`: add `label: string` to the props and render `{label}`. `account-creation-step.tsx` passes `label={step.googleCta ?? Copy.account.googleCta}`.
- `account-creation-step.tsx`: `errorMessage(e, connectionError)` takes the message as its second argument. `Divider` takes `label`. Replace every literal from the audit table with `step.<field> ?? Copy.account.<field>`. The password placeholder becomes `fill(step.passwordPlaceholder ?? Copy.account.passwordPlaceholder, { min: MIN_PASSWORD })`. `Alert.alert` uses `chrome.genericError.heading`. The retry button uses `chrome.retry`. Keep the `"User already registered"` match literal: it is a Supabase error key, not UI.
- `results-step.tsx`: every literal → `step.<field> ?? Copy.results.<field>`. `matchReason(program, dimensions, weakest, templates)` returns `fill(hitsWeakest ? templates.weakest : templates.default, { primary, supporting })`. The where-to-start sentence keeps the bold program name:

```tsx
const [lead, ...rest] = fill(
  step.whereToStartBody ?? Copy.results.whereToStartBody,
  { first: weakest[0].name, firstScore: weakest[0].score, second: weakest[1].name, secondScore: weakest[1].score },
).split("{program}"); // `fill` leaves the unknown {program} in place for us to split on
```

```tsx
<ThemedText type="body">
  {lead}
  {rest.length ? (
    <>
      <ThemedText type="label">{recommended.name}</ThemedText>
      {rest.join(recommended.name)}
    </>
  ) : null}
</ThemedText>
```

Compute `lead`/`rest` inside the `weakest.length === 2 && recommended` branch, not above the hooks.

- [ ] **Step 5: Verify** — none of the onboarding strings listed in Audit §B remain:

```bash
cd good-partner && grep -rnE '"(Your scores|Best match|Sign in with Google|Please select an option\.|Enter a number|Why this one|Your first action)"' src/components src/app
```

Expected: the grep prints nothing. Then `npm run typecheck && npm run lint` → green, and `npx sanity schema validate` → clean.

- [ ] **Step 6: Commit** — `git commit -am "feat: onboarding step copy comes from the CMS"`

---

### Task 5: Paywall store messages

**Files:** `studio-gp/schemaTypes/pages/paywall/paywallPage.ts`, `good-partner/src/utils/sanity/queries/pages.ts`, `…/types/paywall.ts` (`PaywallPage`), `src/components/paywall/paywall-screen.tsx`, `src/constants/copy.ts` (doc comment)

- [ ] **Step 1:** Add three `string` fields to the `plans` group: `loadingPlansLabel` ("Loading plans…"), `purchaseErrorMessage` ("Purchase failed. Please try again."), `restoreErrorMessage` ("No previous purchase found."). Add them to `paywallPageQuery` and to the `PaywallPage` type.
- [ ] **Step 2:** In `paywall-screen.tsx`, change lines 105, 118, 122 and 249 to `c?.purchaseErrorMessage ?? Copy.paywall.purchaseError`, `c?.restoreErrorMessage ?? Copy.paywall.restoreError`, and `c?.loadingPlansLabel ?? Copy.paywall.loadingPlans`. The callbacks close over `c`, so add `c` to their dependency arrays if the lint rule asks. Delete the "not CMS-driven" sentence about these three from `copy.ts`.
- [ ] **Step 3:** `npm run typecheck && npm run lint` → green. Then commit: `git commit -am "feat: paywall store messages come from the CMS"`

---

### Task 6: Studio singletons

**Files:** Create `studio-gp/structure.ts`. Modify `studio-gp/sanity.config.ts`.

- [ ] **Step 1: `structure.ts`**

```ts
import type {StructureResolver} from 'sanity/structure'

/** One document each, pinned to `_id === type`. The app reads `*[_type == x][0]`,
 *  so a second copy would be silently ignored — the Studio must not allow one. */
export const SINGLETONS = [
  {type: 'config', title: 'App Config'},
  {type: 'onboardingFlow', title: 'Onboarding Flow'},
  {type: 'todayPage', title: 'Today Page'},
  {type: 'profilePage', title: 'Profile Page'},
  {type: 'paywallPage', title: 'Paywall Page'},
]
export const singletonTypes = new Set(SINGLETONS.map((s) => s.type))

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    .items([
      ...SINGLETONS.map(({type, title}) =>
        S.listItem().title(title).id(type).child(S.document().schemaType(type).documentId(type)),
      ),
      S.divider(),
      ...S.documentTypeListItems().filter((item) => !singletonTypes.has(item.getId() ?? '')),
    ])
```

- [ ] **Step 2: `sanity.config.ts`**

```ts
import {singletonTypes, structure} from './structure'
// …
  plugins: [structureTool({structure}), visionTool()],
  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({schemaType}) => !singletonTypes.has(schemaType)),
  },
  document: {
    actions: (input, {schemaType}) =>
      singletonTypes.has(schemaType)
        ? input.filter(({action}) => action && ['publish', 'discardChanges', 'restore'].includes(action))
        : input,
  },
```

- [ ] **Step 3:** Run `cd studio-gp && npx tsc --noEmit && bun dev`, then open the Studio locally. Expected: the five singletons are listed first. **They show empty until Task 7 pins their IDs**, so do not deploy yet.
- [ ] **Step 4:** Commit: `git commit -am "feat(studio): pin page and config documents as singletons"`

---

### Task 7: Backfill every field, then assert it

**Files:** Modify `studio-gp/scripts/backfill-content.ts` and `good-partner/scripts/content.check.mjs`.

**Interfaces:** Consumes every field name from Tasks 1–5, and `Copy` (imported across packages; `copy.ts` has no imports, so `sanity exec`'s bundler resolves it).

- [ ] **Step 1: Write the failing content check first.** In `content.check.mjs`, import `paywallPageQuery` and fetch it alongside the others. Then add, before the report block:

```js
const REQUIRED = {
  config: [config?.chrome, ['todayTabLabel', 'profileTabLabel', 'retryCta', 'loadingLabel', 'genericErrorState', 'programLengthLabel', 'continueCta', 'finishCta', 'backCta']],
  todayPage: [todayPage, ['title', 'streakLabel', 'stepCaption', 'actionTitle', 'completeCta', 'rationaleLabel', 'doneTodayHeading', 'doneTodayBody', 'historyLabel', 'historyRowLabel', 'focusLabel', 'firstRunCta', 'firstRunCaption', 'reflectionPrompt', 'celebrationContinueCta', 'celebrationFinalCta', 'programCompleteState', 'actionCompleteState', 'weekCompleteState', 'programCompleteEventState', 'celebrationErrorState', 'errorState', 'noProgramState', 'noActionState']],
  profilePage: [profilePage, ['title', 'proLabel', 'livingSituationLabels', 'statActionsLabel', 'statStreakLabel', 'statFocusLabel', 'statEmptyValue', 'chartTitle', 'strengthLabel', 'focusLabel', 'manageSubscriptionLabel', 'noScoresState', 'errorState', 'reminderTitle', 'reminderSubtitle', 'reminderPresets', 'reminderNotificationTitle', 'reminderNotificationBody', 'reminderDeniedState']],
  paywallPage: [paywallPage, ['title', 'subtitle', 'ctaLabel', 'footnote', 'restoreLabel', 'dismissLabel', 'termsLabel', 'privacyLabel', 'noOfferingState', 'loadingPlansLabel', 'purchaseErrorMessage', 'restoreErrorMessage']],
}
for (const [name, [doc, fields]] of Object.entries(REQUIRED)) {
  check(doc != null, `${name}: no published document — the screen renders from local fallbacks`)
  for (const f of fields) check(doc?.[f] != null, `${name}.${f} is empty — renders from local fallback`)
}
check(['ruler', 'dots', 'minimalBar'].includes(config?.progressStyle), `config.progressStyle is "${config?.progressStyle}" — expected ruler | dots | minimalBar`)

// One figure per screen: the ruler numeral already shows these.
check(!/\{day\}/.test(todayPage?.actionCompleteState?.heading ?? ''), 'todayPage.actionCompleteState.heading repeats {day} — the ruler numeral already shows it')
check(!/\{day\}/.test(todayPage?.doneTodayHeading ?? ''), 'todayPage.doneTodayHeading repeats {day} — the ruler numeral already shows it')
check(!/\{days\}/.test(todayPage?.weekCompleteState?.body ?? ''), 'todayPage.weekCompleteState.body repeats {days} — the ruler numeral already shows it')

const STEP_FIELDS = {
  welcomeStep: ['signInPrompt'],
  resultsStep: ['loadingLabel', 'scoresLabel', 'whereToStartLabel', 'whereToStartBody', 'programsLabel', 'bestMatchLabel', 'alternativeLabel', 'chooseCta', 'previewCta', 'matchReasonWeakest', 'matchReasonDefault'],
  programOverviewStep: ['firstActionLabel'],
  accountCreationStep: ['dividerLabel', 'emailSignUpCta', 'emailSignInCta', 'emailPlaceholder', 'passwordPlaceholder', 'createAccountCta', 'signInCta', 'toSignInLink', 'toSignUpLink', 'googleCta', 'connectionError', 'confirmEmailState'],
  bridgeStep: ['insightLabel'],
}
for (const step of onboardingFlow?.steps ?? []) {
  for (const f of STEP_FIELDS[step._type] ?? []) check(step[f] != null, `onboardingFlow ${step._type}.${f} is empty`)
}
check(onboardingFlow?.quizMessages != null, 'onboardingFlow.quizMessages is empty')
```

Delete the two older `check(!!todayPage …)` / `check(!!profilePage …)` lines, which are now covered.

- [ ] **Step 2: Run it and watch it fail.** Run: `cd good-partner && npm run check:content`. Expected: FAIL. `paywallPage: no published document`, dozens of `… is empty`, and `config.progressStyle is "undefined"`.

- [ ] **Step 3: Extend the backfill script.** Add this at the top of `backfill-content.ts`:

```ts
import {Copy} from '../../good-partner/src/constants/copy'

const SINGLETON_TYPES = ['config', 'onboardingFlow', 'todayPage', 'profilePage', 'paywallPage']
const state = (s: {heading?: string; body?: string; cta?: string}) => ({_type: 'screenState', ...s})
const keyed = <T extends object>(rows: readonly T[], key: (r: T) => string) =>
  rows.map((r) => ({_key: key(r), ...r}))

/** Move each singleton to `_id === type` so the Studio structure can find it.
 *  Refuses rather than guesses: a draft or a duplicate is an editor's call. */
async function pinSingletonIds() {
  for (const type of SINGLETON_TYPES) {
    const docs: {_id: string}[] = await client.fetch(`*[_type == $type]{_id}`, {type})
    if (docs.some((d) => d._id === type)) {
      console.log(`${type}: already pinned`)
      continue
    }
    if (docs.some((d) => d._id.startsWith('drafts.'))) {
      console.log(`${type}: has an unpublished draft — publish or discard it in the Studio, then re-run`)
      continue
    }
    if (docs.length > 1) {
      console.log(`${type}: ${docs.length} documents — delete the extras by hand, then re-run`)
      continue
    }
    if (docs.length === 0) {
      await client.createIfNotExists({_id: type, _type: type})
      console.log(`${type}: created empty`)
      continue
    }
    const doc = (await client.getDocument(docs[0]._id))!
    const content = Object.fromEntries(Object.entries(doc).filter(([k]) => !k.startsWith('_')))
    await client.transaction().createIfNotExists({...content, _id: type, _type: type}).delete(doc._id).commit()
    console.log(`${type}: moved ${doc._id} → ${type}`)
  }
}

/** Carries the editor's existing choice across rather than resetting it. */
async function moveProgressStyle() {
  const today: {progressStyle?: string} | null = await client.fetch(`*[_id == "todayPage"][0]{progressStyle}`)
  await client.patch('config').setIfMissing({progressStyle: today?.progressStyle ?? 'ruler'}).commit()
  await client.patch('todayPage').unset(['progressStyle', 'subtitle', 'dayCounterLabel', 'durationLabel']).commit()
  console.log(`config: progressStyle = ${today?.progressStyle ?? 'ruler'}; todayPage: dead fields removed`)
}

async function backfillSteps(stepType: string, fields: Record<string, unknown>) {
  const flow: {steps?: {_key: string; _type: string}[]} | null = await client.fetch(
    `*[_id == "onboardingFlow"][0]{steps[]{_key, _type}}`,
  )
  const set: Record<string, unknown> = {}
  for (const s of flow?.steps?.filter((x) => x._type === stepType) ?? [])
    for (const [k, v] of Object.entries(fields)) set[`steps[_key=="${s._key}"].${k}`] = v
  if (Object.keys(set).length === 0) return console.log(`onboardingFlow: no ${stepType}, skipped`)
  await client.patch('onboardingFlow').setIfMissing(set).commit()
  console.log(`onboardingFlow: filled ${stepType}`)
}

async function deleteOrphans() {
  const ids: string[] = await client.fetch(`*[_type == "brandTheme"]._id`)
  if (ids.length === 0) return
  let tx = client.transaction()
  for (const id of ids) tx = tx.delete(id)
  await tx.commit()
  console.log(`brandTheme: deleted ${ids.length} orphan document(s) — no schema, never read`)
}
```

Replace `main()`:

```ts
async function main() {
  await pinSingletonIds()
  await moveProgressStyle()
  await backfillActionMinutes()

  const t = Copy.today
  const cel = Copy.celebration
  await backfillPage('todayPage', {
    title: t.title, streakLabel: t.streakLabel, stepCaption: t.stepCaption,
    actionTitle: t.actionTitle, completeCta: t.completeCta, rationaleLabel: t.rationaleLabel,
    doneTodayHeading: t.doneTodayHeading, doneTodayBody: t.doneTodayBody,
    historyLabel: t.historyLabel, historyRowLabel: t.historyRowLabel,
    focusLabel: t.focusLabel, firstRunCta: t.firstRunCta, firstRunCaption: t.firstRunCaption,
    programCompleteState: state(t.programCompleteState), errorState: state(t.errorState),
    noProgramState: state(t.noProgramState), noActionState: state(t.noActionState),
    reflectionPrompt: cel.reflectionPrompt,
    reflectionOptions: keyed(cel.reflectionOptions, (o) => o.value).map((o) => ({_type: 'object', ...o})),
    actionCompleteState: state(cel.actionComplete), weekCompleteState: state(cel.weekComplete),
    programCompleteEventState: state(cel.programComplete),
    celebrationContinueCta: cel.continueCta, celebrationFinalCta: cel.finalCta,
    celebrationErrorState: state(cel.errorState),
  })

  const p = Copy.profile
  await backfillPage('profilePage', {
    title: 'Profile', proLabel: p.proLabel, livingSituationLabels: p.livingSituationLabels,
    statActionsLabel: p.statActionsLabel, statStreakLabel: p.statStreakLabel,
    statFocusLabel: p.statFocusLabel, statEmptyValue: p.statEmptyValue, chartTitle: p.chartTitle,
    strengthLabel: p.strengthLabel, focusLabel: p.focusLabel, manageSubscriptionLabel: p.manageSubscriptionLabel,
    noScoresState: state(p.noScoresState), errorState: state(p.errorState),
    reminderTitle: p.reminderTitle, reminderSubtitle: p.reminderSubtitle,
    reminderPresets: keyed(p.reminderPresets, (r) => r.time.replace(':', '')),
    reminderNotificationTitle: p.reminderNotificationTitle, reminderNotificationBody: p.reminderNotificationBody,
    reminderDeniedState: state(p.reminderDeniedState),
  })

  const w = Copy.paywall
  await backfillPage('paywallPage', {
    title: w.title, subtitle: w.subtitle, ctaLabel: w.ctaLabel, footnote: w.footnote,
    restoreLabel: w.restoreLabel, dismissLabel: w.dismissLabel, termsLabel: w.termsLabel,
    privacyLabel: w.privacyLabel, noOfferingState: state(w.noOfferingState),
    loadingPlansLabel: w.loadingPlans, purchaseErrorMessage: w.purchaseError, restoreErrorMessage: w.restoreError,
  })

  const ch = Copy.chrome
  await client.patch('config').setIfMissing({chrome: {}}).commit()
  await client.patch('config').setIfMissing({
    'chrome.todayTabLabel': ch.todayTabLabel, 'chrome.profileTabLabel': ch.profileTabLabel,
    'chrome.retryCta': ch.retryCta, 'chrome.loadingLabel': ch.loading,
    'chrome.genericErrorState': state(ch.genericErrorState),
    'chrome.programLengthLabel': ch.programLengthLabel, 'chrome.continueCta': ch.continueCta,
    'chrome.finishCta': ch.finishCta, 'chrome.backCta': ch.backCta,
  }).commit()
  console.log('config: filled missing chrome copy')

  await backfillSteps('welcomeStep', Copy.welcome)
  await backfillSteps('resultsStep', Copy.results)
  await backfillSteps('programOverviewStep', Copy.overview)
  await backfillSteps('accountCreationStep', {...Copy.account, confirmEmailState: state(Copy.account.confirmEmailState)})
  await backfillSteps('bridgeStep', {insightLabel: Copy.bridge.insightLabel})
  await client.patch('onboardingFlow').setIfMissing({quizMessages: Copy.quiz}).commit()

  await backfillPaywallStep()
  await deleteOrphans()
}
```

Change `backfillPage` so it targets the pinned `_id` and creates the document when it is missing. The paywall page does not exist yet:

```ts
async function backfillPage(type: string, fields: Record<string, unknown>) {
  await client.createIfNotExists({_id: type, _type: type})
  await client.patch(type).setIfMissing(fields).commit()
  console.log(`${type}: filled missing copy`)
}
```

Update the file's doc comment to list the new steps.

- [ ] **Step 4: Typecheck the script.** Run: `cd studio-gp && npx tsc --noEmit`. Expected: clean.

- [ ] **Step 5: Run it (confirm with the user first — this writes to production).**

Run: `cd studio-gp && npx sanity exec scripts/backfill-content.ts --with-user-token`
Expected: one line per step. A `has an unpublished draft` line means stopping, telling the user, and re-running after they resolve it. The script is idempotent, so a second run prints `already pinned` and changes nothing.

- [ ] **Step 6: The content check passes.** Run: `cd good-partner && npm run check:content`. Expected: PASS, 0 failed.

- [ ] **Step 7: Deploy the Studio (confirm with the user first).** Run: `cd studio-gp && npx sanity deploy`. The singletons now open their pinned documents.

- [ ] **Step 8: Commit** — `git commit -am "feat: backfill every CMS field and assert it in check:content"`

---

### Task 8: Capture fixtures (pure) + check

**Files:** Create `good-partner/src/components/dev/capture-fixtures.ts` and `good-partner/src/components/dev/capture-fixtures.check.mjs`.

**Interfaces:**
- Produces: `type TodayKind = "first-run" | "mid-program" | "done-today" | "program-complete"`, `todayFixture(kind: TodayKind, program: Program, now?: Date): { progress: UserProgress; completions: CompletedAction[] }`, `FIXTURE_SCORES`, `fakeOffering(): { availablePackages: unknown[] }`.

- [ ] **Step 1: Write the failing check**

```js
// capture-fixtures.check.mjs
import assert from 'node:assert/strict'
import { todayFixture } from './capture-fixtures.ts'
import { isTodaysActionDone } from '../../utils/program/done-today.ts'
import { computeStreak } from '../../utils/program/streak.ts'

const now = new Date(2026, 8, 27, 12)
const program = {
  _id: 'p', programId: 1, name: 'Fixture', primaryDimension: 'presence', supportingDimension: 'curiosity',
  weeks: Array.from({ length: 4 }, (_, w) => ({
    weekNumber: w + 1, theme: `Week ${w + 1}`, primaryFocus: 'presence',
    actions: Array.from({ length: 5 }, (_, d) => `a-${w * 5 + d + 1}`),
  })),
}
const streakOf = (f) => computeStreak(f.completions.map((c) => c.completedAt), now)

const first = todayFixture('first-run', program, now)
assert.equal(first.progress.completedActions, 0, 'first run: nothing kept')
assert.equal(first.progress.currentDay, 1)
assert.equal(isTodaysActionDone(first.progress.lastCompletedAt, now), false)

const mid = todayFixture('mid-program', program, now)
assert.equal(mid.progress.completedActions, 7)
assert.equal(mid.progress.currentDay, 8)
assert.equal(isTodaysActionDone(mid.progress.lastCompletedAt, now), false, 'mid: today still open')
assert.equal(streakOf(mid), 7, 'mid: a live 7-day streak')
assert.ok(mid.completions.some((c) => c.reflection), 'mid: history shows reflection tags')

const done = todayFixture('done-today', program, now)
assert.equal(isTodaysActionDone(done.progress.lastCompletedAt, now), true, 'done: today is kept')
assert.equal(done.progress.currentDay, done.progress.completedActions + 1)

const complete = todayFixture('program-complete', program, now)
assert.equal(complete.progress.completedActions, complete.progress.totalActions)
assert.equal(complete.progress.totalActions, 20)

console.log('capture-fixtures: checks passed')
```

- [ ] **Step 2: Run it and watch it fail.** Run: `cd good-partner && node --test src/components/dev/capture-fixtures.check.mjs`. Expected: FAIL, "Cannot find module './capture-fixtures.ts'".

- [ ] **Step 3: Implement**

```ts
// capture-fixtures.ts — type-only `@/` imports: this runs under plain Node in `npm run check`.
import type { Program } from "@/utils/sanity/types/program";
import type { CompletedAction } from "@/utils/supabase/types/completions";
import type { UserProgress } from "@/utils/supabase/types/user-progress";

export type TodayKind = "first-run" | "mid-program" | "done-today" | "program-complete";

const KEPT: Record<TodayKind, (total: number) => number> = {
  "first-run": () => 0,
  "mid-program": () => 7,
  "done-today": () => 8,
  "program-complete": (total) => total,
};

const REFLECTIONS = ["easy", "insightful", "challenging", null] as const;

/**
 * User state that puts Today in exactly one of its branches. Completions are one
 * a day ending yesterday — or ending today for the two "kept today" kinds — so
 * the streak and the done-today check agree with the kind's name.
 */
export function todayFixture(kind: TodayKind, program: Program, now = new Date()) {
  const actionIds = program.weeks.flatMap((w) => w.actions ?? []).map((id) => id.replace(/^action-/, ""));
  const total = actionIds.length;
  const kept = KEPT[kind](total);
  const endsToday = kind === "done-today" || kind === "program-complete";
  const dayAt = (daysAgo: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, 9).toISOString();

  const completions: CompletedAction[] = Array.from({ length: kept }, (_, i) => ({
    id: `capture-${i + 1}`,
    userId: "capture",
    programId: program.programId,
    dayNumber: i + 1,
    actionId: actionIds[i] ?? "",
    completedAt: dayAt(kept - i - (endsToday ? 1 : 0)),
    reflection: REFLECTIONS[i % REFLECTIONS.length],
  }));

  const progress: UserProgress = {
    programId: program.programId,
    programName: program.name,
    currentDay: Math.min(kept + 1, total),
    totalActions: total,
    completedActions: kept,
    lastCompletedAt: completions.at(-1)?.completedAt ?? null,
  };
  return { progress, completions };
}

export const FIXTURE_SCORES = {
  presence: 42, expression: 68, initiative: 55, resilience: 71, curiosity: 38, reliability: 60,
};

/** Just the fields `mergePaywallPackages` and the paywall rows read. */
export function fakeOffering() {
  const pkg = (identifier: string, title: string, priceString: string) => ({
    identifier,
    product: { title, priceString },
  });
  return {
    availablePackages: [
      pkg("$rc_annual", "Yearly", "£39.99"),
      pkg("$rc_monthly", "Monthly", "£5.99"),
    ],
  };
}
```

Move `FIXTURE_SCORES` out of `ui-capture.tsx` and import it from here.

- [ ] **Step 4: Run it and watch it pass.** Run: `node --test src/components/dev/capture-fixtures.check.mjs`, then `npm run check`. Expected: PASS for both. The `completedAt` for "done-today" day 8 is `dayAt(0)`, 09:00 today. If `now` is before 09:00 local, that timestamp is in the future. `isTodaysActionDone` still returns true, because the date matches.

- [ ] **Step 5: Commit** — `git commit -am "feat(dev): pure fixtures for each Today state, with a check"`

---

### Task 9: Sandboxed capture client, scenario catalog, better gallery

**Files:**
- Create: `good-partner/src/components/dev/capture-client.ts`, `good-partner/src/components/dev/capture-scenarios.tsx`
- Modify: `good-partner/src/components/dev/ui-capture.tsx`, `good-partner/src/app/profile.tsx` (export the profile-row key)

**Interfaces:**
- Consumes: `todayFixture`, `FIXTURE_SCORES`, `fakeOffering` (Task 8).
- Produces: `createCaptureClient(content: CaptureContent, seed?: (qc: QueryClient) => void): QueryClient`, `pending(qc, key)`, `failed(qc, key)`, `Scenario = { id: string; group: string; label: string; render: () => ReactNode; seed?: (qc: QueryClient) => void }`, `buildScenarios(ctx): Scenario[]`, `profileRowQueryKey(userId?: string)`.

- [ ] **Step 1: Export the profile-row key** — in `app/profile.tsx`:

```ts
export const profileRowQueryKey = (userId: string | undefined) => ["profile-row", userId] as const;
```

Use it in the existing `useQuery`.

- [ ] **Step 2: `capture-client.ts`**

```ts
import { MutationCache, QueryClient, type QueryKey } from "@tanstack/react-query";

/** Real CMS content, fetched once by the gallery and copied into every sandbox. */
export type CaptureContent = [QueryKey, unknown][];

/**
 * A closed world for one capture scenario.
 *
 * - `enabled: false` by default: a hook with no `enabled` of its own (progress,
 *   event queue, pages) never fetches — it shows only what was seeded, and an
 *   `invalidateQueries` cannot pull the developer's real data back in. Hooks
 *   that set `enabled` themselves (action, completions, offering) either get
 *   seeded or fetch read-only Sanity content, which is what we want.
 * - Every mutation throws before its `mutationFn` runs, so "Mark as done",
 *   a reflection pill or "Purchase" in the gallery can never write.
 */
export function createCaptureClient(content: CaptureContent, seed?: (qc: QueryClient) => void) {
  const qc = new QueryClient({
    mutationCache: new MutationCache({
      onMutate: () => {
        throw new Error("UI capture: writes are disabled");
      },
    }),
    defaultOptions: {
      queries: { enabled: false, staleTime: Infinity, gcTime: Infinity, retry: false },
    },
  });
  for (const [key, data] of content) qc.setQueryData(key, data);
  seed?.(qc);
  return qc;
}

/** Holds `key` in its loading state forever. */
export function pending(qc: QueryClient, queryKey: QueryKey) {
  qc.removeQueries({ queryKey, exact: true });
  void qc.prefetchQuery({ queryKey, queryFn: () => new Promise(() => {}) });
}

/** Puts `key` in its error state. */
export function failed(qc: QueryClient, queryKey: QueryKey) {
  qc.removeQueries({ queryKey, exact: true });
  void qc.prefetchQuery({
    queryKey,
    queryFn: () => Promise.reject(new Error("UI capture: forced error")),
  });
}
```

- [ ] **Step 3: `capture-scenarios.tsx`** — the catalog. `ctx` carries what the gallery already has: the flow steps (for `pickUniqueSteps`, which moves here unchanged along with its select_many donor block), `programs`, `dimensions`, `allQuestions`, `fixtureAnswers`, `progressWidth` and `userId`.

```tsx
import type { QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import TodayScreen from "@/app/today";
import ProfileScreen, { profileRowQueryKey } from "@/app/profile";
import { EventScreen } from "@/components/events/event-registry";
import { EventQueueConsumer } from "@/components/events/event-queue-consumer";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { customerInfoQueryKey, offeringQueryKey } from "@/hooks/use-subscription";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { eventQueueQueryKey } from "@/utils/supabase/api/event-queue";
import { userProgressQueryKey } from "@/utils/supabase/api/user-progress";
import { profilePageQueryKey } from "@/utils/sanity/api/pages";
import { programsQueryKey } from "@/utils/sanity/api/programs";
import type { Program } from "@/utils/sanity/types/program";
import type { EventQueueItem } from "@/utils/supabase/types/event-queue";
import { failed, pending } from "./capture-client";
import { FIXTURE_SCORES, fakeOffering, todayFixture, type TodayKind } from "./capture-fixtures";

export type Scenario = {
  id: string;
  group: "Onboarding" | "Today" | "Celebrations" | "Profile" | "Paywall";
  label: string;
  render: () => ReactNode;
  seed?: (qc: QueryClient) => void;
};

const noop = () => {};

function seedToday(qc: QueryClient, program: Program, kind: TodayKind) {
  const { progress, completions } = todayFixture(kind, program);
  qc.setQueryData(userProgressQueryKey, progress);
  qc.setQueryData(completedActionsQueryKey(program.programId), completions);
  qc.setQueryData(eventQueueQueryKey, []);
}

function mockEvent(type: EventQueueItem["event_type"], program: Program): EventQueueItem {
  const base = { id: `capture-${type}`, user_id: "capture", created_at: new Date().toISOString(), processed_at: null };
  if (type === "action_complete")
    return { ...base, event_type: type, payload: { program_id: program.programId, day_number: 8, action_id: "capture" } };
  if (type === "week_complete")
    return { ...base, event_type: type, payload: { program_name: program.name, week_number: 1 } };
  return { ...base, event_type: type, payload: { program_name: program.name } };
}
```

`buildScenarios(ctx)` returns, in order:

| id | group | seed | render |
| --- | --- | --- | --- |
| *(each `pickUniqueSteps` item, prefixed `onboarding.`)* | Onboarding | — | the existing `StepScreen` block |
| `today.loading` | Today | `pending(qc, userProgressQueryKey)` | `<TodayScreen />` |
| `today.error` | Today | `failed(qc, userProgressQueryKey)` | ″ |
| `today.no-program` | Today | `qc.setQueryData(userProgressQueryKey, null)` | ″ |
| `today.first-run` | Today | `seedToday(qc, program, "first-run")` | ″ |
| `today.mid-program` | Today | `seedToday(…, "mid-program")` | ″ |
| `today.done` | Today | `seedToday(…, "done-today")` | ″ |
| `today.missing-action` | Today | `seedToday(…, "mid-program")` then `qc.setQueryData(programsQueryKey, [broken])`, where `broken` is `program` with week 2's actions replaced by `["capture-missing"]` × 5 | ″ |
| `today.program-complete` | Today | `seedToday(…, "program-complete")` | ″ |
| `celebration.action` | Celebrations | `seedToday(…, "done-today")` | `<EventScreen event={mockEvent("action_complete")} onDismiss={noop} isLast />` |
| `celebration.action-more` | Celebrations | ″ | ″ with `isLast={false}` (the "Continue" CTA) |
| `celebration.week` | Celebrations | `seedToday` with a progress override `completedActions: 5` | `week_complete` |
| `celebration.program` | Celebrations | `seedToday(…, "program-complete")` | `program_complete` |
| `celebration.error` | Celebrations | `failed(qc, eventQueueQueryKey)` | `<EventQueueConsumer onComplete={noop} />` |
| `profile.loading` | Profile | `pending(qc, profilePageQueryKey)` | `<ProfileScreen />` |
| `profile.error` | Profile | `failed(qc, profilePageQueryKey)` | ″ |
| `profile.no-scores` | Profile | `seedToday(…, "first-run")`; `qc.setQueryData(profileRowQueryKey(userId), { dimension_scores: null, living_situation: "cohabitants" })` | ″ |
| `profile.full` | Profile | `seedToday(…, "mid-program")`; profile row with `FIXTURE_SCORES`; `qc.setQueryData(customerInfoQueryKey, { entitlements: { active: { premium: {} } } })` | ″ |
| `paywall.prompt` | Paywall | `qc.setQueryData([...offeringQueryKey, "current"], fakeOffering())` | `<PaywallScreen dismissible source="week_one" onDismiss={noop} />` |
| `paywall.gate` | Paywall | ″ | `<PaywallScreen dismissible={false} source="gate" onDismiss={noop} />`. **Match `source`** to the union in `paywall-screen.tsx`. |
| `paywall.nothing-to-sell` | Paywall | `qc.setQueryData([...offeringQueryKey, "current"], { availablePackages: [] })` | ″ `dismissible` |

Check the profile-row shape against `ProfileRow` in `profile.tsx`, and the entitlement shape against `isPremium` in `utils/supabase/api/subscription.ts`. Seed what they read, cast through `unknown` (dev fixture). Also check the `offeringId` key suffix: `useOffering` keys on `page?.offeringId ?? 'current'`, so seed the key the live `paywallPage` resolves to. Programs (delisted) stays out.

- [ ] **Step 4: Rewrite `ui-capture.tsx` around the catalog**

Behaviour:

1. Loading gate. Wait for the six CMS keys (`appConfigQueryKey`, `programsQueryKey`, `onboardingFlowQueryKey`, `todayPageQueryKey`, `profilePageQueryKey`, `paywallPageQueryKey`) with `useQueries` on the **live** client. Then build `content: CaptureContent` from `queryClient.getQueryData(key)` for each one.
2. Index. A `SectionList` grouped by `scenario.group`. Each row keeps `testID={\`ui-capture-item-${id}\`}` and `accessibilityLabel={id}`. The header row has a **theme toggle** cycling `System → Light → Dark`, via `Appearance.setColorScheme(null | "light" | "dark")` (RN ≥ 0.72). NativeWind and `useColorScheme` both follow it. Reset it to `null` in the close handler.
3. Scenario view. Create the client once per open with `const [qc] = useState(() => createCaptureClient(content, scenario.seed))`, inside a child component keyed on `scenario.id` so every open is a fresh world. Render `<QueryClientProvider client={qc}><ProgressCtx.Provider value={progressWidth}>{scenario.render()}</ProgressCtx.Provider></QueryClientProvider>`.
4. Chrome over the scenario, pinned top at `insets.top + 4`, `zIndex: 100`: `‹` (prev), a chip with `testID="ui-capture-current"` whose text is `` `${String(index).padStart(2, "0")}-${id}` ``, `›` (next, `testID="ui-capture-next"`), and `✕` (back to the index). At the last scenario, `›` is replaced by a `View` with `testID="ui-capture-end"`.

Update the file header comment: every entry is a **state**, not a layout. The data is fixture user state over real CMS content. Writes are blocked.

- [ ] **Step 5: Verify**

Run: `npm run typecheck && npm run lint && npm run check` → green.
Then launch: `npx expo start`, open the simulator, tap **UI**, and walk the whole list with `›`. Expected:
- Each `today.*` entry shows the branch its name says.
- `celebration.program` shows **one** "20". `celebration.week` shows one figure. `today.done` shows no heading that repeats the ruler's number.
- On `today.first-run` the ticks draw and the haptic fires. Set `config.progressStyle` to `dots` in the Studio, reopen, and the entry still settles (the CTA shows, no stuck state).
- Tap "Mark as done" in `today.mid-program`. Expected: an error or no-op, and **no new row** in `user_action_completions` (check in Supabase Studio).
- Toggle Dark and re-walk it.

- [ ] **Step 6: Commit** — `git commit -am "feat(dev): UI capture renders every screen state from fixtures"`

---

### Task 10: Id-agnostic Maestro loop, docs

**Files:** Modify `good-partner/maestro/capture-ui.yaml`, `docs/status.md`, `docs/commands.md`. `good-partner/maestro/capture-one.yaml` is deleted if nothing else uses it (`grep -rn capture-one good-partner/maestro`).

- [ ] **Step 1: Replace the per-id list with a loop.** Keep the header and launch steps through `takeScreenshot: ${OUT}/00-index`, then:

```yaml
- tapOn:
    id: "ui-capture-item-.*"
    index: 0
- repeat:
    while:
      notVisible:
        id: "ui-capture-end"
    commands:
      - copyTextFrom:
          id: "ui-capture-current"
      - takeScreenshot: ${OUT}/${maestro.copiedText}
      - tapOn:
          id: "ui-capture-next"
- copyTextFrom:
    id: "ui-capture-current"
- takeScreenshot: ${OUT}/${maestro.copiedText}
```

No id is hardcoded: new scenarios are captured without touching this file. The chip's `NN-id` text keeps `capture-ui.sh`'s `[0-9][0-9]-*.png` glob working unchanged.

- [ ] **Step 2: Run it.** Run: `cd good-partner && npm run capture:ui`. Expected: `✓ N screenshots`, where N is the scenario count plus one for the index. Open `docs/design/screenshots/` and check that the names match the ids.

- [ ] **Step 3: Docs.** In `docs/status.md`, add a dated entry. It should cover: the CMS completeness pass (every field seeded, asserted by `check:content`), `progressStyle` moved to `config`, the one-figure-per-screen rule, singletons pinned, `brandTheme` deleted, and the capture tab's state catalog. Leave the Programs-surface decision open. In `docs/commands.md`, list `capture-fixtures` among the `npm run check` modules and note that `check:content` now asserts field population.

- [ ] **Step 4: Final verification.** Run: `cd good-partner && npm run check:all`. Expected: all tiers pass (`check:db` needs `supabase start`).

- [ ] **Step 5: Commit** — `git commit -am "chore(dev): capture loop is id-agnostic; docs"`

---

## Open question (not blocking)

**Programs index/detail** have about 10 hardcoded strings and no CMS page, but no user can reach them (`docs/status.md` §25/68). This plan leaves them alone. If they are being reinstated, they need a `programsPage` singleton. If not, delete `app/programs/*`, the lazy option, which removes about 330 lines.
