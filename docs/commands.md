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
- TestFlight build: `npm run testflight` — `production` profile build (build number auto-increments
  remotely) with `--auto-submit` to App Store Connect. The **first** run is interactive (Apple ID +
  2FA): EAS creates the App Store Connect app record if missing and stores an ASC API key, so later
  runs need no login. The build appears under TestFlight after Apple's processing (~10–30 min).
  Inviting by email: **internal** testers (≤100) must be App Store Connect users and get builds with
  no review; **external** testers (any email, ≤10,000) go in a TestFlight group and each new
  *version* passes Beta App Review once — that needs test information, a privacy policy URL and a
  demo sign-in for the reviewer. Run `npm run check:all` and push `production` env vars first.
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
  `reveal-schedule`, `tokens`, `redact`, `capture-fixtures`, `capture-client`, `filled`, `tile-state`. Node 24 strips types on import, so a
  check imports the real `.ts` module — no build step, no duplicated implementation. **The one
  constraint:** a module under check may only import `@/…` paths as `import type`, because Node
  cannot resolve the alias and type imports are erased before resolution. New checks are picked
  up by the glob; no registration.
- **`npm run check:content`** (`scripts/content.check.mjs`) asserts against the **live published
  dataset** what Phase 2 verified by hand: the five singletons are published **with every copy
  field populated** (an empty field means copy an editor can neither see nor change — seed it with
  `studio-gp/scripts/backfill-content.ts`), every program's
  weeks hold exactly 5 resolvable actions, day-1 actions have title + description, no legacy
  `healthy`/`tension`/`crisis` tags, and the onboardingFlow ↔ `calculate-scores` bridge (every
  scored question has a real dimension, exactly one blindspot and one open-text question, every
  `mapsToDimension` is a config dimension, `relationship_state`/`living_situation` option values
  match the Supabase enums exactly). It reuses the app's real GROQ strings, so a query edit is
  exercised rather than shadowed by a copy; it builds its own client because
  `utils/sanity/client.ts` reads `__DEV__`. Reports every failure in one run, then exits 1.
  **Deliberately excluded from `npm run check`** so an offline run stays green — run it before any
  build and after any content edit.
- **UI capture** (`npm run capture:ui`, needs a booted simulator, Metro and Maestro) opens the
  `__DEV__` "UI" gallery and screenshots every entry in `src/components/dev/capture-scenarios.tsx`
  into `docs/design/screenshots/` as `NN-<id>.png`. Each entry is a *state* (Today first-run /
  mid-streak / done / failed…), rendered from fixture user data over live CMS copy in a sandboxed
  QueryClient that blocks writes. Add a state by adding a scenario — the Maestro flow is
  id-agnostic, and runs twice — light, then dark (`dark-NN-<id>.png`). The gallery's header
  cycles System / Light / Dark. `./scripts/capture-ui.sh --platform android` runs the same flow
  against an `adb` device and writes to `docs/design/screenshots/android/`.
- **Studio migration check:** `cd studio-gp && node --test scripts/pin-decision.check.mjs` covers
  the singleton-ID decision in `scripts/backfill-content.ts`. Export a backup first
  (`npx sanity dataset export production ../.backup-sanity/<date>.tar.gz`) before running the backfill.
- **ESLint is pinned to `^9` on purpose.** `eslint-plugin-react` (via `eslint-config-expo`)
  supports ≤ 9; on ESLint 10 every file crashes in `react/display-name`
  (`getFilename is not a function`). Do not bump it until that plugin supports 10.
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
- **Two datasets.** `production` is what installed builds read and stays as it is until the v1
  revision is released. `revision` holds the revision's content model (stages, `programSequence`,
  the `v1:` copy groups) and is what this branch's Studio, CLI and app env point at. Open the old
  one with `SANITY_STUDIO_DATASET=production bun dev`. The plan has no dataset copy, so `revision`
  was made by export and import; to refresh it from production, do the same, then re-run the import.
- **The revision's content:** `npx sanity exec scripts/import-revision.ts --with-user-token` is a
  dry run; add `APPLY=1` to write. It reads `docs/product/content/` (library, sequences, swaps) and
  the schema's own initial values (copy), is idempotent, and refuses `production` without
  `ALLOW_PRODUCTION=1`. `node --test scripts/revision-sources.check.mjs` covers its parsers offline.
  `npm run check:content` (from `good-partner/`) then asserts the result; against a dataset
  without the revision's content it says so and skips those checks.

**The v1 revision lab (`docs/design/ledge/v1-revision-lab.html`, `/lab/v1-revision` on the site)**
- Its content is generated from the CMS: `node studio-gp/scripts/export-lab-data.mjs` rewrites
  `v1-revision-lab-data.js` from `revision`. Run it after a content edit, then reload the lab.
- Its rules are `v1-revision-loop.js` (data-model §4 and onboarding's count, scoring, ranking and
  analysis rules, as pure functions), checked by
  `node --test docs/design/ledge/v1-revision-loop.check.mjs`.
- It is two files: `v1-revision-onboarding.js` (Welcome to the account) and `v1-revision-lab.js`
  (Today, the page). One simulated user runs through both.
- `node docs/design/ledge/v1-revision-lab.smoke.cjs` runs the lab against a stub DOM: onboarding
  from Welcome to an Active first action, then a full day and every preset. It catches a runtime
  error, not a layout bug: look at the page too.
- What comes next, and how the lab is put together: `docs/superpowers/handovers/2026-12-01-v1-revision-lab.md`.
- The site is deployed by hand (`vercel` from the repo root). `cd design-gp && npm run build`
  first: it fails on a link between Ledge files that has no route.

---

