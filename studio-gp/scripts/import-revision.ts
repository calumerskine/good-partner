/**
 * The v1 revision's content, written to the CMS (design §15, phase 1; data-model §2.5).
 *
 *   npx sanity exec scripts/import-revision.ts --with-user-token            # dry run
 *   APPLY=1 npx sanity exec scripts/import-revision.ts --with-user-token    # write
 *
 * Sources: docs/product/content (the owner's library, sequences and swaps) for content, and the
 * Studio schema's own initial values for copy, so the spec's wording is typed once.
 *
 * - Actions: all 107 are made to match the library. Matched by title, the two renames mapped
 *   explicitly; `actionId` and `_id` never change. Every action gets five minutes.
 * - Programs: `stages[]` (theme from the sequences doc; intent and intensity as the dataset holds
 *   them, never overwritten), the state reason, eligibility.
 * - Sequences: 45 `programSequence` documents, one per program and profile, each slot with its
 *   backup and alternate.
 * - Copy: a line of the 26 November build that a v1 screen still shows is moved into its v1
 *   section first (`MOVES`), so an editor's wording survives. Then every v1 field the schema defines
 *   is filled where it is empty. A line the owner has since reworded (`SUPERSEDED`) moves to the new
 *   wording only where the dataset still holds the old one. Each dimension's description is filled
 *   where it is empty. The dimensions are put in the design's order (`orderDimensions`), each kept whole.
 * - Onboarding steps: welcome, setup, one quiz step (13 cards, then the free text), results,
 *   program, account (`restructureSteps`).
 * - Removals, derived from the schema: any key a document's type does not define is unset, inside
 *   every copy section too; each listed under "Removed (no field in the schema)".
 * - Em dashes: every one in the dataset is replaced from a hand-written table and listed below.
 *
 * It writes only to `revision`: any other dataset (production included) must be named outright in
 * ALLOW_DATASET=<that name>. The 26 November build reads production.
 * One transaction; idempotent, so a second run reports nothing to do.
 */
import {getCliClient} from 'sanity/cli'
import {readSources} from './revision-read.mjs'
import {
  applyMoves,
  DIMENSION_DESCRIPTIONS,
  ELIGIBILITY,
  EM_DASH_FIXES,
  MOVES,
  orderDimensions,
  pruneToFields,
  REASON_IN_DIFFICULTY,
  RENAMES,
  REASON_SUPERSEDED,
  restructureSteps,
  stringsOf,
  SUPERSEDED,
  titleKey,
} from './revision-sources.mjs'
import {schemaTypes} from '../schemaTypes'
import {configChromeField} from '../schemaTypes/appConfig/config'
import {configRuleFields} from '../schemaTypes/appConfig/rules'
import {onboardingV1Fields} from '../schemaTypes/onboarding/v1'
import {paywallOfferFields} from '../schemaTypes/pages/paywall/offer'
import {profileMeFields} from '../schemaTypes/pages/profile/me'
import {todayLoopFields} from '../schemaTypes/pages/today/loop'

// The Studio has no @types/node; this script needs only these two.
declare const process: {env: Record<string, string | undefined>; exit(code: number): never}

type Obj = Record<string, unknown>
type Doc = Obj & {_id: string; _rev: string; _type: string}
type FieldDef = {name: string; type: string; initialValue?: unknown; fields?: FieldDef[]}

const APPLY = process.env.APPLY === '1'
const client = getCliClient({apiVersion: '2026-05-15', perspective: 'raw'})
const dataset = client.config().dataset

// An allowlist, not a denylist: `revision` only. Any other dataset must be named outright in ALLOW_DATASET.
if (dataset !== 'revision' && process.env.ALLOW_DATASET !== dataset) {
  console.error(`Refusing dataset "${dataset}": this import writes only to revision. Set ALLOW_DATASET=${dataset} to name another.`)
  process.exit(1)
}

const errors: string[] = []
const fail = (lines: string[]): never => {
  console.error(`Nothing written:\n  ${lines.join('\n  ')}`)
  return process.exit(1)
}

const src = readSources()
if (src.errors.length) fail(src.errors)

const SINGLETONS = ['config', 'onboardingFlow', 'todayPage', 'profilePage', 'paywallPage']
const published = (type: string) => `*[_type == "${type}" && !(_id in path("drafts.**"))]`
const [actions, programs, sequences, singletons, drafts] = (await Promise.all([
  client.fetch(published('action')),
  client.fetch(`${published('program')} | order(programId)`),
  client.fetch(published('programSequence')),
  client.fetch(`*[_id in $ids]`, {ids: SINGLETONS}),
  client.fetch(`*[_id in path("drafts.**")]._id`),
])) as [Doc[], Doc[], Doc[], Doc[], string[]]
if (drafts.length) errors.push(`drafts exist, publish or discard first: ${drafts.join(', ')}`)
for (const id of SINGLETONS) if (!singletons.some((d) => d._id === id)) errors.push(`${id} is missing`)

