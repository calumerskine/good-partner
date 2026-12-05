# v1 app build: code review, slice F3 Content

Spec compliance: pass
Quality: changes needed

Reviewed `git diff f776e67..cf1c151 -- good-partner studio-gp docs/design/ledge` against spec 04 (with its "As
built"), the 04 section of the foundations spec review, architecture §3, §5 F3, §6.4 and §9, data-model §2 and
§5, design §5 and round 4. The contract in §6.4 is met name for name. The builder's stated differences hold up:
`types/pages.ts` and the `AppDimension` alias were not created because nothing imports them, `useChrome` keeps
the names the placeholder root reads, `SETUP_KEYS` is an object, and `check:content` adds K1. Round 4's three
CMS changes are in place: `freeBlock` has the owner's line, `position.firstTimeIntro` is gone, and `waitSeconds`
is a number with fallback 4. No secret, no new `EXPO_PUBLIC_*`, and no path outside F3's ownership except the
spec's own "As built".

Re-run here: the four new app checks and the two Studio checks (29 and 19 pass), `CHECK=1 npx sanity exec
scripts/export-app-copy.ts` ("the generated files match the schema"), and `npm run check:content` (9318 passed,
8 programs, 107 actions, 45 sequences, 14 questions).

| # | Severity | File and line | What is wrong | Why it matters | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `good-partner/src/utils/sanity/normalise.ts` 173 to 181 (also `toPrograms` 75, `toActions` 108) | Only `toAppConfig` can fail. If `onboardingFlow` is missing or unpublished, or the quiz has no free text, `toOnboarding` still succeeds and returns `questions: []` and `keys.openText: ''`. In the same way, an empty or fully dropped programs or actions list succeeds as `[]` or `{}`. | Bad content then shows up as empty content, not as the error state. S3a would draw a quiz with no cards and store the free text under the key `''`. Matching would find no program and Today would find no action, all with `isSuccess` true, so no retry screen appears. | `toOnboarding` should throw `ContentError` when `raw` is not an object, when there are no cards, or when there is no free text. `toPrograms` and `toActions` should throw `ContentError` when the result is empty. The hooks then error as `useAppConfig` already does. Add one check case for each. |
| 2 | important | `good-partner/src/utils/sanity/client.ts` 4; `good-partner/scripts/content.check.mjs` 27 | Both default the dataset to `'production'` when `EXPO_PUBLIC_SANITY_DATASET` is unset. A §3.6 says the app reads `revision`, and the brief expects `check:content` to read `revision` by default. | Neither file can write, so this is not a safety hole. But a build or EAS profile without the variable (wave 4 sets it) reads the 26 November shape. There, every program lacks `stages` and is dropped without a word, and with finding 1 the app looks empty instead of failing. `client.ts` is inside F3's `utils/sanity/**`. | Make `'revision'` the default in both files. Optionally log the dataset in `__DEV__`. |
| 3 | minor | `studio-gp/scripts/import-revision.ts` 66 | The write guard refuses only the literal `'production'`, and `ALLOW_PRODUCTION=1` turns the guard off. A §9 says nobody writes `production` and that the import refuses it. | Any other dataset name is written without question, and one environment variable reopens `production`. | Write only when `dataset === 'revision'` (an allowlist). Drop the `ALLOW_PRODUCTION` escape, or leave it only for the release cut-over decision and make it name the dataset explicitly. |
| 4 | minor | `good-partner/src/hooks/use-app-config.ts` 8 (with `utils/query-client.ts` `retry: 2`) | A `ContentError` is deterministic, but the shared client retries it twice with backoff. | The config gate's error state arrives about 3 s late, and the query refetches 3 times. The same will apply to finding 1's new errors. | Pass `retry: (n, e) => !(e instanceof ContentError) && n < 2` in each content hook, or set it once in the shared client's defaults. |
| 5 | minor | `good-partner/src/utils/sanity/normalise.ts` 173 to 181 | `toOnboarding` drops some questions without logging them: a second open-text question, and any question that is neither `select_one` nor open text. It also keeps a card with no options, or with an option that has an empty `value`. Spec risk 7 says each normaliser logs what it drops in `__DEV__`. | A content slip is invisible in dev. K1 only catches the first case. | Call `dropped(...)` for each skipped question. Drop a card with fewer than two options, or with an empty option `value` or `label`. |
| 6 | minor | `good-partner/scripts/content-revision.mjs` 117 to 122 (C2) | The retired-word rule covers `Copy`, program names and stages. It does not cover quiz titles and option labels, or dimension `name`, `description` and band `copy`. All of these are shown in the UI, and D §5 says `check:content` does the same as the offline check for CMS strings. | A later edit putting "Week 1" or "streak" in a band line or a quiz answer would pass. Leaving actions out is sound: their sources say "Journal" and their rationales say "kept". | Add `onboarding.questions[].{title, options[].label}` and `config.dimensions[].{name, description, bands[].copy}` to `worded`. A scan of the regenerated lab data finds none of these hits today, so the rule passes now. |
| 7 | minor | `good-partner/src/utils/sanity/merge-copy.ts` 19 to 25 vs `studio-gp/scripts/app-copy.mjs` 45 to 56 | The generator accepts any list with an empty `initialValue` whose members have any text fields, and types it with those fields. `mergeCopy` keeps only `quote` and `attribution`. | A second list of that kind would compile, but every entry would merge to nothing, with no error. | Make `app-copy.mjs` report an error for a list whose member fields are not exactly `quote` and `attribution`, or make `mergeCopy` keep each entry's filled string fields by name. |
| 8 | minor | `good-partner/src/utils/sanity/merge-copy.ts` 16; `content-revision.mjs` 88 (B1) | Number leaves take any finite value, including negatives and 0 for `swap.perProgram`, `freeText.limit`, `sealedLetter.limit`, `setup.maxYears`, `results.analysisTimeout` and `variants.soft.waitSeconds`. | A CMS `-1` or `0` reaches the loop and the screens. B1 cannot catch it. | B1 should require `>= 0` for every number leaf (as J2 does for `scoreSteps`), and `> 0` for the limits. |
| 9 | minor | `studio-gp/scripts/revision-sources.mjs` `restructureSteps` `keep` | Each option is copied whole (`{...o}`), and `pruneToFields` leaves arrays alone. | A retired option key in `revision` is never removed, and A1, A2 and B2 never look inside quiz options. | Keep only `_key`, `value`, `label`, `score` and `mapsToDimension` for each option. |

## Could not verify from reading

- That the hosted Studio still runs the old schema until wave 4 redeploys it. The "As built" says so, and the
  hand-back carries it.
- That the runbook's transaction (`crIbKs2KKed2zpDi7TiTiN`) and the backup file are what the hand-back says. I
  ran no import, not even a dry run, and did not open the backup.
- Typecheck and lint over the whole app. I ran only the slice's checks.
- A content point for the owner, not a code defect: `paywall.legal.termsUrl` and `privacyUrl` both hold the
  site's home page (`https://www.bethegoodpartner.com`), which store review will not accept as terms or a
  privacy policy.

## Re-review of fix round 1

Scope: only the fixes, `git diff cf1c151..b567fe2` on F3's files in `good-partner` and `studio-gp`, checked
against "Fix round 1" in spec 04. I re-ran the merge-copy, normalise and constants/copy checks (35 pass), the
Studio checks (21 pass) and `CHECK=1 npx sanity exec scripts/export-app-copy.ts` (the files match the schema).

Verdict: Spec compliance: pass. Quality: approved.

| # | Status | What changed |
| --- | --- | --- |
| 1 | fixed | `toOnboarding` now throws `ContentError` in three cases: a missing flow, no cards, or no free text. `toPrograms`, `toActions` and `toSequences` throw when nothing usable is left. Each case has a check. |
| 2 | fixed | `client.ts` and `content.check.mjs` now default to `revision`. |
| 3 | fixed | The import now writes only to `revision`, an allowlist. Any other dataset must be named exactly in `ALLOW_DATASET=<name>`. `ALLOW_PRODUCTION` is gone. |
| 4 | fixed | `retryUnlessContent` is set on the five content hooks. A `ContentError` is never retried. A network failure is retried twice (`failureCount < 2`), the same as the shared client's `retry: 2`. `useCopy` does not need it, because `fetchCopy` cannot throw `ContentError`. |
| 5 | fixed | Each dropped question is logged in dev. A card with fewer than two answers, or with an answer that has an empty value or label, is dropped. A second free text is dropped and logged. |
| 6 | fixed | C2 now also reads quiz titles and answer labels, and dimension names, descriptions and band lines. |
| 7 | fixed | The generator emits `COPY_LISTS`. `mergeCopy` keeps an entry when all of the list's fields are filled, keeps only those fields, and drops `_key`. |
| 8 | fixed | `COPY_BOUNDS` and `CONFIG_BOUNDS` are read from each field's schema validation. All nine number settings and both `scoreSteps` now have bounds. A CMS value outside its bounds takes the fallback, in `mergeCopy` and `toAppConfig`, and B1 enforces the same bounds. Falling back instead of clamping is sound: a value outside the bounds is an editing slip, and the default is the known-good value. |
| 9 | fixed | `restructureSteps` keeps only the schema's answer keys, plus `_key` and `_type`. |

Defects the fixes introduced, or points they leave open (none blocks; both minor):

| # | Severity | File and line | What | The fix |
| --- | --- | --- | --- | --- |
| R1 | minor | `good-partner/src/utils/sanity/merge-copy.ts` `mergeCopy(..., shape = {})` | The third argument is optional, but without it the CMS's quotes are always dropped (no list fields means the fallback `[]`), and no number has bounds. Only `fetchCopy` passes it today. A later caller, such as F4's fixtures merging a CMS sample, would silently lose quotes. | Make `shape` required, or default it to `{ bounds: COPY_BOUNDS, lists: COPY_LISTS }` (the module would then import the generated file by its relative path, as `normalise.ts` does). |
| R2 | minor (note for F4 and S2) | `good-partner/src/utils/sanity/normalise.ts` `toSequences` | Good content is not refused. The error fires only when a program has no usable sequence at all, so a program that lacks one profile still succeeds without that profile, and the caller must handle a missing profile. One case fails instead: a published program with no sequences yet makes `useSequences(id)` error, while `usePrograms` still offers that program for matching. `check:content` F1 stops this happening in `revision`. | No change in F3. F4 and S2 should treat a `ContentError` from `useSequences` as "this program cannot start", not as a screen-wide failure, if they ever query a program the user has not chosen. |

The new `boundsOf` records `min`, `max`, `integer` and `positive`. It does not record `greaterThan` or
`lessThan`, so a field bounded with those would be left unbounded. No field uses them today.
