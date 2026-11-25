/**
 * Import the v4 action library and programs 3 to 8.
 *
 *   npx sanity exec scripts/import-library-v4.ts --with-user-token            # dry run
 *   APPLY=1 npx sanity exec scripts/import-library-v4.ts --with-user-token    # write
 *
 * Source: `data/library-v4.json`, built from the owner's `action_library_v4 - All Actions.csv`
 * and `program_sequences_3_to_8_v2.md` (canonical sequences only: the app has no way to serve
 * the LDR / Drifting variants yet).
 *
 * - Every library action is written as `action-<actionId>` with the full field set. An existing
 *   document for the same actionId under another `_id` (bare slug, UUID) is replaced by the
 *   normalised one. `estimatedMinutes` already in the dataset wins over the file.
 * - The single-value `livingSituationTag` / `relationshipStateTag` give way to the array fields.
 * - Actions not in the library are deleted, but only if no program (after this run) uses them.
 * - Programs 3 to 8 are created whole if missing, otherwise only their differing fields are set;
 *   programs 1 and 2 are only patched where listed.
 *
 * Everything goes in one transaction, so the app never sees a program whose actions are missing.
 * Idempotent: a second run reports nothing to do.
 */
import {getCliClient} from 'sanity/cli'
import library from '../data/library-v4.json'

// The Studio has no @types/node; this script needs only these two.
declare const process: {env: Record<string, string | undefined>; exit(code: number): never}

type LibraryAction = {
  actionId: string
  title: string
  description: string
  estimatedMinutes: number
  rationale: string
  sources: string
  primaryDimensionTag: string
  livingSituationTags: string[]
  relationshipStateTags: string[]
  momentTag: string
  intensityLevel: string
}
type Week = {_key: string; weekNumber: number; theme: string; actions: string[]} & Record<string, unknown>
type ProgramDoc = {_id: string; _type: 'program'; programId: number; weeks: Week[]} & Record<string, unknown>
type Library = {
  actions: LibraryAction[]
  programs: ProgramDoc[]
  programPatches: Record<string, Record<string, unknown>>
}

const APPLY = process.env.APPLY === '1'
const client = getCliClient({apiVersion: '2026-05-15', perspective: 'raw'})
const lib = library as unknown as Library

const DIMENSIONS = ['presence', 'expression', 'initiative', 'resilience', 'curiosity', 'reliability']
const LISTS: Record<string, string[]> = {
  primaryDimensionTag: DIMENSIONS,
  livingSituationTags: ['cohabitants', 'separated', 'ldr', 'all'],
  relationshipStateTags: ['thriving', 'drifting', 'strained', 'all'],
  momentTag: ['solo', 'presence', 'conversation', 'all'],
  intensityLevel: ['easy', 'moderate', 'vulnerable'],
  eligibilityCriteria: ['thriving', 'drifting', 'strained'],
}

// --- validate the input before touching anything ------------------------------

const errors: string[] = []
const libIds = new Set<string>()
for (const a of lib.actions) {
  if (libIds.has(a.actionId)) errors.push(`duplicate actionId ${a.actionId}`)
  libIds.add(a.actionId)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.actionId)) errors.push(`bad actionId "${a.actionId}"`)
  for (const f of ['title', 'description', 'rationale'] as const)
    if (!a[f]) errors.push(`${a.actionId}: empty ${f}`)
  if (!Number.isInteger(a.estimatedMinutes) || a.estimatedMinutes < 1 || a.estimatedMinutes > 120)
    errors.push(`${a.actionId}: estimatedMinutes ${a.estimatedMinutes}`)
  for (const f of ['primaryDimensionTag', 'momentTag', 'intensityLevel'] as const)
    if (!LISTS[f].includes(a[f])) errors.push(`${a.actionId}: ${f} "${a[f]}"`)
  for (const f of ['livingSituationTags', 'relationshipStateTags'] as const) {
    const v = a[f]
    if (!v.length || v.some((x) => !LISTS[f].includes(x))) errors.push(`${a.actionId}: ${f} ${v}`)
    if (v.includes('all') && v.length > 1) errors.push(`${a.actionId}: ${f} mixes "all"`)
  }
}

const existing: (LibraryAction & {_id: string; _rev: string} & Record<string, unknown>)[] =
  await client.fetch(`*[_type == "action" && !(_id in path("drafts.**"))]`)
const existingPrograms: ProgramDoc[] = await client.fetch(`*[_type == "program" && !(_id in path("drafts.**"))]`)
const drafts: string[] = await client.fetch(
  `*[_id in path("drafts.**") && _type in ["action", "program"]]._id`,
)
if (drafts.length) errors.push(`drafts exist, publish or discard first: ${drafts.join(', ')}`)

const libProgramIds = new Set(lib.programs.map((p) => p._id))
const finalPrograms = [
  ...existingPrograms.filter((p) => !libProgramIds.has(p._id)),
  ...lib.programs,
]
const referenced = new Set<string>()
for (const p of finalPrograms) {
  const seen = new Set<string>()
  if (!Number.isInteger(p.programId) || p.programId < 1 || p.programId > 8)
    errors.push(`${p._id}: programId ${p.programId}`)
  for (const s of (p.eligibilityCriteria as string[] | undefined) ?? [])
    if (!LISTS.eligibilityCriteria.includes(s)) errors.push(`${p._id}: eligibility "${s}"`)
  for (const f of ['primaryDimension', 'supportingDimension'])
    if (!DIMENSIONS.includes(p[f] as string)) errors.push(`${p._id}: ${f} "${p[f]}"`)
  for (const w of p.weeks ?? []) {
    if (!w.theme) errors.push(`${p._id} week ${w.weekNumber}: no theme`)
    if (w.actions?.length !== 5) errors.push(`${p._id} week ${w.weekNumber}: ${w.actions?.length} actions`)
    for (const ref of w.actions ?? []) {
      const id = ref.replace(/^action-/, '')
      if (!libIds.has(id)) errors.push(`${p._id} week ${w.weekNumber}: "${ref}" is not in the library`)
      if (seen.has(id)) errors.push(`${p._id}: "${id}" twice`)
      seen.add(id)
      referenced.add(id)
    }
  }
}
if (errors.length) {
  console.error(`Input invalid, nothing written:\n  ${errors.join('\n  ')}`)
  process.exit(1)
}

