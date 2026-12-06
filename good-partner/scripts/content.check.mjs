// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --env-file=.env.local scripts/content.check.mjs
//
// Content lives in Sanity, is edited by a human outside this repo, and is covered by no typecheck. This asserts
// every rule the app assumes of it (F3 §5.4), against the dataset in EXPO_PUBLIC_SANITY_DATASET (`revision`).
//
// It reuses the app's real GROQ and normalisers, so a query edit is exercised here rather than shadowed by a copy.
// It builds its own client because src/utils/sanity/client.ts reads `__DEV__`, which only exists in the bundler.
import { createClient } from '@sanity/client'
import { actionsQuery } from '../src/utils/sanity/queries/actions.ts'
import { appConfigQuery } from '../src/utils/sanity/queries/app-config.ts'
import { copyQuery } from '../src/utils/sanity/queries/copy.ts'
import { onboardingQuery } from '../src/utils/sanity/queries/onboarding.ts'
import { programsQuery } from '../src/utils/sanity/queries/programs.ts'
import { sequencesQuery } from '../src/utils/sanity/queries/sequences.ts'
import { toActions, toOnboarding, toPrograms, toSequences } from '../src/utils/sanity/normalise.ts'
import { SINGLETON_FIELDS } from '../src/constants/copy/generated.ts'
import { checkContent } from './content-revision.mjs'

const projectId = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID
if (!projectId) {
  console.error('EXPO_PUBLIC_SANITY_PROJECT_ID is unset. Run with --env-file=.env.local from good-partner/.')
  process.exit(2)
}

const client = createClient({
  projectId,
  dataset: process.env.EXPO_PUBLIC_SANITY_DATASET ?? 'revision', // the only shape the app reads
  apiVersion: process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? '2026-05-15',
  ...(process.env.EXPO_PUBLIC_SANITY_TOKEN ? { token: process.env.EXPO_PUBLIC_SANITY_TOKEN } : {}),
  useCdn: false, // never assert against a stale CDN copy
  perspective: 'published', // exactly what the app sees: drafts must not rescue a check
})

const TYPES = ['action', 'program', 'programSequence', 'config', 'onboardingFlow', 'todayPage', 'profilePage', 'paywallPage']
const [copy, singletonList, programs, actions, sequences, onboarding, config, everything, appPrograms, appActions] = await Promise.all([
  client.fetch(copyQuery),
  client.fetch('*[_id in $ids]', { ids: Object.keys(SINGLETON_FIELDS) }),
  client.fetch('*[_type == "program"] | order(programId){ ..., "next": nextPrograms[]->programId }'),
  client.fetch('*[_type == "action"] | order(actionId)'),
  client.fetch('*[_type == "programSequence"]{ _id, "programId": program->programId, profile, "slots": slots[]{ "action": action->actionId, "backup": backup->actionId, "alternate": alternate->actionId } }'),
  client.fetch(onboardingQuery),
  client.fetch(appConfigQuery),
  client.fetch('*[_type in $types]', { types: TYPES }),
  client.fetch(programsQuery),
  client.fetch(actionsQuery),
])
const sequencesByProgram = Object.fromEntries(
  await Promise.all(programs.map(async (p) => [p.programId, await client.fetch(sequencesQuery, { programId: p.programId })])),
)

const problems = []
let checks = 0
const check = (ok, message) => {
  checks++
  if (!ok) problems.push(message)
}

const counts = checkContent(
  {
    copy,
    singletons: Object.fromEntries(singletonList.map((d) => [d._id, d])),
    programs,
    actions,
    sequences,
    sequencesByProgram,
    onboarding,
    config,
    everything,
    normalised: {
      programs: toPrograms(appPrograms).length,
      actions: Object.keys(toActions(appActions)).length,
      sequences: toSequences(sequences).length,
      questions: toOnboarding(onboarding).questions.length,
    },
  },
  check,
)

if (problems.length) {
  console.error(`content: ${problems.length} of ${checks} checks failed\n`)
  for (const p of problems) console.error(`  ✖ ${p}`)
  process.exit(1)
}
console.log(
  `content: ${checks} checks passed (${counts.programs} programs, ${counts.actions} actions, ${counts.sequences} sequences, ${counts.questions} questions)`,
)
