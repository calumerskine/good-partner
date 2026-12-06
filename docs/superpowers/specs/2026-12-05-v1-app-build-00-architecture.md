---
name: v1-app-build-architecture
description: How the v1 revision is built in the app by parallel agents (2026-12-05). The slices, the files each owns, the typed contracts they meet at, the fate of every existing app area, the shared services, and how each slice proves itself. Read before writing or building any slice spec `2026-12-05-v1-app-build-NN-*.md`.
---

# v1 app build: architecture

5 December 2026. The lab is finished; the app (`good-partner/`) is untouched. This file splits the
whole revision into slices that own disjoint files and meet only at the contracts in §6.

| File | Holds |
| --- | --- |
| This file | Slices, ownership, contracts, order, services, verification |
| `2026-12-01-v1-revision-design.md` ("D") | What the app does |
| `2026-12-01-v1-revision-data-model.md` ("M") | What is stored and derived |
| `2026-12-05-v1-app-build-NN-<slice>.md` | One spec per slice, written from this file (§11) |
| `../handovers/2026-12-05-v1-app-build-ledger.md` | Rulings and the running log |

Paths are relative to `good-partner/src/` unless they start with `good-partner/`, `supabase/`,
`studio-gp/` or `docs/`. "The lab" is `docs/design/ledge/v1-revision-*`.

---

## 1. The shape

| Wave | Slices | Runs |
| --- | --- | --- |
| 0 | **D0 Ground** | Alone |
| 1 | **F1 Database**, **F2 Rules**, **F3 Content**, **F5 Parts** | In parallel, cut after D0 merges |
| 2 | **F4 Shell** | Alone, cut after all of wave 1 merges |
| 3 | **S1 Today**, **S2 Program screen**, **S3a Onboarding screens**, **S3b Account and sign-in**, **S4 Me**, **S5 Notifications**, **S6 Paywall**, **S7 Letter and ending** | In parallel, cut after F4 merges |
| 4 | Integration, content and schema passes, three review passes, simulator smoke, merge | Serial, on `feat/v1-app` |

### Changes from the proposed shape, and why

| Change | Why the code asks for it |
| --- | --- |
| **Demolition is its own wave 0 slice (D0), not part of F4.** | F1 replaces `utils/supabase/types/database.ts` and F3 replaces the Sanity types and `constants/copy.ts`. 58 files import the Sanity types and 27 import the Supabase api. No foundation slice can end with typecheck at zero while those consumers exist, and none can be additive at its final path. Clearing the ground first lets every wave 1 slice write to final paths with nothing old to keep alive. |
| **Shared UI parts and the six text styles move out of F4 into a wave 1 slice (F5).** | They depend on nothing F1 to F3 produce: they take copy and values as props, as the lab's `parts.js` does. In wave 1 they shorten F4, which is the one slice everything else waits on. |
| **F4 is construction only:** the shell, the navigation API, the hooks and mutations, the fixtures and one stub per feature entry point. | Follows from the two rows above. |
| **S3 is split:** S3a (screens 1 to 7 and the flow) and S3b (guest session, analysis function, account step, sign-in, deep link). | Different files, and S3b carries the one item that cannot be settled on paper (D §7, `updateUser({ email })` on a taken address). A spike there must not hold thirteen screens. |
| **D0 writes one type file, `types/domain.ts`** (§6.1). | F1, F2, F3 and F5 run in parallel and all need the same unions (dimension, state, profile key, feedback). One file laid down before they start removes four copies. |
| **`user_programs.enrolled_on date`** is added to M §3.2. | M §4.1 and §4.3 need the local enrolment day. The table only has `enrolled_at timestamptz`, which reads as a different day after a time zone change. |

Everything else is as proposed.

---

## 2. Sources of truth

Precedence, highest first:

1. The owner: `docs/product/specs/feedback.txt` (newest item first) and his lab notes, rounds 1 to 4
   (`docs/lab-feedback/v1-revision/` and the `…-v1-revision-feedback-round-N.md` specs).
2. The lab as built. It is the visual and behavioural reference. Where a spec's text and the lab
   differ, the round's "As built" section and the lab win.
3. D and M, then this file for anything about who builds what.
4. `docs/product/specs/*.md` for wording, **as held in the CMS** (`revision` dataset). Copy is never
   retyped from a spec into code.

### Round 4 (2026-12-04, decided)

Merged into `feat/v1-app` (`2026-12-05-v1-revision-feedback-round-4.md`): the lab, the Studio schema
and `revision` already carry it. What it asks of the app:

| # | Change | Lands in |
| --- | --- | --- |
| 1 | Program screen, locked form, free block reads exactly "Complete 5 actions to get through Stage 1, one a day, at your own pace." | F3 (the fallback for `todayPage.programScreen.freeBlock`), S2 |
| 2 | Today's first-time intro line is removed. First-time Today differs only by the notification ask and the card being dealt on arrival | F3 gives `position.firstTimeIntro` no type and no fallback; S1 renders no intro |
| 3 | Done: the "Next · tomorrow at 9:00" line sits directly under the "Your note" card (under the score when there is no note), outside the One more today section, which follows it | S1 |
| 4 | The soft offer rises after 4 s of stillness (was 8). The wait is a CMS number, `paywallPage.variants.soft.waitSeconds` | F2 (`softOfferWait(seconds)`, 4000 when unset), F3 (the field in `Copy`), S6 |
| 5 | Done pins nothing; times are typed on the number pad | Unchanged |

### The lab's renderer for each screen

| Screen | Lab file and renderer | Parts (`parts.js`), styles (`ledge.css`) | Slice |
| --- | --- | --- | --- |
| Today, all states and sheets | `v1-revision-lab.js`: `derive`, `todayBody`, `sheetFor`, `HANDS`, `skipBeat` | `todayHeadR1`, `stageTilesR1`, `actionCardR1`, `doneCardR1`, `burstR1`, `lockedCardR1`, `nextLineR1`, `finishedCardR1`; "v1 revision", "Did it: the beat" | S1 |
| Program screen, live | `v1-revision-lab.js`: `programBody` | `stageRowR1` | S2 |
| Program screen, locked; other programs | `v1-revision-onboarding.js`: `screen(o)` at the program step | `reasonCardR1`, `freeBlockR1`, `programRowR1`, `lockedRowR1` | S2 |
| Onboarding 1 to 7 | `v1-revision-onboarding.js`: `screen`, `derive`, `HANDS`, `PERSONAS` | `welcomeRingR1`, `stepTopR1`, `numStepR1`, `dimPickerR1`, `questionCardR1`, `linedFieldR1`, `analysisR1` | S3a |
| Account, sign-in, the code | `v1-revision-onboarding.js`: the account step and the side screens | `appleBtnR1`, `googleBtnR1`, `orLineR1` | S3b |
| Me tab | `v1-revision-me.js`: `body`, `sheet`, `facts` | `identityR1`, `quietRowR1`, `insightsR1`, `settingRowR1`, `switchRowR1` | S4 |
| Notifications | `v1-revision-notifications.js`: `table`, `lockShot`, `textOf`; `advance`, `month` in the lab | none (the system draws them) | S5 |
| Paywall, soft offer | `v1-revision-offer.js`: `screen`; `openPaywall`, `softLater`, `closeOffer`, `HANDS.buy`, `resume` in the lab | `offerHeadR1`, `programChipR1`, `planCardR1`, `oneShotR1`, `mathsBoxR1`, `baselineR1`, `quoteR1` | S6 |
| Sealed letter, the end, next program | `v1-revision-offer.js` (letter), `v1-revision-ending.js`: `moment`, `letterBack`, `letterOpen`, `next`, `offer`; `toEnd`, `startNext` in the lab | `noteCardR1`, `envelopeR1`, `programMomentR1`, `stageSealsR1`, `bonusR1`, `nextPickR1` | S7 |
| The rules | `v1-revision-loop.js` (`LOOP`), `v1-revision-loop.check.mjs` (56 cases) | | F2 |

---

## 3. Constraints every builder keeps

1. **`CLAUDE.md` code style**, all of it: strict TypeScript, `@/` aliases, kebab-case files,
   NativeWind semantic tokens with dark variants, data through react-query v5 hooks in `hooks/`,
   Sanity through `utils/sanity`, Supabase through `utils/supabase/client.ts`, no committed secrets.
2. **Green at the end of every slice:** `npm run typecheck`, `npm run lint` and `npm run check`, zero
   errors and zero warnings, from `good-partner/`. A slice that cannot get there is not done.
3. **No test framework.** One `*.check.mjs` beside each pure module, run by Node's `--test`. A module
   under check imports `@/…` only as `import type`, and imports its siblings by relative path with
   the `.ts` extension (`docs/commands.md`).
4. **React Compiler rules:** every hook before any early return; never resolve a component into a
   render-scoped variable.
5. **Copy.** No user-facing string literal in a component. Every line comes from `useCopy()` (§6.4).
   A line the CMS lacks goes in the slice's `constants/copy-gaps/<slice>.ts` and in its hand-back;
   wave 4 moves it into the CMS. The vocabulary table (D §5) and "no em dash in UI copy" are checked
   offline over `constants/**` and by `check:content` over the dataset.
6. **Sanity.** The app reads dataset `revision`. Nothing ever writes to `production`. After F3 merges,
   no slice writes to `revision` or edits `studio-gp/**`.
7. **Supabase.** The local stack is one Docker stack shared by every worktree. Only F1 runs
   `supabase db reset`. Only F1 adds a migration. A later slice that needs a column first tries to
   derive the value or keep it on the device (`utils/local`). If it truly needs the column it writes
   the DDL to `supabase/pending/<slice>-<name>.sql`, adds the field to `database.ts` as a listed
   foreign edit, and reports it; wave 4 applies it as one second migration.
8. **Shared machines.** No slice in waves 1 to 3 starts Metro, a simulator or Maestro; those belong
   to wave 4 (§10). Never use `git stash`. Never `cd` to the main checkout.