// --- plan --------------------------------------------------------------------

const FIELDS = Object.keys(lib.actions[0]) as (keyof LibraryAction)[]
const RETIRED = ['livingSituationTag', 'relationshipStateTag']
// Key order differs between the file and what the API returns; compare canonically.
const canon = (v: unknown): unknown =>
  Array.isArray(v)
    ? v.map(canon)
    : v && typeof v === 'object'
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, canon((v as Record<string, unknown>)[k])]),
        )
      : (v ?? null)
const same = (a: unknown, b: unknown) => JSON.stringify(canon(a)) === JSON.stringify(canon(b))

let tx = client.transaction()
const log = {create: [] as string[], update: [] as string[], renamed: [] as string[], delete: [] as string[]}
let unchanged = 0

const byActionId = new Map<string, typeof existing>()
for (const d of existing) byActionId.set(d.actionId, [...(byActionId.get(d.actionId) ?? []), d])

for (const a of lib.actions) {
  const _id = `action-${a.actionId}`
  const olds = byActionId.get(a.actionId) ?? []
  const current = olds.find((d) => d._id === _id) ?? olds[0]
  const doc = {
    ...a,
    // Minutes an editor has already set in the Studio beat the file.
    estimatedMinutes: current?.estimatedMinutes ?? a.estimatedMinutes,
  }
  if (!current) {
    tx = tx.create({_id, _type: 'action', ...doc})
    log.create.push(a.actionId)
    continue
  }
  const changed = FIELDS.filter((f) => !same(current[f], doc[f]))
  const stale = RETIRED.filter((f) => current[f] !== undefined)
  const strays = olds.filter((d) => d._id !== _id)
  if (current._id !== _id) {
    tx = tx.createOrReplace({_id, _type: 'action', ...doc})
    log.renamed.push(`${current._id} → ${_id}${changed.length ? ` (+ ${changed.join(', ')})` : ''}`)
  } else if (changed.length || stale.length) {
    const set = Object.fromEntries(changed.map((f) => [f, doc[f]]))
    let patch = client.patch(_id).ifRevisionId(current._rev).set(set)
    if (stale.length) patch = patch.unset(stale)
    tx = tx.patch(patch)
    log.update.push(`${a.actionId}: ${[...changed, ...stale.map((f) => `-${f}`)].join(', ')}`)
  } else unchanged++
  for (const s of strays) tx = tx.delete(s._id)
}

for (const d of existing) {
  if (libIds.has(d.actionId)) continue
  if (referenced.has(d.actionId)) {
    console.error(`refusing to delete ${d.actionId}: a program uses it`)
    process.exit(1)
  }
  tx = tx.delete(d._id)
  log.delete.push(d.actionId)
}

const programLog: string[] = []
for (const p of lib.programs) {
  const current = existingPrograms.find((e) => e._id === p._id)
  const strip = (d: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(d).filter(([k]) => !k.startsWith('_') || k === '_type'))
  if (current && same(strip(current), strip(p))) continue
  if (current) {
    // Set only the fields that differ, so fields an editor added in the Studio survive.
    const target = strip(p)
    const changed = Object.fromEntries(
      Object.entries(target).filter(([k, v]) => k !== '_type' && !same(strip(current)[k], v)),
    )
    tx = tx.patch(client.patch(p._id).ifRevisionId(current._rev as string).set(changed))
    programLog.push(`update ${p._id} "${p.name}": ${Object.keys(changed).join(', ')}`)
    continue
  }
  tx = tx.createOrReplace(p)
  programLog.push(`create ${p._id} "${p.name}"`)
}
for (const [id, set] of Object.entries(lib.programPatches)) {
  const current = existingPrograms.find((e) => e._id === id)
  if (!current) throw new Error(`${id} not found`)
  const changed = Object.fromEntries(Object.entries(set).filter(([k, v]) => !same(current[k], v)))
  if (!Object.keys(changed).length) continue
  tx = tx.patch(client.patch(id).set(changed))
  programLog.push(`patch ${id}: ${Object.keys(changed).join(', ')}`)
}

// --- report, then write -------------------------------------------------------

const section = (title: string, items: string[]) =>
  console.log(`\n${title} (${items.length})${items.length ? `\n  ${items.join('\n  ')}` : ''}`)
section('Create actions', log.create)
section('Normalise action _id', log.renamed)
section('Update actions', log.update)
section('Delete actions not in the library', log.delete)
section('Programs', programLog)
console.log(`\nUnchanged actions: ${unchanged}`)
console.log(`Library: ${lib.actions.length} actions; programs after run: ${finalPrograms.length}`)

const total =
  log.create.length + log.renamed.length + log.update.length + log.delete.length + programLog.length
if (!total) console.log('\nNothing to do.')
else if (!APPLY) console.log('\nDry run. Re-run with APPLY=1 to write all of the above in one transaction.')
else {
  const res = await tx.commit({visibility: 'sync'})
  console.log(`\nCommitted transaction ${res.transactionId}.`)
}
