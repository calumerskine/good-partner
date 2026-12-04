// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --env-file=.env.local scripts/content.check.mjs
//
// Content lives in Sanity, is edited by a human outside this repo, and is covered by no
// typecheck. This asserts the invariants the app assumes — the ones Phase 2 verified by hand.
//
// It reuses the app's real GROQ strings so a query edit is exercised here rather than being
// shadowed by a copy. It builds its own client because src/utils/sanity/client.ts reads
// `__DEV__`, which only exists inside the bundler.
import { createClient } from '@sanity/client'
import { appConfigQuery } from '../src/utils/sanity/queries/app-config.ts'
import { onboardingFlowQuery } from '../src/utils/sanity/queries/onboarding.ts'
import { programsQuery } from '../src/utils/sanity/queries/programs.ts'
import { paywallPageQuery, profilePageQuery, todayPageQuery } from '../src/utils/sanity/queries/pages.ts'
import { filled } from '../src/utils/content/filled.ts'
import { programOffer, rankPrograms } from '../src/utils/scoring/match-program.ts'
import { checkRounds } from '../src/components/onboarding/rounds.ts'
import { libraryQuery } from '../src/utils/sanity/queries/library.ts'
import { swapCoverage } from '../src/utils/program/assign-swaps.ts'
import { normaliseLibrary } from '../src/utils/program/normalise-library.ts'
import { checkRevision } from './content-revision.mjs'

const RELATIONSHIP_STATES = ['thriving', 'drifting', 'strained']
const LEGACY_STATES = ['healthy', 'tension', 'crisis']
const LIVING_SITUATIONS = ['cohabitants', 'separated', 'ldr']

const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID
if (!projectId) {
  console.error(
    'EXPO_PUBLIC_SANITY_PROJECT_ID is unset. Run with --env-file=.env.local from good-partner/.',
  )
  process.exit(2)
}

const client = createClient({
  projectId,
  dataset: process.env.EXPO_PUBLIC_SANITY_DATASET ?? 'production',
  apiVersion: process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? '2026-05-15',
  ...(process.env.EXPO_PUBLIC_SANITY_TOKEN ? { token: process.env.EXPO_PUBLIC_SANITY_TOKEN } : {}),
  useCdn: false, // never assert against a stale CDN copy
  perspective: 'published', // exactly what the app sees — drafts must not rescue a check
})

// Content has many documents; reporting every problem in one run beats failing on the first.
const problems = []
// Not failures: gaps that are a content job and shrink as content is added.
const warnings = []
let checks = 0
const check = (ok, message) => {
  checks++
  if (!ok) problems.push(message)
}

const [config, onboardingFlow, programs, programRefs, todayPage, profilePage, paywallPage, actionIds, library, sourceless] = await Promise.all([
  client.fetch(appConfigQuery),
  client.fetch(onboardingFlowQuery),
  client.fetch(programsQuery),
  // programsQuery dereferences nextPrograms, so a dangling reference arrives as null and its id
  // is lost. The raw refs name it.
  client.fetch(`*[_type == "program"]{ programId, "refs": nextPrograms[]._ref }`),
  client.fetch(todayPageQuery),
  client.fetch(profilePageQuery),
  client.fetch(paywallPageQuery),
  client.fetch(`*[_type == "action"].actionId`),
  client.fetch(libraryQuery),
  client.fetch(`*[_type == "action" && (!defined(sources) || sources == "")].actionId`),
])

// --- the singletons every screen reads --------------------------------------

check(!!config, 'config is missing or unpublished — the app has no dimensions or tab labels')
check(!!onboardingFlow, 'onboardingFlow is missing or unpublished — onboarding cannot render')
check(programs?.length > 0, 'no published programs — no user can be matched to anything')

const dimensionIds = (config?.dimensions ?? []).map((d) => d.id)
check(
  dimensionIds.length === 6,
  `config has ${dimensionIds.length} dimensions, expected 6 — the spider graph is built from these`,
)
for (const d of config?.dimensions ?? []) {
  check(!!d.id, `a config dimension has no id.current (name: ${d.name ?? 'unnamed'})`)
  check(d.scoreBands?.length > 0, `dimension "${d.id}" has no scoreBands — Profile shows no band copy`)
}

