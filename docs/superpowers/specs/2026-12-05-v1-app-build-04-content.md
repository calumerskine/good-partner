---
name: v1-app-build-04-content
description: Build spec for slice F3 Content (wave 1) of the v1 app build. The Sanity read layer (types, GROQ, fetchers, six hooks), the one Copy object and its fallbacks generated from the Studio schema, utils/content/format.ts, the Studio and the revision dataset brought to their final shape by a dry-run-first runbook, and check:content rewritten to zero failures.
---

# v1 app build, slice F3: Content

Wave 1, after D0. Read with `2026-12-05-v1-app-build-00-architecture.md` ("A"): this slice's row is
A §5 "F3 Content", its ownership A §4.1, its contract A §6.4. Paths are relative to
`good-partner/src/` unless they start with `good-partner/`, `studio-gp/` or `docs/`.

## 1. Goal and scope

When F3 is done:

1. The app reads every piece of revision content through six typed hooks over `utils/sanity`
   (A §6.4), and every UI line through `useCopy()`, one object whose shape is the Studio's copy
   sections, merged leaf by leaf over fallbacks.
2. The fallbacks, the `Copy` type and the copy GROQ are **generated from the Studio schema's own
   definitions** by one script, so they cannot drift from the schema's `initialValue`s. A check
   mode of the same script fails when they have.
3. The Studio schema holds only what the v1 app reads. Every legacy field and step type with no
   reader is gone from the schema and from `revision`; the fields the app still reads from the
   26 November build are moved into named v1 sections, so every line is found by its CMS path.
4. `onboardingFlow.steps` is the v1 flow: welcome, setup, the quiz (13 cards, then the free text),
   results, program, account.
5. `npm run check:content` passes against `revision` with **zero** failures, with every rule of
   M §5 and D §5. `constants/copy.check.mjs` fails on an em dash or a retired word in copy.
6. The lab still runs on regenerated data, with no lab file but `v1-revision-lab-data.js` changed.

Out of scope, and who owns it:

| Not here | Owner |
| --- | --- |
| Any rule over content (ranking, scores, celebration line, profile key, quiz scores) | F2 (`utils/loop`) |
| The `Program` to `ProgramShape` adapter, `useLoop`, fixtures that seed the query cache | F4 |
| A line a feature slice finds missing | That slice's `constants/copy-gaps/<slice>.ts`; wave 4 moves it into the CMS |
| `production` | Nobody (A §9) |
| `docs/commands.md`'s Sanity section (it names deleted scripts) | Wave 4 docs pass; listed in the hand-back |

## 2. Sources

Precedence as A §2. For this slice:

| Source | What it settles |
| --- | --- |
| A §4.1, §4.2 (studio rows), §5 F3, §6.4, §9 (Sanity rows) | Ownership, the contract, what leaves, how writes are run |
| M §2 (content model), §5 (`check:content`) | Field-level model, the check's rules |
| D §5 (vocabulary, no em dash), §7 (onboarding flow and the count), §14 | Retired words; the step order |
| Handover `2026-12-01-v1-revision-lab.md`: "What exists / Sanity", "Traps", "The loop for each change" | How copy works (`initialValue` is the single source), the import's contract |
| Round 4 spec | Already in schema and `revision`: `programScreen.freeBlock`, `position.firstTimeIntro` retired, `variants.soft.waitSeconds` |
| Traceability §6.2 row 15 | The quiz em dashes |
| `studio-gp/schemaTypes/**`, `studio-gp/scripts/{import-revision.ts,revision-sources.mjs,revision-read.mjs,export-lab-data.mjs}` | The current model and its tools |
| `docs/design/ledge/v1-revision-lab-data.js` | The exact shape and values `revision` holds today (what the lab reads) |

No lab renderer is this slice's: the lab is the consumer of `export-lab-data.mjs`, and every
`R.` and `C.` path the lab reads (listed by a scan of the six lab files) must still resolve after
the restructure.

## 3. What exists

### 3.1 In the app (after D0)

D0 deletes `utils/sanity/{api,queries,types}/**` except the `app-config` trio, and leaves
`hooks/use-app-config.ts`, `utils/sanity/client.ts`, `utils/sanity/invalidate.ts`,
`utils/content/filled.ts`, and an old `constants/copy.ts` that only `use-app-config.ts` imports.

| File | Kept | Cut |
| --- | --- | --- |
| `utils/sanity/client.ts` | As is (published perspective, CDN rule, read-only token) | |
| `utils/sanity/invalidate.ts` | As is: invalidates `['sanity']`, which every F3 key starts with | |
| `utils/sanity/{api,queries,types}/app-config.ts` | File names, `appConfigQueryKey` (`['sanity','app-config']`), `fetchAppConfig` | `chrome` in the query and type (now `useCopy().chrome`), `summary` |
| `hooks/use-app-config.ts` | `useAppConfig`, and `useChrome` as a thin alias (frozen kit uses it, §4.6) | The `??` chain |
| `constants/copy.ts` (old) | Nothing | All of it (A §4.2) |
| `utils/content/filled.ts` | Frozen kit, used by `check:content` | |
| `good-partner/scripts/content.check.mjs`, `content-revision.mjs` | The runner's client and report pattern | Every legacy rule (weeks, rounds, bridge, swap coverage, REQUIRED lists) |

Frozen kit that reads content and must keep compiling: `components/sheet.tsx` (`useChrome().closeCta`),
`components/ui/button.tsx` (`useChrome().loading`), `components/state-view.tsx` (`import type
{ ScreenState } from "@/utils/sanity/types/pages"`), `components/sanity-sync-provider.tsx`
(`invalidateSanityQueries`). If D0's placeholder `app/index.tsx` or `components/dev/ui-capture.tsx`
imports `AppDimension` or reads `config.chrome`, F3 fixes that line as a listed foreign edit.

### 3.2 In the Studio (`studio-gp/`)

`initialValue` is the single source of every line: `copy()`, `lines()`, `choices()`, `clock()` and
`section()` in `schemaTypes/shared/copy.ts` define a field with the owner's wording, and
`scripts/import-revision.ts` seeds empty dataset fields from those definitions (`copyDefs`). Keep
that machinery; this slice extends it.

| Thing | State today |
| --- | --- |
| v1 groups | `todayPage` (`pages/today/loop.ts`), `paywallPage` (`pages/paywall/offer.ts`), `profilePage` (`pages/profile/me.ts`), `onboardingFlow` (`onboarding/v1.ts`), `config.scoreSteps` and `config.formats` (`appConfig/rules.ts`) |
| Legacy page fields | About 80 on `todayPage`, 20 on `paywallPage`, 30 on `profilePage`, `config.chrome`'s week labels, `onboardingFlow.quizMessages` |
| Step types | `welcomeStep`, `setupStep`, `quizStep`, `resultsStep`, `programOverviewStep`, `accountCreationStep`, `paywallStep`, `bridgeStep`, plus `controlsConfig`, `paywallPackage`; objects `screenState`, `paywallTimelineEntry` |
| `revision` steps | welcome, a "Relationship" quiz step with the three setup questions, six round steps, a tail step (blind spot, open text), results, program overview, account, paywall, bridge |
| Quiz em dashes | **Already replaced** in `revision` by an earlier import run (`EM_DASH_FIXES`); a scan of the exported data finds none. This slice verifies and lists them (§4.9) |
| Stray dataset keys | `config.progressStyle` (no schema field), `config.dimensions[].summary` (rounds) |
| `chrome.profileTabLabel` | `revision` holds the Me tab's label; the schema's `initialValue` still holds the old one |
| Scripts | `import-revision.ts`, `revision-sources.mjs` (+ check), `revision-read.mjs`, `export-lab-data.mjs` are kept. `backfill-content.ts`, `author-rounds.ts`, `author-rounds-plan.ts` (+ check), `import-library-v4.ts`, `pin-decision.ts` (+ check) serve the old model |
| Data files | `data/library-v4.json`, `data/onboarding-flow.ndjson` (A §4.2: delete) |

`npx sanity exec <script>` runs a TypeScript script that imports the schema modules offline in
about four seconds (verified while writing this spec). The generator in §4.3 relies on it.

## 4. What is built

### 4.1 The Studio's final shape

Field-level structure is the builder's within this table (D §16). Every copy field is defined
with the helpers in `shared/copy.ts`, so it is required and has an `initialValue`.