9. **Ownership.** A slice changes only the paths it owns (§4, §5). One escape: a minimal fix in a
   file it does not own is allowed if it keeps every exported signature, updates the check, and is
   listed under "Foreign edits" in the hand-back. At merge the owner's version wins and the fix is
   reapplied on top.
10. **Dependencies and native config.** `package.json`, `bun.lock`, `app.json` and `eas.json` are
    frozen. This build needs no new dependency and no native change (§9). A slice that believes
    otherwise stops and writes it to the blocked list.
11. **Commits.** Only on the slice's own branch, small and often. House style from `git log`:
    `feat(today): the card turns mint when Did it lands`, a short body saying what is now true, and
    the attribution trailer. Scopes: the slice's area (`db`, `rules`, `cms`, `parts`, `shell`,
    `today`, `program`, `onboarding`, `auth`, `me`, `notifications`, `paywall`, `ending`).
12. **Old code is in git.** D0 deletes most of the app. A file a slice is told to "port" is read with
    `git show master:good-partner/src/<path>`.

---

## 4. Who owns what

### 4.1 The tree after the build

| Path | Owner | Note |
| --- | --- | --- |
| `types/domain.ts` | D0, then frozen | §6.1 |
| `app/**`, `components/shell/**`, `components/scenes/home-scene.tsx`, `contexts/**`, `components/tab-bar.tsx` | F4 | |
| `components/stage/**`, `components/{animation,screen,sheet,state-view,app-status-bar,animated-icon*,sanity-sync-provider}.tsx`, `components/table/{deal-pose.ts,card-back.tsx}`, `constants/motion.ts`, `utils/{haptics,fill,cn,splash,query-client,haptic-gap}.ts`, `utils/theme/**`, `utils/content/**` | Frozen | Shared kit. Foreign-edit rule only |
| `components/ui/**`, `components/themed-text.tsx`, `theme/**`, `global.css` | F5, then frozen | |
| `hooks/**` | F4 | Except the reserved names below |
| `hooks/{use-app-config,use-copy,use-programs,use-actions,use-sequences,use-onboarding-content}.ts` | F3 | |
| `utils/loop/**` | F2 | |
| `utils/sanity/**`, `constants/copy.ts`, `constants/copy/**`, `constants/copy-gaps/**` (creates), `good-partner/scripts/content*.mjs`, `studio-gp/**` | F3 | Each slice owns its own `copy-gaps/<slice>.ts` after F3 |
| `utils/supabase/types/**`, `utils/supabase/api/**` except `auth.ts` and `analysis.ts`, `supabase/{migrations,seed.sql,loop_smoke_test.sql,config.toml,templates}/**` | F1 | |
| `utils/local/**`, `utils/revenuecat.ts`, `utils/analytics/**`, `components/dev/**` except `scenarios/<slice>.tsx`, `good-partner/maestro/**`, `good-partner/scripts/capture-ui.sh` | F4 | |
| `components/today/**`, `components/table/{deck.tsx,use-deal.ts,stamp-pose.ts}`, `components/dev/scenarios/today.tsx` | S1 | |
| `components/program/**`, `components/dev/scenarios/program.tsx` | S2 | |
| `components/onboarding/**` except `account/**`, `components/scenes/onboarding-scene.tsx`, `utils/sqlite/**`, `components/dev/scenarios/onboarding.tsx` | S3a | `ScreenShell`'s props are frozen: every region uses it |
| `components/onboarding/account/**`, `utils/supabase/{client.ts,api/auth.ts,api/analysis.ts}`, `hooks/{use-analysis,use-auth-link}.ts`, `supabase/functions/**`, `components/dev/scenarios/account.tsx` | S3b | |
| `components/me/**`, `components/dev/scenarios/me.tsx` | S4 | |
| `components/notifications/**`, `utils/notifications/**`, `hooks/{use-notification-ask,use-notification-permission}.ts`, `components/dev/scenarios/notifications.tsx` | S5 | |
| `components/paywall/**`, `utils/paywall/**`, `hooks/use-store.ts`, `components/dev/scenarios/paywall.tsx` | S6 | |
| `components/ending/**`, `components/table/{note-pose.ts,seal-view.ts,question-card.tsx,confetti.tsx,program-pose.ts}`, `components/dev/scenarios/ending.tsx` | S7 | |
| `CLAUDE.md`, `docs/{flows,commands,status,product-gaps,release-smoke-checklist}.md` | Wave 4 | `docs/design-system.md` and `docs/design/typography.md` are F5's |

A slice puts its motion numbers in `<its dir>/motion.ts`, never in `constants/motion.ts`. It may
import another slice's **contract files** (§6.6) and nothing else from that slice's directory.

### 4.2 The fate of what exists (D §14 and M §5 on real paths)

"Port" means: deleted by D0, rebuilt by the named slice from `master:`.

| Existing | Fate | By |
| --- | --- | --- |
| `app/index.tsx` | Replace: a placeholder (D0), then the shell | D0, F4 |
| `components/stage/**` | Keep. `RegionId` stays `wizard`, `today`, `board` (the program screen), `profile` (Me), `next` | |
| `components/scenes/home-scene.tsx`, `scenes/home/**` (`today-controller`, `today-region`, `today-masthead`, `board-region`, `board-back`, `profile-region`, `next-program-region`) | Delete. Port: Today to S1, board to S2, profile to S4, next program to S7 | D0 |
| `components/scenes/check-in.tsx`, `ui/check-in-offer.tsx`, `ui/score-delta-row.tsx`, `utils/scoring/check-in.ts`, `hooks/use-check-ins.ts`, `api/check-ins.ts` | Delete (weekly check-in) | D0 |
| `components/scenes/onboarding-scene.tsx` | Delete. Stub with a dev door (F4), real (S3a) | D0 |
| `components/celebrations/**` | Delete. The stage moment is S1's; the program moment ports `program-end.tsx` to S7; milestone replay is `useMilestones` (F4) | D0 |
| `components/table/`: `side-deck`, `cascade*`, `chips`, `figure-burst`, `plaque`, `book`, `emblem`, `popup-page`, `week-badge`, `week-pose`, `program-deck`, `corner-envelope`, `welcome-field*`, `landing.check.mjs`, `stamp.tsx`, `use-stamp.ts` | Delete. `stamp.tsx` and `use-stamp.ts` port to S1 (the beat) | D0 |
| `components/table/`: `deck`, `use-deal`, `stamp-pose` | Keep, adapt (the deal, the beat) | S1 |
| `components/table/`: `note-pose`, `seal-view`, `question-card`, `confetti`, `program-pose` | Keep, adapt (the letter, the moment) | S7 |
| `components/ui/`: `streak-piece`, `day-numeral`, `week-track`, `board`, `tile`, `tray`, `tray-motion`, `diary-list`, `history-list`, `future-week-sheet`, `extra-card`, `shuffle-sheet`, `tomorrow-card`, `kept-card`, `best-match-tag`, `score-rows`, `card-line` | Delete. `tile` becomes F5's `StageTiles` | D0 |
| `components/ui/dealt-card.tsx`, `ui/action-tags.tsx`, `utils/action/**` | Port to `components/today/` (the card: no dimension on the front) | S1 |
| `components/ui/kept-day-sheet.tsx` | Port to the done-action sheet | S2 |
| `components/ui/` the rest (`button`, `ledge`, `card`, `navy`, `icon`, `icon-button`, `link`, `pill`, `section`, `skeleton`, `spinner`, `select-mark`, `inline-notice`, `mark-art`, `dimension-token`, `dimension-tile`, `effort-meter`, `envelope`, `stat-tiles`, `apple-button`, `google-button`) | Keep | F5 owns |
| `components/onboarding/spider-graph.tsx` | Port to `ui/spider.tsx` | F5 |
| `components/onboarding/`: `round-plate`, `rounds`, `steps/bridge-step`, `steps/paywall-step`, `shelved`, `use-shelve`, `program-meta`; `constants/motion-rounds.ts` | Delete (rounds, trial, bridge) | D0 |
| `components/onboarding/`: `wizard`, `wizard-trail`, `flatten-steps`, `step-registry`, `step-types`, `step-hud`, `note-card`, `steps/{welcome,quiz,note,results,program-overview}-step` | Port what is kept | S3a |
| `components/onboarding/steps/{account-creation-step,post-auth-route}` | Port; password sign-up goes | S3b |
| `components/onboarding/`: `screen-shell`, `keyboard-lift`, `step-motion`, `step-transition`, `move-ms`, `hud-guard`, `inputs/{field,option-row,text-input,number-input}` | Keep in place | S3a owns |
| `components/program/program-offer.tsx` | Delete. Rows are S2's | D0 |
| `components/paywall/**`, `utils/paywall/**`, `hooks/{use-access,use-subscription}.ts`, `api/subscription.ts` | Delete. Access to F2, entitlements to F4, store and screen to S6 | D0 |
| `components/reminder-card.tsx`, `hooks/use-reminder.ts`, `utils/notifications/**` | Delete. S5 ports the handler, the channel and the permission calls | D0 |
| `utils/program/**`, `utils/scoring/**`, `utils/profile/**`, `utils/onboarding/note.ts`, `utils/local/**`, with their checks | Delete. The rules are F2's (M §5: every listed check is rewritten or deleted there) | D0 |
| `utils/sanity/{api,queries,types}/**` except the `app-config` trio; their hooks | Delete. F3 rewrites | D0 |
| `utils/supabase/api/**` except `auth.ts` (trimmed to Apple, Google, sign out); `utils/supabase/types/**` except `database.ts` | Delete. F1 rewrites | D0 |
| `utils/sqlite/**` | Keep. `onboarding_results` goes | S3a |
| `constants/copy.ts` | Replace | F3 |
| `components/dev/`: `capture-scenarios`, `capture-fixtures`, `capture-write` | Delete. Rebuilt as fixtures and per-slice scenarios | D0, F4 |
| `components/dev/`: `ui-capture`, `capture-client`, `primitives-gallery`, `time-scale`, `spike/**` | Keep | F4 (`primitives-gallery`: F5) |
| `supabase/migrations/*` (five) | Keep. One new migration reshapes | F1 |
| `supabase/seed.sql`, `supabase/loop_smoke_test.sql` | Rewrite | F1 |
| `studio-gp/schemaTypes/onboarding/{bridgeStep,paywallStep,paywallPackage}.ts`, the legacy page fields with no reader, `program.weeks` and `unlockCondition`, `studio-gp/data/library-v4.json`, the ndjson seeds | Delete | F3 |
| `good-partner/scripts/content.check.mjs` | Trim to what still imports (D0), complete (F3) | D0, F3 |