// --- programs and the actions they point at ---------------------------------

const publishedActionIds = new Set((actionIds ?? []).map(String))
check(publishedActionIds.size > 0, 'no published action documents')

for (const program of programs ?? []) {
  const label = `program ${program.programId} (${program.name})`

  check(program.weeks?.length > 0, `${label} has no weeks — computeCurrentDayInfo yields 0 days`)
  check(
    dimensionIds.includes(program.primaryDimension),
    `${label} primaryDimension "${program.primaryDimension}" is not a config dimension — rankPrograms can never score it`,
  )
  check(
    !program.supportingDimension || dimensionIds.includes(program.supportingDimension),
    `${label} supportingDimension "${program.supportingDimension}" is not a config dimension`,
  )
  for (const state of program.eligibilityCriteria ?? []) {
    check(
      RELATIONSHIP_STATES.includes(state),
      `${label} eligibilityCriteria contains "${state}" — must be one of ${RELATIONSHIP_STATES.join('/')}`,
    )
  }

  for (const [i, week] of (program.weeks ?? []).entries()) {
    const wLabel = `${label} week ${week.weekNumber ?? i + 1}`
    check(!!week.theme, `${wLabel} has no theme — Today's week heading renders empty`)
    check(!!week.focusDimension, `${wLabel} has no focusDimension — the finale's week summary has no dimension`)
    check(filled(week.outcome), `${wLabel} has no outcome — the finale's week summary has no line`)
    // computeCurrentDayInfo hardcodes 5 days per week; a short week strands a day with no action.
    check(
      week.actions?.length === 5,
      `${wLabel} has ${week.actions?.length ?? 0} actions, expected exactly 5`,
    )
    for (const [d, ref] of (week.actions ?? []).entries()) {
      // The app strips the `action-` prefix before matching on the action doc's actionId.
      const actionId = String(ref).replace(/^action-/, '')
      check(
        publishedActionIds.has(actionId),
        `${wLabel} day ${d + 1} references "${ref}" — no published action has actionId "${actionId}"`,
      )
    }
  }
}

// --- locks, transitions and who can start what -------------------------------

const refsByProgram = new Map((programRefs ?? []).map((p) => [p.programId, p.refs ?? []]))
for (const program of programs ?? []) {
  const n = program.programId
  const lock = program.minCompletedPrograms ?? 0
  // A lock above programs.length - 1 can never be met: a user cannot finish the program they are unlocking.
  check(
    Number.isInteger(lock) && lock >= 0 && lock <= programs.length - 1,
    `program-${n} can never unlock (minCompletedPrograms ${lock}, ${programs.length} programs)`,
  )
  for (const [i, id] of (program.nextPrograms ?? []).entries()) {
    const exists = id != null && (programs ?? []).some((p) => p.programId === id)
    check(
      exists && id !== n,
      `program-${n} recommends ${id ?? refsByProgram.get(n)?.[i] ?? 'an unknown program'}, which does not exist`,
    )
  }
}

// The quiz results always show a best match (Decision 7): a brand-new user in any state, with
// no completions, must be able to start something.
for (const state of RELATIONSHIP_STATES) {
  const { best } = programOffer(
    rankPrograms({
      dimensionScores: { presence: 0 },
      relationshipState: state,
      programs: programs ?? [],
      completedProgramIds: [],
    }),
  )
  check(!!best, `no program a new ${state} user can start`)
}

// --- coverage report (never fails) -------------------------------------------
// One-entry dimensionScores: the weakest dimension has no second lowest to add its +1 (Decision 15).