// --- helpers -----------------------------------------------------------------

const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
// Key order differs between what we build and what the API returns; compare canonically.
const canon = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canon)
    : isObj(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])]))
      : (v ?? null)
const same = (a: unknown, b: unknown) => JSON.stringify(canon(a)) === JSON.stringify(canon(b))
const ref = (_ref: string) => ({_type: 'reference', _ref})

const dashLog: string[] = []
/** The document with every em dash replaced from the table. An uncovered one is an error. */
function withoutEmDashes<T>(value: T, where: string): T {
  if (typeof value === 'string') {
    if (!value.includes('—')) return value
    const fixed = (EM_DASH_FIXES as Record<string, string>)[value]
    if (fixed === undefined) {
      errors.push(`${where}: em dash with no rewrite in EM_DASH_FIXES: "${value}"`)
      return value
    }
    dashLog.push(`${where}\n      - ${value}\n      + ${fixed}`)
    return fixed as T
  }
  if (Array.isArray(value)) return value.map((v) => withoutEmDashes(v, where)) as T
  if (isObj(value))
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, k.startsWith('_') ? v : withoutEmDashes(v, where)]),
    ) as T
  return value
}

/** A field's value as the schema would create it: the owner's wording, typed once in the schema. */
const seedOf = (def: FieldDef): unknown =>
  def.type === 'object' && def.fields
    ? Object.fromEntries(def.fields.map((f) => [f.name, seedOf(f)]).filter(([, v]) => v !== undefined))
    : def.initialValue
const superseded = SUPERSEDED as Record<string, string[]>
/** Fill what is missing and keep everything an editor has already written. The one exception is a line the owner
 *  has since reworded: where the dataset still holds his old wording, it takes the new one. */
const fill = (have: unknown, seed: unknown, path: string): unknown =>
  have === undefined || have === null || (typeof have === 'string' && superseded[path]?.includes(have))
    ? seed
    : isObj(have) && isObj(seed)
      ? {...have, ...Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, fill(have[k], v, `${path}.${k}`)]))}
      : have
const seeded = (doc: Doc, defs: unknown[]): Doc =>
  ({...doc, ...Object.fromEntries((defs as FieldDef[]).map((d) => [d.name, fill(doc[d.name], seedOf(d), `${doc._id}.${d.name}`)]))}) as Doc
/** Each document type's own fields, as the schema defines them. */
const fieldsOf = (type: string): FieldDef[] => {
  const def = (schemaTypes as unknown as {name: string; fields?: FieldDef[]}[]).find((t) => t.name === type)
  if (!def?.fields) throw new Error(`no schema type "${type}"`)
  return def.fields
}
const removedLog: string[] = []
/** The document with every key its type does not define removed (copy sections included), each logged. */
const schemaOnly = (doc: Doc): Doc => {
  const {value, removed} = pruneToFields(doc, fieldsOf(doc._type), doc._id) as {value: Doc; removed: string[]}
  removedLog.push(...removed)
  return value
}

// --- actions -----------------------------------------------------------------

const byTitle = new Map(actions.map((a) => [titleKey(a.title as string), a]))
const idOf = new Map<string, string>() // library title -> document _id
const next = new Map<string, Doc>() // document _id -> the document as it should be
const ACTION_FIELDS = [
  'title', 'description', 'rationale', 'sources', 'primaryDimensionTag', 'livingSituationTags',
  'relationshipStateTags', 'momentTag', 'intensityLevel', 'feedbackType', 'estimatedMinutes',
] as const

for (const a of src.actions) {
  const old = (RENAMES as Record<string, string>)[a.title]
  const doc = byTitle.get(titleKey(a.title)) ?? (old ? byTitle.get(titleKey(old)) : undefined)
  if (!doc) {
    errors.push(`library "${a.title}" matches no action in ${dataset}`)
    continue
  }
  if (next.has(doc._id)) errors.push(`two library rows match ${doc._id}`)
  idOf.set(titleKey(a.title), doc._id)
  next.set(doc._id, schemaOnly({...doc, ...Object.fromEntries(ACTION_FIELDS.map((f) => [f, a[f]]))} as Doc))
}
for (const a of actions) if (!next.has(a._id)) errors.push(`${a._id} "${a.title}" is not in the library`)

// --- programs ----------------------------------------------------------------

