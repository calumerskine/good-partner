/**
 * Idempotent content backfill.
 *
 *   npx sanity exec scripts/backfill-content.ts --with-user-token
 *
 * 1. Pins each singleton to `_id === type` (the Studio structure opens that id).
 * 2. Moves `progressStyle` from todayPage to config, and drops todayPage's dead fields.
 * 3. Fills every empty CMS field from the app's local fallbacks
 *    (`good-partner/src/constants/copy.ts`), creating paywallPage if it is missing.
 * 4. Deletes the orphan `brandTheme` document(s).
 *
 * Only fills fields that are missing, so re-running never overwrites copy an
 * editor has since changed in the Studio. `npm run check:content` in
 * good-partner asserts the result.
 */
import {getCliClient} from 'sanity/cli'
import {Copy} from '../../good-partner/src/constants/copy'

const client = getCliClient()

const SINGLETON_TYPES = ['config', 'onboardingFlow', 'todayPage', 'profilePage', 'paywallPage']
const state = (s: {heading?: string; body?: string; cta?: string}) => ({_type: 'screenState', ...s})
const keyed = <T extends object>(rows: readonly T[], key: (r: T) => string) =>
  rows.map((r) => ({_key: key(r), ...r}))

/** Move each singleton to `_id === type` so the Studio structure can find it.
 *  Refuses rather than guesses: a draft or a duplicate is an editor's call.
 *  Returns false if any type was refused — nothing else may run then, or the
 *  fills below would create a second document beside the unpinned one. */
async function pinSingletonIds() {
  let ok = true
  for (const type of SINGLETON_TYPES) {
    const docs: {_id: string}[] = await client.fetch(`*[_type == $type]{_id}`, {type})
    if (docs.some((d) => d._id === type)) {
      console.log(`${type}: already pinned`)
      continue
    }
    if (docs.some((d) => d._id.startsWith('drafts.'))) {
      console.log(`${type}: has an unpublished draft — publish or discard it in the Studio, then re-run`)
      ok = false
      continue
    }
    if (docs.length > 1) {
      console.log(`${type}: ${docs.length} documents — delete the extras by hand, then re-run`)
      ok = false
      continue
    }
    if (docs.length === 0) {
      await client.createIfNotExists({_id: type, _type: type})
      console.log(`${type}: created empty`)
      continue
    }
    const doc = (await client.getDocument(docs[0]._id))!
    const content = Object.fromEntries(Object.entries(doc).filter(([k]) => !k.startsWith('_')))
    await client
      .transaction()
      .createIfNotExists({...content, _id: type, _type: type})
      .delete(doc._id)
      .commit()
    console.log(`${type}: moved ${doc._id} → ${type}`)
  }
  return ok
}

/** Carries the editor's existing choice across rather than resetting it. */
async function moveProgressStyle() {
  const today: {progressStyle?: string} | null = await client.fetch(
    `*[_id == "todayPage"][0]{progressStyle}`,
  )
  const style = today?.progressStyle ?? 'ruler'
  await client.patch('config').setIfMissing({progressStyle: style}).commit()
  await client
    .patch('todayPage')
    .unset(['progressStyle', 'subtitle', 'dayCounterLabel', 'durationLabel'])
    .commit()
  console.log(`config: progressStyle = ${style}; todayPage: dead fields removed`)
}

async function backfillSteps(stepType: string, fields: Record<string, unknown>) {
  const flow: {steps?: {_key: string; _type: string}[]} | null = await client.fetch(
    `*[_id == "onboardingFlow"][0]{steps[]{_key, _type}}`,
  )
  const set: Record<string, unknown> = {}
  for (const s of flow?.steps?.filter((x) => x._type === stepType) ?? [])
    for (const [k, v] of Object.entries(fields)) set[`steps[_key=="${s._key}"].${k}`] = v
  if (Object.keys(set).length === 0) {
    console.log(`onboardingFlow: no ${stepType}, skipped`)
    return
  }
  await client.patch('onboardingFlow').setIfMissing(set).commit()
  console.log(`onboardingFlow: filled missing ${stepType} copy`)
}

async function deleteOrphans() {
  const ids: string[] = await client.fetch(`*[_type == "brandTheme"]._id`)
  if (ids.length === 0) return
  let tx = client.transaction()
  for (const id of ids) tx = tx.delete(id)
  await tx.commit()
  console.log(`brandTheme: deleted ${ids.length} orphan document(s) — no schema, never read`)
}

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

