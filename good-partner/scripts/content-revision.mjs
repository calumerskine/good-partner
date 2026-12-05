// The v1 revision's content rules (F3 §5.4; M §2, §5; D §5, §7), over plain fetched data. Run by content.check.mjs,
// which does the fetching with the app's own GROQ. Each rule is named by its id in the spec, so a failure says which.
import { COPY_BOUNDS, COPY_FALLBACK, SINGLETON_FIELDS } from '../src/constants/copy/generated.ts'
import { retiredIn, stringsOf } from '../src/constants/copy/scan.ts'
import { inBounds } from '../src/utils/sanity/merge-copy.ts'
import { writtenPriceIn } from '../src/utils/paywall/prices.ts'
import { inDesignOrder, SETUP_KEYS } from '../src/utils/sanity/normalise.ts'

const DIMENSIONS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
const STATES = ['thriving', 'drifting', 'strained']
const LIVING = ['cohabitants', 'separated', 'ldr']
const INTENSITY = ['easy', 'moderate', 'vulnerable']
const MOMENTS = ['solo', 'presence', 'conversation', 'all']
const PROFILES = ['canonical', 'ldr', 'separated', 'drifting', 'ldr-drifting', 'separated-drifting']
const POOLS = ['everyDay', 'reaction', 'feeling', 'vulnerable', 'firstAction', 'stageEnd', 'programEnd', 'backAfterGap']
const STEPS = ['flowStep:welcome', 'flowStep:setup', 'quizStep:', 'flowStep:results', 'flowStep:program', 'flowStep:account']
const SETUP = Object.values(SETUP_KEYS)
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/
const SNAKE = /^[a-z][a-z0-9_]*$/
const EM_DASH = String.fromCharCode(0x2014)
/** The fields the Studio schema gives an action and a program (studio-gp/schemaTypes/{action,program}). */
const ACTION_FIELDS = ['actionId', 'title', 'description', 'estimatedMinutes', 'rationale', 'sources', 'primaryDimensionTag',
  'livingSituationTags', 'relationshipStateTags', 'momentTag', 'intensityLevel', 'feedbackType']
const PROGRAM_FIELDS = ['programId', 'name', 'primaryDimension', 'supportingDimension', 'eligibilityCriteria',
  'minCompletedPrograms', 'nextPrograms', 'reasonInDifficulty', 'stages']
/** Where each Copy section lives: its document, and the field when it is one field of it. */
const SECTION_SOURCES = {
  chrome: ['config', 'chrome'], formats: ['config', 'formats'], today: ['todayPage'], paywall: ['paywallPage'],
  me: ['profilePage'], onboarding: ['onboardingFlow'],
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const filled = (v) => typeof v === 'string' && v.trim().length > 0
const tokens = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1])
const userKeys = (o) => Object.keys(o ?? {}).filter((k) => !k.startsWith('_'))

/** Every leaf of the fallback beside the CMS's value at the same path: [path, fallback, raw, kind]. */
function leaves(fallback, raw, path, out = []) {
  if (isObj(fallback)) {
    for (const [k, f] of Object.entries(fallback)) leaves(f, isObj(raw) ? raw[k] : undefined, `${path}.${k}`, out)
    return out
  }
  const kind = typeof fallback === 'number' ? 'number'
    : typeof fallback === 'string' ? (CLOCK.test(fallback) ? 'clock' : 'string')
    : !fallback.length ? 'quotes' : typeof fallback[0] === 'string' ? 'pool' : 'choices'
  out.push([path, fallback, raw, kind])
  return out
}

/** Keys under a section the fallback lacks (objects only; arrays are lists of entries). */
function strays(fallback, raw, path, out = []) {
  if (!isObj(fallback) || !isObj(raw)) return out
  for (const k of userKeys(raw)) {
    if (!(k in fallback)) out.push(`${path}.${k}`)
    else strays(fallback[k], raw[k], `${path}.${k}`, out)
  }
  return out
}