type Stage = {_key: string; _type: 'stage'; theme: string; intent: string; intensity: string}
type Slot = {slot: number; action: string; backup: string; alternate: string; borrowed: boolean}
type Sequence = {programId: number; profile: string; slots: Slot[]}
const sourceSequences = src.sequences as Sequence[]
const actionId = (title: string) => idOf.get(titleKey(title)) ?? ''

for (const p of programs) {
  const n = p.programId as number
  const where = `program ${n}`
  const themes = (src.themes as Record<number, {theme: string}[]>)[n]
  const canonical = sourceSequences.find((s) => s.programId === n && s.profile === 'canonical')
  const clean = withoutEmDashes(p, p._id)
  if (!themes || !canonical) {
    errors.push(`${where}: no themes or canonical sequence in the sources`)
    continue
  }
  const have = (p.stages as Stage[] | undefined) ?? []
  const stages = themes.map(({theme}, i): Stage => ({
    _key: `stage-${i + 1}`,
    _type: 'stage',
    theme,
    intent: have[i]?.intent ?? '',
    intensity: have[i]?.intensity ?? '',
  }))
  for (const [i, s] of stages.entries()) {
    if (!s.intent) errors.push(`${where} stage ${i + 1}: no intent`)
    if (!['easy', 'moderate', 'vulnerable'].includes(s.intensity)) errors.push(`${where} stage ${i + 1}: intensity "${s.intensity}"`)
  }
  const [eligibilityCriteria, minCompletedPrograms] = (ELIGIBILITY as unknown as Record<number, [string[], number]>)[n]
  const reason = (REASON_IN_DIFFICULTY as Record<number, string>)[n]
  next.set(p._id, schemaOnly({
    ...clean,
    stages,
    eligibilityCriteria,
    minCompletedPrograms,
    ...(reason && (!p.reasonInDifficulty || (REASON_SUPERSEDED as Record<number, string[]>)[n]?.includes(p.reasonInDifficulty as string))
      ? {reasonInDifficulty: reason}
      : {}),
  } as Doc))
}
if (programs.length !== 8) errors.push(`${programs.length} programs in ${dataset}, expected 8`)

// --- sequences ---------------------------------------------------------------

const sequenceDocs = sourceSequences.map((s) => ({
  _id: `sequence-${s.programId}-${s.profile}`,
  _type: 'programSequence',
  program: ref(`program-${s.programId}`),
  profile: s.profile,
  slots: s.slots.map((x) => ({
    _key: `slot-${String(x.slot).padStart(2, '0')}`,
    _type: 'slot',
    action: ref(actionId(x.action)),
    backup: ref(actionId(x.backup)),
    alternate: ref(actionId(x.alternate)),
    borrowed: x.borrowed,
  })),
}))
for (const p of new Set(sourceSequences.map((s) => s.programId)))
  if (!programs.some((d) => d._id === `program-${p}`)) errors.push(`no document program-${p} for its sequences`)

// --- copy --------------------------------------------------------------------

const one = (id: string) => singletons.find((d) => d._id === id)!
const copyDefs: Record<string, unknown[]> = {
  config: [...configRuleFields, configChromeField],
  onboardingFlow: onboardingV1Fields,
  todayPage: todayLoopFields,
  profilePage: profileMeFields,
  paywallPage: paywallOfferFields,
}
const movedLog: string[] = []
const orderLog: string[] = []
for (const id of SINGLETONS) {
  if (!one(id)) continue
  let doc = withoutEmDashes(one(id), id)
  const moves = applyMoves(doc, (MOVES as Record<string, Record<string, string>>)[id]) as {doc: Doc; moved: string[]}
  doc = moves.doc
  movedLog.push(...moves.moved.map((m) => `${id}.${m}`))
  if (copyDefs[id]) doc = seeded(doc, copyDefs[id])
  if (id === 'config') {
    // One line per dimension, for the intro (lab feedback round 2). An editor's own line is kept.
    type Dim = Obj & {id?: {current?: string}; description?: string}
    const dims = ((doc.dimensions as Dim[] | undefined) ?? []).map((d) => {
      const line = (DIMENSION_DESCRIPTIONS as Record<string, string>)[d.id?.current ?? '']
      if (!line) errors.push(`config: no description for dimension "${d.id?.current}"`)
      const kept = d.description?.trim() ? d : {...d, description: line}
      // The rounds' one-line summary has no reader left.
      if ('summary' in kept) removedLog.push(`config.dimensions[${d.id?.current}].summary`)
      return Object.fromEntries(Object.entries(kept).filter(([k]) => k !== 'summary')) as Dim
    })
    // The design's order (Presence, Expression, Initiative, Resilience, Curiosity, Reliability): the spider is drawn
    // in it and the insights' ties are broken by it. The members move as they are.
    const ordered = orderDimensions(dims) as Dim[]
    const idsOf = (list: Dim[]) => list.map((d) => d.id?.current).join(', ')
    if (idsOf(ordered) !== idsOf(dims)) orderLog.push(`config.dimensions: ${idsOf(dims)} -> ${idsOf(ordered)}`)
    doc = {...doc, dimensions: ordered}
  }
  if (id === 'onboardingFlow') {
    // The v1 flow: six steps, the quiz's 13 cards then the free text, titled as its own screen is.
    const freeTitle = (doc.freeText as Obj | undefined)?.title as string
    const flow = restructureSteps(doc.steps, freeTitle) as {steps: unknown[]; errors: string[]}
    errors.push(...flow.errors.map((e) => `onboardingFlow: ${e}`))
    doc = {...doc, steps: flow.steps}
  }
  doc = schemaOnly(doc)
  next.set(id, doc)
}