/** Targets the pinned `_id`, creating the document if it does not exist yet. */
async function backfillPage(type: string, fields: Record<string, unknown>) {
  await client.createIfNotExists({_id: type, _type: type})
  await client.patch(type).setIfMissing(fields).commit()
  console.log(`${type}: filled missing copy`)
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
  if (!(await pinSingletonIds())) {
    console.log('Stopped: resolve the documents above, then re-run. Nothing else was changed.')
    return
  }
  await moveProgressStyle()
  await backfillActionMinutes()

  const t = Copy.today
  const cel = Copy.celebration
  await backfillPage('todayPage', {
    title: t.title,
    streakLabel: t.streakLabel,
    stepCaption: t.stepCaption,
    actionTitle: t.actionTitle,
    completeCta: t.completeCta,
    rationaleLabel: t.rationaleLabel,
    doneTodayHeading: t.doneTodayHeading,
    doneTodayBody: t.doneTodayBody,
    historyLabel: t.historyLabel,
    historyRowLabel: t.historyRowLabel,
    focusLabel: t.focusLabel,
    firstRunCta: t.firstRunCta,
    firstRunCaption: t.firstRunCaption,
    programCompleteState: state(t.programCompleteState),
    errorState: state(t.errorState),
    noProgramState: state(t.noProgramState),
    noActionState: state(t.noActionState),
    reflectionPrompt: cel.reflectionPrompt,
    reflectionOptions: keyed(cel.reflectionOptions, (o) => o.value).map((o) => ({
      _type: 'object',
      ...o,
    })),
    actionCompleteState: state(cel.actionComplete),
    weekCompleteState: state(cel.weekComplete),
    programCompleteEventState: state(cel.programComplete),
    celebrationContinueCta: cel.continueCta,
    celebrationFinalCta: cel.finalCta,
    celebrationErrorState: state(cel.errorState),
  })

  const p = Copy.profile
  await backfillPage('profilePage', {
    title: 'Profile',
    proLabel: p.proLabel,
    livingSituationLabels: p.livingSituationLabels,
    statActionsLabel: p.statActionsLabel,
    statStreakLabel: p.statStreakLabel,
    statFocusLabel: p.statFocusLabel,
    statEmptyValue: p.statEmptyValue,
    chartTitle: p.chartTitle,
    strengthLabel: p.strengthLabel,
    focusLabel: p.focusLabel,
    manageSubscriptionLabel: p.manageSubscriptionLabel,
    noScoresState: state(p.noScoresState),
    errorState: state(p.errorState),
    reminderTitle: p.reminderTitle,
    reminderSubtitle: p.reminderSubtitle,
    reminderPresets: keyed(p.reminderPresets, (r) => r.time.replace(':', '')),
    reminderNotificationTitle: p.reminderNotificationTitle,
    reminderNotificationBody: p.reminderNotificationBody,
    reminderDeniedState: state(p.reminderDeniedState),
  })

  const w = Copy.paywall
  await backfillPage('paywallPage', {
    title: w.title,
    subtitle: w.subtitle,
    ctaLabel: w.ctaLabel,
    footnote: w.footnote,
    restoreLabel: w.restoreLabel,
    dismissLabel: w.dismissLabel,
    termsLabel: w.termsLabel,
    privacyLabel: w.privacyLabel,
    noOfferingState: state(w.noOfferingState),
    loadingPlansLabel: w.loadingPlans,
    purchaseErrorMessage: w.purchaseError,
    restoreErrorMessage: w.restoreError,
  })

  const ch = Copy.chrome
  await client.patch('config').setIfMissing({chrome: {}}).commit()
  await client
    .patch('config')
    .setIfMissing({
      'chrome.todayTabLabel': ch.todayTabLabel,
      'chrome.profileTabLabel': ch.profileTabLabel,
      'chrome.retryCta': ch.retryCta,
      'chrome.loadingLabel': ch.loading,
      'chrome.genericErrorState': state(ch.genericErrorState),
      'chrome.programLengthLabel': ch.programLengthLabel,
      'chrome.continueCta': ch.continueCta,
      'chrome.finishCta': ch.finishCta,
      'chrome.backCta': ch.backCta,
    })
    .commit()
  console.log('config: filled missing chrome copy')

  await backfillSteps('welcomeStep', Copy.welcome)
  await backfillSteps('resultsStep', Copy.results)
  await backfillSteps('programOverviewStep', Copy.overview)
  await backfillSteps('accountCreationStep', {
    ...Copy.account,
    confirmEmailState: state(Copy.account.confirmEmailState),
  })
  await backfillSteps('bridgeStep', {insightLabel: Copy.bridge.insightLabel})
  await client.patch('onboardingFlow').setIfMissing({quizMessages: Copy.quiz}).commit()
  console.log('onboardingFlow: filled missing quiz messages')

  await backfillPaywallStep()
  await deleteOrphans()
}

main().catch((error) => {
  console.error(error)
  throw error
})
