// The v1 revision's content invariants (data-model §5), run by content.check.mjs.
//
// The app does not read these fields yet, so there is no app query to reuse: the GROQ here is the
// contract the loop will be built against. A dataset without the revision's content (production,
// until the release cut-over) is reported once and skipped, not failed field by field.

const INTENSITY = ['easy', 'moderate', 'vulnerable']
const PROFILES = ['canonical', 'ldr', 'separated', 'drifting', 'ldr-drifting', 'separated-drifting']
const POOLS = ['everyDay', 'reaction', 'feeling', 'vulnerable', 'firstAction', 'stageEnd', 'programEnd', 'backAfterGap']
// One word per concept (design §5). "week" and "day" stay legal: they still name the calendar.
const RETIRED = [/\bstreak/i, /\bkept\b/i, /\bdiary\b/i, /\bjournal/i, /\bthe board\b/i, /\breflection/i, /\bDay \d/, /\bW[1-4]\b/]
const TOKENS = ['n', 'total', 'target', 'time', 'date', 'days', 'stages', 'actions', 'dimension', 'theme', 'minutes', 'moment', '5n', 'annual', 'standardAnnual', 'oneShot', 'upgradePrice', 'top', 'program', 'reason', 'email', 'band', 'picked', 'lowest']
const DIMENSIONS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
const SETUP_KEYS = ['living_situation', 'relationship_state', 'relationship_age_months']

/** Every string under a value, with a readable path. */
const strings = (value, path) =>
  typeof value === 'string'
    ? [[path, value]]
    : Array.isArray(value)
      ? value.flatMap((v, i) => strings(v, `${path}[${i}]`))
      : value && typeof value === 'object'
        ? Object.entries(value).filter(([k]) => !k.startsWith('_')).flatMap(([k, v]) => strings(v, `${path}.${k}`))
        : []
/** Every leaf under a value that is empty: a missing string, an empty list. */
const empties = (value, path) =>
  value === undefined || value === null || value === ''
    ? [path]
    : Array.isArray(value)
      ? value.flatMap((v, i) => empties(v, `${path}[${i}]`))
      : typeof value === 'object'
        ? Object.entries(value).filter(([k]) => !k.startsWith('_')).flatMap(([k, v]) => empties(v, `${path}.${k}`))
        : []

