---
name: commands
description: Full command reference — app, the four check tiers (check / check:content / check:db / check:all), Supabase local stack, Sanity Studio. Read when running or adding a check, or touching the local Supabase/Sanity setup.
---

# Commands

> One repo, but **no workspace tooling** — `cd` into the package first. App commands from
> `good-partner/`, Studio commands from `studio-gp/`, Supabase commands from the repo root.

**App (`good-partner/`)**
- Dev server: `npx expo start`  (or `bun start`)
- iOS / Android native run: `npx expo run:ios` / `npx expo run:android` (simulator; device signing is EAS's job)
- iOS dev build on EAS (handles signing, push + Sign in with Apple): `bun run build:ios` — first time, register the phone with `eas device:create`. Then `bun start` and open the dev client.
- Lint: `npm run lint`  (or `npx expo lint`)
- Typecheck: `npm run typecheck`  (or `npx tsc --noEmit`)

Both are currently at **zero errors and zero warnings** — keep them there.

**Checks** — there is **no test framework** and adding one is a deliberate non-goal. Instead,
four tiers, all from `good-partner/`. Design: `docs/superpowers/specs/2026-07-30-smoke-test-suite-design.md`.
Manual pass: `docs/release-smoke-checklist.md`.

| Command | Covers | Needs |
| --- | --- | --- |
| `npm run typecheck` / `npm run lint` | types, React rules | — |
| `npm run check` | all `src/**/*.check.mjs` | — |
| `npm run check:content` | live Sanity content invariants | network + `.env.local` |
| `npm run check:db` | trigger loop + RLS | local stack running |
| `npm run check:all` | all of the above, in order | both of the above |

- **`npm run check`** runs every `*.check.mjs` through Node's built-in `--test` runner: `fill`,
  `compute-day`, `streak`, `reminder-dates` (+ `done-today`), `post-auth-route`,
  `calculate-scores`, `weakest`, `match-program`, `flatten-steps`, `ruler-ticks`,
  `reveal-schedule`, `visual-style`, `tokens`, `redact`. Node 24 strips types on import, so a
  check imports the real `.ts` module — no build step, no duplicated implementation. **The one
  constraint:** a module under check may only import `@/…` paths as `import type`, because Node
  cannot resolve the alias and type imports are erased before resolution. New checks are picked
  up by the glob; no registration.
- **`npm run check:content`** (`scripts/content.check.mjs`) asserts against the **live published
  dataset** what Phase 2 verified by hand: the four singletons are published, every program's
  weeks hold exactly 5 resolvable actions, day-1 actions have title + description, no legacy
  `healthy`/`tension`/`crisis` tags, and the onboardingFlow ↔ `calculate-scores` bridge (every
  scored question has a real dimension, exactly one blindspot and one open-text question, every
  `mapsToDimension` is a config dimension, `relationship_state`/`living_situation` option values
  match the Supabase enums exactly). It reuses the app's real GROQ strings, so a query edit is
  exercised rather than shadowed by a copy; it builds its own client because
  `utils/sanity/client.ts` reads `__DEV__`. Reports every failure in one run, then exits 1.
  **Deliberately excluded from `npm run check`** so an offline run stays green — run it before any
  build and after any content edit.
- **`npm run check:db`** wraps `supabase/loop_smoke_test.sql` in a transaction and rolls back — it
  leaves no rows behind.

**Supabase (from the repo root — local stack)**
- Start / stop local: `supabase start` / `supabase stop`
- Apply migrations to a clean local DB: `supabase db reset`
- Generate DB types for comparison (do **not** pipe straight over `database.ts` — see Code Style):
  `npx supabase gen types typescript --local > /tmp/database.generated.ts`

**Sanity Studio (`studio-gp/`)**
- Dev: `bun dev`  (or `npx sanity dev`)
- Deploy schema: `npx sanity schema deploy`
- Deploy studio: `npx sanity deploy`

---