| Document | Groups after | Fields after |
| --- | --- | --- |
| `config` | Dimensions, Global Copy, v1: Rules | `title`, `dimensions[]` (`id`, `name`, `description`, `scoreBands[]`; `summary` goes), `chrome`, `scoreSteps`, `formats` |
| `config.chrome` | | `todayTabLabel`, `profileTabLabel` (`initialValue` becomes the Me tab's label as `revision` holds it), `retryCta`, `loadingLabel`, `genericErrorState` (an inline object of `copy('heading')`, `copy('body')`, `copy('cta')`, no longer `screenState`), `effortLabels` (`easy`, `moderate`, `vulnerable`), `continueCta`, `backCta`, `closeCta`. Every one written with `copy()`. `programWeeksLabel`, `programActionsLabel`, `finishCta` go |
| `todayPage` | v1: Daily Loop only | `...todayLoopFields`. `loop.ts` gains three sections (§4.2): `card`, `nextProgram`, `status` |
| `paywallPage` | v1: Offer only | `...paywallOfferFields`. `offer.ts` gains `legal` and `store` |
| `profilePage` | v1: Me Tab only | `...profileMeFields`. `me.ts` gains `kept`; `PROFILE_KEPT` goes |
| `onboardingFlow` | Flow, v1: Onboarding | `title`, `steps[]` (of `flowStep`, `quizStep`), `...onboardingV1Fields`. `quizMessages` goes |
| `flowStep` (new object) | | One field, `kind`: `welcome`, `setup`, `results`, `program`, `account` (radio list, required). Preview "<Kind>: copy under v1: Onboarding". It is a marker: the step's words live in its v1 section |
| `quizStep` | | One field, `questions[]` of `onboardingQuestion`. Title, subtitle, preamble, the switches, `layout`, `dimension` and `controlsConfig` go. The intro screen drawn before the first card reads `onboardingFlow.intro` |
| `onboardingQuestion` | | `key`, `title`, `type` (`select_one` or `text` only), `dimension`, `isBlindSpot`, `isOpenText`, `options[]` (`value`, `label`, `score`, `mapsToDimension`). `subtext` and `placeholder` go (the free text's are `onboardingFlow.freeText.*`) |
| `program` | | As now without `weeks` and `unlockCondition` |
| `action`, `programSequence` | | Unchanged |

Types deleted from `schemaTypes/`: `welcomeStep`, `setupStep` (its `setupStepFields` move into
`onboarding/v1.ts`), `resultsStep`, `programOverviewStep`, `accountCreationStep`, `paywallStep`,
`paywallPackage`, `bridgeStep`, `controlsConfig`, `screenState`, `paywallTimelineEntry`. The
`objects/` folder goes if it ends empty. `structure.ts` is unchanged.

`setupStepFields` keeps its three answer keys' meaning: the setup screen stores its answers as
`living_situation`, `relationship_state`, `relationship_age_months` (§4.5, `SETUP_KEYS`).

### 4.2 The fields that move into v1 sections

These are the lines of the 26 November build that a v1 screen still shows. Each new field is a
`copy()` (or `defineField` of type `url` for the two URLs) whose `initialValue` is the value
`revision` holds today for its source (read it from `v1-revision-lab-data.js` or the dry run; do
not retype it from the old schema: `statEmptyValue`'s old `initialValue` has an em dash and the
dataset's does not). The import moves an editor's value from source to target (§4.8).

| Target (new path) | Source (old path) |
| --- | --- |
| `todayPage.card.flipHint`, `.backHint`, `.sourcesMore` | `cardFlipHint`, `cardBackHint`, `sourcesMore` |
| `todayPage.nextProgram.{title, overline, stateLabel, chooseCta, lockedLabelOne, lockedLabelOther, startError, backA11y}`, `.emptyState.{heading, cta}` | Same paths. The object becomes a `section()` in the loop group; `emptyState` becomes an inline object of two `copy()` fields and loses its `_type` |
| `todayPage.status.noProgramTitle`, `.noProgramCta` | `noProgramState.heading`, `.cta` |
| `todayPage.status.saveFailed` | `writeFailedNotice` |
| `paywallPage.legal.restore`, `.terms`, `.privacy`, `.termsUrl`, `.privacyUrl` | `restoreLabel`, `termsLabel`, `privacyLabel`, `termsUrl`, `privacyUrl` |
| `paywallPage.store.loading`, `.noOfferingTitle`, `.noOfferingBody`, `.noOfferingCta`, `.purchaseError`, `.restoreError` | `loadingPlansLabel`, `noOfferingState.{heading, body, cta}`, `purchaseErrorMessage`, `restoreErrorMessage` |
| `profilePage.kept.living.{cohabitants, separated, ldr}` | `livingSituationLabels.*` |
| `profilePage.kept.{yearsTogether, yearTogether, blindSpotDiffer, blindSpotMatch, chartTitle}` | Same names at the top level |
| `profilePage.kept.{pro, statActions, statFocus, empty, strongest, grow, blindSpot, manage, signOut, cancel}` | `proLabel`, `statActionsLabel`, `statFocusLabel`, `statEmptyValue`, `strengthLabel`, `focusLabel`, `blindSpotLabel`, `manageSubscriptionLabel`, `signOutLabel`, `signOutCancelLabel` |
| `profilePage.kept.{chartA11y, chartValueA11y}` | `chartLabel`, `chartValueLabel` |
| `profilePage.kept.{notificationsOff, openSettings}` | `reminderDeniedState.{heading, cta}` |
| `profilePage.kept.{noScores, loadError}` | `noScoresState.heading`, `errorState.heading` |

The names in `kept` are the ones `export-lab-data.mjs` already projects (`me.kept`), so the lab
reads them unchanged. Section titles in the Studio: "Card Back", "Next Program Screen", "Empty And
Failed States", "Legal", "The Store", "From The 26 November Build".

Everything else on the three pages and in `quizMessages` has no v1 reader and leaves the schema
and the dataset (the import derives the list, §4.8; the plan prints every key).

### 4.3 Fallbacks generated from the schema

One generator, so the schema's `initialValue`, the app's fallback, the `Copy` type and the copy
GROQ are four views of one definition.

**`studio-gp/scripts/app-copy.mjs`** (pure, no schema import, no I/O):

```js
/** defs: plain field definitions ({ name, type, initialValue, fields?, of? }); sections: the map below. */
export function appCopy(sections) // -> { type: string, fallback: object, groq: string, keys: Record<string, string[]>, errors: string[] }
```

Rules, by field definition:

| Definition | Type emitted | Fallback | GROQ |
| --- | --- | --- | --- |
| `string`, `text`, `url` | `string` | `initialValue` | `name` |
| `number` | `number` | `initialValue` | `name` |
| array of `string` (`lines`) | `string[]` | `initialValue` | `name` |
| array of `{value, label}` (`choices`) | `{ value: 'a' \| 'b'; label: string }[]`, the union from the `initialValue`'s values | `initialValue` without `_key` | `name[]{ value, label }` |
| array of objects with an empty `initialValue` (`paywallPage.body.quotes`) | `{ quote: string; attribution: string }[]` (from the member's fields) | `[]` | `name[]{ quote, attribution }` |
| `object` with `fields` (a `section`, `variants`, `livingOptions`) | nested object | recurse | `name{ ... }` |
| anything without an `initialValue` that is not an object | | | **error**: every Copy leaf needs one |

`keys[docId]` is the list of top-level field names of each singleton the schema defines, used by
`check:content` (§5.4, rule A1).

**`studio-gp/scripts/export-app-copy.ts`** (run by `npx sanity exec`), the map, then the writes:

| `Copy.` | Document | Definitions passed |
| --- | --- | --- |
| `chrome` | `config` | the `chrome` field's `fields` |
| `formats` | `config` | the `formats` field's `fields` (from `configRuleFields`) |
| `today` | `todayPage` | `todayLoopFields` |
| `paywall` | `paywallPage` | `paywallOfferFields` |
| `me` | `profilePage` | `profileMeFields` |
| `onboarding` | `onboardingFlow` | `onboardingV1Fields` |

It also emits `CONFIG_FALLBACK = { scoreSteps: { perAction, completionBonus } }` from the
`scoreSteps` field's `initialValue`s.

Writes, each with the header `// GENERATED by studio-gp/scripts/export-app-copy.ts from the Studio
schema. Do not edit: change the schema's initialValue and run it again.` and a last line
`// sha256: <hex of everything above it>`:

| File | Exports |
| --- | --- |
| `good-partner/src/constants/copy/generated.ts` | `export type Copy = { chrome: …; formats: …; today: …; paywall: …; me: …; onboarding: … }`, `export const COPY_FALLBACK: Copy`, `export const CONFIG_FALLBACK`, `export const SINGLETON_FIELDS: Record<'config' \| 'todayPage' \| 'paywallPage' \| 'profilePage' \| 'onboardingFlow', readonly string[]>` |
| `good-partner/src/utils/sanity/queries/copy.ts` | `export const copyQuery` (one GROQ object, one key per `Copy` section, each `*[_id == "<doc>"][0]{ … }` or `….chrome{ … }`) |

Both files are plain erasable TypeScript with no imports, so Node checks import them directly.

`CHECK=1 npx sanity exec scripts/export-app-copy.ts` generates in memory, compares with the two
files and exits 1 naming the first differing line. That is the drift guard: a schema edit without
a regeneration fails it. `constants/copy.check.mjs` (§5.2) recomputes the sha256 line, which fails
on a hand edit of the generated files in `npm run check`.

### 4.4 The `Copy` object and the merge

`Copy` is exactly the generated type. Its sections, by CMS path:

| `Copy.` | Sections (Studio file) |
| --- | --- |
| `chrome` | `config.chrome` (`appConfig/config.ts`): the nine leaves in §4.1 |
| `formats` | `config.formats` (`appConfig/rules.ts`): `stageLine`, `meta` |
| `today` | `todayPage` (`pages/today/loop.ts`): `position`, `moments`, `states`, `whenSheet`, `swap`, `feedback`, `celebrationLines`, `nextCard`, `locked`, `programEnd`, `programScreen`, `notifications`, and new `card`, `nextProgram`, `status`. No `position.firstTimeIntro` (round 4) |
| `paywall` | `paywallPage` (`pages/paywall/offer.ts`): `body`, `variants.{soft, launch, standard, return, upgrade}` (`variants.soft.waitSeconds` is round 4's wait), `sealedLetter`, `reminders`, and new `legal`, `store` |
| `me` | `profilePage` (`pages/profile/me.ts`): `progress`, `identity`, `settings`, `account`, and new `kept` |
| `onboarding` | `onboardingFlow` (`onboarding/v1.ts`): `welcome`, `setup`, `intro`, `quiz`, `freeText`, `results`, `account`, `signIn` |

Numbers that are settings, not words (`position.weeklyTarget`, `swap.perProgram`,
`feedback.noteLimit`, `celebrationLines.noRepeatWithin`, `sealedLetter.limit`, `freeText.limit`,
`setup.maxYears`, `results.analysisTimeout`, `variants.soft.waitSeconds`) and the clocks
(`whenSheet.thisEveningTime`, `whenSheet.tonightTime`, `notifications.morningDefault`,
`notifications.eveningDefault`) ride in `Copy` because they live in those sections.

**`utils/sanity/merge-copy.ts`**

```ts
export function mergeCopy<T>(fallback: T, raw: unknown): T
```

Walks the fallback's shape, never the CMS's. Leaf by leaf:

| Fallback leaf | Takes the CMS value when | Else |
| --- | --- | --- |
| string matching `HH:MM` (a clock) | it is a string matching `^([01]\d\|2[0-3]):[0-5]\d$` | fallback |
| any other string | it is a string with `trim().length > 0` (kept untrimmed) | fallback |
| number | it is a finite number | fallback |
| `string[]` (a pool, bullets) | it is an array; its non-empty strings, in CMS order, are at least one | fallback array |
| `{value, label}[]` (choices) | per fallback entry, in fallback order: the CMS entry with the same `value` gives its `label` if non-empty | that entry's fallback label. A CMS value the fallback lacks is dropped |
| `[]` (quotes) | it is an array: keep each entry whose `quote` and `attribution` are non-empty strings, without `_key` | `[]` |
| object | recurse over the fallback's keys; a missing or non-object CMS value recurses over `undefined` | |

Keys the CMS has and the fallback lacks are dropped. `raw === null` or a failed fetch returns the
fallback itself (same reference).

### 4.5 Types, GROQ and fetchers

Types are A §6.4 verbatim, in these files:

| File | Exports |
| --- | --- |
| `utils/sanity/types/app-config.ts` | `Dimension`, `ScoreSteps = { perAction: number; completionBonus: number }`, `AppConfig = { dimensions: Dimension[]; scoreSteps: ScoreSteps }`. `export type AppDimension = Dimension` only while something in the tree still imports it (F4 removes) |
| `utils/sanity/types/program.ts` | `Stage`, `Program`, `ProgramSequence` |
| `utils/sanity/types/action.ts` | `Action` |
| `utils/sanity/types/onboarding.ts` | `OnboardingQuestion`, `OnboardingContent` |
| `utils/sanity/types/pages.ts` | `ScreenState = { heading?: string; body?: string; cta?: string }` only, for the frozen `state-view.tsx` |

Unions come from `@/types/domain` (`import type`).

Queries (`utils/sanity/queries/*.ts`, one `export const` each, `/* groq */` tagged):

```groq
// app-config.ts: appConfigQuery
*[_id == "config"][0]{ "dimensions": dimensions[]{ "id": id.current, name, description,
  "bands": scoreBands[]{ min, max, label, copy } }, scoreSteps{ perAction, completionBonus } }
// programs.ts: programsQuery
*[_type == "program"] | order(programId asc){ programId, name, primaryDimension, supportingDimension,
  eligibilityCriteria, minCompletedPrograms, "nextPrograms": nextPrograms[]->programId,
  reasonInDifficulty, stages[]{ theme, intent, intensity } }
// actions.ts: actionsQuery
*[_type == "action"]{ actionId, title, description, rationale, sources, "dimension": primaryDimensionTag,
  "moment": momentTag, "intensity": intensityLevel, estimatedMinutes, feedbackType }
// sequences.ts: sequencesQuery (param $programId)
*[_type == "programSequence" && program->programId == $programId]{ "programId": program->programId,
  profile, "slots": slots[]{ "action": action->actionId, "backup": backup->actionId, "alternate": alternate->actionId } }
// onboarding.ts: onboardingQuery
*[_id == "onboardingFlow"][0]{ "questions": steps[_type == "quizStep"][0].questions[]{ key, title, type,
  dimension, isBlindSpot, isOpenText, options[]{ value, label, score, mapsToDimension } } }
// copy.ts: copyQuery (generated, §4.3)
```

Normalisers, **`utils/sanity/normalise.ts`** (pure, checked): each takes the raw result and
returns the contract type. An invalid entry is dropped, never guessed; `check:content` guarantees
none is dropped in `revision`.

| Function | Rule |
| --- | --- |
| `toAppConfig(raw): AppConfig` | Throws `ContentError` when the document is missing or the six `DimensionId`s are not each present once (the spider cannot be drawn). Dimensions keep CMS order. `bands` sorted by `min`; a missing `label` is `''`. `scoreSteps` leaf by leaf over `CONFIG_FALLBACK` |
| `toPrograms(raw): Program[]` | Drops a program without exactly four stages each with `theme`, `intent` and a valid `Intensity`, or with an invalid primary or supporting dimension. `eligibilityCriteria` filtered to `RelationshipState`; `minCompletedPrograms` defaults to 0; `nextPrograms` filtered to integers; `reasonInDifficulty` is `null` when empty. Sorted by `programId` |
| `toActions(raw): Record<string, Action>` | Drops an action missing `actionId`, `title`, `description`, a valid `dimension`, `moment`, `intensity`, `feedbackType`, or a positive integer `estimatedMinutes` (M §2.1: no literal fallback). `sources` is `raw.sources` split on `;`, trimmed, blanks dropped; `rationale` defaults to `''` |
| `toSequences(raw): ProgramSequence[]` | Drops a document whose `profile` is not a `ProfileKey` or whose `slots` are not exactly 20 with three ids each |
| `toOnboarding(raw): OnboardingContent` | `questions`: the `select_one` cards in CMS order, then the one `isOpenText` question last. Booleans default to `false`; `dimension` and `mapsToDimension` are `null` unless a `DimensionId`; `score` is `null` unless finite; a text question's `options` is `[]`. `keys` is `{ living: 'living_situation', state: 'relationship_state', months: 'relationship_age_months', openText: <the open-text question's key> }` (the first three are `SETUP_KEYS`, exported, since the setup answers no longer live in the quiz) |
| `class ContentError extends Error` | Named so the config gate can tell content from network |

Fetchers (`utils/sanity/api/*.ts`), each `client.fetch(query, params)` then its normaliser, and
each exporting its query key:

| File | Exports | Key |
| --- | --- | --- |
| `app-config.ts` | `fetchAppConfig(): Promise<AppConfig>`, `appConfigQueryKey` | `['sanity', 'app-config']` |
| `programs.ts` | `fetchPrograms(): Promise<Program[]>`, `programsQueryKey` | `['sanity', 'programs']` |
| `actions.ts` | `fetchActions(): Promise<Record<string, Action>>`, `actionsQueryKey` | `['sanity', 'actions']` |
| `sequences.ts` | `fetchSequences(programId: number): Promise<ProgramSequence[]>`, `sequencesQueryKey(programId)` | `['sanity', 'sequences', programId]` |
| `onboarding.ts` | `fetchOnboardingContent(): Promise<OnboardingContent>`, `onboardingQueryKey` | `['sanity', 'onboarding']` |
| `copy.ts` | `fetchCopy(): Promise<Copy>` (raw then `mergeCopy(COPY_FALLBACK, raw)`), `copyQueryKey` | `['sanity', 'copy']` |

### 4.6 The six hooks

Each is a `useQuery` over its fetcher with the default options of the shared query client. No
hook throws. The sync provider's `['sanity']` invalidation refreshes them all.

| Hook (file in `hooks/`) | Returns | Notes |
| --- | --- | --- |
| `useAppConfig()` (`use-app-config.ts`) | `UseQueryResult<AppConfig>` | Same file keeps `useChrome(): Copy['chrome'] & { loading: string }`, `useCopy().chrome` plus `loading` as an alias of `loadingLabel`, documented as kept for the frozen `sheet.tsx` and `button.tsx` |
| `usePrograms()` (`use-programs.ts`) | `UseQueryResult<Program[]>` | |
| `useActions()` (`use-actions.ts`) | `UseQueryResult<Record<string, Action>>` | All 107, by `actionId` |
| `useSequences(programId)` (`use-sequences.ts`) | `UseQueryResult<ProgramSequence[]>` | `enabled: programId != null`; disabled gives `data: undefined` |
| `useOnboardingContent()` (`use-onboarding-content.ts`) | `UseQueryResult<OnboardingContent>` | |
| `useCopy()` (`use-copy.ts`) | `Copy`, never undefined | `useQuery({ queryKey: copyQueryKey, queryFn: fetchCopy })`; returns `data ?? COPY_FALLBACK`, so while loading, on error and in a cache seeded with nothing it renders the fallbacks, which equal the CMS's first values |

### 4.7 `utils/content/format.ts`

```ts
import type { Copy } from '@/constants/copy'
import type { Action } from '@/utils/sanity/types/action'
import { fill } from '../fill.ts'
/** "Stage N · Theme": the one place it is composed (D §5). n is 1 to 4. */
export function stageTitle(copy: Copy, n: number, theme: string): string   // fill(copy.formats.stageLine, { n, theme })
/** The card's meta row: minutes and the moment word, before the intensity bars. */
export function actionMeta(copy: Copy, a: Action): string                  // fill(copy.formats.meta, { minutes: a.estimatedMinutes, moment: copy.today.moments[a.moment] })
```

Nothing else in the app composes either string.

### 4.8 The import, extended (`studio-gp/scripts/import-revision.ts` and `revision-sources.mjs`)

The import stays the one tool that writes `revision`: one transaction, dry run by default,
refuses `production`, fails on drafts, idempotent. Changes:

1. **Copy definitions.** `copyDefs`: `config` gets `[...configRuleFields, <the chrome field>]`;
   the four pages take their v1 field arrays only (`PROFILE_KEPT` goes).
2. **Moves before seeding.** `MOVES` in `revision-sources.mjs`, keyed by document id, target path
   to source path, exactly §4.2's table. For each entry: when the target is empty and the source
   holds a value, the target takes it. Runs before `seeded()`, so an editor's wording survives the
   move and seeding only fills what is still empty.
3. **Removals derived from the schema.** Replace the hand list `RETIRED` with: for every
   singleton, action and program, any non-underscore top-level key the document type does not
   define is unset; inside every copy section and `config.chrome`, any key its definition lacks is
   dropped; `_type` is dropped from the three objects that stop being `screenState`
   (`chrome.genericErrorState`, `nextProgram.emptyState`, and any moved source); each
   `config.dimensions[]` item loses `summary`. The plan prints each under "Removed (no field in
   the schema)".
4. **Unset, not only set.** The planner today compares only the target's keys, so a key absent
   from the target is never removed. Add `removed = keys of doc not in target` and chain
   `.unset(removed)` on the same guarded patch.
5. **Programs.** Stop writing `weeks`. A stage's `intent` and `intensity` come from the existing
   `stages[i]` only; a missing one is an error (all eight are filled in `revision`).
6. **The steps.** Replace the `onboardingFlow` branch with a pure
   `restructureSteps(steps, freeTextTitle)` in `revision-sources.mjs`, returning
   `{ steps, errors }`:
   - collect every question of every `quizStep`, in order; drop the three `SETUP_KEYS` questions;
   - the cards are the `select_one` questions without `isOpenText`; the free text is the one
     `isOpenText` question. Error unless 13 cards, exactly one blind spot among them, and one free
     text;
   - each question keeps `_key`, `_type`, `key`, `title`, `type`, `dimension`, `isBlindSpot`,
     `isOpenText`, `options` (each option keeps its own `_key`); the free text's `title` is set to
     `freeTextTitle` (the merged `onboardingFlow.freeText.title`), so the two never disagree;
   - output, with fixed `_key`s: `{_key:'welcome', _type:'flowStep', kind:'welcome'}`, `setup`,
     `{_key:'quiz', _type:'quizStep', questions:[13 cards, free text]}`, `results`, `program`,
     `account`;
   - given its own output it returns it unchanged.
7. **Em dashes.** `withoutEmDashes` and `EM_DASH_FIXES` stay as they are (they now find nothing).

### 4.9 The quiz em dashes (traceability §6.2 row 15)

Done by an earlier run of the import; the runbook proves it (§6, step 2). The lines, for the
owner, by question key: the titles of `presence_1`, `initiative_1`, `curiosity_1`, `curiosity_2`,
`reliability_2`; the answers `expression_1.almost_always`, `expression_2.rarely`,
`initiative_1.almost_always`, `curiosity_1.rarely`, `curiosity_1.often`,
`curiosity_1.almost_always`, `curiosity_2.almost_always`, `reliability_2.sometimes`. Before and
after of each are the first thirteen entries of `EM_DASH_FIXES` in `revision-sources.mjs`. The
hand-back repeats this list.

### 4.10 `export-lab-data.mjs`

Reads the new paths and writes **the same output shape** the lab reads today, so no lab file
changes: `today.flipHint` and `today.backHint` from `card`; `today.nextProgram` as is;
`paywall.legal` from `legal`; `me.kept` from `kept`; `onboarding.questions` from the one quiz
step (the 13 cards); `onboarding.keys` with the three setup keys as constants and `openText` from
the CMS. Drop `today.minutesUnit` (the lab never reads it) and the "quiz has no living_situation
question" problem; add a problem when `steps` is not the six of §4.8.

## 5. Rules and checks

### 5.1 `utils/sanity/merge-copy.check.mjs`

Over a small fixture fallback (not the real one), each case its own `test(...)`:

1. `null`, `undefined`, a string and `[]` as `raw` return the fallback (same reference for `null`).
2. A filled string wins; `''`, `'   '`, a number and `null` in its place take the fallback.
3. A clock leaf takes `'07:30'`, refuses `'7:30'`, `'24:00'` and `'soon'`.
4. A number leaf takes `0` and `12`, refuses `'4'`, `NaN`, `null`.
5. A pool takes `['a', '', 'b']` as `['a', 'b']`; `[]` and `['', ' ']` take the fallback.
6. Choices: CMS order `[b, a, x]` with an empty label on `a` gives fallback order, `b`'s CMS
   label, `a`'s fallback label, no `x`.
7. Quotes: `[]` stays `[]`; a half-filled entry is dropped; `_key` is stripped.
8. A key the fallback lacks is not in the result; a nested section missing in the CMS is the
   fallback's.
9. Run over the real `COPY_FALLBACK` with `raw` equal to a deep copy of it: the result deep-equals
   the fallback (the merge is the identity on a full CMS).

### 5.2 `constants/copy.check.mjs`

1. Every file under `src/constants/` with comments stripped (`/* … */`, `// …` to end of line
   outside strings) contains no U+2014. (`constants/motion.ts` is frozen and has em dashes in its
   comments only; this reading keeps the rule "anywhere under constants" for anything shown.)
2. Every string value reachable from `COPY_FALLBACK` and from each `constants/copy-gaps/*.ts`
   export matches none of the retired patterns: `/\bstreak/i`, `/\bkept\b/i`, `/\bdiary\b/i`,
   `/\bjournal/i`, `/\bthe board\b/i`, `/\breflection/i`, `/\bDay \d/`, `/\bW[1-4]\b/`,
   `/\bWeek \d/`, `/\bin difficulty\b/i`. Keys are not scanned (`me.kept` is an identifier, D §5's
   last paragraph).
3. Each generated file's last line is `// sha256: <hex>` and equals the sha256 of the rest.
4. A fixture with an em dash and one with "Day 3" each fail the scanning function (the check
   proves it can fail).

The scanning functions live in `constants/copy/scan.ts` (pure) so the check imports them.

### 5.3 `utils/sanity/normalise.check.mjs` and `utils/content/format.check.mjs`

Normalise, one test each: config with five dimensions throws `ContentError`; a duplicate dimension
throws; bands are sorted; `scoreSteps` missing takes `CONFIG_FALLBACK`. A program with three
stages, a bad intensity or a bad primary is dropped; `reasonInDifficulty: ''` becomes `null`;
sorted by id. An action with `estimatedMinutes: null` or a bad `feedbackType` is dropped;
`sources` `"A (1999); B (2010);  "` gives two entries; `null` gives `[]`. A sequence of 19 slots
or profile `'tension'` is dropped. Onboarding: an open-text question placed first comes out last;
`keys.openText` is its key; `isBlindSpot: null` is `false`; the blind spot's options keep their
`mapsToDimension` and have `score: null`.

Format: with a fixture `Copy` (`COPY_FALLBACK` with `formats` replaced), `stageTitle(c, 2, 'Stay
open')` fills both tokens; `actionMeta` uses `estimatedMinutes` (never a literal) and the moment
word for each of the four `Moment`s; an unknown token in the template is left visible (`fill`'s
rule).

### 5.4 `npm run check:content` (rewritten)

`good-partner/scripts/content.check.mjs` is the runner: its own client (as now: `useCdn: false`,
`perspective: 'published'`, dataset from `EXPO_PUBLIC_SANITY_DATASET`), one fetch per area, every
failure reported, exit 1 on any. `content-revision.mjs` exports `checkContent(data, check)` with
the rules, over plain fetched data. Both import `copyQuery`, `COPY_FALLBACK`, `SINGLETON_FIELDS`
and the five other queries from `src/` (the app's real GROQ, as today), and the normalisers'
`SETUP_KEYS`. No import from `utils/loop` (F2 is built in parallel).

| # | Rule | Source |
| --- | --- | --- |
| A1 | Each singleton exists, and its top-level keys are a subset of `SINGLETON_FIELDS[doc]` (no retired or unknown field) | A §5 F3 (the eight expected failures are gone) |
| A2 | No program has `weeks` or `unlockCondition`; no action has a key its schema lacks | M §2.2 |
| B1 | Every `Copy` leaf is filled in the raw `copyQuery` result: strings non-empty after trim, numbers finite, pools non-empty with no empty item, every fallback choice value present with a label. `paywall.body.quotes` may be empty | M §2.4 |
| B2 | No key under a `Copy` section that the fallback lacks (catches a field left in the dataset inside a section, like `position.firstTimeIntro`) | Round 4 |
| B3 | Every clock leaf matches `HH:MM` | `clock()` |
| B4 | Each leaf's `{tokens}` are a subset of the tokens in its fallback (a per-field rule, replacing the old global token list) | |
| B5 | `celebrationLines.stageEnd` lines each carry `{n}`; each of the eight pools is non-empty | M §5 |
| B6 | No `[$€£]` followed by a digit in any `paywall` string (prices come from the store) | D §2 |
| C1 | No U+2014 in any string of any published document of the eight content types (`action`, `program`, `programSequence`, `config`, `onboardingFlow`, `todayPage`, `profilePage`, `paywallPage`) | D §5 |
| C2 | No retired pattern (§5.2 list) in any `Copy` string, program `name`, stage `theme`/`intent` or `reasonInDifficulty` | D §5 |
| D1 | Every program has exactly four stages, each with `theme`, `intent` and a valid intensity | M §5 |
| D2 | Primary and supporting are distinct `DimensionId`s; `eligibilityCriteria` non-empty, within the three states; a program open to `strained` has `reasonInDifficulty`; `programId` unique | M §2.2 |
| D3 | `minCompletedPrograms` is an integer from 0 to programs minus 1; every `nextPrograms` reference resolves to another program | |
| E1 | Each of `thriving`, `drifting`, `strained` has at least one program a new user can start (`eligibilityCriteria` includes it and `minCompletedPrograms` is 0) | M §5 |
| F1 | Each program has exactly one sequence for each of its profiles: all six when its eligibility includes `drifting`, else the three without "drifting"; `_id` is `sequence-<programId>-<profile>`; no other sequence document exists | M §2.3, §5 |
| F2 | Each sequence has 20 slots, no action repeats across its 20 `action`s, and each slot's action, backup and alternate are three different published actions | M §5 |
| G1 | `actionId` unique; `feedbackType` is `reaction` or `feeling`; `estimatedMinutes` a positive integer; dimension, moment and intensity valid; `title`, `description`, `rationale`, `sources` non-empty; tags within their vocabularies with no `all` beside another value | M §2.1, §5 |
| H1 | `onboardingFlow.steps` is exactly, in order: `flowStep` welcome, `flowStep` setup, one `quizStep`, `flowStep` results, `flowStep` program, `flowStep` account | D §7 |
| H2 | The quiz holds 14 questions: 13 `select_one` cards then one `text` question with `isOpenText`; keys unique, snake_case, none a `SETUP_KEYS` value | D §7 |
| H3 | 12 scored cards, two per dimension, each with four options of finite score; exactly one blind spot, whose every option maps to a dimension and covers all six | D §7 |
| H4 | The free text's `title` equals `onboardingFlow.freeText.title` | §4.8 |
| J1 | `config` has the six dimensions once each, each with `name` and `description`; its bands cover every integer score 0 to 100 with non-empty `copy` | M §2.4 (Me tab, intro) |
| J2 | `scoreSteps.perAction` and `completionBonus` are finite and non-negative | M §4.4 |

The report keeps the old form: `content: N of M checks failed` then one line each, or
`content: M checks passed (8 programs, 107 actions, 45 sequences, 14 questions)`.

### 5.5 Studio checks

- `studio-gp/scripts/revision-sources.check.mjs` gains: `restructureSteps` over a fixture of the
  old shape (a setup quiz step, six rounds, a tail step, the paywall and bridge) gives the six
  steps with 13 cards then the free text, the free text retitled, `subtext` and `placeholder`
  gone; over its own output it is unchanged; 12 cards gives an error; two open-text questions give
  an error. `MOVES` names only target paths that exist in the schema module's field definitions is
  checked in `export-app-copy.ts` (it has the schema), not here.
- `studio-gp/scripts/app-copy.check.mjs` (new), over fixture definitions: a string, a clock, a
  pool, choices (the value union in the type text), quotes, a nested section; a leaf without
  `initialValue` is an error; the GROQ for the fixture is exactly an expected string; `keys` lists
  top-level names.

### 5.6 Motion

None. This slice draws nothing.

## 6. The dataset runbook

From `studio-gp/`, with `SANITY_STUDIO_DATASET` unset (the CLI config then targets `revision`).
Every write is preceded by its dry run, and the plan is read before `APPLY=1`. Nothing ever names
`production`; the import refuses it.

| Step | Command | Passes when |
| --- | --- | --- |
| 0. Auth | `npx sanity debug --secrets` shows a user token (else `npx sanity login`; if that cannot be done unattended, stop and report blocked) | A token is listed |
| 1. Backup | `npx sanity dataset export revision /private/tmp/<scratch>/revision-before-f3.tar.gz` | The file exists; its path goes in the hand-back |
| 2. Baseline | `npx sanity exec scripts/import-revision.ts --with-user-token` on the **unchanged** schema | Prints `Dataset: revision` and `Nothing to do.`, and "Em dashes replaced" is empty (the quiz em dashes are already gone) |
| 3. Schema | Land §4.1 and §4.2 in `schemaTypes/`; `npx tsc --noEmit -p .`; `npx sanity schema validate` | Both clean |
| 4. Parsers | `node --test scripts/revision-sources.check.mjs` with §5.5's cases | Green |
| 5. Dry run | `npx sanity exec scripts/import-revision.ts --with-user-token` | Plans only: `config` (chrome, dimensions, `progressStyle` removed), `onboardingFlow` (steps, `quizMessages` removed), the three pages (the new sections, the removals), 8 programs (`weeks`, `unlockCondition` removed); 0 sequences; an action only where a key its schema lacks is removed, each listed. Every removed key is one §4.2 does not move. Anything else: stop and fix the script |
| 6. Apply | `APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token` | `Committed transaction <id>`; the id goes in the hand-back |
| 7. Idempotent | The dry run again | `Nothing to do.` |
| 8. Deploy schema | `npx sanity schema deploy` | Succeeds for workspace `default`, dataset `revision` |
| 9. Lab data | `node scripts/export-lab-data.mjs`; then from the repo root `node --test docs/design/ledge/v1-revision-loop.check.mjs` and `node docs/design/ledge/v1-revision-lab.smoke.cjs` | Writes the file; both pass; `git diff --stat docs/design/ledge` shows only `v1-revision-lab-data.js` |
| 10. Content | From `good-partner/`: `npm run check:content` | `content: … checks passed`, zero failures |

If step 5 or 10 shows a content problem this spec did not foresee (a retired word in a stage
intent, a band gap), fix it in the dataset through the import (a `SUPERSEDED` entry or a new
`initialValue`), never by hand in the Studio, and list it in the hand-back. Restore from step 1's
file only if a commit went wrong: `npx sanity dataset import <file> revision --replace`.

If step 2 is not `Nothing to do.` (spec review 04, finding 3): do not apply on the old schema. Record the
plan in the hand-back and go on; step 5's plan must then also show those changes, each listed and
explained. If the plan holds a draft error, stop and report blocked: never discard a draft.

## 7. Contracts

**Consumes:** A §6.1 (`types/domain.ts`), as `import type`.

**Provides:** A §6.4, with these tightenings (no change to any name or shape there):

| Tightening | Detail |
| --- | --- |
| `Copy`'s added sections | `today.card`, `today.nextProgram`, `today.status`, `paywall.legal`, `paywall.store`, `me.kept` (§4.2). `today.card` is A §6.4's "kept card hints" |
| Choice values are unions | e.g. `today.swap.reasons[number].value` is `'not_for_us' \| 'too_much' \| 'already_do'`, `today.feedback.reactionOptions` values are the four reaction `Feedback`s |
| `COPY_FALLBACK`, `CONFIG_FALLBACK` | Exported from `@/constants/copy` for code outside React (F4's fixtures, S5's scheduler) |
| `fetchCopy` and every query key | Exported from `utils/sanity/api/*`, so F4's fixtures can seed the sandboxed query client by key |
| `SETUP_KEYS` | Exported from `utils/sanity/normalise.ts`; S3a stores the setup answers under them |
| `Dimension.bands[].label` | `''` when unset |
| `OnboardingContent.questions` | 13 `select_one` cards in CMS order, then the free text; the free-text screen's words are `Copy.onboarding.freeText`, not the question's `title` |
| `ContentError` | `useAppConfig()` errors with it when config cannot draw a spider |
| `useChrome()` | Kept in `hooks/use-app-config.ts` for the frozen kit only; new code uses `useCopy().chrome` |

`constants/copy.ts` exports `export type { Copy } from './copy/generated'` and
`export { COPY_FALLBACK, CONFIG_FALLBACK } from './copy/generated'`. The eight gap files each
export `export const gaps = {} as const` with a one-line comment naming the slice; a slice adds
keys there and lists them in its hand-back.

## 8. Files

### Created or rewritten (all inside F3's ownership, A §4.1)

| File | Job |
| --- | --- |
| `good-partner/src/constants/copy.ts` | Rewritten: re-exports `Copy` and the fallbacks |
| `good-partner/src/constants/copy/generated.ts` | Generated: `Copy`, `COPY_FALLBACK`, `CONFIG_FALLBACK`, `SINGLETON_FIELDS` |
| `good-partner/src/constants/copy/scan.ts` | Pure: em-dash and retired-word scanners |
| `good-partner/src/constants/copy.check.mjs` | §5.2 |
| `good-partner/src/constants/copy-gaps/{today,program,onboarding,account,me,notifications,paywall,ending}.ts` | Eight empty gap objects (S1, S2, S3a, S3b, S4, S5, S6, S7) |
| `good-partner/src/utils/sanity/types/{app-config,program,action,onboarding,pages}.ts` | §4.5 types |
| `good-partner/src/utils/sanity/queries/{app-config,programs,actions,sequences,onboarding}.ts` | GROQ |
| `good-partner/src/utils/sanity/queries/copy.ts` | Generated: `copyQuery` |
| `good-partner/src/utils/sanity/normalise.ts`, `normalise.check.mjs` | Raw to contract types; `SETUP_KEYS`, `ContentError` |
| `good-partner/src/utils/sanity/merge-copy.ts`, `merge-copy.check.mjs` | §4.4 merge |
| `good-partner/src/utils/sanity/api/{app-config,programs,actions,sequences,onboarding,copy}.ts` | Fetchers and query keys |
| `good-partner/src/hooks/{use-app-config,use-copy,use-programs,use-actions,use-sequences,use-onboarding-content}.ts` | The six hooks (+ `useChrome`) |
| `good-partner/src/utils/content/format.ts`, `format.check.mjs` | `stageTitle`, `actionMeta` |
| `good-partner/scripts/content.check.mjs`, `content-revision.mjs` | §5.4 |
| `studio-gp/schemaTypes/**` | §4.1, §4.2: thinned pages, new sections, `flowStep`, trimmed `quizStep` and `onboardingQuestion`, chrome in `copy()` |
| `studio-gp/scripts/app-copy.mjs`, `app-copy.check.mjs`, `export-app-copy.ts` | §4.3 generator, its check, its writer and `CHECK=1` mode |
| `studio-gp/scripts/import-revision.ts`, `revision-sources.mjs`, `revision-sources.check.mjs` | §4.8 |
| `studio-gp/scripts/export-lab-data.mjs` | §4.10 |
| `docs/design/ledge/v1-revision-lab-data.js` | Regenerated only |

### Deleted

| File | Why |
| --- | --- |
| `studio-gp/schemaTypes/onboarding/{welcomeStep,setupStep,resultsStep,programOverviewStep,accountCreationStep,paywallStep,paywallPackage,bridgeStep,controlsConfig}.ts` | Step types of the old flow (§4.1) |
| `studio-gp/schemaTypes/objects/{screenState,paywallTimelineEntry,index}.ts` | No field uses them |
| `studio-gp/scripts/{backfill-content.ts,author-rounds.ts,author-rounds-plan.ts,author-rounds-plan.check.mjs,import-library-v4.ts,pin-decision.ts,pin-decision.check.mjs}` | Serve the old model; they would not compile against the new schema |
| `studio-gp/data/library-v4.json`, `studio-gp/data/onboarding-flow.ndjson` | A §4.2 |

### Foreign edits (only if the tree needs them after D0)

| File | Edit |
| --- | --- |
| `good-partner/src/app/index.tsx` (D0's placeholder) | `AppDimension` to `Dimension`, `config.chrome` to `useCopy().chrome` |
| `good-partner/src/components/dev/ui-capture.tsx` | Same, if it still reads config's chrome |

## 9. Gallery scenarios

None. F3 is a foundation slice and draws nothing (A §10).

## 10. Tasks

Part A is the Studio and the dataset; part B is the app. B4 onwards needs A's final schema. Each
task ends with its command green and a commit (scope `cms`).

| # | Do | Files | True after | Proves it |
| --- | --- | --- | --- | --- |
| A1 | Runbook steps 0 to 2: auth, backup, baseline dry run. Riskiest first: without a token nothing in part A can land | none | Token present, backup written, baseline is "Nothing to do" | The three outputs, pasted in the commit body of A3 |
| A2 | Generator, pure half, with its check | `scripts/app-copy.mjs`, `app-copy.check.mjs` | Fixture defs give the expected type text, fallback, GROQ, keys | `node --test scripts/app-copy.check.mjs` |
| A3 | Schema to its final shape (§4.1, §4.2), stale scripts and data deleted | `schemaTypes/**`, `scripts/*`, `data/*` | Studio compiles and validates | `npx tsc --noEmit -p .`; `npx sanity schema validate` |
| A4 | `MOVES`, `restructureSteps`, schema-derived removals, unset in the planner, programs without weeks | `import-revision.ts`, `revision-sources.mjs`, `revision-sources.check.mjs` | Parsers green; the dry run plans exactly runbook step 5 | `node --test scripts/revision-sources.check.mjs`; the dry run |
| A5 | Apply, idempotence, schema deploy (runbook 6 to 8) | dataset | `revision` in its final shape | Second dry run "Nothing to do." |
| A6 | `export-lab-data.mjs` on the new paths; regenerate; lab checks (runbook 9) | `export-lab-data.mjs`, `v1-revision-lab-data.js` | The lab runs unchanged | Loop check and smoke run green; diff shows one lab file |
| A7 | `export-app-copy.ts`: the map, the writes, `CHECK=1` | `scripts/export-app-copy.ts`, the two generated files | Fallbacks, type and GROQ written from the schema | `npx sanity exec scripts/export-app-copy.ts`, then `CHECK=1 …` exits 0 |
| B1 | Types, queries, normalisers with their check | `utils/sanity/{types,queries}/*`, `normalise.ts`, `.check.mjs` | §4.5 | `npm run check`; `npm run typecheck` |
| B2 | `mergeCopy` with its check | `utils/sanity/merge-copy.*` | §4.4, case 9 over the real fallback | `npm run check` |
| B3 | Fetchers and query keys | `utils/sanity/api/*` | §4.5 | `npm run typecheck` |
| B4 | `constants/copy.ts`, `copy/scan.ts`, the eight gap files, `copy.check.mjs` | `constants/**` | §5.2 green; old `Copy` gone | `npm run check` |
| B5 | The six hooks and `useChrome`; foreign edits if the tree needs them | `hooks/*`, listed files | Frozen kit compiles unchanged | `npm run typecheck`; `npm run lint` |
| B6 | `utils/content/format.ts` with its check | `utils/content/format.*` | §4.7 | `npm run check` |
| B7 | `content.check.mjs` and `content-revision.mjs` rewritten; run to zero (runbook 10) | `scripts/content*.mjs` | Every §5.4 rule runs; zero failures | `npm run check:content` |
| B8 | Final sweep | all | Acceptance below | §11's commands, in order |

## 11. Acceptance

From `good-partner/`:

1. `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings; the new checks
   (`merge-copy`, `normalise`, `format`, `constants/copy`) are among those run.
2. `npm run check:content` against `revision`: zero failures, and the pass line reads 8 programs,
   107 actions, 45 sequences, 14 questions.
3. `rtk proxy grep -rn "from '@/" src/utils/sanity/normalise.ts src/utils/sanity/merge-copy.ts src/utils/content/format.ts src/constants`
   shows `import type` only.
4. Temporarily adding an em dash to a string in `constants/copy-gaps/today.ts`, and separately the
   word "streak", each makes `npm run check` fail (then revert; say so in the hand-back).

From `studio-gp/`:

5. `npx tsc --noEmit -p .` and `npx sanity schema validate` clean.
6. `node --test scripts/revision-sources.check.mjs` and `node --test scripts/app-copy.check.mjs`
   green.
7. `CHECK=1 npx sanity exec scripts/export-app-copy.ts` exits 0.
8. `npx sanity exec scripts/import-revision.ts --with-user-token` prints `Nothing to do.`

From the repo root:

9. `node --test docs/design/ledge/v1-revision-loop.check.mjs` and
   `node docs/design/ledge/v1-revision-lab.smoke.cjs` green; `git diff --stat master -- docs/design/ledge`
   lists only `v1-revision-lab-data.js` among the lab's files.
10. No path outside A §4.1's F3 rows changed, except §8's foreign edits.

## 12. Left for the device pass

Nothing visual. Whether the dev poll (2 s invalidation of `['sanity']`) is cheap enough with six
queries instead of the old ones, and that a Studio edit reaches the running app, are seen in wave
4's smoke run.

## 13. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | The CLI may not be logged in, so the import cannot write | Step 0 checks first; if no token can be had, part A stops after A3 and is reported blocked; part B still lands against the current dataset shape except B7 |
| 2 | A schema-derived removal deletes something a feature slice later wants | §4.2 keeps every legacy line a v1 screen was seen to need (the lab's reads plus the empty, error and store states). Anything else is a copy gap, and the backup holds the old value |
| 3 | Step types become one `flowStep` marker and a one-field `quizStep`, not the eight old types with their copy | Copy lives once, in the v1 sections; the step list keeps only order and the questions. "Intro as its preamble" is read as its place in the flow |
| 4 | The free text's question `title` duplicates `freeText.title` | The import sets it from `freeText.title`; check H4 fails if they ever differ |
| 5 | `constants/motion.ts` (frozen) has em dashes in comments | The em-dash scan strips comments; strings anywhere under `constants/` are still covered |
| 6 | Generated files could be edited by hand | sha256 footer checked offline; `CHECK=1` checked in the studio |
| 7 | A program or action the normalisers drop vanishes silently | `check:content` holds every rule the normalisers enforce, so in `revision` nothing is dropped; in `__DEV__` each normaliser logs what it dropped with `console.warn` |
| 8 | `useAppConfig` throws on bad dimensions, blocking the config gate | Correct: the spider and every reason line need all six. `check:content` J1 prevents it |
| 9 | `chrome.profileTabLabel`'s `initialValue` disagrees with `revision` | Set to what `revision` holds; the field name stays (renaming a key is not worth a move) |
| 10 | The lab's export shape must not move | §4.10 keeps it; step 9 proves it with the smoke run |
| 11 | `docs/commands.md` names `backfill-content.ts` and `pin-decision.check.mjs`, which this slice deletes | Docs are wave 4's; listed in the hand-back |
| 12 | `studio-gp/initial_programs.tar.gz` is an old seed archive | Left alone; not named by A §4.2 |

## Contract amendments requested

None. §7's rows tighten A §6.4 (added sections, unions, exported constants) without changing a
name or a shape there.

## As built

Built on `feat/v1-content` (2026-12-05). Every task A1 to B8 is done; nothing is blocked.

**The runbook, as run** (from `studio-gp/`, `SANITY_STUDIO_DATASET` unset; every command printed
`Dataset: revision`; nothing named `production`):

| Step | Result |
| --- | --- |
| 0. Auth | `npx sanity debug --secrets`: a user token, role administrator (printed redacted) |
| 1. Backup | `/private/tmp/claude-501/s/239329630579/scratchpad/f3/revision-before-f3.tar.gz` (56 422 bytes). A scratch folder: copy it somewhere durable if it matters past a reboot |
| 2. Baseline | `Nothing to do.`, em dashes replaced (0). Review finding 3's rule was not needed; it is written into §6 |
| 3. Schema | `npx tsc --noEmit -p .` clean; `npx sanity schema validate` 0 errors, 0 warnings |
| 4. Parsers | `node --test scripts/revision-sources.check.mjs scripts/app-copy.check.mjs`: 19 of 19 |
| 5. Dry run | Exactly as §6 foresaw: 0 actions, 8 programs (`-weeks`, `-unlockCondition`), 0 sequences, 5 singletons; 40 moves; 118 removals, each a key §4.2 does not move or a moved source |
| 6. Apply | `Committed transaction crIbKs2KKed2zpDi7TiTiN` |
| 7. Idempotent | `Nothing to do.` (again at the end) |
| 8. Deploy schema | `Deployed 1/1 schemas`: workspace `default`, dataset `revision` |
| 9. Lab data | Regenerated; differs only by `today.minutesUnit` (never read) and `nextProgram.emptyState._type`. Loop check 56/56, smoke run clean |
| 10. Content | `content: 9318 checks passed (8 programs, 107 actions, 45 sequences, 14 questions)` |

**Final checks.** From `good-partner/`: `npm run typecheck` and `npm run lint` clean (zero warnings);
`npm run check` 326 of 326 (merge-copy 9, normalise 12, format 3, constants/copy 5 among them);
`npm run check:content` as step 10. From `studio-gp/`: tsc and schema validate clean, 19 of 19 checks,
`CHECK=1 npx sanity exec scripts/export-app-copy.ts` exits 0 ("the generated files match the
schema"), the import's dry run `Nothing to do.`. From the root: `node --test docs/design/ledge/*.check.mjs`
56 of 56, `node docs/design/ledge/v1-revision-lab.smoke.cjs` clean, and
`git diff --stat` on `docs/design/ledge` shows `v1-revision-lab-data.js` only. Acceptance 4: an em dash,
then "streak", in `constants/copy-gaps/today.ts` each failed `npm run check`; reverted.

**The eight lab-era `check:content` failures** (`deckLabel`, `deckA11yLabel`, `doneTodayBody`,
`finaleBookCaption`, three `bridgeStep` fields, `quizMessages`): none remains. D0's trim had already
dropped the rules that reported them; the fields themselves are now gone from schema and dataset, and
A1/B2 would fail on any of them coming back.

**Review findings.** 1: `normalise.ts`, `merge-copy.check.mjs`, `normalise.check.mjs`, `format.check.mjs`,
`copy.check.mjs` and `scripts/content*.mjs` import `generated.ts` by relative path with the extension;
acceptance 3's grep shows `import type` only for `@/`. 2: for wave 4 below. 3: written into §6; the
baseline was clean. Note 5: for F4 below.

**What other slices asked, confirmed.** `useChrome()` is exported from `hooks/use-app-config.ts` with
`loading`, `closeCta`, `retry` and `genericError` (plus every `Copy['chrome']` leaf). `Copy.paywall.legal`
carries `termsUrl` and `privacyUrl`. `Copy.today.nextProgram` exists (with `emptyState.{heading, cta}`).
`Copy.paywall.variants.soft.waitSeconds` is `number`, fallback 4, merged as a finite number. The free text
is the last onboarding question: `toOnboarding` puts it last whatever the CMS order, and `check:content`
H2 fails unless the 14th question is the one `text`/`isOpenText` question. A sequence slot whose action,
backup or alternate does not resolve fails F2 (`content-revision.mjs`, the F block: "does not resolve to a
published action"); a mutation run proved it, and K1 also fails if `toSequences` drops a sequence.

**Differs from the spec, and decisions.**
- Commit scope is `content` (the dispatch), not `cms`. The B1 commit leaves typecheck red until the hooks
  commit four later (the old `useChrome` read `config.chrome`); every check is green at the branch head.
- `appCopy(sections, singletons)`: a second argument gives `keys`. `scripts/generated-files.mjs` (new)
  holds the sha256 sealing and the file writes, so the Studio's TypeScript needs no Node types.
  `export-app-copy.ts` also fails when a `MOVES` target is not a schema field (§5.5).
- `import-revision.ts` gains `DUMP=1` (prints the singletons it would write) and logs "Moved into a v1
  section" beside "Removed (no field in the schema)". Removals are one pure `pruneToFields` (checked);
  `RETIRED` is gone.
- `paywallPage` and `profilePage` lose their old `title` too (§4.1 lists only the v1 fields).
- `todayPage.card.sourcesMore` had no value in `revision`; it was seeded from its `initialValue`, `+{n}`.
- Not created: `utils/sanity/types/pages.ts` (after D0, `state-view.tsx` declares its own `ScreenState`;
  nothing imports the file) and the `AppDimension` alias (nothing imports it).
- No foreign edits: `useChrome` keeps the names the placeholder `app/index.tsx` reads (`retry`,
  `genericError`), so it compiles unchanged; `ui-capture.tsx` only uses `useAppConfig` and
  `appConfigQueryKey`, both kept.
- `SETUP_KEYS` is `{ living, state, months }` (the shape of `OnboardingContent.keys`); `Object.values` gives
  the three keys.
- `check:content` adds K1 (the app's normalisers drop nothing) and fetches each program's sequences with
  the app's own `sequencesQuery`.
- `useSequences(null)` is disabled with the key `['sanity', 'sequences', -1]`.

**Quiz em dashes (traceability §6.2 row 15).** Replaced by an earlier import run; the baseline and every
dry run found none, and C1 passes over every document. The lines, by key: the titles of `presence_1`,
`initiative_1`, `curiosity_1`, `curiosity_2`, `reliability_2`; the answers `expression_1.almost_always`,
`expression_2.rarely`, `initiative_1.almost_always`, `curiosity_1.rarely`, `curiosity_1.often`,
`curiosity_1.almost_always`, `curiosity_2.almost_always`, `reliability_2.sometimes`. Before and after:
the first thirteen entries of `EM_DASH_FIXES` in `studio-gp/scripts/revision-sources.mjs`.

**Copy gaps.** None from this slice; the eight `constants/copy-gaps/*.ts` files are empty. **Pending SQL.**
None.

**For wave 4 and the owner.**
- Redeploy the hosted Studio (`npx sanity deploy` from `studio-gp/`) before anyone edits `revision`: until
  then the hosted Studio still shows the old step types and fields, and anything written there is
  invisible to the app and fails A1. Until it is redeployed, edits go through the import only.
- After any copy `initialValue` change: `npx sanity exec scripts/export-app-copy.ts`, then the import
  (dry run, then `APPLY=1`); `CHECK=1` and `npm run check` catch a missed regeneration.
- `docs/commands.md`, `docs/status.md` and `docs/product-gaps.md` still name deleted scripts
  (`backfill-content.ts`, `pin-decision.check.mjs`, `import-library-v4.ts`, `library-v4.json`).
- F4: `Copy.today.celebrationLines` also holds `noRepeatWithin` (number) and `programEndStats` (string);
  pick the eight pools out for F2's `pools`.

**Left for the device pass.** As §12: the dev poll with six queries, and a Studio edit reaching the app.


### Fix round 1

From `docs/superpowers/reviews/2026-12-05-v1-app-build-code-review-04-content.md` and the coordinator's
rulings, after merging `feat/v1-app` (clean).

| # | Finding | Fix |
| --- | --- | --- |
| 1 | Bad content as empty success | `toOnboarding` throws `ContentError` for a missing flow, no cards, or no free text; `toPrograms`, `toActions` and `toSequences` throw when nothing usable is left. One check case each (`normalise.check.mjs`, 18 cases) |
| 2 | Dataset default | `utils/sanity/client.ts` and `scripts/content.check.mjs` fall back to `revision`; `.env.example` says so (a one-line foreign edit the ruling asked for) |
| 3 | Import guard | Writes only to `revision`; any other dataset needs `ALLOW_DATASET=<that name>`; `ALLOW_PRODUCTION` is gone. Seen refusing `SANITY_STUDIO_DATASET=production` |
| 4 | ContentError retried | `utils/sanity/retry.ts` `retryUnlessContent`, set on the five content query hooks: network failures retry twice, a `ContentError` never |
| 5 | Silent drops in `toOnboarding` | Each dropped question is logged in dev; a card with fewer than two answers, or one with an empty value or label, is dropped |
| 6 | C2 too narrow | Also scans quiz titles and answer labels, dimension names, descriptions and band lines (a mutation run proved it fails) |
| 7 | Lists merged by two fixed names | The generator emits `COPY_LISTS` (each list's member fields); `mergeCopy` keeps an entry by those fields |
| 8 | Number settings unbounded | The generator reads each number's bounds off its schema validation into `COPY_BOUNDS` and `CONFIG_BOUNDS`. `mergeCopy` and `toAppConfig` take a CMS number only inside its bounds, else the fallback (outside the range falls back rather than being clamped to the edge). `check:content` B1 holds the same bounds |
| 9 | Answers' stale keys | `restructureSteps` keeps `_key`, `_type`, `value`, `label`, `score`, `mapsToDimension` (`_type` kept: Sanity's array members carry it). The dry run on `revision` said `Nothing to do.`: no answer holds a stale key, so there was nothing to apply and no transaction |
| - | Terms and privacy URLs are the home page | Left as they are, for the owner (ruling 4) |

Checks after the round: typecheck and lint clean; `npm run check` 336 of 336; `npm run check:content`
9318 passed (8 programs, 107 actions, 45 sequences, 14 questions); Studio checks 21 of 21, schema validate
clean, `CHECK=1` export matches; import dry run `Nothing to do.`; lab check 56 of 56 and smoke run clean,
lab data unchanged. The first fix commit (`bbacd2f`) is red alone (it reads `CONFIG_BOUNDS`, generated in
the next commit); the head is green.

### Wave 4 content pass

On `feat/v1-copy`. Every line of the eight `constants/copy-gaps/*.ts` files (63 entries, 53 distinct keys) is now a
`copy()` field with the gap's exact wording as its `initialValue`, regenerated into `COPY_FALLBACK`, `Copy` and
`copyQuery` by `export-app-copy.ts`, and read through `useCopy()` by its 27 callers. 52 fields: the clock words land
once at `config.chrome.{clockEarlier, clockLater, clockField}`, the clock's and the setup's "Done" join as
`config.chrome.keypadDone` (the gap file's note asked for it), the tile words once at
`todayPage.position.{tileDone, tileCurrent, tileLater}`. Paths moved from their proposal: `chartValueGain` to
`profilePage.progress.chartValueGainA11y` (not `kept`, which holds only 26 November lines); the ending's `saveError` to
`paywallPage.sealedLetter.skipError` as its comment named it; today's unplaced lines to `card.{backHead, frontA11y,
backA11y}`, `states.{scoreA11y, chartA11y}`, `whenSheet.customTomorrow`, `status.noProgramBody`, `position.pillHint`.
The gap files keep an empty `gaps` export (`copy.check.mjs` still scans them, for the next round).

- No change to the import: its seeding fills every new field from the schema. Dry run: Copy (5) singletons, 0 moves,
  1 removal (`profilePage.kept.loadError`), nothing else. `check:content` B1 covers each new field from the fallback,
  so it needs no list.
- `Copy.me.kept.loadError` is removed from schema, type and `MOVES`: the Rulings give the Me tab's error the generic
  state, so nothing was written for it to fill.
- `mergeCopy`'s `shape` is required, `bounds` and `lists` both.
- B6 uses the paywall's own `writtenPriceIn` (`utils/paywall/prices.ts`, also used by `fillPrice` and `figureParts`):
  a currency sign or code beside a figure outside the `{token}` slots. Cases in `prices.check.mjs` drive B6 itself.
- `meModel`, `identityLine`, `identityHeading`, `chartLabel` lose their `gaps` argument; `failureLine` takes
  `Copy['onboarding']`; `paywallModel` reads `body.monthlyPrice` itself; `tileLabel` takes the position lines.

Until the owner runs the import with `APPLY=1`, `check:content` fails on exactly the 52 new fields (B1, empty) and
on `profilePage.kept.loadError` (B2, still in the dataset). Then `npx sanity schema deploy` and `npx sanity deploy`.
`todayPage.programScreen.feedbackLabel` still has no reader (amendments §2 task 5): left for the owner.

### The dimensions' order (screen reviews: Me I5, paywall and ending M6)

The app draws the spider in `config.dimensions` order and breaks Strongest / Where to grow ties by it, so the order is
content, not code: `toAppConfig` keeps it as it is. The design's order is Presence, Expression, Initiative,
Resilience, Curiosity, Reliability (`DIMS` in `docs/design/ledge/tokens.js`; `DIMENSION_IDS`); the dataset holds
Presence, Expression, Initiative, Curiosity, Reliability, Resilience. `import-revision.ts` now moves the members into
the design's order on its next write (`orderDimensions` in `revision-sources.mjs`: the same objects, `_key`s and
fields kept, idempotent, checked), listed in the dry run under "Reordered". `check:content` has a new rule, J3
(`inDesignOrder` in `normalise.ts`, checked), so until the owner runs the import with `APPLY=1` it fails on J3 too,
beside the 52 B1 and the one B2 above.