const coverage = dimensionIds.map((dim) => ({
  dim,
  cells: RELATIONSHIP_STATES.map((state) => {
    const { best } = programOffer(
      rankPrograms({
        dimensionScores: { [dim]: 0 },
        relationshipState: state,
        programs: programs ?? [],
        completedProgramIds: [],
      }),
    )
    return { dim, state, best }
  }),
}))
const cellText = ({ best }) => (best ? `P${best.program.programId} (${best.score})` : 'none')
const cellWidth = (i) => Math.max(RELATIONSHIP_STATES[i].length, ...coverage.map((r) => cellText(r.cells[i]).length))
const dimWidth = Math.max('weakest'.length, ...coverage.map((r) => r.dim.length))
console.log('coverage: best program for a new user by weakest dimension and state')
console.log(`| ${'weakest'.padEnd(dimWidth)} | ${RELATIONSHIP_STATES.map((s, i) => s.padEnd(cellWidth(i))).join(' | ')} |`)
console.log(`| ${'-'.repeat(dimWidth)} | ${RELATIONSHIP_STATES.map((_, i) => '-'.repeat(cellWidth(i))).join(' | ')} |`)
for (const { dim, cells } of coverage) {
  console.log(`| ${dim.padEnd(dimWidth)} | ${cells.map((c, i) => cellText(c).padEnd(cellWidth(i))).join(' | ')} |`)
}
const zeroCells = coverage.flatMap((r) => r.cells).filter((c) => c.best && c.best.score === 0)
console.log(`score 0: ${zeroCells.map((c) => `${c.dim}/${c.state}`).join(', ') || 'none'}`)
const noTransitions = (programs ?? []).filter((p) => !p.nextPrograms?.length).map((p) => p.programId)
console.log(`no transitions from: ${noTransitions.join(', ') || 'none'}`)
console.log('')

// Every action carries its reference source: the card back shows it.
check(
  sourceless.length === 0,
  `${sourceless.length} actions have no sources: ${sourceless.slice(0, 5).join(', ')}`,
)

// --- swap coverage (warning only) --------------------------------------------
// A "misfit" is a day whose authored action holds neither "all" nor the player's living
// situation; "unswappable" is a misfit assignProgramSwaps finds no sibling for. Those days
// stay as authored, so this is a content job to shrink, not a failure.

// The app reads the library through normaliseLibrary (an untagged action is "all"); so does this.
const swapLibrary = normaliseLibrary(library)
for (const program of programs ?? []) {
  const cells = ['ldr', 'separated'].map((situation) => {
    const { misfit, unswappable } = swapCoverage(program, situation, swapLibrary)
    return `${situation} ${misfit}/${unswappable}`
  })
  warnings.push(`P${program.programId} ${program.name}: ${cells.join(', ')}`)
}

// --- day-1 actions: the first content a new user ever sees -------------------

const dayOneIds = [
  ...new Set(
    (programs ?? [])
      .map((p) => p.weeks?.[0]?.actions?.[0])
      .filter(Boolean)
      .map((ref) => String(ref).replace(/^action-/, '')),
  ),
]
const dayOneActions = dayOneIds.length
  ? await client.fetch(`*[_type == "action" && actionId in $ids]{ actionId, title, description }`, {
      ids: dayOneIds,
    })
  : []
for (const id of dayOneIds) {
  const action = dayOneActions.find((a) => String(a.actionId) === id)
  check(!!action, `day-1 action "${id}" does not resolve`)
  check(!!action?.title, `day-1 action "${id}" has no title`)
  check(!!action?.description, `day-1 action "${id}" has no description`)
}

// --- the taxonomy that Supabase's check constraint also enforces -------------

// Tags are arrays: an action lists every state / living situation it suits, or just "all".
const tagged = await client.fetch(
  `*[_type == "action"]{ actionId, relationshipStateTags, livingSituationTags,
    "stale": defined(relationshipStateTag) || defined(livingSituationTag) }`,
)
const TAG_RULES = [
  ['relationshipStateTags', [...RELATIONSHIP_STATES, 'all']],
  ['livingSituationTags', [...LIVING_SITUATIONS, 'all']],
]
for (const [field, ok] of TAG_RULES) {
  const missing = tagged.filter((a) => !a[field]?.length)
  check(
    missing.length === 0,
    `${missing.length} actions have no ${field}: ${missing.slice(0, 5).map((a) => a.actionId).join(', ')}`,
  )
  const legacy = tagged.filter((a) => a[field]?.some((v) => LEGACY_STATES.includes(v)))
  check(
    legacy.length === 0,
    `${legacy.length} actions still carry a legacy ${field} value: ${legacy
      .slice(0, 5)
      .map((a) => `${a.actionId}=${a[field].join('|')}`)
      .join(', ')}`,
  )
  const bad = tagged.filter((a) => a[field]?.some((v) => !ok.includes(v)))
  check(
    bad.length === 0,
    `actions with an unknown ${field} value: ${bad
      .slice(0, 5)
      .map((a) => `${a.actionId}=${a[field].join('|')}`)
      .join(', ')}`,
  )
  const mixed = tagged.filter((a) => a[field]?.includes('all') && a[field].length > 1)
  check(
    mixed.length === 0,
    `actions with "all" beside other ${field}: ${mixed.slice(0, 5).map((a) => a.actionId).join(', ')}`,
  )
}
const stale = tagged.filter((a) => a.stale)
check(
  stale.length === 0,
  `${stale.length} actions still carry the retired single-value relationshipStateTag/livingSituationTag: ${stale
    .slice(0, 5)
    .map((a) => a.actionId)
    .join(', ')}`,
)

