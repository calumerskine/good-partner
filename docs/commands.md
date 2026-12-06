---
name: commands
description: Full command reference: the app, the four check tiers (check, check:content, check:db, check:all) and what each needs, the dev gallery and dev door, UI capture, the local Supabase stack and the results-analysis edge function, Sanity Studio and the revision import. Read when running or adding a check, or touching the local Supabase or Sanity setup.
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

**Checks**: there is **no test framework** and adding one is a deliberate non-goal. Instead,
four tiers, all from `good-partner/`. Manual pass: `docs/release-smoke-checklist.md`; which check
guards which flow: `docs/flows.md`.

| Command | Covers | Needs | State at the end of the v1 build |
| --- | --- | --- | --- |
| `npm run typecheck` / `npm run lint` | types, React rules | nothing | zero errors, zero warnings |
| `npm run check` | every `src/**/*.check.mjs` | nothing | 915 pass |
| `npm run check:content` | the live `revision` dataset against every rule the app assumes of it | network, `.env.local` | 9500 pass (the dataset was written on 2026-12-06) |
| `npm run check:db` | the schema, its triggers, RLS, the analysis cap, the sweep, the claim's arm, ended sessions | the local stack, `psql` | 24 cases pass |
| `npm run check:auth` | the claim and the session rules over HTTP against the local auth server (`scripts/auth-http.check.mjs`, review 18 M10): the claim mail, the arm, two guests on one address, Sign out of other devices, an ended session reading nothing; it deletes every user it makes | the local stack with Mailpit, `psql` | 5 pass |
| `npm run check:all` | all of the above, in order | both | passes with the network and the local stack up |

- **`npm run check`** runs every `*.check.mjs` under `src/` through Node's `--test` runner. Node 24
  strips types on import, so a check imports the real `.ts` module: no build step, no duplicated
  implementation. **The one constraint:** a module under check imports `@/...` only as
  `import type`, and its siblings by relative path with the `.ts` extension, because Node cannot
  resolve the alias. New checks are picked up by the glob; no registration. Besides the rules, some
  checks scan the source: `constants/copy.check.mjs` (no em dash or retired word in any copy line,
  the generated copy files untouched by hand), `theme/*.check.mjs` (tokens, contrast, no raw
  palette, fonts), and three added after the simulator found what no check had:
  `theme/native-style-mapping.check.mjs`, `components/worklet-defaults.check.mjs` and
  `components/ui/ledge-fit.check.mjs` (the rules are in `CLAUDE.md`).
- **`npm run check:content`** (`scripts/content.check.mjs`, rules in `scripts/content-revision.mjs`)
  asserts against the published dataset named by `EXPO_PUBLIC_SANITY_DATASET` (`revision`): every copy
  field filled (B1) and no field the schema lacks (B2), no written price in `paywallPage` copy (B6),
  programs, sequences and actions that resolve, the 13 cards and the free text, the dimensions in the
  design's order (J3), and that the app's own normalisers drop nothing (K1). It reuses the app's GROQ
  and normalisers and builds its own client (`utils/sanity/client.ts` reads `__DEV__`). Reports
  every failure in one run, then exits 1. Excluded from `npm run check` so an offline run stays
  green. It was red by design until the `revision` dataset was written on 2026-12-06 and has passed
  since; a new copy field makes it fail again (B1) until the import below has run.
- **`npm run check:db`** runs `supabase/loop_smoke_test.sql` through `psql` against the local
  stack's database, as one transaction that ends in `rollback`: it leaves no rows behind. Each of its
  24 cases ends with a notice.
- **The edge function** has no tier of its own: its pure parts (`accept.ts`, `cap.ts`, `input.ts`,
  `prompt.ts`) are covered by `src/utils/supabase/api/analysis.check.mjs` under `npm run check`, and
  `deno check index.ts` from `supabase/functions/results-analysis/` type-checks the whole of it.
- **Studio** (`studio-gp/`): `node --test scripts/revision-sources.check.mjs scripts/app-copy.check.mjs`
  covers the import's parsers and the copy generator offline; `npx tsc --noEmit` and
  `npx sanity schema validate` cover the schema. There is no lint script there, and `npx eslint .`
  crashes inside its tooling.
- **ESLint is pinned to `^9` on purpose.** `eslint-plugin-react` (via `eslint-config-expo`)
  supports up to 9; on ESLint 10 every file crashes in `react/display-name`
  (`getFilename is not a function`). Do not bump it until that plugin supports 10.

**The dev gallery and the dev door (dev builds only)**
- Two chips sit at the top right of every screen in a dev build (`components/shell/app-shell.tsx`),
  with the time-scale chip beside them (1x, 1/4x, 1/10x Reanimated clock, for comparing motion
  frame by frame).
