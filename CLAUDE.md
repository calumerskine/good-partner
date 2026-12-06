# Project Overview

**good-partner** — a relationship self-improvement app. Users take an onboarding quiz, get
scored across 6 dimensions (presence, expression, initiative, resilience, curiosity,
reliability), are matched to a **Program** of twenty actions in four stages of five, and do
one **Action** a day.
Completions drive a Postgres-backed event queue that triggers celebration screens.

- **App:** React Native (Expo SDK ~57, RN 0.86, React 19) — `good-partner/`
- **Database/Auth:** Supabase (Postgres + RLS + triggers) — `supabase/`
- **CMS:** Sanity Studio v5 — `studio-gp/`

**Workspace layout** — a **single git repo rooted at `gp/`** (branch `main`). Consolidated on
2026-07-27 from two separate repos (`good-partner`, `studio-gp`) plus previously unversioned
root content (`supabase/`, `docs/`, this file). Each package's full history was rewritten
under its subdirectory, so `git log`/`git blame` work across the whole timeline rather than
stopping at the merge. There is no workspace tooling: each package keeps its own
`package.json` and is installed and run independently.

```
gp/                 # ← the git repo (branch: main)
├── good-partner/   # Expo client        (own package.json, own .gitignore)
├── studio-gp/      # Sanity Studio      (own package.json, own .gitignore)
├── design-gp/      # Next.js site sharing the Ledge design system from docs/design/ledge
├── supabase/       # Local Supabase config + migrations + seed
└── docs/           # Workspace-level plans & specs
```

> Consolidation rewrote every commit SHA, so any SHA noted before 2026-07-27 is stale.
> Pre-merge archives of both original `.git` directories live in `.backup-pre-monorepo/`
> (gitignored) — safe to delete once you're happy with the result.

**Data-layer split:**
- **Sanity** = content (programs, actions, onboarding flow, app config, pages, every UI line), read-only from the app. The app, Studio and scripts use the **`revision`** dataset; nothing writes `production`.
- **Supabase** = user state (`profiles`, `user_programs`, `user_action_completions`, `user_days`, `user_swaps`, `user_event_queue`) with RLS on every table + triggers that keep the twenty actions in order and enqueue the stage and program events. The `results-analysis` edge function calls the model; its key is a function secret, never in the app.
- **SQLite** (`expo-sqlite`) = local persistence of in-progress onboarding answers (resume support).

---

# Read on demand

Everything below the essentials lives in `docs/`. Each file starts with frontmatter saying
when it applies — read the one you need, not all of them.

| File | Read it when |
| --- | --- |
| `docs/flows.md` | Changing behaviour in any of the ten user flows (onboarding to the next program), or deciding where a check belongs |
| `docs/design-system.md` | Writing or restyling any UI |
| `docs/commands.md` | Running/adding a check, or touching the local Supabase or Sanity setup |
| `docs/status.md` | Asking "is X done?", picking up the next task, or updating progress |
| `docs/product-gaps.md` | Planning what to build next, or changing programs, matching or the quiz |
| `docs/release-smoke-checklist.md` | The manual device pass before a build |
| `docs/lab-feedback/README.md` | Collecting, assembling or spec'ing the notes Valentin pins to a lab page; resolving one; adding feedback to another lab |

# Commands

> One repo, **no workspace tooling** — `cd` into the package first.

- App (`good-partner/`): `npx expo start` · `npm run lint` · `npm run typecheck`
- Checks (`good-partner/`): `npm run check` (offline) · `npm run check:content` (network; fails by design until the `revision` dataset is written) · `npm run check:db` (local Supabase) · `npm run check:all` (all of them)
- UI capture (`good-partner/`): `npm run capture:ui` (options in `docs/commands.md`)
- Supabase (repo root): `supabase start` **from the main checkout, never a worktree** (the gateway mounts the email templates from where it started and dies with that worktree) · **never `supabase db reset` from a worktree** (the stack is shared)
- Studio import (`studio-gp/`): `npx sanity exec scripts/import-revision.ts --with-user-token` is a dry run; `APPLY=1` writes
- Studio (`studio-gp/`): `bun dev`