**D0's rule for anything not named above:** it stays only if it still compiles and its check still
passes once the named deletions are made. Otherwise it is deleted and listed in D0's hand-back.

---

## 5. The slices

Every slice's acceptance starts with constraint 2 (typecheck, lint, `npm run check` at zero) and "no
path outside its ownership changed, except listed foreign edits". Only what is added is listed.

### D0 Ground (wave 0)

Clear the app down to its kit so the foundations write to final paths. The app boots to a
placeholder: the auth and config gates, an empty stage, the dev buttons.

| | |
| --- | --- |
| Owns | Every deletion and trim in §4.2 marked D0; `app/index.tsx` (placeholder); `types/domain.ts` (§6.1, verbatim) |
| Must not touch | The kept kit beyond removing a dead import; `supabase/**`; `studio-gp/**`; `docs/**` |
| Depends on | Nothing |
| Hands over | A tree where nothing imports the old Sanity types, Supabase api, data hooks or `Copy` except `hooks/use-app-config.ts`; the list of what was deleted beyond §4.2 |
| Acceptance | `rtk proxy grep -rl "utils/program\|utils/scoring\|scenes/home\|celebrations/" src` returns nothing; `npm run check:content` still runs (its revision section) |
| Sources | D §14, M §5, §4.2 here |

### F1 Database (wave 1)

One migration for all of M §3, so no later slice needs one, and the typed read and write functions
over it. The only slice that resets the local stack.