- **"UI" opens the gallery** (`components/dev/ui-capture.tsx`): every screen state of every slice
  (the lists in `components/dev/scenarios.ts` and `components/dev/scenarios/<area>.tsx`), each
  rendered from a named fixture (`components/dev/fixtures.ts`: `first`, `waiting`, `active`, ...,
  `finished`, `secondProgram`) over the live CMS content, in a sandboxed query client where nothing
  fetches and every write is refused (`sandbox-client.ts`). Its header opens the parts gallery
  (`primitives-gallery.tsx`), the device spike, and cycles System, Light and Dark. It is what the
  capture walks. Add a state by adding a scenario.
- **"Dev" opens the dev panel** (`components/dev/dev-panel.tsx`). Signed out or in onboarding it is
  the **door**: sign in as a seeded user (A: `test@goodpartner.local`, program 1 at card 3; B:
  `free@goodpartner.local`, free and locked at 6; password `password123`), or become a guest whose
  rows are written from any fixture, moved so the fixture's day is today
  (`components/shell/dev-door.ts`). The door is shut unless `EXPO_PUBLIC_SUPABASE_URL` is loopback
  or a private LAN address, so it never writes to the hosted project. On the home scene the panel
  adds a readout (user, run, view, day key, entitlements), the camera, forced full screens, planned
  paywalls, the sheets, the loop's actions, an entitlement override (store, free, oneShot, premium,
  lapsed, loading), notification taps, pending milestones, a device-flag reset and sign-out. The
  clock tools (+1 h, next morning, +1 day, +1 week, reset) are on both.
- `maestro test maestro/shell-smoke.yaml` (from `good-partner/`) walks the door and the shell; it
  needs a development build, Metro and the local stack. It has not been run yet.

**UI capture** (`npm run capture:ui`, which is `./scripts/capture-ui.sh`): screenshots every gallery
state, light then dark, into `docs/design/screenshots/` as `NN-<id>.png` and `dark-NN-<id>.png`
(`docs/design/screenshots/android/` with `--platform android`). It needs a booted simulator or
emulator with a development build installed, Metro, and Maestro (`brew install maestro`); no session
is needed. Options, from the script's header:
- `--platform ios|android` (default iOS), `--device <UDID or adb serial>` (default the first booted
  simulator, or the first `adb` device);
- `METRO_PORT=<port>` when Metro is not on 8081;
- `PASS=light|dark|both` (default both); `START=<scenario id>` resumes a pass at that scenario;
  `NAME=<NN-id>` with `START` takes that one scenario only (through `maestro/capture-one.yaml`), for a
  state that hides the gallery's controls from the accessibility tree;
- `UI_CAPTURE_OUT=<dir>` to write elsewhere.
A full run (both passes from the start) deletes the old frames first; a partial run keeps them.
**The Expo dev menu is kept shut** so it cannot cover the app or swallow the first tap: on iOS the
script terminates the app, writes five `EXDevMenu*` defaults into the simulator
(`EXDevMenuIsOnboardingFinished=YES`, `EXDevMenuShowsAtLaunch`, `EXDevMenuShowFloatingActionButton`,
`EXDevMenuTouchGestureEnabled` and `EXDevMenuMotionGestureEnabled` all `NO`), reopens the app through
the dev-client link to Metro (`exp+good-partner://expo-development-client/?url=...`) and taps "Open"
on iOS's prompt with `maestro/accept-open.yaml`. On Android it force-stops the app and reopens it
through the same link (Metro at `10.0.2.2`). The walk itself is `maestro/capture-ui.yaml` and
`capture-loop.yaml`. The v1 captures were made on an iOS 26.3 simulator, because at the time a
build from Xcode 27 did not launch on iOS 27; since 2026-12-06 it does (`ios.enableSceneSupport`),
and the shell smoke passes on an iOS 27.2 simulator.

**Supabase (from the repo root: the local stack)**
- Start / stop: `supabase start` / `supabase stop`. One Docker stack serves every worktree.
- **Start it from the main checkout, never from a worktree.** The gateway mounts the email templates
  (`supabase/templates/`) from the path the stack was started in; when that worktree is removed the
  gateway dies (in this build the API on `127.0.0.1:54321` refused connections for hours, and the edge
  function could not be served). If it was started from a worktree, `supabase stop` and
  `supabase start` from the main checkout; the data is kept.
- **Never `supabase db reset` from a worktree**: the stack is shared, and a reset applies that
  worktree's migrations to everyone's database. Apply a new migration with `supabase migration up`.
