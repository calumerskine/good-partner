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
let checks = 0
const check = (ok, message) => {
  checks++
  if (!ok) problems.push(message)
}

const [config, actionIds, sourceless] = await Promise.all([
  client.fetch(appConfigQuery),
  client.fetch(`*[_type == "action"].actionId`),
  client.fetch(`*[_type == "action" && (!defined(sources) || sources == "")].actionId`),
])

// --- the singletons every screen reads --------------------------------------

check(!!config, 'config is missing or unpublished — the app has no dimensions or tab labels')

const dimensionIds = (config?.dimensions ?? []).map((d) => d.id)
check(
  dimensionIds.length === 6,
  `config has ${dimensionIds.length} dimensions, expected 6 — the spider graph is built from these`,
)
for (const d of config?.dimensions ?? []) {
  check(!!d.id, `a config dimension has no id.current (name: ${d.name ?? 'unnamed'})`)
  check(d.scoreBands?.length > 0, `dimension "${d.id}" has no scoreBands — Profile shows no band copy`)
}

// --- the actions -------------------------------------------------------------

const publishedActionIds = new Set((actionIds ?? []).map(String))
check(publishedActionIds.size > 0, 'no published action documents')

// Every action carries its reference source: the card back shows it.
check(
  sourceless.length === 0,
  `${sourceless.length} actions have no sources: ${sourceless.slice(0, 5).join(', ')}`,
)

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

// --- the v1 revision's content (stages, sequences, the new copy) ----------------

const revision = await checkRevision(client, check)

// --- report ------------------------------------------------------------------

if (revision.skipped) console.warn(`v1 revision: skipped, ${revision.skipped}\n`)

if (problems.length) {
  console.error(`content: ${problems.length} of ${checks} checks failed\n`)
  for (const p of problems) console.error(`  ✖ ${p}`)
  process.exit(1)
}
console.log(
  `content: ${checks} checks passed (${publishedActionIds.size} actions)`,
)