// One document per actionId: the action query takes [0], so a duplicate is picked arbitrarily.
const taggedIds = tagged.map((a) => a.actionId)
const dupes = [...new Set(taggedIds.filter((id, i) => taggedIds.indexOf(id) !== i))]
check(dupes.length === 0, `duplicate actionId: ${dupes.join(', ')}`)

// --- onboardingFlow ↔ calculate-scores --------------------------------------
// This is the break Tier 1 cannot see: calculate-scores is correct for the input it gets and
// silently drops a question with no dimension or a misspelled mapsToDimension. The dimension
// goes unscored, the graph loses an axis, the program match shifts, and nothing errors.

const steps = onboardingFlow?.steps ?? []
const questions = steps.flatMap((s) => (s._type === 'quizStep' ? (s.questions ?? []) : []))
check(questions.length > 0, 'onboardingFlow has no quiz questions')

const seenKeys = new Set()
for (const q of questions) {
  const label = `question "${q.key ?? q._key ?? 'unkeyed'}"`
  check(!!q.key, `${label} has no key — answers are stored under it and cannot be read back`)
  check(!seenKeys.has(q.key), `duplicate question key "${q.key}" — one answer overwrites the other`)
  seenKeys.add(q.key)

  // A question with no `dimension` is a profile or metadata question (living_situation,
  // relationship_state, relationship_age_months) and is checked by key below. Only a question
  // that claims a dimension has to be scoreable.
  if (q.isOpenText || q.isBlindSpot || !q.dimension) continue

  check(
    dimensionIds.includes(q.dimension),
    `${label} has dimension "${q.dimension}", which is not one of ${dimensionIds.join('/')} — it scores nothing`,
  )
  check(q.options?.length > 0, `${label} has no options`)
  for (const opt of q.options ?? []) {
    check(
      typeof opt.score === 'number',
      `${label} option "${opt.value}" has no numeric score — selecting it scores nothing`,
    )
  }
}

// The two questions the app reads by key. `toRelationshipState` / `toLivingSituation` in
// utils/supabase/api/onboarding.ts coerce anything unrecognised to null rather than throwing,
// so renaming an option value in Studio nulls the profile column in silence. For
// relationship_state that is severe: rankPrograms then matches no eligibility criteria at all
// and every program takes the -10.
const PROFILE_QUESTIONS = {
  relationship_state: ['thriving', 'drifting', 'strained'],
  living_situation: ['cohabitants', 'separated', 'ldr'],
}
for (const [key, allowed] of Object.entries(PROFILE_QUESTIONS)) {
  const q = questions.find((question) => question.key === key)
  check(!!q, `no "${key}" question — the app reads answers.${key} and will store null`)
  if (!q) continue
  const values = (q.options ?? []).map((o) => o.value)
  for (const value of values) {
    check(
      allowed.includes(value),
      `"${key}" option value "${value}" is not one of ${allowed.join('/')} — Supabase stores null for it`,
    )
  }
  for (const value of allowed) {
    check(values.includes(value), `"${key}" is missing the "${value}" option`)
  }
}