- The migrations end at `20261206000005_arm_claim_needs_live_session.sql` (the five claim-by-code
  migrations follow `20261205000002_analysis_calls.sql`, the analysis spend cap). The seed (`supabase/seed.sql`) holds the two users the dev door signs in as. Auth runs
  locally as the hosted project will: anonymous sign-ins, manual linking, email confirmations on,
  six-digit codes, the three templates; mail lands in Mailpit.
- Generate DB types for comparison (do **not** pipe straight over `database.ts`; see `CLAUDE.md`):
  `npx supabase gen types typescript --local > /tmp/database.generated.ts`, then diff and hand-apply.
  `take_analysis_call` is left out of `database.ts` on purpose: only the service role can run it.
- **The edge function `results-analysis`.** Locally: `supabase functions serve results-analysis`
  from the repo root, with the stack's gateway up. With no `ANTHROPIC_API_KEY` it answers the
  authored fallback (`{"fallback": true}`), which is also what the app shows until the key is set.
  The key is a real secret: it is set only on the hosted project with
  `supabase secrets set ANTHROPIC_API_KEY=...`, never as an `EXPO_PUBLIC_*` value or in the repo. The
  function also reads the platform's `SUPABASE_URL`, `SUPABASE_ANON_KEY` and
  `SUPABASE_SERVICE_ROLE_KEY`; without them, or before the second migration is applied, it cannot
  read its count and answers the fallback. **Spend caps:** 5 model calls a user a day and 500 in all
  (`PER_USER_PER_DAY`, `ALL_PER_DAY` in `cap.ts`, counted by `take_analysis_call` before each call),
  and a 3.5 s budget per request that skips a call with under a second left. The caps are a second
  line: set a monthly spend limit on the Anthropic workspace before the key. Deploy:
  `supabase functions deploy results-analysis` (keep the gateway's `verify_jwt` on).
- **Hosted** (`lnqlcvijfccdikyojdct`, linked from the main checkout; the database password is
  `SUPABASE_DB_PASSWORD`). The migrations, the auth settings and the function were pushed on
  2026-12-06. For the next change: `supabase db push --dry-run`, then `supabase db push` (never
  `--include-seed`); `supabase config diff`, then `supabase config push`;
  `supabase functions deploy results-analysis`. Each asks before it writes (`--yes` when not at a
  terminal). **`supabase config push` fails whole while the mail templates are refused:** a free
  project on the built-in mailer may not change templates, so until custom SMTP is configured
  `config diff` reports the three template subjects and a push from the repo's file writes
  nothing (ledger ruling 40 says how the other settings were pushed).

**Sanity Studio (`studio-gp/`)**
- Dev: `bun dev` (or `npx sanity dev`). Deploy schema: `npx sanity schema deploy`. There is no hosted
  Studio yet: `npx sanity deploy` needs a `studioHost` in `sanity.cli.ts` first (blocked row 18).
- **Two datasets.** The app, the Studio and the scripts read `revision`, the v1 content model
  (stages, `programSequence`, the v1 copy sections). `production` is what installed builds of the
  26 November app read; nothing in this repo writes to it.
- **The copy.** Every line the app shows is a field of a singleton (`config`, `todayPage`,
  `paywallPage`, `profilePage`, `onboardingFlow`) with its wording as the field's `initialValue`.
  `npx sanity exec scripts/export-app-copy.ts` regenerates the app's `Copy` type, its fallbacks
  (`good-partner/src/constants/copy/generated.ts`) and `copyQuery` from the schema; `CHECK=1` in front
  fails if they differ. Run it after any change to a copy field, then the import.
- **The import** (`scripts/import-revision.ts`): `npx sanity exec scripts/import-revision.ts
  --with-user-token` is a dry run that prints every change; `APPLY=1` in front writes it in one
  transaction. It reads `docs/product/content/` and the schema's initial values, fills empty copy
  fields, removes keys the schema does not define, puts the dimensions in the design's order, and is
  idempotent (a second run prints `Nothing to do.`). It writes only to `revision`; any other dataset
  must be named in `ALLOW_DATASET=<name>`. `DUMP=1` prints the singletons it would write.
- **The order for a content write** (from `studio-gp/`, `SANITY_STUDIO_DATASET` unset; last run on
  2026-12-06):
  1. `npx sanity dataset export revision <somewhere durable>/revision-before-wave4.tar.gz` (a backup);
  2. the dry run, and read every change it lists;
  3. `APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token`;
  4. the dry run again: `Nothing to do.`;
  5. `npx sanity schema deploy`;
  6. `npx sanity deploy`, once a hosted Studio exists, so editors there see the new fields;
  7. from `good-partner/`: `npm run check:content`, expecting no failures.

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

