/**
 * One-off, idempotent content backfill for the Today/Profile refactor.
 *
 *   npx sanity exec scripts/backfill-content.ts --with-user-token
 *
 * Only fills fields that are missing, so re-running never overwrites copy an
 * editor has since changed in the Studio.
 */
import {getCliClient} from 'sanity/cli'

const client = getCliClient()

/** Minutes by intensity — the field the catalog already carries. */
const MINUTES_BY_INTENSITY: Record<string, number> = {
  easy: 5,
  moderate: 10,
  vulnerable: 20,
}

async function backfillActionMinutes() {
  const actions: {_id: string; intensityLevel?: string}[] = await client.fetch(
    `*[_type == "action" && !defined(estimatedMinutes)]{_id, intensityLevel}`,
  )
  if (actions.length === 0) {
    console.log('actions: estimatedMinutes already set on all docs')
    return
  }

  let tx = client.transaction()
  for (const action of actions) {
    const minutes = MINUTES_BY_INTENSITY[action.intensityLevel ?? ''] ?? 10
    tx = tx.patch(action._id, (p) => p.setIfMissing({estimatedMinutes: minutes}))
  }
  await tx.commit()
  console.log(`actions: set estimatedMinutes on ${actions.length} docs`)
}

async function backfillPage(type: string, fields: Record<string, unknown>) {
  const doc: {_id: string} | null = await client.fetch(`*[_type == $type][0]{_id}`, {type})
  if (!doc) {
    console.log(`${type}: no document found, skipped`)
    return
  }
  await client.patch(doc._id).setIfMissing(fields).commit()
  console.log(`${type}: filled missing copy on ${doc._id}`)
}

async function main() {
  await backfillActionMinutes()

  await backfillPage('todayPage', {
    title: 'Your program',
    actionTitle: "Today's action",
    completeCta: 'Mark as done',
    reflectionPrompt: 'How did that feel?',
    reflectionOptions: [
      {_key: 'easy', _type: 'object', value: 'easy', label: 'Easy'},
      {_key: 'insightful', _type: 'object', value: 'insightful', label: 'Insightful'},
      {_key: 'challenging', _type: 'object', value: 'challenging', label: 'Challenging'},
    ],
  })

  await backfillPage('profilePage', {
    chartTitle: 'Your six dimensions',
    strengthLabel: 'Strongest',
    focusLabel: 'Where to grow',
  })
}

main().catch((error) => {
  console.error(error)
  throw error
})
