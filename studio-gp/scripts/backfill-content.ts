/**
 * Idempotent content backfill.
 *
 *   npx sanity exec scripts/backfill-content.ts --with-user-token
 *
 * 1. Pins each singleton to `_id === type` (the Studio structure opens that id).
 * 2. Drops todayPage's dead fields, and the onboarding and chrome fields the
 *    app no longer reads.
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
import {pinDecision} from './pin-decision'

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
    const ids: string[] = await client.fetch(`*[_type == $type]._id`, {type})
    const decision = pinDecision(type, ids)
    if (decision.action === 'refuse') {
      console.log(`${type}: ${decision.reason}, then re-run`)
      ok = false
    } else if (decision.action === 'done') {
      console.log(`${type}: already pinned`)
    } else if (decision.action === 'create') {
      await client.createIfNotExists({_id: type, _type: type})
      console.log(`${type}: created empty`)
    } else {
      const doc = (await client.getDocument(decision.from))!
      const content = Object.fromEntries(Object.entries(doc).filter(([k]) => !k.startsWith('_')))
      await client
        .transaction()
        .createIfNotExists({...content, _id: type, _type: type})
        .delete(doc._id)
        .commit()
      console.log(`${type}: moved ${doc._id} → ${type}`)
    }
  }
  return ok
}

/** `progressStyle` was moved to config and has since been retired with the rest of the
 *  CMS-driven styling; it is only unset here so an old todayPage sheds it. */
async function dropDeadTodayFields() {
  await client
    .patch('todayPage')
    .unset([
      'progressStyle',
      'subtitle',
      'dayCounterLabel',
      'durationLabel',
      // Retired with the v1 Today (Task 16): the ruler's caption, the action
      // card's eyebrows, the "Today" overline and the old streak sentence.
      'title',
      'stepCaption',
      'streakLabel',
      'actionTitle',
      'rationaleLabel',
      'focusLabel',
    ])
    .commit()
  console.log('todayPage: dead fields removed')
}

/** Copy the v2 onboarding screens stopped drawing (Task 13). Unknown to the
 *  schema now, so the Studio would only show them as stray values. */