export async function checkRevision(client, check) {
  const [programs, sequences, actions, pages, everything, asked] = await Promise.all([
    client.fetch(`*[_type == "program"] | order(programId){ programId, name, eligibilityCriteria, reasonInDifficulty, stages, "weekActions": weeks[].actions[] }`),
    client.fetch(`*[_type == "programSequence"]{ _id, profile, "programId": program->programId,
      slots[]{ "action": action->actionId, "backup": backup->actionId, "alternate": alternate->actionId } }`),
    client.fetch(`*[_type == "action"]{ actionId, title, feedbackType, estimatedMinutes, intensityLevel, momentTag }`),
    client.fetch(`{
      "todayPage": *[_id == "todayPage"][0]{ position, moments, states, whenSheet, swap, feedback, celebrationLines, nextCard, locked, programScreen, notifications },
      "paywallPage": *[_id == "paywallPage"][0]{ body, variants, sealedLetter, reminders },
      "profilePage": *[_id == "profilePage"][0]{ progress, identity, settings, yearsTogether, yearTogether, blindSpotLabel, blindSpotDiffer, blindSpotMatch, signOutLabel, signOutCancelLabel },
      "config": *[_id == "config"][0]{ scoreSteps, formats },
      "onboardingFlow": *[_id == "onboardingFlow"][0]{ welcome, setup, intro, quiz, freeText, results, account, signIn }
    }`),
    client.fetch(`*[_type in ["action", "program", "config", "onboardingFlow", "todayPage", "profilePage", "paywallPage"]]`),
    client.fetch(`*[_id == "onboardingFlow"][0].steps[_type == "quizStep"].questions[]{ key, dimension, isBlindSpot, isOpenText, options[]{ value, score, mapsToDimension } }`),
  ])

  if (!sequences.length && !programs.some((p) => p.stages)) {
    return { skipped: 'this dataset has no v1 revision content (stages, sequences): run studio-gp/scripts/import-revision.ts, or point EXPO_PUBLIC_SANITY_DATASET at "revision"' }
  }

  // --- programs: four stages, one reason ------------------------------------
  for (const p of programs) {
    const label = `program ${p.programId} (${p.name})`
    check(p.stages?.length === 4, `${label} has ${p.stages?.length ?? 0} stages, expected exactly 4`)
    for (const [i, s] of (p.stages ?? []).entries()) {
      check(!!s.theme, `${label} stage ${i + 1} has no theme: "Stage ${i + 1} · " renders half a line`)
      check(!!s.intent, `${label} stage ${i + 1} has no intent: Today has no reason for the action`)
      check(INTENSITY.includes(s.intensity), `${label} stage ${i + 1} intensity "${s.intensity}" is not one of ${INTENSITY.join('/')}`)
    }
    if ((p.eligibilityCriteria ?? []).includes('strained'))
      check(!!p.reasonInDifficulty, `${label} is open to a strained user but has no reasonInDifficulty: the recommendation has no reason`)
  }

  // --- sequences: every program and profile, twenty slots, three different actions ---
  const published = new Set(actions.map((a) => a.actionId))
  for (const p of programs) {
    // Program 8 is thriving-only, so it has no drifting profiles.
    const want = (p.eligibilityCriteria ?? []).includes('drifting') ? PROFILES : PROFILES.filter((x) => !x.includes('drifting'))
    for (const profile of want) {
      const label = `program ${p.programId} ${profile}`
      const found = sequences.filter((s) => s.programId === p.programId && s.profile === profile)
      check(found.length === 1, `${label}: ${found.length} sequences, expected exactly 1: a user with that profile cannot enrol`)
      const slots = found[0]?.slots ?? []
      if (!found.length) continue
      check(slots.length === 20, `${label}: ${slots.length} slots, expected exactly 20`)
      check(new Set(slots.map((s) => s.action)).size === slots.length, `${label}: an action repeats`)
      for (const [i, s] of slots.entries()) {
        for (const role of ['action', 'backup', 'alternate'])
          check(published.has(s[role]), `${label} slot ${i + 1}: ${role} is not a published action`)
        check(new Set([s.action, s.backup, s.alternate]).size === 3, `${label} slot ${i + 1}: action, backup and alternate must be three different actions`)
      }
    }
    // While the app still reads weeks, the two models must describe the same program.
    const canonical = sequences.find((s) => s.programId === p.programId && s.profile === 'canonical')
    if (canonical && p.weekActions)
      check(
        p.weekActions.map((id) => String(id).replace(/^action-/, '')).join() === canonical.slots.map((s) => s.action).join(),
        `program ${p.programId}: weeks[] and the canonical sequence list different actions`,
      )
  }

  // --- actions --------------------------------------------------------------
  for (const a of actions) {
    check(['reaction', 'feeling'].includes(a.feedbackType), `action "${a.title}" has no feedbackType: Did it has no question to ask`)
    check(Number.isInteger(a.estimatedMinutes), `action "${a.title}" has no estimatedMinutes: the app holds no fallback`)
  }

  // --- copy: every v1 field is filled ----------------------------------------
  // Onboarding (design §7): thirteen question cards, two a dimension and the blind spot, around the setup's three
  // answers and the free text. The count top right and every starting score are computed from this list.
  const questions = asked ?? []
  const cards = questions.filter((q) => !SETUP_KEYS.includes(q.key) && !q.isOpenText)
  for (const key of SETUP_KEYS) check(questions.some((q) => q.key === key), `the quiz has no "${key}" question: the setup screen has nowhere to store it`)
  check(cards.length === 13, `${cards.length} question cards, expected 13: "N left" and the spec's count disagree`)
  check(cards.filter((q) => q.isBlindSpot).length === 1, 'expected exactly one blind-spot question')
  check(questions.filter((q) => q.isOpenText).length === 1, 'expected exactly one free-text question')
  for (const d of DIMENSIONS)
    check(cards.filter((q) => q.dimension === d && !q.isBlindSpot).length === 2, `${d} has ${cards.filter((q) => q.dimension === d && !q.isBlindSpot).length} scored questions, expected 2: its starting score is not like the others'`)
  for (const q of cards) {
    if (q.isBlindSpot) check((q.options ?? []).every((o) => DIMENSIONS.includes(o.mapsToDimension)), 'a blind-spot answer maps to no dimension')
    else check((q.options ?? []).length > 0 && q.options.every((o) => Number.isFinite(o.score)), `question "${q.key}" has an answer with no score: picking it would not count`)
  }

  for (const [name, doc] of Object.entries(pages)) {
    check(!!doc, `${name} is missing or unpublished`)
    for (const [key, value] of Object.entries(doc ?? {})) {
      // An empty quotes list is the decided state: the block is hidden until there are real ones.
      const tree = key === 'body' ? { ...value, quotes: undefined } : value
      const missing = tree == null ? [`${name}.${key}`] : empties(tree, `${name}.${key}`).filter((p) => p !== `${name}.body.quotes`)
      for (const path of missing) check(false, `${path} is empty: the v1 screen renders from a fallback`)
    }
  }
  const pools = pages.todayPage?.celebrationLines ?? {}
  for (const pool of POOLS) check(pools[pool]?.length > 0, `celebration pool "${pool}" is empty: an action could finish with no line`)
  check((pools.stageEnd ?? []).every((l) => l.includes('{n}')), 'a stageEnd line has no {n}: every stage would read the same')

  // --- copy rules -----------------------------------------------------------
  for (const doc of everything)
    for (const [path, s] of strings(doc, doc._id))
      check(!s.includes('—'), `${path} has an em dash: "${s.slice(0, 60)}"`)

  const v1 = [...strings(pages, 'cms'), ...programs.flatMap((p) => strings({ stages: p.stages, reason: p.reasonInDifficulty }, `program-${p.programId}`))]
  for (const [path, s] of v1) {
    for (const word of RETIRED) check(!word.test(s), `${path} uses a retired word (${word.source}): "${s}"`)
    for (const [, token] of s.matchAll(/\{(\w+)\}/g)) check(TOKENS.includes(token), `${path} has an unknown variable {${token}}`)
  }
  // A price is never stored: it comes from the store, localised (design §2, anti-goals).
  for (const [path, s] of strings(pages.paywallPage, 'paywallPage'))
    check(!/[$€£]\s?\d/.test(s), `${path} has a hardcoded price: "${s}"`)

  return { sequences: sequences.length }
}
