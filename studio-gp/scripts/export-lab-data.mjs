// Writes docs/design/ledge/v1-revision-lab-data.js from the CMS, so the lab shows what the CMS holds
// and not a copy typed by hand. Read-only: the dataset is public, so this needs no token.
//
//   node scripts/export-lab-data.mjs            # from studio-gp/; reads `revision`
//   node scripts/export-lab-data.mjs production # another dataset
//
// Re-run after any content edit in the Studio, then reload the lab.
import {writeFileSync} from 'node:fs'

const PROJECT = 'vc59pevj'
const dataset = process.argv[2] ?? 'revision'
const OUT = new URL('../../docs/design/ledge/v1-revision-lab-data.js', import.meta.url)

const QUERY = `{
  "dimensions": *[_id == "config"][0].dimensions[]{ "id": id.current, name, description, "bands": scoreBands[]{ min, max, copy } },
  "config": *[_id == "config"][0]{ scoreSteps, formats, "effort": chrome.effortLabels },
  "today": *[_id == "todayPage"][0]{ position, moments, states, whenSheet, swap, feedback, celebrationLines,
    nextCard, locked, programEnd, nextProgram, programScreen, notifications, "flipHint": cardFlipHint, "backHint": cardBackHint, "minutesUnit": minutesUnit },
  "paywall": *[_id == "paywallPage"][0]{ body, variants, sealedLetter, reminders,
    "legal": { "restore": restoreLabel, "terms": termsLabel, "privacy": privacyLabel } },
  "me": *[_id == "profilePage"][0]{ progress, identity, settings, account,
    "kept": { "living": livingSituationLabels, yearsTogether, yearTogether, "pro": proLabel, "statActions": statActionsLabel, "statFocus": statFocusLabel,
      chartTitle, "strongest": strengthLabel, "grow": focusLabel, "blindSpot": blindSpotLabel, blindSpotDiffer, blindSpotMatch,
      "manage": manageSubscriptionLabel, "signOut": signOutLabel, "cancel": signOutCancelLabel,
      "empty": statEmptyValue, "notificationsOff": reminderDeniedState.heading, "openSettings": reminderDeniedState.cta, "noScores": noScoresState.heading } },
  "programs": *[_type == "program"] | order(programId){ "id": programId, name, "primary": primaryDimension,
    "supporting": supportingDimension, "eligibility": eligibilityCriteria, "minCompleted": minCompletedPrograms,
    "reason": reasonInDifficulty, "next": nextPrograms[]->programId, stages[]{ theme, intent, intensity } },
  "actions": *[_type == "action"] | order(actionId){ "id": actionId, "t": title, "b": description, "why": rationale,
    "src": sources, "m": estimatedMinutes, "mo": momentTag, "i": intensityLevel, "f": feedbackType, "d": primaryDimensionTag },
  "onboarding": *[_id == "onboardingFlow"][0]{ welcome, setup, intro, quiz, freeText, results, account, signIn,
    "asked": steps[_type == "quizStep"].questions[]{ key, title, dimension, isBlindSpot, isOpenText,
      options[]{ value, label, score, mapsToDimension } } },
  "sequences": *[_type == "programSequence"]{ "key": string(program->programId) + "-" + profile,
    "slots": slots[]{ "a": action->actionId, "b": backup->actionId, "x": alternate->actionId } }
}`

const url = `https://${PROJECT}.api.sanity.io/v2026-05-15/data/query/${dataset}?perspective=published&query=${encodeURIComponent(QUERY)}`
const res = await fetch(url)
const {result, error} = await res.json()
if (error || !result) {
  console.error(`export-lab-data: ${error?.description ?? res.status}`)
  process.exit(1)
}

// Refuse to write a file the lab cannot run on: every miss here is content the import should have set.
const problems = []
if (result.actions?.length !== 107) problems.push(`${result.actions?.length} actions, expected 107`)
if (result.sequences?.length !== 45) problems.push(`${result.sequences?.length} sequences, expected 45`)
for (const key of ['position', 'moments', 'states', 'whenSheet', 'swap', 'feedback', 'celebrationLines', 'nextCard', 'locked', 'programEnd', 'nextProgram', 'programScreen', 'notifications'])
  if (!result.today?.[key]) problems.push(`todayPage.${key} is empty`)