/**
 * data: {
 *   copy: the raw copyQuery result; singletons: { [id]: raw document }; programs: raw program documents (with `next`,
 *   their nextPrograms resolved to programId); actions: raw action documents; sequences: every programSequence
 *   ({ _id, programId, profile, slots }); sequencesByProgram: { [programId]: sequencesQuery result };
 *   onboarding: onboardingQuery result; config: appConfigQuery result; everything: every published document of the
 *   eight content types; normalised: { programs, actions, sequences, questions } counts after the app's normalisers
 * }
 * check(ok, message): records one rule result.
 */
export function checkContent(data, check) {
  const { copy, singletons, programs, actions, sequences, sequencesByProgram, onboarding, config, everything, normalised } = data
  const published = new Set(actions.map((a) => a.actionId))

  // --- A: no retired or unknown field ----------------------------------------------------------------------
  for (const [id, fields] of Object.entries(SINGLETON_FIELDS)) {
    const doc = singletons[id]
    check(!!doc, `A1 ${id} is missing or unpublished`)
    for (const k of userKeys(doc)) check(fields.includes(k), `A1 ${id}.${k} is not a field of the schema: run the import`)
  }
  for (const p of programs) {
    for (const k of ['weeks', 'unlockCondition']) check(!(k in p), `A2 program ${p.programId} still has ${k}`)
    for (const k of userKeys(p).filter((k) => k !== 'next')) check(PROGRAM_FIELDS.includes(k), `A2 program ${p.programId}.${k} is not a field of the schema`)
  }
  for (const a of actions) for (const k of userKeys(a)) check(ACTION_FIELDS.includes(k), `A2 action ${a.actionId}.${k} is not a field of the schema`)

  // --- B: every Copy line filled and well-formed ------------------------------------------------------------
  check(isObj(copy), 'B1 the copy query returned nothing')
  for (const [path, fallback, raw, kind] of leaves(COPY_FALLBACK, copy, 'copy')) {
    if (kind === 'string' || kind === 'clock') check(filled(raw), `B1 ${path} is empty: the app shows the fallback`)
    if (kind === 'number') {
      const bounds = COPY_BOUNDS[path.replace(/^copy\./, '')]
      check(inBounds(raw, bounds), `B1 ${path} ${raw} is not a number within its schema bounds ${JSON.stringify(bounds ?? {})}`)
    }
    if (kind === 'pool') check(Array.isArray(raw) && raw.length > 0 && raw.every(filled), `B1 ${path} is empty or has an empty line`)
    if (kind === 'choices')
      for (const { value } of fallback)
        check(Array.isArray(raw) && raw.some((c) => c?.value === value && filled(c.label)), `B1 ${path} has no label for "${value}"`)
    if (kind === 'quotes')
      check(raw == null || (Array.isArray(raw) && raw.every((q) => filled(q?.quote) && filled(q?.attribution))), `B1 ${path} has a half-filled entry`)
    if (kind === 'clock') check(typeof raw === 'string' && CLOCK.test(raw), `B3 ${path} "${raw}" is not HH:MM`)
    // B4: a line may use only the variables its fallback uses: the screen fills no others.
    const allowed = new Set(kind === 'choices' ? fallback.flatMap((c) => tokens(c.label)) : stringsOf(fallback).flatMap(([, s]) => tokens(s)))
    for (const [, s] of stringsOf(raw ?? null)) for (const t of tokens(s)) check(allowed.has(t), `B4 ${path} has the variable {${t}}, which the screen does not fill`)
  }
  for (const [key, [doc, field]] of Object.entries(SECTION_SOURCES)) {
    const raw = field ? singletons[doc]?.[field] : singletons[doc]
    const fallback = COPY_FALLBACK[key]
    // A page's own top level is A1's; B2 looks inside each section.
    const found = field ? strays(fallback, raw, `${doc}.${field}`) : Object.keys(fallback).flatMap((s) => strays(fallback[s], raw?.[s], `${doc}.${s}`))
    for (const p of found) check(false, `B2 ${p} is not a field of the schema: run the import`)
    check(true, `B2 ${key}`)
  }
  const pools = copy?.today?.celebrationLines ?? {}
  for (const pool of POOLS) check(Array.isArray(pools[pool]) && pools[pool].length > 0, `B5 celebration pool "${pool}" is empty`)
  for (const line of pools.stageEnd ?? []) check(String(line).includes('{n}'), `B5 a stageEnd line has no {n}: "${line}"`)
  // B6: the app's own detector (utils/paywall/prices.ts), so the check and the paywall cannot disagree on a price.
  for (const [path, s] of stringsOf(singletons.paywallPage ?? {}, 'paywallPage'))
    check(!writtenPriceIn(s), `B6 ${path} has a written price outside its {tokens}: "${s}" (prices come from the store)`)

  // --- C: the words ---------------------------------------------------------------------------------------
  for (const doc of everything)
    for (const [path, s] of stringsOf(doc, doc._id)) check(!s.includes(EM_DASH), `C1 ${path} has an em dash: "${s.slice(0, 60)}"`)
  const worded = [
    ...stringsOf(copy ?? {}, 'copy'),
    ...programs.flatMap((p) => stringsOf({ name: p.name, stages: (p.stages ?? []).map((s) => ({ theme: s?.theme, intent: s?.intent })), reason: p.reasonInDifficulty }, `program ${p.programId}`)),
    ...(onboarding?.questions ?? []).flatMap((q) => stringsOf({ title: q?.title, options: (q?.options ?? []).map((o) => o?.label) }, `question ${q?.key}`)),
    ...(config?.dimensions ?? []).flatMap((d) => stringsOf({ name: d?.name, description: d?.description, bands: (d?.bands ?? []).map((b) => b?.copy) }, `dimension ${d?.id}`)),
  ]
  for (const [path, s] of worded) for (const word of retiredIn(s)) check(false, `C2 ${path} uses a retired word (${word}): "${s}"`)
  check(worded.length > 0, 'C2 no words to read')

  // --- D, E: programs -------------------------------------------------------------------------------------
  const ids = programs.map((p) => p.programId)
  for (const p of programs) {
    const label = `program ${p.programId} (${p.name})`
    check((p.stages ?? []).length === 4, `D1 ${label} has ${(p.stages ?? []).length} stages, expected 4`)
    for (const [i, s] of (p.stages ?? []).entries()) {
      check(filled(s?.theme), `D1 ${label} stage ${i + 1} has no theme`)
      check(filled(s?.intent), `D1 ${label} stage ${i + 1} has no intent`)
      check(INTENSITY.includes(s?.intensity), `D1 ${label} stage ${i + 1} intensity "${s?.intensity}"`)
    }
    check(DIMENSIONS.includes(p.primaryDimension) && DIMENSIONS.includes(p.supportingDimension) && p.primaryDimension !== p.supportingDimension,
      `D2 ${label}: primary "${p.primaryDimension}" and supporting "${p.supportingDimension}" must be two different dimensions`)
    const el = p.eligibilityCriteria ?? []
    check(el.length > 0 && el.every((s) => STATES.includes(s)), `D2 ${label}: eligibility [${el}] must be non-empty, within ${STATES}`)
    if (el.includes('strained')) check(filled(p.reasonInDifficulty), `D2 ${label} is open to a strained user but has no reasonInDifficulty`)
    check(ids.filter((n) => n === p.programId).length === 1, `D2 programId ${p.programId} is not unique`)
    check(Number.isInteger(p.minCompletedPrograms) && p.minCompletedPrograms >= 0 && p.minCompletedPrograms <= programs.length - 1,
      `D3 ${label}: minCompletedPrograms ${p.minCompletedPrograms} is not 0 to ${programs.length - 1}`)
    for (const n of p.next ?? []) check(Number.isInteger(n) && n !== p.programId && ids.includes(n), `D3 ${label}: a next program does not resolve to another program (${n})`)
  }
  for (const state of STATES)
    check(programs.some((p) => (p.eligibilityCriteria ?? []).includes(state) && p.minCompletedPrograms === 0), `E1 no program a new ${state} user can start`)

  // --- F: sequences ---------------------------------------------------------------------------------------
  const expected = new Set()
  for (const p of programs) {
    const want = (p.eligibilityCriteria ?? []).includes('drifting') ? PROFILES : PROFILES.filter((x) => !x.includes('drifting'))
    const fetched = sequencesByProgram[p.programId] ?? []
    for (const profile of want) {
      const id = `sequence-${p.programId}-${profile}`
      expected.add(id)
      const label = `program ${p.programId} ${profile}`
      const found = sequences.filter((s) => s.programId === p.programId && s.profile === profile)
      check(found.length === 1 && found[0]._id === id, `F1 ${label}: expected exactly one sequence, ${id}; found ${found.map((s) => s._id).join(', ') || 'none'}`)
      const mine = fetched.filter((s) => s.profile === profile)
      check(mine.length === 1, `F1 ${label}: the app's sequence query finds ${mine.length}`)
      const slots = mine[0]?.slots ?? []
      if (!mine.length) continue
      check(slots.length === 20, `F2 ${label}: ${slots.length} slots, expected 20`)
      check(new Set(slots.map((s) => s.action)).size === slots.length, `F2 ${label}: an action repeats`)
      for (const [i, s] of slots.entries()) {
        // An id that does not resolve would crash Today (F2 rules review): every role must name a published action.
        for (const role of ['action', 'backup', 'alternate'])
          check(published.has(s?.[role]), `F2 ${label} slot ${i + 1}: ${role} does not resolve to a published action (${s?.[role]})`)
        check(new Set([s?.action, s?.backup, s?.alternate]).size === 3, `F2 ${label} slot ${i + 1}: action, backup and alternate must be three different actions`)
      }
    }
  }
  for (const s of sequences) check(expected.has(s._id), `F1 ${s._id} is a sequence no program and profile expects`)

  // --- G: actions -----------------------------------------------------------------------------------------
  const actionIds = actions.map((a) => a.actionId)
  for (const a of actions) {
    const label = `action ${a.actionId} "${a.title}"`
    check(filled(a.actionId) && actionIds.filter((x) => x === a.actionId).length === 1, `G1 ${label}: actionId missing or not unique`)
    check(['reaction', 'feeling'].includes(a.feedbackType), `G1 ${label}: feedbackType "${a.feedbackType}"`)
    check(Number.isInteger(a.estimatedMinutes) && a.estimatedMinutes > 0, `G1 ${label}: estimatedMinutes ${a.estimatedMinutes}`)
    check(DIMENSIONS.includes(a.primaryDimensionTag), `G1 ${label}: dimension "${a.primaryDimensionTag}"`)
    check(MOMENTS.includes(a.momentTag), `G1 ${label}: moment "${a.momentTag}"`)
    check(INTENSITY.includes(a.intensityLevel), `G1 ${label}: intensity "${a.intensityLevel}"`)
    for (const f of ['title', 'description', 'rationale', 'sources']) check(filled(a[f]), `G1 ${label}: ${f} is empty`)
    for (const [f, vocab] of [['livingSituationTags', LIVING], ['relationshipStateTags', STATES]]) {
      const tags = a[f] ?? []
      check(tags.length > 0 && tags.every((t) => t === 'all' || vocab.includes(t)), `G1 ${label}: ${f} [${tags}] outside its vocabulary`)
      check(!(tags.includes('all') && tags.length > 1), `G1 ${label}: ${f} has "all" beside another value`)
    }
  }

  // --- H: onboarding --------------------------------------------------------------------------------------
  const steps = singletons.onboardingFlow?.steps ?? []
  check(steps.map((s) => `${s._type}:${s.kind ?? ''}`).join() === STEPS.join(),
    `H1 onboardingFlow.steps is ${steps.map((s) => s.kind ?? s._type).join(', ')}; expected welcome, setup, the quiz, results, program, account`)
  const qs = onboarding?.questions ?? []
  const cards = qs.slice(0, 13)
  const free = qs[13]
  check(qs.length === 14, `H2 the quiz holds ${qs.length} questions, expected 14`)
  check(cards.every((q) => q.type === 'select_one' && !q.isOpenText), 'H2 the first 13 questions must be select_one cards')
  // F2's onboardingSteps reads the free text as the last item of this list.
  check(!!free && free.type === 'text' && free.isOpenText === true && qs.filter((q) => q.isOpenText).length === 1,
    'H2 the free text (type text, isOpenText) must be the last question, and the only one')
  const keys = qs.map((q) => q.key)
  check(new Set(keys).size === keys.length, 'H2 question keys must be unique')
  for (const k of keys) check(SNAKE.test(k ?? '') && !SETUP.includes(k), `H2 question key "${k}" must be snake_case and not a setup key`)
  const scored = cards.filter((q) => !q.isBlindSpot)
  check(scored.length === 12, `H3 ${scored.length} scored cards, expected 12`)
  for (const d of DIMENSIONS) check(scored.filter((q) => q.dimension === d).length === 2, `H3 ${d} has ${scored.filter((q) => q.dimension === d).length} scored cards, expected 2`)
  for (const q of scored)
    check((q.options ?? []).length === 4 && q.options.every((o) => Number.isFinite(o.score)), `H3 card "${q.key}" needs four answers, each with a score`)
  const blind = cards.filter((q) => q.isBlindSpot)
  check(blind.length === 1, `H3 ${blind.length} blind-spot cards, expected 1`)
  const maps = (blind[0]?.options ?? []).map((o) => o.mapsToDimension)
  check(maps.length > 0 && maps.every((m) => DIMENSIONS.includes(m)) && DIMENSIONS.every((d) => maps.includes(d)),
    'H3 every blind-spot answer must map to a dimension, covering all six')
  check(free?.title === copy?.onboarding?.freeText?.title, `H4 the free text's title "${free?.title}" differs from onboardingFlow.freeText.title`)

  // --- J: config ------------------------------------------------------------------------------------------
  const dims = config?.dimensions ?? []
  for (const d of DIMENSIONS) {
    const found = dims.filter((x) => x.id === d)
    check(found.length === 1, `J1 config has ${found.length} "${d}" dimensions, expected 1`)
    const dim = found[0]
    if (!dim) continue
    check(filled(dim.name) && filled(dim.description), `J1 dimension ${d} needs a name and a description`)
    const gaps = []
    for (let score = 0; score <= 100; score++)
      if (!(dim.bands ?? []).some((b) => score >= b.min && score <= b.max && filled(b.copy))) gaps.push(score)
    check(!gaps.length, `J1 dimension ${d} has no band line for scores ${gaps.slice(0, 5).join(', ')}${gaps.length > 5 ? '…' : ''}`)
  }
  check(dims.length === 6, `J1 config has ${dims.length} dimensions, expected 6`)
  // The app draws the spider in this order and breaks Strongest / Where to grow ties by it: the design's order.
  check(inDesignOrder(dims.map((d) => d.id)),
    `J3 config.dimensions run ${dims.map((d) => d.id).join(', ')}; the design's order is ${DIMENSIONS.join(', ')} (studio-gp/scripts/import-revision.ts puts them in it)`)
  for (const k of ['perAction', 'completionBonus'])
    check(Number.isFinite(config?.scoreSteps?.[k]) && config.scoreSteps[k] >= 0, `J2 scoreSteps.${k} must be a number, 0 or more`)

  // --- K: the app's normalisers drop nothing --------------------------------------------------------------
  check(normalised.programs === programs.length, `K1 the app drops ${programs.length - normalised.programs} of ${programs.length} programs`)
  check(normalised.actions === actions.length, `K1 the app drops ${actions.length - normalised.actions} of ${actions.length} actions`)
  check(normalised.sequences === sequences.length, `K1 the app drops ${sequences.length - normalised.sequences} of ${sequences.length} sequences`)
  check(normalised.questions === qs.length, `K1 the app drops ${qs.length - normalised.questions} of ${qs.length} questions`)

  return { programs: programs.length, actions: actions.length, sequences: sequences.length, questions: qs.length }
}