| | |
| --- | --- |
| Owns | `supabase/migrations/20261205000001_v1_revision.sql`, `supabase/seed.sql`, `supabase/loop_smoke_test.sql`, `supabase/config.toml`, `supabase/templates/*.html`; `utils/supabase/types/**`; `utils/supabase/api/{runs,completions,days,swaps,profile,event-queue,account}.ts` and their checks |
| Must not touch | `utils/supabase/client.ts`, `api/auth.ts`, `api/analysis.ts`, `supabase/functions/**`, anything else in `src/` |
| Depends on | D0 |
| Hands over | §6.2. In the migration, beyond M §3: `user_programs.enrolled_on date not null`; `delete_account()` (security definer rpc, deletes the caller's `auth.users` row, cascades); `email_in_use(text)` (security definer, authenticated callers only, provisional, for S3b); the pg_cron job that deletes anonymous users older than 30 days with no `user_programs` row; `user_event_queue.payload` carrying `user_program_id` and `slot`. In `config.toml`: `enable_anonymous_sign_ins`, `enable_manual_linking`, the `magic_link` and `email_change` templates carrying `{{ .Token }}`, and `[remotes.production.auth.email] otp_length = 6` (it is 8 today) |
| Acceptance | `supabase db reset` applies cleanly; `npm run check:db` passes with every case in M §5's last row, plus `enrolled_on`, `delete_account` and the sweep's condition; the seed gives one user at action 3 of program 1 and one at action 5 done, free; `database.ts` diffed against `supabase gen types` and hand-narrowed (`CLAUDE.md`) |
| Sources | M §3, §5; D §7 (guest session), §13 (delete account) |

### F2 Rules (wave 1)

Every `LOOP` function as a typed pure module with its check, carrying over all 56 lab cases. No
React, no clock, no storage.

| | |
| --- | --- |
| Owns | `utils/loop/**`: `time`, `day-key`, `profile-key`, `access`, `today`, `position`, `scores`, `celebration-line`, `beat`, `swap-target`, `later-options`, `notification-plan`, `onboarding-steps`, `setup`, `quiz-scores`, `rank-programs`, `analysis`, `paywall`, `program-end`, `me-facts`, `clock`, `types`, each `.ts` with a `.check.mjs` |
| Must not touch | Everything else |
| Depends on | D0 (`types/domain.ts`) |
| Hands over | §6.3. Each lab function under the same name and argument names, typed. `softOfferWait(seconds)` falls back to `SOFT_OFFER_WAIT`, 4000 (round 4). `quiz-scores` is the old `calculate-scores` with its own input type and its old cases |
| Acceptance | Every `test(...)` title in `v1-revision-loop.check.mjs` has a case of the same meaning in one module's check; `rtk proxy grep -rn "from '@/" src/utils/loop` shows `import type` only |
| Sources | `v1-revision-loop.js`, `v1-revision-loop.check.mjs`, M §4, D §7, §10, §11, §12, §13 |

### F3 Content (wave 1)

The Sanity read layer for the revision model, the fallbacks for every v1 line, and the dataset and
Studio brought to their final shape. The only slice that writes to `revision`.

| | |
| --- | --- |
| Owns | `utils/sanity/**`; `constants/copy.ts`, `constants/copy/**`, `constants/copy-gaps/*.ts` (eight empty files), `constants/copy.check.mjs`; the six hooks in §4.1; `utils/content/format.ts`; `good-partner/scripts/content.check.mjs`, `content-revision.mjs`; `studio-gp/**`; writes to `revision` |
| Must not touch | `production`; the lab's files other than regenerating `v1-revision-lab-data.js` |
| Depends on | D0 |
| Hands over | §6.4. In `revision`: `onboardingFlow.steps` restructured to welcome, setup, the quiz (intro as its preamble, 13 questions, the free text), results, program, account; `bridgeStep` and `paywallStep` gone; legacy fields with no reader removed from schema and dataset; quiz em dashes replaced (traceability §6.2 row 15, list the lines) |
| Acceptance | `npm run check:content` passes with **zero** failures (the eight expected ones are retired fields: gone); `constants/copy.check.mjs` fails on an em dash or a retired word (D §5) anywhere under `constants/`; from `studio-gp/`: `npx tsc --noEmit -p .`, `npx sanity schema validate`, `node --test scripts/revision-sources.check.mjs` |
| Sources | M §2, §5; D §5, §7; handover "What exists", "The loop for each change"; `studio-gp/schemaTypes/**` |

### F5 Parts (wave 1)

The six text styles and every UI part more than one feature slice draws, built from the lab's parts
and shown in the dev gallery.

| | |
| --- | --- |
| Owns | `components/themed-text.tsx`; `components/ui/**` (new: `spider`, `stage-tiles`, `stage-row`, `clock-stepper`, `number-stepper`, `typed-field`, `segmented`, `notice`, `lined-field`, `letter-paper`, `score-delta`, `sheet-header`; existing: `icon` gains the lab's icons); `theme/**`, `global.css`; `components/dev/primitives-gallery.tsx`; `docs/design-system.md`, `docs/design/typography.md` |
| Must not touch | Data, copy, hooks. Parts take values and strings as props |
| Depends on | D0 (`types/domain.ts`) |
| Hands over | §6.5. `ThemedText` with `todayTitle` and `meta` added, `display`, `subhead` and `overline` retuned, `heading` and `caption` retired and every remaining use moved (D §6) |
| Acceptance | `theme/*.check.mjs` pass (fonts, tokens, contrast, no raw palette); each part appears in the primitives gallery in its states; any geometry or typing helper has a check |
| Sources | D §6; `parts.js` "v1 revision parts"; `ledge.css` "v1 revision"; round 2 §1.2, §1.3, §6 |

### F4 Shell (wave 2)

The app's one stage with typed ways between its screens, the hooks and mutations over F1, F2 and F3,
and one stub per feature entry point. The app runs end to end on stubs.

| | |
| --- | --- |
| Owns | `app/**`; `components/shell/**` (`app-shell`, `nav`, `full-screen-host`, `full-screen-frame`, `use-stillness`, `dev-door`); `components/scenes/home-scene.tsx`; `contexts/auth-context.tsx`; `hooks/**` (§6.6); `utils/local/**`; `utils/revenuecat.ts`; `utils/analytics/index.ts` (the event list); `components/dev/**` (frame, `fixtures.ts`, `scenarios/*.tsx` as empty lists); `components/tab-bar.tsx`; `good-partner/maestro/**`; **creates** every stub in §6.6, then hands each to its slice |
| Must not touch | `utils/loop`, `utils/sanity`, `utils/supabase/{types,api}` beyond foreign edits; `components/ui` |
| Depends on | D0, F1, F2, F3, F5 |
| Hands over | §6.6, all of it real except the stubs. The dev door: on a dev build, the onboarding stub signs in the seeded user or enrols a guest from a fixture, so any slice can reach Today |
| Acceptance | With every feature a stub, the app reaches Today's stub, pans to the program and Me stubs, opens and closes each full screen from the dev panel; the gallery lists a "stub" scenario per slice from fixtures; `fixtures.check.mjs` proves each named fixture puts `today()` in the state it names |
| Sources | D §4, §8 to §12 (routing only); M §4.2, §4.7; the lab's `run`, `openPaywall`, `resume`, `toEnd` |

### S1 Today (wave 3)

The daily loop on the `today` region: every state, its sheets, the beat of Did it, the Feedback,
Done, One more today, swaps, the locked card, the first time, and the rest state after a program.

| | |
| --- | --- |
| Owns | `components/today/**`; `components/table/{deck,use-deal,stamp-pose}`; `scenarios/today.tsx` |
| Must not touch | The program screen, the paywall, the ask sheet, the time-setting sheet: it opens them through §6.6 |
| Depends on | F4 |
| Hands over | `TodayRegion`. It consumes `nav.intent` (`didIt`). At slot 20, after the Feedback closes, it calls `nav.openEnding()` |
| Acceptance | One scenario per lab still in gallery groups `states`, `first`, `after`, `swaps`, `locked`, `waiting`, with the still's id; the beat's timeline is a pure function with a check (full, short, Reduce Motion); Done's order is round 4's |
| Sources | D §8, §12 (rest state); M §4.2, §4.3, §4.8; round 2 §1; round 3 §2, §3, §4; round 4; `docs/product/specs/today-spec.md` |

Its spec should plan two serial parts in the one worktree: states, controls and sheets; then the
beat, the Feedback, Done and the stage moment.

### S2 Program screen (wave 3)

One screen in two forms, the other-programs sheet and the done-action sheet.

| | |
| --- | --- |
| Owns | `components/program/**`; `scenarios/program.tsx` |
| Must not touch | Ranking and choosing (S3a, S7 pass rows in); Today |
| Depends on | F4 |
| Hands over | `ProgramRegion`, `ProgramScreen`, `OtherProgramsSheet`, `DoneActionSheet` (§6.6) |
| Acceptance | Scenarios for the locked form (recommended, picked from the sheet, strained), the live form (mid stage 1, stage 1 done and free, subscriber at 12), both sheets, a done action with and without a note |
| Sources | D §9; round 2 §3, §4; round 4 item 1; the lab's `programBody` and onboarding's program step |

### S3a Onboarding screens (wave 3)

Steps 1 to 7 and the flow that carries them: Welcome, Setup, Intro, 13 questions, the free text,
Results, the program step. Resumes from SQLite.

| | |
| --- | --- |
| Owns | `components/onboarding/**` except `account/**`; `components/scenes/onboarding-scene.tsx`; `utils/sqlite/**`; `scenarios/onboarding.tsx` |
| Must not touch | Auth, the edge function, enrolment: it renders `AccountStep` and `SignInFlow` and calls `useAnalysis` (§6.6) |
| Depends on | F4 |
| Hands over | `useOnboardingScene`. It builds `OnboardingResult` (§6.6) from the answers and gives it to `AccountStep` |
| Acceptance | Scenarios for each step and for the three lab personas on Results; the count reads 15 on Setup and 1 on the last question from `leftCount`; the question swap is the plain cross-slide; a pick moves on after 350 ms and never with a screen reader; a check covers the SQLite resume id round trip |
| Sources | D §7; round 2 §2, §5, §6, §7; round 3 §1; `docs/product/specs/onboarding-spec.md` |

### S3b Account and sign-in (wave 3)

The guest session, the analysis function, the account step, sign-in by link and code, the deep link.
Starts with the spike D §7 names.

| | |
| --- | --- |
| Owns | `components/onboarding/account/**`; `utils/supabase/{client.ts,api/auth.ts,api/analysis.ts}`; `hooks/{use-analysis,use-auth-link}.ts`; `supabase/functions/results-analysis/**`; `scenarios/account.tsx` |
| Must not touch | `supabase/config.toml` and migrations (F1's; ask through the pending rule); the steps before the account |
| Depends on | F4; the local stack running with F1's auth config (it may sign users up there; it never resets) |
| Hands over | `AccountStep`, `SignInFlow`, `useAnalysis`, `useAuthLink`, the `api/auth.ts` functions in §6.6 |
| Acceptance | The spike's answer is written at the top of its spec's "As built": what `updateUser({ email })` returns for a guest on a taken address, locally; link first, enrol second, shown by a check on the pure order function; the function rejects per M §3.9 (a Deno or Node check on its accept rule, and a check that it agrees with `utils/loop/analysis.ts`); no key in any `EXPO_PUBLIC_*` |
| Sources | D §7 "Account and the guest session"; M §3.8, §3.9; round 2 §2 |

### S4 Me (wave 3)

The Me tab as drawn in the lab's slice 5 and final build, and the time-setting sheet Today also opens.

| | |
| --- | --- |
| Owns | `components/me/**`; `scenarios/me.tsx` |
| Must not touch | The notification planner, the store |
| Depends on | F4 |
| Hands over | `MeRegion`, `ClockSettingSheet` |
| Acceptance | Scenarios for the lab's `me` and `meSettings` stills, with their ids; the two bugs (#42, #51 empty dimensions; "120 years") each have a check that would have caught them (the profile write in `useCompleteOnboarding` is F4's: report there if the cause is upstream) |
| Sources | D §13, calls 24 to 28, 37 to 39; handover "Slice 5 as built"; traceability §3 |

### S5 Notifications (wave 3)

The planner wired to the device: scheduling, the ask, the categories and the response listener, the
purchase sequence.

| | |
| --- | --- |
| Owns | `components/notifications/**`; `utils/notifications/**`; `hooks/{use-notification-ask,use-notification-permission}.ts`; `scenarios/notifications.tsx` |
| Must not touch | The rules in `utils/loop/notification-plan.ts`; Today's sheets |
| Depends on | F4 |
| Hands over | `NotificationsHost`, `useNotificationAsk`, `useCanRemindLater`, `useNotificationPermission` |
| Acceptance | A pure `diffPlan(set, wanted)` with a check (what to cancel, what to schedule, a passed purchase reminder never set again); the device list's store has a check; copy names a time or a moment only (a check over the eight lines against the action, program, stage and partner words) |
| Sources | D §10; M §4.9; handover "Slice 6 as built"; `v1-revision-notifications.js` |

### S6 Paywall (wave 3)

One screen in five variants over the store's offerings, the soft offer, and the RevenueCat objects.

| | |
| --- | --- |
| Owns | `components/paywall/**`; `utils/paywall/**`; `hooks/use-store.ts`; `scenarios/paywall.tsx`; the RevenueCat dashboard objects (§9) |
| Must not touch | Routing and stamping (the shell does both); the sealed letter |
| Depends on | F4 |
| Hands over | `PaywallScreen`, `SoftOfferHost` |
| Acceptance | Scenarios for the five variants and each waiting block on and off (quotes, monthly, upgrade credit), from a fake offering; price tokens filled only from store strings (a check that no digit follows a currency sign in copy or fallbacks); with no offering the screen offers a way through, as today |
| Sources | D §11; M §4.7; round 3 §5; round 4 item 4; `docs/product/specs/paywall-and-pricing.md`; `v1-revision-offer.js` |

### S7 Letter and ending (wave 3)

The sealed letter after a purchase, the program moment, the letter given back, and the next-program
screen.

| | |
| --- | --- |
| Owns | `components/ending/**`; `components/table/{note-pose,seal-view,question-card,confetti,program-pose}`; `scenarios/ending.tsx` |
| Must not touch | The upgrade paywall (S6's variant; the shell routes to it) |
| Depends on | F4 |
| Hands over | `LetterWrite`, `ProgramMoment`, `LetterReturn`, `NextProgramRegion` |
| Acceptance | Scenarios for the lab's `letter`, `ending` and `endings` stills, with their ids; the moment's cue sheet is a pure function with a check; a second program starts from the first one's scores, shown from a fixture |
| Sources | D §11.5, §12, calls 19 to 23; handover "Slice 4 as built"; `v1-revision-ending.js` |

---

## 6. Contracts

Names and shapes here are binding. "Provisional" marks a shape chosen without being able to prove it
from reading; its slice may change it and must say so in its hand-back.

### 6.1 `types/domain.ts` (D0 writes it verbatim; frozen)

```ts
export type DimensionId = 'presence' | 'expression' | 'initiative' | 'resilience' | 'curiosity' | 'reliability'
export type Scores = Record<DimensionId, number>
export type RelationshipState = 'thriving' | 'drifting' | 'strained'
export type LivingSituation = 'cohabitants' | 'ldr' | 'separated'
export type ProfileKey = 'canonical' | 'ldr' | 'separated' | 'drifting' | 'ldr-drifting' | 'separated-drifting'
export type Intensity = 'easy' | 'moderate' | 'vulnerable'
export type Moment = 'solo' | 'presence' | 'conversation' | 'all'
export type FeedbackType = 'reaction' | 'feeling'
export type Feedback = 'noticed' | 'smiled' | 'talked' | 'nothing_yet' | 'lighter' | 'clearer' | 'not_sure'
export type SwapReason = 'not_for_us' | 'too_much' | 'already_do'
export type DayState = 'waiting' | 'active' | 'closed'
/** "YYYY-MM-DD": the device's local day, by the morning time (M 4.1). */
export type DayKey = string
/** "HH:MM", 24-hour. */
export type Clock = string
/** Local wall-clock time written as if it were UTC milliseconds. Every rule in utils/loop takes
 *  and returns this, as the lab does. Only `toWall` and `fromWall` know the device's zone. */
export type WallMs = number
/** ISO 8601 with offset, as Postgres writes a timestamptz. */
export type Instant = string
```

### 6.2 F1: `utils/supabase/api/*` (rows in camelCase; every function throws on error)

```ts
// runs.ts
export type RunRow = { id: string; programId: number; programName: string; profile: ProfileKey
  sequence: string[] /* 20 action ids */; status: 'active' | 'completed' | 'abandoned'
  enrolledOn: DayKey; enrolledAt: Instant; completedAt: Instant | null }
export const runsQueryKey: (userId: string) => readonly unknown[]
export function fetchRuns(userId: string): Promise<RunRow[]>                 // oldest first
export function insertRun(input: { userId: string; programId: number; programName: string
  profile: ProfileKey; sequence: string[]; enrolledOn: DayKey }): Promise<RunRow>

// completions.ts
export type CompletionRow = { id: string; runId: string; slot: number; actionId: string
  dimension: DimensionId; dayKey: DayKey; pulledForward: boolean; feedback: Feedback | null
  note: string | null; celebrationLine: string | null; completedAt: Instant }
export const completionsQueryKey: (userId: string) => readonly unknown[]
export function fetchCompletions(userId: string): Promise<CompletionRow[]>   // every run
export function insertCompletion(input: Pick<CompletionRow, 'runId' | 'slot' | 'actionId'
  | 'dimension' | 'dayKey' | 'pulledForward' | 'celebrationLine'>): Promise<CompletionRow>  // a repeat reads the row back
export function updateCompletion(id: string, patch: { feedback?: Feedback | null; note?: string | null }): Promise<void>

// days.ts
export type DayRowDb = { runId: string; dayKey: DayKey; state: DayState; slot: number
  remindAt: Instant | null; onItAt: Instant | null; closedBy: 'user' | 'notification' | null; oneMore: boolean }
export const daysQueryKey: (runId: string) => readonly unknown[]
export function fetchDays(runId: string): Promise<DayRowDb[]>
export function upsertDay(row: Partial<DayRowDb> & Pick<DayRowDb, 'runId' | 'dayKey' | 'slot'>): Promise<DayRowDb>

// swaps.ts
export type SwapRow = { runId: string; slot: number; originalActionId: string
  replacementActionId: string; kind: 'backup' | 'alternate'; reason: SwapReason | null; createdAt: Instant }
export function fetchSwaps(runId: string): Promise<SwapRow[]>
export function insertSwap(input: Omit<SwapRow, 'createdAt'> & { programId: number; profile: ProfileKey }): Promise<SwapRow>  // the trigger rewrites the sequence

// profile.ts
export type ProfileRow = { id: string; livingSituation: LivingSituation | null
  relationshipState: RelationshipState | null; blindspotDimension: DimensionId | null
  baselineScores: Scores | null; relationshipAgeMonths: number | null; onboardingCompletedAt: Instant | null
  onboardingFreeText: string | null; sealedLetter: string | null; sealedLetterAt: Instant | null
  sealedLetterOpenedAt: Instant | null; sealedLetterAskedAt: Instant | null; morningTime: Clock
  morningTimeChangedOn: DayKey | null; eveningTime: Clock; offersOptIn: boolean; notificationAsks: number
  softOfferSeenAt: Instant | null; paywallFirstSeenAt: Instant | null
  subscriptionStatus: 'free' | 'paid'; createdAt: Instant }
export const profileQueryKey: (userId: string) => readonly unknown[]
export function fetchProfile(userId: string): Promise<ProfileRow | null>
export function updateProfile(userId: string, patch: Partial<Omit<ProfileRow, 'id' | 'createdAt'>>): Promise<ProfileRow>

// event-queue.ts
export type MilestoneEvent = { id: string; type: 'stage_complete' | 'program_complete'; runId: string; slot: number; createdAt: Instant }
export function fetchPendingEvents(userId: string): Promise<MilestoneEvent[]>
export function acknowledgeEvents(ids: string[]): Promise<void>

// account.ts
export function deleteAccount(): Promise<void>                // rpc delete_account()
export function emailInUse(email: string): Promise<boolean>   // rpc email_in_use(); provisional
```

### 6.3 F2: `utils/loop/*`

Every `LOOP` export keeps its name and argument names; the lab file is the reference for the ones
not written out. Times are `WallMs`.

```ts
// types.ts
export type Settings = { morning: Clock; evening: Clock; morningChangedOn: DayKey | null }
export type Entitlements = { loading: boolean; premium: boolean; programs: number[]; everPurchased: boolean }
export type Access = 'open' | 'locked' | 'pending'
export type LoopAction = { id: string; intensity: Intensity; feedbackType: FeedbackType; dimension: DimensionId }
export type LoopCompletion = { slot: number; dayKey: DayKey; dimension: DimensionId }
export type LoopRun = { programId: number; enrolledOn: DayKey; sequence: LoopAction[]; completions: LoopCompletion[] }
export type DayRow = { state: DayState; remindAt: WallMs | null; onItAt: WallMs | null; oneMore: boolean }
export type TodayView =
  | { kind: 'no-program' } | { kind: 'pending' } | { kind: 'complete' }
  | { kind: 'locked'; slot: number; doneSlot: number }
  | { kind: 'card'; slot: number; state: DayState; remindAt: WallMs | null; carried: boolean; pulled: boolean }
  | { kind: 'done'; slot: number; canOneMore: boolean; opensPaywall: boolean; nextSlot: number | null; final: boolean }
export type TileState = 'done' | 'current' | 'later'
export type Position = { n: number; stage: 1 | 2 | 3 | 4; tiles: { n: number; state: TileState }[]; thisWeek: number; target: number }
export type ProgramShape = { id: number; primary: DimensionId; supporting: DimensionId
  eligibility: RelationshipState[]; minCompleted: number; reason: string | null }
export type NotificationType = 'morning' | 'reminder' | 'evening' | 'stillHere' | 'day1' | 'day3' | 'day7' | 'day30' | 'launchEnding'
export type PlanItem = { type: NotificationType; at: WallMs; key: DayKey; date?: DayKey }
export type PaywallTrigger = 'soft' | 'gate' | 'finished' | 'reminder'
export type PaywallVariant = 'soft' | 'launch' | 'standard' | 'return' | 'upgrade'
export type EndStep = { step: 'moment' | 'letter' | 'pending' | 'choose' | 'upgrade' } | { step: 'start'; programId: number }

// time.ts
export function toWall(d: Date): WallMs
export function fromWall(ms: WallMs): Date
export function keyOf(ms: WallMs): DayKey
export function msOfKey(key: DayKey): WallMs
export function addDays(key: DayKey, n: number): DayKey
export function clock(hhmm: Clock): string                     // "09:00" to "9:00"

// the ones two slices meet at
export function dayKey(now: WallMs, s: Settings, enrolledOn: DayKey | null): DayKey
export function nextMorning(now: WallMs, s: Settings, enrolledOn: DayKey | null): WallMs
export function profileKey(living: LivingSituation, state: RelationshipState, hasSequence: (k: ProfileKey) => boolean): ProfileKey
export function resolveAccess(i: { slot: number; programId: number; entitlements: Entitlements }): Access
export function canStart(i: { programId: number; priorRuns: number; entitlements: Entitlements }): Access
export function today(i: { run: LoopRun | null; days: Record<DayKey, DayRow>; key: DayKey; access: (slot: number) => Access }): TodayView
export function position(i: { view: TodayView; run: LoopRun; key: DayKey; target: number; earlier: LoopCompletion[] }): Position
export function scores(i: { baseline: Scores; completions: { dimension: DimensionId }[]
  steps: { perAction: number; completionBonus: number }; completedPrimaries: DimensionId[] }): Scores
export function celebrationLine(i: { slot: number; carried: boolean; action: LoopAction
  pools: Record<string, string[]>; recent: string[]; noRepeat: number; pick: (l: string[]) => string }): { pool: string; line: string }
export function swapTarget(entry: { backup: string; alternate: string }, sequenceIds: string[]): string | null
export function notificationPlan(i: { now: WallMs; key: DayKey; view: TodayView; row: DayRow | null
  settings: Settings; enrolledOn: DayKey; allowed: boolean; sentToday: number
  lock: null | { anchorKey: DayKey; offers: boolean; launch: boolean; launchEnds: DayKey | null; sent: NotificationType[] } }): PlanItem[]
export function notificationOpens(type: NotificationType): 'today' | 'paywall' | 'return'
export function paywallVariant(i: { trigger: PaywallTrigger; launch: boolean; firstSeenOn: DayKey | null; key: DayKey }): PaywallVariant
export function programEndStep(i: { momentSeen: boolean; letter: { sealed: boolean; opened: boolean }
  entitlements: Entitlements; completedIds: number[] }): EndStep
export function rankPrograms(i: { programs: ProgramShape[]; state: RelationshipState; scores: Scores
  completedIds?: number[]; prefer?: number[] }): ProgramShape[]
```

### 6.4 F3: content

```ts
// utils/sanity/types/*
export type Stage = { theme: string; intent: string; intensity: Intensity }
export type Program = { programId: number; name: string; primaryDimension: DimensionId
  supportingDimension: DimensionId; eligibilityCriteria: RelationshipState[]; minCompletedPrograms: number
  nextPrograms: number[]; reasonInDifficulty: string | null; stages: [Stage, Stage, Stage, Stage] }
export type Action = { actionId: string; title: string; description: string; rationale: string
  sources: string[]; dimension: DimensionId; moment: Moment; intensity: Intensity
  estimatedMinutes: number; feedbackType: FeedbackType }
export type ProgramSequence = { programId: number; profile: ProfileKey
  slots: { action: string; backup: string; alternate: string }[] }   // 20, action ids
export type Dimension = { id: DimensionId; name: string; description: string
  bands: { min: number; max: number; label: string; copy: string }[] }
export type OnboardingQuestion = { key: string; title: string; dimension: DimensionId | null
  isBlindSpot: boolean; isOpenText: boolean
  options: { value: string; label: string; score: number | null; mapsToDimension: DimensionId | null }[] }
export type OnboardingContent = { questions: OnboardingQuestion[]   // the 13 cards, then the free text
  keys: { living: string; state: string; months: string; openText: string } }

// hooks (each a useQuery over a fetcher in utils/sanity/api; keys start ['sanity', ...])
export function useAppConfig(): UseQueryResult<{ dimensions: Dimension[]
  scoreSteps: { perAction: number; completionBonus: number } }>
export function usePrograms(): UseQueryResult<Program[]>
export function useActions(): UseQueryResult<Record<string, Action>>          // all 107, by actionId
export function useSequences(programId: number | null): UseQueryResult<ProgramSequence[]>
export function useOnboardingContent(): UseQueryResult<OnboardingContent>
export function useCopy(): Copy                                               // never undefined
```

`Copy` is one object, each CMS value merged over its fallback leaf by leaf (an empty or missing value
takes the fallback). Its shape follows the Studio's `v1:` sections exactly, so a line is found by
its CMS path:

| `Copy.` | Sections (CMS source) |
| --- | --- |
| `chrome` | `config.chrome`: tab labels, continue, back, close, retry, loading, effort words |
| `formats` | `config.formats`: `stageLine`, `meta` |
| `today` | `todayPage`: `position`, `moments`, `states`, `whenSheet`, `swap`, `feedback`, `celebrationLines`, `nextCard`, `locked`, `programEnd`, `programScreen`, `notifications`, and the kept card hints |
| `paywall` | `paywallPage`: `body`, `variants.{soft,launch,standard,return,upgrade}`, `sealedLetter`, `reminders`, `legal`; `variants.soft.waitSeconds` is round 4's wait |
| `me` | `profilePage`: `progress`, `identity`, `settings`, `account`, `kept` |
| `onboarding` | `onboardingFlow`: `welcome`, `setup`, `intro`, `quiz`, `freeText`, `results`, `account`, `signIn` |

`utils/content/format.ts`: `stageTitle(copy: Copy, n: number, theme: string): string` and
`actionMeta(copy: Copy, a: Action): string`. Nothing else composes "Stage N · Theme".

### 6.5 F5: shared parts (`components/ui/*`)

```ts
// spider.tsx: one chart for Results, Today, Me, the paywall's baseline and the program moment
export type SpiderProps = { dimensions: { id: DimensionId; name: string }[]; scores: Scores
  size?: number                       // 300; Today's Done card passes 160
  labels?: boolean; printed?: boolean // names at the points; each score printed at its point
  gains?: Partial<Scores>             // "+6" beside the score, in success green
  ghost?: Scores | null; ghostLabel?: string   // the dashed outline and its legend
  mark?: DimensionId | null; markLabel?: string   // the one Start here marker
  step?: { dimension: DimensionId; from: number; to: number } | null  // the point steps outward, the number counts up
  draw?: boolean; active?: boolean    // plays the draw when `active` turns true
  accessibilityLabel: string }
// stage-tiles.tsx, stage-row.tsx
export type StageTilesProps = { tiles: { n: number; state: TileState }[]
  variant: 'today' | 'program'        // today: all five are pieces; program: later tiles are flat
  locked?: boolean; justDone?: number | null
  onPressDone?: (n: number) => void; label: (n: number, state: TileState) => string }
export type StageRowProps = { title: string; intent: string; intensity: Intensity
  intensityWord?: string              // only on the locked form
  tiles: StageTilesProps['tiles']; locked?: boolean; lockLabel?: string
  onPressDone?: (n: number) => void; tileLabel: StageTilesProps['label'] }
// clock-stepper.tsx, number-stepper.tsx: minus, a typed field, plus
export type ClockStepperProps = { value: Clock; onChange(next: Clock): void
  step?: number /* minutes, 15 */; avoid?: Clock | null
  accept?: (typed: Clock) => boolean  // the sheet's own limits; a refused time puts the old one back
  labels: { earlier: string; later: string; field: string } }
export type NumberStepperProps = { value: number; min: number; max: number; unit: string
  onChange(next: number): void; labels: { fewer: string; more: string; field: string } }
// the small ones
export type SegmentedProps<T extends string> = { label: string; options: { value: T; label: string }[]
  value: T | null; onChange(v: T): void }
export type NoticeProps = { text: string }                       // a line that rises in place; no floating toast
export type LinedFieldProps = { value: string; onChange(t: string): void; placeholder: string
  limit: number; accessibilityLabel: string; counter?: (left: number) => string }
export type LetterPaperProps = { date: string; title: string; text: string; privacy?: string }
export type ScoreDeltaProps = { name?: string; from: number; to: number; tone: 'success' | 'mint' }
export type SheetHeaderProps = { title: string; sub?: string }
```

`ThemedText` variants after F5: `todayTitle`, `display`, `subhead`, `overline`, `body`, `meta`, and
the control styles `button`, `label`, `ledgerNumber` (D §6). Sheets stay state-driven: the existing
`Sheet({ open, onClose, accessibilityLabel, field?, locked?, children })`, rendered by the screen
that owns it, inside its region (as `FutureWeekSheet` was on `master`). Provisional: if a sheet
inside a region fails under the camera, F4 adds an overlay portal and says so.

### 6.6 F4: the shell, the hooks, the stubs

```ts
// components/shell/nav.tsx. Real in F4
export type NavIntent = { kind: 'didIt' }             // the evening notification's Did it
export type FullScreen = { screen: 'paywall'; variant: PaywallVariant; presentation: 'full' | 'over' }
  | { screen: 'letterWrite' } | { screen: 'moment'; runId: string } | { screen: 'letterReturn' }
export type AppNav = {
  region: RegionId; full: FullScreen | null
  goToday(): void; goMe(): void
  openProgram(): void; closeProgram(): void           // the pan to and from `board`
  /** Picks the variant (paywallVariant), stamps soft_offer_seen_at or paywall_first_seen_at
   *  (a reminder's first sight stamps the day the lock began), and raises the screen. */
  openPaywall(trigger: PaywallTrigger): void
  closePaywall(): void                                // the close icon and "Not now"
  purchased(): void                                   // after a purchase or a restore that changed access:
                                                      // the letter once (afterPurchase), then on to Today or the ending
  closeLetter(): void                                 // after Seal it or Skip
  /** What follows action 20, one step at a time (programEndStep): the moment, the letter, then the
   *  `next` region, the upgrade paywall, or straight into a held program. Skips what was seen. */
  openEnding(): void
  openDoneAction(target: { runId: string; slot: number }): void
  openClockSetting(which: 'morning' | 'evening'): void
  handleNotification(type: NotificationType, action?: 'didIt' | 'notToday'): void
  intent: NavIntent | null; consumeIntent(): void
}
export function useAppNav(): AppNav
// components/shell/full-screen-frame.tsx: every full screen is drawn in one
export function FullScreenFrame(p: { onClose?: () => void /* absent: no way back */
  night?: boolean; footer?: ReactNode; children: ReactNode }): ReactNode
// components/shell/use-stillness.ts: true once nothing has touched the screen for `ms` while armed
export function useStillness(ms: number, armed: boolean): boolean
```

```ts
// hooks/use-loop.ts. Real in F4. The one derived picture of the user
export type Run = RunRow & { completions: CompletionRow[]; swaps: SwapRow[] }
export type Loop = {
  status: 'loading' | 'error' | 'ready'
  now: WallMs; key: DayKey                    // re-read at the morning boundary and on foreground
  run: Run | null                             // the run in hand: the active one, else the latest completed
  history: Run[]                              // earlier runs, oldest first
  row: DayRow                                 // today's; { state: 'waiting' } when there is none
  view: TodayView; position: Position | null
  program: Program | null
  action(slot: number): Action | null         // the run's sequence, read live from the CMS by id
  scores: Scores | null; baseline: Scores | null
  startScores: Scores | null                  // where this run started: the moments' dashed outline
  entitlements: Entitlements; access(slot: number): Access
  settings: Settings; profile: ProfileRow | null
}
export function useLoop(): Loop

// hooks/use-loop-actions.ts. Real in F4. Each writes, then refreshes the queries useLoop reads
export type DidItResult = { completion: CompletionRow; line: string
  milestone: 'stage' | 'program' | null; beat: 'full' | 'short' }
export type LoopActions = {
  onIt(o?: { remindAt?: WallMs | null }): Promise<void>      // Active; stamps on_it_at
  remind(remindAt: WallMs | null): Promise<void>
  notToday(by?: 'user' | 'notification'): Promise<void>      // Closed
  didIt(): Promise<DidItResult>                              // never optimistic; picks and stores the line
  saveFeedback(completionId: string, feedback: Feedback | null): Promise<void>
  saveNote(completionId: string, note: string | null): Promise<void>
  oneMore(): Promise<void>                                   // one_more set, state back to waiting
  swap(reason: SwapReason | null): Promise<{ replacement: Action; left: number }>
}
export function useLoopActions(): LoopActions

// the rest of hooks/. Real in F4
export function useEntitlements(): Entitlements & { managementUrl: string | null }
export const customerInfoQueryKey: readonly unknown[]        // S6 invalidates it after a purchase
export function useSettings(): { settings: Settings & { offers: boolean }; changedToday: boolean
  setMorning(t: Clock): Promise<void>; setEvening(t: Clock): Promise<void>; setOffers(on: boolean): Promise<void> }
export type Account = { via: 'apple' | 'google' | 'email' | 'guest'; email: string | null
  confirmed: boolean; hidden: boolean }                      // provisional until S3b's spike
export function useAccount(): Account | null
export function useLetter(): { text: string | null; sealedAt: Instant | null; openedAt: Instant | null
  asked: boolean; seal(text: string): Promise<void>; skip(): Promise<void>; markOpened(): Promise<void> }
export function useMilestones(): { pending: MilestoneEvent[]; acknowledge(ids: string[]): Promise<void> }
export type NextOffer = { state: RelationshipState
  recommended: { program: Program; reason: string } | null
  others: { program: Program; reason: string }[]; locked: { program: Program; toGo: number }[] }
export function useNextOffer(state?: RelationshipState): NextOffer   // ranked on today's scores
export type OnboardingResult = { scores: Scores; blindspot: DimensionId | null; living: LivingSituation
  state: RelationshipState; togetherMonths: number; freeText: string | null; programId: number }
export function useCompleteOnboarding(): (r: OnboardingResult) => Promise<void>  // the profile, then the run
export function useEnrol(): (i: { programId: number; state?: RelationshipState }) => Promise<void>
export function useSignOut(): UseMutationResult<void, Error, void>
export function useDeleteAccount(): UseMutationResult<void, Error, void>
export function useNow(): WallMs
```

**The stubs.** F4 creates each file with this export and a body that renders the slice's name (or
returns a fixed value). The file then belongs to the slice in the last column, which makes it real
without touching the shell. These, plus `ScreenShell`, are the only cross-slice imports allowed.

```ts
// S1  components/today/today-region.tsx
export function TodayRegion(p: { fresh: boolean; onArrived(): void }): ReactNode
// S2  components/program/{program-region,program-screen,other-programs-sheet,done-action-sheet}.tsx
export function ProgramRegion(): ReactNode                     // the live form, on `board`
export type ProgramScreenProps = { form: 'live' }
  | { form: 'locked'; program: Program; reason: string; starting?: boolean; onStart(): void; onSeeOthers(): void }
export function ProgramScreen(p: ProgramScreenProps): ReactNode   // draws its own pinned foot
export function OtherProgramsSheet(p: { open: boolean; onClose(): void; title: string
  rows: { program: Program; reason: string }[]                 // ranking order, each in its dimension's colours
  locked?: { program: Program; label: string }[]              // last, flat and grey
  onPick(programId: number): void }): ReactNode
export function DoneActionSheet(p: { target: { runId: string; slot: number } | null; onClose(): void }): ReactNode
// S3a components/scenes/onboarding-scene.tsx (stub: the dev door)
export function useOnboardingScene(o: { controller: StageController; onComplete(): void }): { hud: StageHud; regions: ReactNode }
// S3b components/onboarding/account/{account-step,sign-in-flow}.tsx, hooks/{use-analysis,use-auth-link}.ts
export function AccountStep(p: { result: OnboardingResult; onDone(): void; onSignIn(): void
  registerBack?(h: (() => boolean) | null): void }): ReactNode  // onDone: a settled user, enrolled
export function SignInFlow(p: { onSignedIn(): void; onBack(): void }): ReactNode
export type AnalysisInput = { scores: Scores; state: RelationshipState; living: LivingSituation
  freeText: string | null; answers: { question: string; answer: string; dimension: DimensionId | null }[]
  blindSpot: DimensionId | null; togetherMonths: number; primary: DimensionId; top: DimensionId
  fallback: string; programNames: string[]; timeoutMs: number }
export function useAnalysis(input: AnalysisInput | null, cached?: string | null): { status: 'loading' | 'ready' | 'fallback'; text: string }
export function useAuthLink(): void                            // mounted once by the shell: goodpartner://
// S3b utils/supabase/api/auth.ts (F4 stubs the new ones to reject; signOut and the two id-token calls exist)
export function ensureGuestSession(): Promise<string /* user id */>
export function linkApple(): Promise<AuthOutcome>; export function linkGoogle(): Promise<AuthOutcome>
export function claimEmail(email: string): Promise<AuthOutcome>
export function sendSignInEmail(email: string): Promise<void>
export function verifyEmailCode(email: string, code: string): Promise<AuthOutcome>
export function resendConfirmation(): Promise<void>            // the Me tab's "Send the link again"
export type AuthOutcome = { kind: 'linked' | 'signedInExisting' | 'needsCode' | 'cancelled' }
// S4  components/me/{me-region,clock-setting-sheet}.tsx
export function MeRegion(): ReactNode
export function ClockSettingSheet(p: { which: 'morning' | 'evening' | null; onClose(): void }): ReactNode
// S5  components/notifications/notifications-host.tsx, hooks/use-notification-{ask,permission}.ts
export function NotificationsHost(): ReactNode                 // mounted once: planner, listener, the ask sheet
export function useNotificationAsk(): { due: boolean; ask(): Promise<'granted' | 'denied' | 'notNow'> }  // stub: not due
export function useCanRemindLater(): boolean                   // false once two are set for today's key; stub: true
export function useNotificationPermission(): { status: 'granted' | 'denied' | 'undetermined'
  request(): Promise<boolean>; openSettings(): void }
// S6  components/paywall/{paywall-screen,soft-offer-host}.tsx
export function PaywallScreen(p: { variant: PaywallVariant; presentation: 'full' | 'over'
  onClose(): void; onPurchased(): void }): ReactNode           // stub: two buttons
export function SoftOfferHost(): ReactNode                     // mounted on the home scene; calls nav.openPaywall('soft')
// S7  components/ending/{letter-write,program-moment,letter-return,next-program-region}.tsx
export function LetterWrite(p: { onDone(): void }): ReactNode
export function ProgramMoment(p: { runId: string; onContinue(): void }): ReactNode   // acknowledges program_complete
export function LetterReturn(p: { onContinue(): void }): ReactNode
export function NextProgramRegion(): ReactNode                 // the `next` region; starts with useEnrol, then nav.goToday
```

**Who calls what across slices** (all through the contracts above):

| Moment | Caller | Contract |
| --- | --- | --- |
| The pill on Today | S1 | `nav.openProgram()` |
| A done tile, on Today or the program screen | S1, S2 | `nav.openDoneAction` |
| The first "I'm on it" | S1 | `useNotificationAsk()`, then `actions.onIt` |
| Later today when two are already set, or permission is refused | S1 | `useCanRemindLater()`, `useNotificationPermission()` |
| "Next · tomorrow at 9:00"; the Me tab's time rows | S1, S4 | `nav.openClockSetting` |
| One more today at action 5 with no access; "Continue my program" | S1, S2 | `nav.openPaywall('gate')` |
| Still on action 1's Done card for the CMS wait | S6 | `useStillness`, `nav.openPaywall('soft')` |
| A purchase | S6 | `nav.purchased()`; the shell opens `LetterWrite` once |
| The Feedback closes at action 20; "Choose your next program" | S1 | `nav.openEnding()` |
| A notification is tapped | S5 | `nav.handleNotification`; S1 reads `nav.intent` |
| Step 7 and step 8 of onboarding | S3a | `ProgramScreen`, `OtherProgramsSheet`, `AccountStep`, `SignInFlow`, `useAnalysis` |
| The next-program screen's other programs | S7 | `OtherProgramsSheet`, `useNextOffer` |
| "Send the link again", delete account, sign out | S4 | `resendConfirmation`, `useDeleteAccount`, `useSignOut` |

`momentSeen` is "no unacknowledged `program_complete` event for the run". The first "Not today" ever
is a device flag in `utils/local` (provisional; a count of closed rows is the alternative).

---

## 7. Concurrency and merge order

| Safe together | Because |
| --- | --- |
| F1, F2, F3, F5 | Disjoint paths (§4.1); each imports only `types/domain.ts` from outside itself |
| S1, S2, S3a, S3b, S4, S5, S6, S7 | Disjoint paths; they meet at files F4 already created |

| Not safe together | Because |
| --- | --- |
| D0 with anything | It deletes what the others would compile against |
| F4 with anything | It adapts every foundation and creates every stub |
| Two slices on the local database, the `revision` dataset, Metro or the simulator | One of each exists (§3.7, §3.8) |

Merge order into `feat/v1-app`, each a merge commit, with the three checks run after each:

1. D0.
2. F2, F5, F1, F3 (any order; this one lets F1 and F3 be checked against `check:db` and
   `check:content` last).
3. F4.
4. S2, S1, S4, S5, S6, S7, S3a, S3b. Any order is conflict-free by ownership. This one puts the
   contract providers before their heaviest users and the riskiest (auth) last.
5. Wave 4 (§10).

A slice's worktree is `.claude/worktrees/v1-<slice>`, branch `feat/v1-<slice>`, cut from
`feat/v1-app` at the merge its wave waits on, made with the ledger's worktree helper (it copies
`node_modules`, the env files and sets the dataset to `revision`).

---

## 8. Motion and feel

Rules that bind, by pointer. Values are the builder's within them (D §16).

1. **The five Ledge rules:** nothing loops on an idle control; overshoot only on objects that land;
   never animate a loss; everything over 200 ms can be skipped; a Reduce Motion form for each
   (`docs/design/ledge/handover.md`, "Rules every screen follows", "Celebrations").
2. **The ladder and the budgets:** `docs/design/ledge/feel/feel-profile.md` (T0 to T4, haptics and
   Reduce Motion policy). **Named effects, tokens and timelines:**
   `docs/design/ledge/feel/effects-catalog.md`; cite an effect by its name. Beat sheets:
   `feel/flows/{onboarding,today,celebrations-profile}.md`, read through this revision's changes.
3. **Once-a-day moments get a show** (the developer's standing preference: scenes and objects with
   anticipation and weight, like a game, not app slides): the card dealt on arrival and on One more
   today; the beat of Did it (round 3 §3's table is the timeline: 1.2 s, tap anywhere skips, haptics
   `press`, `thud`, `success`, `tap`, a short form for the day's second, mint, white and the accent
   only); the score stepping outward when the Feedback closes; the stage moment at 5, 10 and 15; the
   program moment; the seal and the letter coming back; the graph drawing on Results.
4. **Motion seen many times in a row stays quick and plain**, even below the design system's
   default: the 13 question swaps (a plain cross-slide at the short duration, 350 ms to move on),
   sheets, steppers, tile presses, the tab pan.
5. **Between screens:** regions move by the camera (`Motion.camera.tabPan`); a full screen rises and
   has its own close or none; the night ground is for Welcome and the program moment only
   (`controller.setNight`).
6. **Where numbers live:** shared tokens in `constants/motion.ts` (frozen); a slice's own in its
   `motion.ts`. A timeline with more than two cues is a pure function with a check, as
   `stamp-pose.ts` and `program-pose.ts` are. `components/dev/time-scale.tsx` slows the app to look.
7. **What cannot be judged without a device** is said in the hand-back, not guessed: the burst, the
   haptics, the deal's weight.

---

## 9. Services and environment

Nothing here is done by a wave 1 to 3 slice unless its row says so. "Agents" means at integration,
logged in the ledger first.

| What | Who | How | Slice |
| --- | --- | --- | --- |
| Local Supabase: reset, auth config | Agents | `supabase start`, `supabase db reset` from the repo root | F1 only |
| Remote Supabase: the migration | Agents (destructive, allowed: nothing is in public use) | `supabase db push` against the linked project | Wave 4, F1's files |
| Remote auth: anonymous sign-ins, manual linking, six-digit code, the two email templates | Agents if the CLI is logged in (`supabase config push`); else owner, in the dashboard | `[remotes.production]` in `config.toml` | Wave 4, F1's files |
| Remote email delivery beyond the built-in limit | Owner only | Custom SMTP in the dashboard | Before external testers |
| Edge function `results-analysis` | Agents | `supabase functions deploy results-analysis` | Wave 4, S3b's files |
| `ANTHROPIC_API_KEY` function secret | Owner only (holds the key) | `supabase secrets set ANTHROPIC_API_KEY=…` | Until set, Results shows the fallback line |
| Sanity `revision`: content and copy | Agents | From `studio-gp/`: `APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token` (dry run first) | F3, then wave 4's content pass |
| Sanity schema deploy | Agents | `npx sanity schema deploy` | F3, wave 4 |
| Sanity `production` | Nobody | The import refuses it | Release cut-over is a later decision |
| RevenueCat: entitlements `premium`, `program_1` to `program_8`; offerings `launch` and `standard` with packages and the `launchEnds`, `headline` metadata | Agents | The RevenueCat MCP tools (one project) | S6 |
| Store products: the subscription group (annual launch, annual standard, monthly), eight non-consumables, prices | Owner only (App Store Connect, Play Console). Until then S6 attaches Test Store products | | S6 lists what is missing |
| EAS environment: `EXPO_PUBLIC_SANITY_DATASET=revision` on development, preview, production | Agents if `eas` is logged in | `eas env:push <env> --path .env.local` | Wave 4 |
| A new native build | Owner | `npm run testflight` (interactive the first time) | After wave 4 |

**No native change is needed.** The deep-link scheme `goodpartner` is already in `app.json` and in
the allowed redirect list; notification categories are registered at run time; no module is added.
The current development client runs this build. A TestFlight build is needed only to ship it.

---

## 10. Verification

### Without a device, in every slice

| Proof | Command or place | Who |
| --- | --- | --- |
| Types, React rules, pure rules | `npm run typecheck`, `npm run lint`, `npm run check` | Every slice |
| The database | `npm run check:db` | F1, then `feat/v1-app` only |
| The content | `npm run check:content` | F3, then `feat/v1-app` only |
| The states of a screen | A scenario per lab still, same id, in `components/dev/scenarios/<slice>.tsx`, rendered from F4's fixtures in the sandboxed query client | Waves 2 and 3 (compiled, not looked at) |
| The lab's own checks stay true | `node --test docs/design/ledge/v1-revision-loop.check.mjs` | F2, wave 4 |

A fixture is a named user state (`first`, `waiting`, `active`, `closed`, `done`, `doneNoMore`,
`carried`, `stageOneDoneFree`, `locked`, `subscriberMid`, `oneShot`, `lapsed`, `finished`,
`secondProgram`), seeding the run, completions, day row, profile, entitlements and the clock.

### On `feat/v1-app`, wave 4, in this order

1. Merge check: the three checks, `check:db`, `check:content`.
2. Content pass: every `constants/copy-gaps/*.ts` line into the schema and `revision`; the gap files
   end empty. Schema pass: `supabase/pending/*.sql` into one second migration; `check:db`.
3. Services: the remote rows of §9.
4. Simulator smoke: one Metro, one simulator. `npm run capture:ui` over every scenario, light and
   dark, into `docs/design/screenshots/`; then by hand through the dev door: onboarding to an Active
   first action, Did it, the Feedback, One more today, action 5, the locked card, a Test Store
   purchase, the letter, action 6, and a fixture at action 20 through the moment to a second program.
5. Three review passes over the screenshots against the lab's stills, each its own agent: **UI**
   (layout, type roles, tokens, dark), **UX** (states, routing, what a tap opens, accessibility
   labels, Reduce Motion), **copy** (every line against the CMS and D §5). Findings are fixed on
   `feat/v1-app`.
6. Docs pass: `CLAUDE.md`, `docs/flows.md`, `docs/commands.md`, `docs/status.md`,
   `docs/release-smoke-checklist.md`; each slice spec's "As built".
7. Final review, then merge to `master`.

### Left for the device pass

How the beat, the burst, the deal and the haptics feel; real notification delivery, the evening
actions and the background Not today; the system permission prompt; Sign in with Apple and Google
linked onto a guest; the emailed link opened on the phone and the code typed from a laptop's mail; a
sandbox purchase, restore and a lapsed subscription; the keyboard over the free text, the note and
the letter; the day rolling over at the morning time.

---

## 11. The specs to write next

One per slice, `docs/superpowers/specs/2026-12-05-v1-app-build-NN-<slice>.md`, each from §5 and §6
here. A spec may tighten a contract; it may not change one without amending this file.

| File | Scope |
| --- | --- |
| `01-ground.md` | D0. The deletion list as commands, the keep list, the placeholder shell. `types/domain.ts`. What `content.check.mjs` and the dev gallery are trimmed to. |
| `02-database.md` | F1. The migration table by table with triggers and RLS, the seed users, every `loop_smoke_test.sql` case. `database.ts` and the api functions of §6.2. The auth config and templates. |
| `03-rules.md` | F2. Module by module: signature, the lab function it ports, the lab cases it carries. The `WallMs` rule and the two zone functions. Round 4's wait. |
| `04-content.md` | F3. Types, GROQ and fetchers; the `Copy` type and merge; fallbacks. The `onboardingFlow.steps` restructure and what leaves the schema. `check:content` and the copy check. |
| `05-parts.md` | F5. The text style table as classes. Each part: props, states, the lab part it is drawn from. Icons and tokens added. |
| `06-shell.md` | F4. The stage and scenes, the full-screen host and its routing table. Every hook and mutation with its queries and invalidations. Fixtures, the gallery, the dev door, the stubs. |
| `07-today.md` | S1. State by state from `today()`: layout, controls, sheets. The beat's timeline, the Feedback, Done in round 4's order, the stage moment. Swaps, the locked card, the rest state. |
| `08-program-screen.md` | S2. The two forms row by row. The other-programs sheet and its colours. The done-action sheet and editing a note. |
| `09-onboarding.md` | S3a. The flow machinery kept and cut. Steps 1 to 7 screen by screen with their motion. SQLite resume and the analysis cache. |
| `10-account.md` | S3b. The spike and its two outcomes. Guest, link, claim, sign-in, code, deep link, as one state machine. The edge function: prompt, limits, rejection, secret. |
| `11-me.md` | S4. The tab top to bottom, its sheets, sign out and delete. The two bugs: reproduce, cause, check. |
| `12-notifications.md` | S5. From plan to device: diff, schedule, the stored list, categories, the listener, cold start. The ask and its two tries. The purchase sequence and what a tap opens. |
| `13-paywall.md` | S6. The shared body and five variants from `paywallBlocks`. Offerings, packages, price tokens, purchase and restore. The soft offer's stillness. The RevenueCat objects. |
| `14-letter-and-ending.md` | S7. The letter written and sealed. The moment's cue sheet. The letter returned. The next-program screen and starting a second run. |
| `15-integration.md` | Wave 4. The merge runbook, the content and schema passes, the services, the capture run, the three reviews, the docs pass. |

---

## 12. Risks and open questions

Each has the default built unless someone says otherwise.

| # | Risk or question | Default |
| --- | --- | --- |
| 1 | The app does not run between D0 and the last wave 3 merge (ledger ruling 2). | Accepted. Each slice still ends green, and the dev door gives a way in from F4 on. |
| 2 | Nothing is looked at until wave 4: no slice may use the simulator. | One scenario per lab still, the capture run and three review passes in wave 4. This is the largest risk to how it looks; budget wave 4 accordingly. |
| 3 | What `updateUser({ email })` returns for a guest on a taken address (D §7). | S3b spikes it first. F1 ships `email_in_use()` so the fallback needs no later migration. It answers whether an address has an account: kept to authenticated callers, and worth the owner's eye. |
| 4 | The remote project's `otp_length` is 8; the design's code is six digits. | F1 sets 6 in `[remotes.production]`. |
| 5 | Supabase's built-in mail is rate-limited to a handful an hour. Email sign-in will not survive external testers without SMTP. | Owner sets SMTP before external testing (§9). Not needed for the build. |
| 6 | The edge function cannot import from `good-partner/src`. | S3b keeps a copy of the accept rule in the function and a check that both agree. |
| 7 | "Not today" from the notification without opening the app may need a background task module on one platform, which is a native change. | Built with `opensAppToForeground: false` and a module-scope listener. If the device pass shows it unreliable, one constant makes it open the app. |
| 8 | Sheets inside a region, and full screens over the stage, were not exercised in this combination. | As §6.5: `Sheet` in the region, full screens in the HUD overlay. F4 proves both on stubs before wave 3 is cut. |
| 9 | The program moment as a full screen over the stage, not on the `board` region as the old finale was. | A full screen (`FullScreenFrame night`). S7 may use the camera if it keeps `ProgramMoment`'s props. |
| 10 | S1 and S3a are the largest slices. | Each spec plans two serial parts in one worktree. |
| 11 | Time zones and daylight saving against a day key computed on the device. | The `WallMs` rule (§6.1): rules never see a zone; `remind_at` and `on_it_at` cross as instants in F4's adapters, which have a check across a clock change. |
| 12 | "Never bought anything" must come from the store. | `everPurchased` is RevenueCat's `allPurchasedProductIdentifiers` being non-empty; F4. With no RevenueCat key access is open (M §4.7), so locked states are reached in development through the dev panel's entitlement override. |
| 13 | Store products do not exist yet. | S6 builds against a fake offering and the Test Store. Product ids are provisional: `gp_annual_launch`, `gp_annual_standard`, `gp_monthly`, `gp_program_1` to `gp_program_8`. |
| 14 | The anonymous-user sweep needs pg_cron on the remote plan. | A pg_cron job in the migration. If the extension is unavailable, the job is skipped with a notice and listed as blocked; nothing depends on it. |
| 15 | A wave 3 slice finds a missing line, column, icon or rule. | Constraint 5 (copy gaps), 7 (pending SQL), 9 (foreign edit). None stops the slice. |
| 16 | `docs/product/specs/today-spec.md` still describes tomorrow's card on Done. | Precedence (§2): the rounds and the lab win. The owner's file is not edited. |
| 17 | The four purchase reminders open a paywall without an opt-in (guideline 4.5.4, traceability §6.7 row 32). | As FB 26. The safe form is one condition in `notificationPlan`'s caller. |
| 18 | Owner-only inputs still missing: real quotes, a monthly price, the refund wording, the date launch pricing ends, the analysis model. | Each block is off until its content exists (D §11.3); the model is M §3.9's. None blocks the build. |

**Nothing blocks the build outright.** Three things limit what the device pass can show until the
owner acts: the function secret (Results shows its fallback line), store products (the
paywall sells Test Store products), and SMTP (email sign-in works for the team only).