for (const p of result.programs ?? []) if (p.stages?.length !== 4) problems.push(`program ${p.id} has no stages`)
for (const key of ['body', 'variants', 'sealedLetter', 'reminders']) if (!result.paywall?.[key]) problems.push(`paywallPage.${key} is empty`)
for (const key of ['restore', 'terms', 'privacy']) if (!result.paywall?.legal?.[key]) problems.push(`paywallPage has no ${key} label`)
// The Me tab: its own three groups, the lines of the build it keeps, and a band line for every score a dimension can have.
for (const key of ['progress', 'identity', 'settings', 'account', 'kept']) if (!result.me?.[key]) problems.push(`profilePage.${key} is empty`)
for (const [key, value] of Object.entries(result.me?.kept ?? {})) if (!value) problems.push(`profilePage has no "${key}" line: run the import`)
for (const key of ['cohabitants', 'separated', 'ldr']) if (!result.me?.kept?.living?.[key]) problems.push(`profilePage has no label for living "${key}"`)
for (const d of result.dimensions ?? []) if (!d.description) problems.push(`dimension ${d.id} has no description: run the import`)
for (const d of result.dimensions ?? []) for (const score of [0, 39, 40, 60, 61, 100]) if (!d.bands?.some((b) => score >= b.min && score <= b.max && b.copy)) problems.push(`dimension ${d.id} has no band line for a score of ${score}`)
// Onboarding: the quiz steps flattened to thirteen cards in order (twelve scored, then the blind spot). The three
// setup questions and the free text have their own screens, so they leave the list; setup keeps their keys.
const SETUP_KEYS = ['living_situation', 'relationship_state', 'relationship_age_months']
const ONBOARDING_COPY = ['welcome', 'setup', 'intro', 'quiz', 'freeText', 'results', 'account', 'signIn']
const {asked = [], ...onboardingCopy} = result.onboarding ?? {}
// Questions keep the app's field names, so LOOP.quizScores is the app's calculate-scores.ts line for line.
const questions = asked.filter((q) => !SETUP_KEYS.includes(q.key) && !q.isOpenText)
const openText = asked.find((q) => q.isOpenText)
for (const key of ONBOARDING_COPY) if (!onboardingCopy[key]) problems.push(`onboardingFlow.${key} is empty`)
for (const key of SETUP_KEYS) if (!asked.some((q) => q.key === key)) problems.push(`the quiz has no ${key} question`)
if (questions.length !== 13) problems.push(`${questions.length} question cards, expected 13`)
if (questions.filter((q) => q.isBlindSpot).length !== 1) problems.push('expected exactly one blind-spot question')
if (!openText) problems.push('the quiz has no free-text question')
for (const q of questions) if (!q.isBlindSpot && !q.options?.every((o) => Number.isFinite(o.score))) problems.push(`question ${q.key} has an answer with no score`)
result.onboarding = {...onboardingCopy, questions, keys: {living: SETUP_KEYS[0], state: SETUP_KEYS[1], months: SETUP_KEYS[2], openText: openText?.key}}

if (problems.length) {
  console.error(`export-lab-data: ${dataset} is not the v1 revision's content:\n  ${problems.join('\n  ')}`)
  process.exit(1)
}

// Sequences point at actions by position, which keeps the file small (900 slots x 3).
const index = new Map(result.actions.map((a, i) => [a.id, i]))
const sequences = Object.fromEntries(
  result.sequences
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((s) => [s.key, s.slots.map((x) => [index.get(x.a), index.get(x.b), index.get(x.x)])]),
)

const data = {dataset, ...result, sequences}
const day = new Date().toISOString().slice(0, 10)
writeFileSync(
  OUT,
  `// GENERATED ${day} from the Sanity "${dataset}" dataset by studio-gp/scripts/export-lab-data.mjs. Do not edit:\n` +
    `// change the content in the Studio and run the script again.\n` +
    `const R1_DATA = ${JSON.stringify(data)};\n`,
)
console.log(`export-lab-data: ${result.actions.length} actions, ${result.programs.length} programs, ${result.sequences.length} sequences, ${questions.length} questions from "${dataset}"`)
