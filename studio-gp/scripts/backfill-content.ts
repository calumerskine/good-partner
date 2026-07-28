/**
 * Idempotent content backfill — Today/Profile refactor, plus the RevenueCat paywall.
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

/**
 * Point the onboarding paywall step at the RevenueCat dashboard paywall, and fill
 * the fallback copy that renders when the app has no RevenueCat key.
 */
async function backfillPaywallStep() {
  const flow: {_id: string; steps?: {_key: string; _type: string}[]} | null = await client.fetch(
    `*[_type == "onboardingFlow"][0]{_id, steps[]{_key, _type}}`,
  )
  const paywall = flow?.steps?.find((s) => s._type === 'paywallStep')
  if (!flow || !paywall) {
    console.log('onboardingFlow: no paywallStep found, skipped')
    return
  }

  await client
    .patch(flow._id)
    .setIfMissing({
      [`steps[_key=="${paywall._key}"].useRevenueCatPaywall`]: true,
      [`steps[_key=="${paywall._key}"].features`]: [
        'A new action every day, matched to your quiz',
        'Your full six-dimension profile, tracked over time',
        'Every program in the library',
      ],
      [`steps[_key=="${paywall._key}"].ctaLabel`]: 'Start The Good Partner Pro',
    })
    .commit()
  console.log(`onboardingFlow: paywall step ${paywall._key} set to the RevenueCat paywall`)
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
    manageSubscriptionLabel: 'Manage subscription',
  })

  await backfillPaywallStep()
}

main().catch((error) => {
  console.error(error)
  throw error
})