// A last look at everything about to be written: no em dash may survive.
for (const doc of [...next.values(), ...sequenceDocs])
  for (const [path, s] of stringsOf(doc) as [string, string][])
    if (s.includes('—')) errors.push(`${doc._id} ${path}: still has an em dash`)

if (errors.length) fail(errors)

// --- plan --------------------------------------------------------------------

let tx = client.transaction()
const log = {actions: [] as string[], programs: [] as string[], sequences: [] as string[], copy: [] as string[]}

for (const doc of [...actions, ...programs, ...singletons]) {
  const target = next.get(doc._id)
  if (!target) continue
  const changed = Object.keys(target).filter((k) => !k.startsWith('_') && target[k] !== undefined && !same(doc[k], target[k]))
  // A key the target no longer has is unset in the same guarded patch: a planner that only sets never removes.
  const removed = Object.keys(doc).filter((k) => !k.startsWith('_') && target[k] === undefined)
  if (!changed.length && !removed.length) continue
  let patch = client.patch(doc._id).ifRevisionId(doc._rev)
  if (changed.length) patch = patch.set(Object.fromEntries(changed.map((k) => [k, target[k]])))
  if (removed.length) patch = patch.unset(removed)
  tx = tx.patch(patch)
  const what = [...changed, ...removed.map((k) => `-${k}`)].join(', ')
  const line =
    doc._type === 'action' && changed.includes('title')
      ? `${doc.title} -> ${target.title}: ${what}`
      : `${doc.title ?? doc.name ?? doc._id}: ${what}`
  log[doc._type === 'action' ? 'actions' : doc._type === 'program' ? 'programs' : 'copy'].push(line)
}

const strip = (d: Obj) => Object.fromEntries(Object.entries(d).filter(([k]) => !/^_(rev|createdAt|updatedAt)$/.test(k)))
for (const doc of sequenceDocs) {
  const current = sequences.find((s) => s._id === doc._id)
  if (current && same(strip(current), doc)) continue
  tx = tx.createOrReplace(doc)
  log.sequences.push(`${current ? 'replace' : 'create'} ${doc._id}`)
}
for (const stray of sequences.filter((s) => !sequenceDocs.some((d) => d._id === s._id))) {
  tx = tx.delete(stray._id)
  log.sequences.push(`delete ${stray._id} (not in the swaps sheet)`)
}

// --- report, then write -------------------------------------------------------

const section = (title: string, items: string[]) =>
  console.log(`\n${title} (${items.length})${items.length ? `\n  ${items.join('\n  ')}` : ''}`)
console.log(`Dataset: ${dataset}`)
section('Actions', log.actions)
section('Programs', log.programs)
section('Sequences', log.sequences)
section('Copy', log.copy)
section('Moved into a v1 section', movedLog)
section('Reordered', orderLog)
section('Removed (no field in the schema)', removedLog)
section('Em dashes replaced, for the owner to review', dashLog)

const feedback = src.actions.reduce<Record<string, number>>((n, a) => ({...n, [a.feedbackType]: (n[a.feedbackType] ?? 0) + 1}), {})
console.log(
  `\nLibrary: ${src.actions.length} actions (${feedback.reaction} reaction, ${feedback.feeling} feeling); ` +
    `${sequenceDocs.length} sequences, ${sequenceDocs.length * 20} slots.`,
)

// DUMP=1 prints the singletons as they would be written, for reading a plan before APPLY.
if (process.env.DUMP === '1') for (const id of SINGLETONS) console.log(`\n${id}: ${JSON.stringify(next.get(id))}`)

const total = log.actions.length + log.programs.length + log.sequences.length + log.copy.length
if (!total) console.log('\nNothing to do.')
else if (!APPLY) console.log('\nDry run. Re-run with APPLY=1 to write all of the above in one transaction.')
else {
  const res = await tx.commit({visibility: 'sync'})
  console.log(`\nCommitted transaction ${res.transactionId}.`)
}