Lint and typecheck are at **zero errors and zero warnings** — keep them there. There is **no test
framework** and adding one is a deliberate non-goal; see `docs/commands.md` for the four check tiers.

# Code Style Guidelines

- **TypeScript strict mode** (already enabled in `good-partner/tsconfig.json`). Keep it green.
- **Path aliases:** `@/*` → `good-partner/src/*`, `@/assets/*` → `good-partner/assets/*`. Use them; no deep relative imports.
- **File naming:** kebab-case (`use-user-progress.ts`, `account-creation-step.tsx`).
- **Styling:** NativeWind (Tailwind classes via `className`). Use the existing semantic theme tokens with dark variants — e.g. `bg-canvas dark:bg-canvas-dark`, `text-content-muted dark:text-content-muted-dark`. Reach for raw `StyleSheet`/inline styles only where NativeWind can't (Skia, Reanimated worklets).
- **Data fetching:** through **`@tanstack/react-query` v5** hooks in `good-partner/src/hooks/` — do not call clients directly from screens. *(The v3 → v5 migration is **done**: v5 in `package.json`, no `react-query` imports remain. `good-partner/docs/decisions/0001-react-query-v3-vs-tanstack.md` is now history, not a plan.)*
- **React rules are enforced by lint** (React Compiler is on). Two patterns to respect: call every hook **before** any early return — several onboarding steps previously crashed because of this — and never resolve a component into a render-scoped variable; render through `StepScreen`/`EventScreen` instead.
- **Every UI line comes from `useCopy()`** (`@/hooks/use-copy`), by its CMS path; no string literal a user reads in a component. A new line is a Studio field with an `initialValue`, then `export-app-copy.ts` (`docs/commands.md`); never edit `constants/copy/generated.ts` by hand.
- **Three native traps, each with a check:** a `Ledge` that aligns itself (`self-*`) passes `fit`, or its face fills the height on offer; `textAlign` on a `TextInput` goes in `style`, never `className` (NativeWind's preview throws on render); a worklet's default parameter is a literal, never a module constant (the worklet does not capture it).
- **Sanity access:** import the client from `@/utils/sanity/client.ts`. GROQ queries live in `@/utils/sanity/queries/*`, fetch wrappers in `@/utils/sanity/api/*`, and types in `@/utils/sanity/types/*`. Never ship a Sanity *write* (`sk…`) token in the client — read-only/public token only.
- **Supabase access:** import from `@/utils/supabase/client.ts`. The `Database` type in `@/utils/supabase/types/database.ts` is **hand-written on purpose** — generation widens check-constrained columns to `string` and `dimension_scores` to `Json`, losing unions the app depends on. When the schema changes, generate to a temp file and **diff**, then hand-apply.
- **Relationship-state vocabulary is `thriving` / `drifting` / `strained`** everywhere — Supabase check constraint, Sanity `action.relationshipStateTag` (plus `all`), and `program.eligibilityCriteria`. Do not reintroduce `healthy/tension/crisis`.
- **No committed secrets.** Keys come from `EXPO_PUBLIC_*` env vars, not source — see `good-partner/.env.example` for the canonical list; copy it to `.env.local` (gitignored) for local dev and push it to EAS with `eas env:push <env> --path .env.local`. Note that `EXPO_PUBLIC_*` is **inlined into the JS bundle**, so only publishable keys may ever be named that way — a real secret needs a server, not an EAS secret. The app expects `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_SANITY_PROJECT_ID`, `EXPO_PUBLIC_SANITY_DATASET`, `EXPO_PUBLIC_SANITY_API_VERSION`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (must be the reverse of `iosUrlScheme` in `app.json`), and optionally `EXPO_PUBLIC_SANITY_TOKEN` (read-only; omit for a public dataset). Paywall adds `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` and optionally `EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID` (defaults to `premium`); with no key the SDK stays unconfigured and the paywall degrades to a skippable screen.