async function dropRetiredOnboardingFields() {
  await client
    .patch('onboardingFlow')
    .unset([
      'steps[_type=="resultsStep"].programsLabel',
      'steps[_type=="resultsStep"].alternativeLabel',
      'steps[_type=="resultsStep"].whereToStartLabel',
      'steps[_type=="resultsStep"].whereToStartBody',
      'steps[_type=="programOverviewStep"].firstActionLabel',
      'steps[_type=="programOverviewStep"].firstActionPreview',
      'steps[_type=="bridgeStep"].actionEyebrow',
    ])
    .commit()
  await client.patch('config').unset(['chrome.programLengthLabel']).commit()
  console.log('onboardingFlow, config: retired fields removed')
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
  await dropDeadTodayFields()
  await dropRetiredOnboardingFields()
  await backfillActionMinutes()

  const t = Copy.today
  const cel = Copy.celebration
  await backfillPage('todayPage', {
    dayWord: t.dayWord,
    streakUnit: t.streakUnit,
    weekCaption: t.weekCaption,
    tileLabel: t.tileLabel,
    keptTileLabel: t.keptTileLabel,
    todayTileLabel: t.todayTileLabel,
    nextTileLabel: t.nextTileLabel,
    boardWeekLabel: t.boardWeekLabel,
    deckLabel: t.deckLabel,
    deckA11yLabel: t.deckA11yLabel,
    cardFlipHint: t.cardFlipHint,
    cardBackHint: t.cardBackHint,
    minutesUnit: t.minutesUnit,
    sourcesLine: t.sourcesLine,
    sourcesMore: t.sourcesMore,
    completeCta: t.completeCta,
    writeFailedNotice: t.writeFailedNotice,
    shuffleCta: t.shuffleCta,
    shuffleTitle: t.shuffleTitle,
    shuffleDayLabel: t.shuffleDayLabel,
    shuffleFailed: t.shuffleFailed,
    loadFailedNotice: t.loadFailedNotice,
    doneTodayHeading: t.doneTodayHeading,
    doneTodayBody: t.doneTodayBody,
    historyLabel: t.historyLabel,
    historyRowLabel: t.historyRowLabel,
    keptSheetTitle: t.keptSheetTitle,
    keptSheetFeelLabel: t.keptSheetFeelLabel,
    keptSheetKeptLabel: t.keptSheetKeptLabel,
    keptSheetWhyLabel: t.keptSheetWhyLabel,
    firstRunCta: t.firstRunCta,
    programCompleteState: state(t.programCompleteState),
    // The next-program screen. `emptyState` is a heading and a button only.
    nextProgram: {
      overline: t.nextProgram.overline,
      title: t.nextProgram.title,
      stateLabel: t.nextProgram.stateLabel,
      chooseCta: t.nextProgram.chooseCta,
      lockedLabelOne: t.nextProgram.lockedLabelOne,
      lockedLabelOther: t.nextProgram.lockedLabelOther,
      startError: t.nextProgram.startError,
      backA11y: t.nextProgram.backA11y,
      emptyState: state(t.nextProgram.emptyState),
    },
    errorState: state(t.errorState),
    noProgramState: state(t.noProgramState),
    // Parts the v2 states added to objects that may already exist: a whole-
    // object setIfMissing would skip them.
    'programCompleteState.cta': t.programCompleteState.cta,
    'errorState.body': t.errorState.body,
    'noProgramState.body': t.noProgramState.body,
    'noProgramState.cta': t.noProgramState.cta,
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
    // Parts the v2 celebrations (Task 18) added to objects that already exist.
    'programCompleteEventState.cta': cel.programComplete.cta,
    'celebrationErrorState.body': cel.errorState.body,
    plaqueKeptLabel: cel.plaqueKeptLabel,
    plaqueWeekLabel: cel.plaqueWeekLabel,
    plaqueOfLabel: cel.plaqueOfLabel,
    weekBoardOverline: cel.weekBoardOverline,
    finaleBoardLabel: cel.finaleBoardLabel,
  })

  const p = Copy.profile
  await backfillPage('profilePage', {
    title: p.title,
    proLabel: p.proLabel,
    livingSituationLabels: p.livingSituationLabels,
    statActionsLabel: p.statActionsLabel,
    statStreakLabel: p.statStreakLabel,
    statFocusLabel: p.statFocusLabel,
    statEmptyValue: p.statEmptyValue,
    chartTitle: p.chartTitle,
    chartLabel: p.chartLabel,
    chartValueLabel: p.chartValueLabel,
    strengthLabel: p.strengthLabel,
    focusLabel: p.focusLabel,
    manageSubscriptionLabel: p.manageSubscriptionLabel,
    noScoresState: state(p.noScoresState),
    errorState: state(p.errorState),
    reminderTitle: p.reminderTitle,
    reminderSubtitle: p.reminderSubtitle,
    reminderPresets: keyed(p.reminderPresets, (r) => r.time.replace(':', '')).map((r) => ({
      _type: 'object',
      ...r,
    })),
    reminderNotificationTitle: p.reminderNotificationTitle,
    reminderNotificationBody: p.reminderNotificationBody,
    reminderDeniedState: state(p.reminderDeniedState),
  })

  const w = Copy.paywall
  await backfillPage('paywallPage', {
    title: w.title,
    subtitle: w.subtitle,
    pitchLabel: w.pitchLabel,
    features: w.features,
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
      'chrome.programWeeksLabel': ch.programWeeksLabel,
      'chrome.programActionsLabel': ch.programActionsLabel,
      'chrome.effortLabels': ch.effortLabels,
      'chrome.continueCta': ch.continueCta,
      'chrome.finishCta': ch.finishCta,
      'chrome.backCta': ch.backCta,
      'chrome.closeCta': ch.closeCta,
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
  await backfillSteps('bridgeStep', Copy.bridge)
  // Field by field: a whole-object setIfMissing skips every new message once
  // the object exists.
  await client.patch('onboardingFlow').setIfMissing({quizMessages: {}}).commit()
  await client
    .patch('onboardingFlow')
    .setIfMissing(
      Object.fromEntries(Object.entries(Copy.quiz).map(([k, v]) => [`quizMessages.${k}`, v])),
    )
    .commit()
  console.log('onboardingFlow: filled missing quiz messages')

  await backfillPaywallStep()
  await deleteOrphans()
}

main().catch((error) => {
  console.error(error)
  throw error
})
