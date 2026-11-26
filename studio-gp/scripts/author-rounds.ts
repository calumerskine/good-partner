/**
 * Re-author the live onboarding flow into six rounds and give each dimension its one-line summary.
 *
 *   npx sanity exec scripts/author-rounds.ts --with-user-token            # dry run: prints the diff
 *   npx sanity exec scripts/author-rounds.ts --with-user-token -- --write # write
 *
 * The one quiz step holding the twelve scored questions becomes six `round` steps (config
 * order, two questions each; the old preamble opens round one) followed by one `cards` step for
 * the blind-spot and note questions. Every question is moved verbatim. The planning is pure and
 * lives in `author-rounds-plan.ts`; this file only reads, prints and writes.
 *
 * Both documents are patched in one transaction (each guarded by the revision it was read at),
 * so the app never sees rounds whose dimensions have no summary. Idempotent: a flow already in
 * rounds is left alone, and summaries already equal are not rewritten.
 */
import {getCliClient} from 'sanity/cli'
import {planRounds, type FlowStep} from './author-rounds-plan'

declare const process: {argv: string[]; exit(code: number): never}

const WRITE = process.argv.includes('--write')
const client = getCliClient({apiVersion: '2026-05-15', perspective: 'raw'})

type RawDimension = {_key: string; id?: {current?: string}; name?: string; summary?: string}
type FlowDoc = {_id: string; _rev: string; steps: FlowStep[]}
type ConfigDoc = {_id: string; _rev: string; dimensions: RawDimension[]}

const drafts: string[] = await client.fetch(
  `*[_id in path("drafts.**") && _type in ["onboardingFlow", "config"]]._id`,
)
if (drafts.length) {
  console.error(`Drafts exist, publish or discard them first: ${drafts.join(', ')}`)
  process.exit(1)
}

const flow: FlowDoc | null = await client.fetch(`*[_type == "onboardingFlow"][0]`)
const config: ConfigDoc | null = await client.fetch(`*[_type == "config"][0]`)
if (!flow || !config) {
  console.error(`Missing document: onboardingFlow ${flow ? 'ok' : 'not found'}, config ${config ? 'ok' : 'not found'}`)
  process.exit(1)
}

const dimensions = config.dimensions.map((d) => ({id: d.id?.current ?? '', name: d.name}))
if (dimensions.some((d) => !d.id)) {
  console.error('A config dimension has no id; fix it in the Studio first.')
  process.exit(1)
}

let plan: ReturnType<typeof planRounds>
try {
  plan = planRounds(flow, dimensions)
} catch (e) {
  console.error(`Cannot re-author the flow, nothing written:\n  ${(e as Error).message}`)
  process.exit(1)
}

// --- diff ----------------------------------------------------------------------

type Described = FlowStep & {title?: string; dimension?: string}
const describe = (s: Described) => {
  const n = s.questions?.length
  const bits = [
    s._type,
    s.layout && `layout=${s.layout}`,
    s.dimension && `dimension=${s.dimension}`,
    s.title && `"${s.title}"`,
    n !== undefined && `${n} questions`,
    (s as {preamble?: unknown}).preamble ? 'preamble' : undefined,
  ].filter(Boolean)
  return `${s._key}  ${bits.join('  ')}`
}
const flowChanged = JSON.stringify(plan.steps) !== JSON.stringify(flow.steps)

console.log('onboardingFlow.steps')
console.log(`  before (${flow.steps.length}):`)
for (const s of flow.steps) console.log(`    - ${describe(s)}`)
if (flowChanged) {
  console.log(`  after (${plan.steps.length}):`)
  for (const s of plan.steps as Described[]) console.log(`    + ${describe(s)}`)
} else {
  console.log('  unchanged (already in rounds)')
}

const summaryPatch: Record<string, string> = {}
console.log('\nconfig.dimensions[].summary')
for (const d of config.dimensions) {
  const id = d.id?.current ?? ''
  const next = plan.summaries[id]
  const changed = d.summary !== next
  console.log(`  ${changed ? '~' : '='} ${id}: ${JSON.stringify(d.summary ?? null)} -> ${JSON.stringify(next)}`)
  if (changed) summaryPatch[`dimensions[_key=="${d._key}"].summary`] = next
}

const nothing = !flowChanged && Object.keys(summaryPatch).length === 0
if (nothing) console.log('\nNothing to do.')
else if (!WRITE) console.log('\nDry run. Re-run with -- --write to write all of the above in one transaction.')
else {
  let tx = client.transaction()
  if (flowChanged) tx = tx.patch(client.patch(flow._id).ifRevisionId(flow._rev).set({steps: plan.steps}))
  if (Object.keys(summaryPatch).length)
    tx = tx.patch(client.patch(config._id).ifRevisionId(config._rev).set(summaryPatch))
  const res = await tx.commit({visibility: 'sync'})
  console.log(`\nWritten in one transaction: ${res.results.length} documents.`)
}