const blindspots = questions.filter((q) => q.isBlindSpot)
const openTexts = questions.filter((q) => q.isOpenText)
check(blindspots.length === 1, `expected exactly 1 blindspot question, found ${blindspots.length}`)
check(openTexts.length === 1, `expected exactly 1 open-text question, found ${openTexts.length}`)
for (const opt of blindspots[0]?.options ?? []) {
  check(
    dimensionIds.includes(opt.mapsToDimension),
    `blindspot option "${opt.value}" maps to "${opt.mapsToDimension}", not a config dimension — no penalty is applied`,
  )
}

// The quiz is dealt as six rounds, one per dimension, in config order, with the note last.
for (const message of checkRounds(steps, config?.dimensions ?? [])) check(false, message)

// Every dimension needs at least one scored question, or its axis is always absent.
for (const dim of dimensionIds) {
  check(
    questions.some((q) => q.dimension === dim && !q.isBlindSpot && !q.isOpenText),
    `no quiz question scores "${dim}" — that axis is missing from every user's graph`,
  )
}

// A quizStep with no questions is dropped by flattenSteps; an author would see it vanish.
for (const step of steps) {
  check(!!step._key, `a step of type ${step._type} has no _key — the resume cursor needs it`)
  if (step._type === 'quizStep') {
    check(step.questions?.length > 0, `quizStep "${step._key}" has no questions and will be skipped`)
  }
}
check(
  steps.some((s) => s._type === 'accountCreationStep'),
  'onboardingFlow has no accountCreationStep — skip-to-sign-in has nowhere to go',
)

// A bridgeStep's CTA calls onComplete() and completes onboarding from wherever it sits, so one
// authored mid-flow drops the user into the app mid-quiz with no error anywhere.
const bridgeSteps = steps.filter((s) => s._type === 'bridgeStep')
check(
  bridgeSteps.length <= 1,
  `onboardingFlow has ${bridgeSteps.length} bridgeStep entries, expected at most 1`,
)
if (bridgeSteps.length === 1) {
  check(
    steps[steps.length - 1]?._type === 'bridgeStep',
    'bridgeStep is not the last step — its CTA would complete onboarding early',
  )
  // Worse than the mid-flow case: the bridge is last, so its CTA is the only
  // way out. Hiding the controls means onboarding can never complete and the
  // app is permanently unusable. Authored by mistake once already.
  check(
    bridgeSteps[0].controlsConfig?.showControls !== false,
    'bridgeStep has showControls: false — its CTA is the only way to finish onboarding',
  )
}

// --- every CMS field is populated -------------------------------------------
// `src/constants/copy.ts` is a fallback, not the source: an empty field here is
// copy an editor cannot see or change. `studio-gp/scripts/backfill-content.ts`
// seeds all of these.

const REQUIRED = {
  config: [config?.chrome, ['todayTabLabel', 'profileTabLabel', 'retryCta', 'loadingLabel', 'genericErrorState', 'programWeeksLabel', 'programActionsLabel', 'effortLabels', 'continueCta', 'finishCta', 'backCta', 'closeCta']],
  todayPage: [todayPage, ['dayWord', 'streakUnit', 'weekCaption', 'tileLabel', 'keptTileLabel', 'todayTileLabel', 'nextTileLabel', 'boardWeekLabel', 'deckLabel', 'deckA11yLabel', 'cardFlipHint', 'cardBackHint', 'minutesUnit', 'completeCta', 'shuffleCta', 'shuffleTitle', 'shuffleDayLabel', 'shuffleFailed', 'writeFailedNotice', 'loadFailedNotice', 'doneTodayHeading', 'doneTodayBody', 'historyLabel', 'historyRowLabel', 'keptSheetTitle', 'keptSheetFeelLabel', 'keptSheetKeptLabel', 'firstRunCta', 'reflectionPrompt', 'celebrationContinueCta', 'celebrationFinalCta', 'programCompleteState', 'nextProgram', 'actionCompleteState', 'weekCompleteState', 'programCompleteEventState', 'celebrationErrorState', 'plaqueKeptLabel', 'plaqueWeekLabel', 'plaqueOfLabel', 'weekBoardOverline', 'finaleBoardLabel', 'finaleBookCaption', 'errorState', 'noProgramState', 'noActionState']],
  profilePage: [profilePage, ['title', 'proLabel', 'livingSituationLabels', 'statActionsLabel', 'statStreakLabel', 'statFocusLabel', 'statEmptyValue', 'chartTitle', 'chartLabel', 'chartValueLabel', 'strengthLabel', 'focusLabel', 'manageSubscriptionLabel', 'noScoresState', 'errorState', 'reminderTitle', 'reminderSubtitle', 'reminderPresets', 'reminderNotificationTitle', 'reminderNotificationBody', 'reminderDeniedState']],
  paywallPage: [paywallPage, ['title', 'subtitle', 'pitchLabel', 'features', 'ctaLabel', 'footnote', 'restoreLabel', 'dismissLabel', 'termsLabel', 'privacyLabel', 'noOfferingState', 'loadingPlansLabel', 'purchaseErrorMessage', 'restoreErrorMessage']],
}
for (const [name, [doc, fields]] of Object.entries(REQUIRED)) {
  check(doc != null, `${name}: no published document — the screen renders from local fallbacks`)
  for (const f of fields) check(filled(doc?.[f]), `${name}.${f} is empty — renders from local fallback`)
}
// A screen state counts as filled by its heading; these parts are drawn too.
check(filled(todayPage?.programCompleteEventState?.cta), 'todayPage.programCompleteEventState.cta is empty — "See how you\'ve changed" renders from local fallback')
check(filled(todayPage?.programCompleteState?.cta), 'todayPage.programCompleteState.cta is empty — "Choose your next program" renders from local fallback')
check(filled(todayPage?.nextProgram?.emptyState?.cta), 'todayPage.nextProgram.emptyState.cta is empty — the next-program screen\'s "Back to Today" renders from local fallback')
check(filled(todayPage?.celebrationErrorState?.body), 'todayPage.celebrationErrorState.body is empty — renders from local fallback')
const STEP_FIELDS = {
  welcomeStep: ['ctaText', 'signInPrompt'],
  resultsStep: ['loadingLabel', 'scoresLabel', 'scoreA11yLabel', 'scoreSentence', 'startHereLabel', 'bestMatchLabel', 'chooseCta', 'previewCta', 'matchReasonWeakest', 'matchReasonDefault', 'programTitle', 'programSubtitle', 'programSubtitleOne', 'programSubtitleNone', 'alternativesLabel', 'seeProgramCta'],
  programOverviewStep: ['freeWeekCta'],
  accountCreationStep: ['dividerLabel', 'emailSignUpCta', 'emailSignInCta', 'emailPlaceholder', 'passwordPlaceholder', 'emailError', 'passwordError', 'createAccountCta', 'signInCta', 'toSignInLink', 'toSignUpLink', 'googleCta', 'connectionError', 'syncFailedMessage', 'retryFailedMessage', 'saveFailedMessage', 'confirmEmailState'],
  bridgeStep: ['insightLabel', 'weekCaption', 'tileLabel', 'todayTileLabel', 'cardFlipHint', 'cardBackHint', 'minutesUnit', 'deckLabel', 'deckA11yLabel'],
}
for (const step of onboardingFlow?.steps ?? []) {
  for (const f of STEP_FIELDS[step._type] ?? []) check(filled(step[f]), `onboardingFlow ${step._type}.${f} is empty`)
}
check(filled(onboardingFlow?.quizMessages), 'onboardingFlow.quizMessages is empty or half-filled')

// --- the v1 revision's content (stages, sequences, the new copy) ----------------

const revision = await checkRevision(client, check)

// --- report ------------------------------------------------------------------

if (revision.skipped) console.warn(`v1 revision: skipped, ${revision.skipped}\n`)

if (warnings.length) {
  console.warn('swap coverage (misfit/unswappable days):')
  for (const w of warnings) console.warn(`  ⚠ ${w}`)
}
if (problems.length) {
  console.error(`content: ${problems.length} of ${checks} checks failed\n`)
  for (const p of problems) console.error(`  ✖ ${p}`)
  process.exit(1)
}
console.log(
  `content: ${checks} checks passed (${programs.length} programs, ${publishedActionIds.size} actions, ${questions.length} questions)`,
)
