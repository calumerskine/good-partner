/**
 * Local fallbacks for CMS-driven copy. Every string here has a matching field
 * on the `config`, `todayPage`, `profilePage` or `paywallPage` singleton in
 * Sanity, or on the onboarding flow (`welcome`, `quiz`, `results`, `overview`,
 * `account`, `bridge`, `trial` — per step) — this is what renders when the
 * field is empty or the fetch failed. `scripts/backfill-content.ts` in the
 * Studio seeds the CMS from these values.
 *
 * `Copy.chrome` mirrors `config.chrome`, which loads before any screen renders,
 * so every string here is CMS-driven after boot. The only local-only UI is the
 * root "Failed to load app config" screen, which renders because config failed.
 */
export const Copy = {
  chrome: {
    todayTabLabel: "Today",
    profileTabLabel: "Profile",
    retryCta: "Try again",
    loading: "Loading…",
    genericErrorState: {
      heading: "Something went wrong",
      body: "Please try again.",
      cta: "Try again",
    },
    /** A program's length, as two meta chips: the calendar, then the check. */
    programWeeksLabel: "{weeks} weeks",
    programActionsLabel: "{actions} daily actions",
    /** The effort meter's word, by week or action intensity. */
    effortLabels: {
      easy: "Easy",
      moderate: "Moderate",
      vulnerable: "Vulnerable",
    },
    continueCta: "Continue",
    finishCta: "Get started",
    backCta: "Back",
    /** A sheet's close button, spoken only. */
    closeCta: "Close",
  },
  bridge: {
    contextLabel: "Targeting {dimension}",
    title: "One action a day. Starting now.",
    insight:
      "{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.",
    ctaLabel: "Commit to day 1",
    insightLabel: "Why this one",
    weekCaption: "Week {week} of {weeks}",
    tileLabel: "Day {day}",
    todayTileLabel: "Day {day}, today",
    cardFlipHint: "Why this works",
    cardBackHint: "Back to the action",
    minutesUnit: "min",
    deckLabel: "{count} left",
    deckA11yLabel: "{count} cards left in the deck",
  },
  welcome: { ctaText: "Get started", signInPrompt: "Already have an account? Sign in" },
  quiz: {
    selectOneError: "Please select an option.",
    selectManyError: "Please select at least one option.",
    numberError: "Please enter a number.",
    textError: "Please enter a response.",
    numberPlaceholder: "Enter a number",
    preambleTimeLabel: "{time} minutes",
    preambleNote: "No wrong answers",
    noteSkip: "Skip",
    noteSeal: "Seal it",
    noteCounter: "{n} left",
    noteSealedTitle: "Sealed",
    noteEnvelope: "Opens on your last day",
    noteNext: "See what we found",
    trayA11y: "{done} of 6 rounds done",
    trayDone: "{dimension} done",
  },
  results: {
    loadingLabel: "Loading your results…",
    scoresLabel: "Your scores",
    scoreA11yLabel: "{label}: {score} out of {max}.",
    scoreSentence: "Your {dimension} score {copy}",
    startHereLabel: "Start here",
    bestMatchLabel: "Best match",
    chooseCta: "Choose this program",
    previewCta: "Preview",
    matchReasonWeakest: "Works {primary}, your lowest score, with {supporting}.",
    matchReasonDefault: "Built around {primary} and {supporting}.",
    programTitle: "Your program",
    programSubtitle: "Built around {first} and {second}, your two lowest.",
    programSubtitleOne: "Built around {dimension}, one of your two lowest.",
    programSubtitleNone: "Matched to your relationship now, not your two lowest.",
    alternativesLabel: "Or start with",
    seeProgramCta: "See your program",
  },
  overview: { freeWeekCta: "Create account & start week 1" },
  account: {
    dividerLabel: "or",
    emailSignUpCta: "Sign up with email",
    emailSignInCta: "Sign in with email",
    emailPlaceholder: "Email",
    passwordPlaceholder: "Password ({min}+ characters)",
    emailError: "Enter a valid email address.",
    passwordError: "Use at least {min} characters.",
    createAccountCta: "Create account",
    signInCta: "Sign in",
    toSignInLink: "Already have an account? Sign in",
    toSignUpLink: "Don't have an account? Sign up",
    googleCta: "Sign in with Google",
    connectionError: "Connection problem. Check your network and try again.",
    syncFailedMessage:
      "We found your account but couldn't sync your progress. {error}",
    retryFailedMessage:
      "Couldn't save your progress. {error}",
    saveFailedMessage:
      "You're signed in, but we couldn't save your progress. {error}",
    confirmEmailState: {
      heading: "Check your email",
      body: "Confirm your account from the email we sent, then sign in.",
    },
  },
  /** The onboarding step. Promises the free week; sells nothing. */
  trial: {
    title: "Your first week is on us",
    subtitle: "Start your {days}-day free trial. Cancel anytime.",
    ctaLabel: "Start my free week",
    footnote: "No card needed today.",
    timeline: [
      {
        label: "Today",
        title: "Everything opens",
        body: "All six dimensions and a daily action, free.",
      },
      {
        label: "Day 5",
        title: "Week one complete",
        body: "Five actions kept. Your first week is done.",
      },
      {
        label: "Day {days}",
        title: "Your call",
        body: "Subscribe to keep going, or stop there. We won't charge you without asking.",
      },
    ],
  },
  /** The real paywall — the week-one prompt and the hard gate share this copy. */
  paywall: {
    title: "Invest in your relationship",
    subtitle: "Your free week is done. Keep the daily loop going.",
    ctaLabel: "Continue",
    footnote: "Billed through the App Store. Cancel anytime in Settings.",
    footnoteAndroid: "Billed through Google Play. Cancel anytime in the Play Store.",
    pitchLabel: "With Pro",
    features: [
      "A new action every day, matched to you",
      "All six dimensions, tracked over time",
      "Every program, unlocked",
    ],
    restoreLabel: "Restore purchase",
    dismissLabel: "Not now",
    termsLabel: "Terms of Service",
    privacyLabel: "Privacy Policy",
    loadingPlans: "Loading plans…",
    purchaseError: "Purchase failed. Please try again.",
    restoreError: "No previous purchase found.",
    noOfferingState: {
      heading: "Plans aren't available right now.",
      body: "Check your connection and try again. You can keep going in the meantime.",
      cta: "Continue",
    },
  },
  today: {
    // The masthead: "Day" beside the number, the streak piece's unit.
    dayWord: "Day",
    streakUnit: "day streak",
    // The week track and the board.
    weekCaption: "Week {week} · {theme}",
    tileLabel: "Day {day}",
    keptTileLabel: "Day {day}, kept",
    todayTileLabel: "Day {day}, today",
    nextTileLabel: "Day {day}, opens tomorrow",
    boardWeekLabel: "W{week}",
    // The Board piece: the week's pips in a chip that pans down to the board.
    boardA11y: "Board, week {week} of {weeks}",
    // The deck and the dealt card.
    deckLabel: "{count} left",
    deckA11yLabel: "{count} cards left in the deck",
    cardFlipHint: "Why this works",
    cardBackHint: "Back to the action",
    minutesUnit: "min",
    momentLabels: {
      solo: "On your own",
      presence: "Together",
      conversation: "A conversation",
    },
    sourcesLine: "From {source}",
    sourcesMore: "+{n}",
    // The card back's note on a day swapped for where the player lives.
    swapNote: {
      ldr: "Picked for long distance. Day {n} was written for couples who live together.",
      separated: "Picked for living apart. Day {n} was written for couples who live together.",
    },
    completeCta: "Mark as done",
    writeFailedNotice: "Couldn't save today. Try again.",
    loadFailedNotice: "Still couldn't load. Your streak is safe.",
    doneTodayHeading: "Kept for today",
    doneTodayBody: "Day {day} opens tomorrow.",
    // Tomorrow's card, face down, under the kept card.
    tomorrowLabel: "Tomorrow",
    tomorrowOverline: "Day {day} · tomorrow",
    lastDayOverline: "Last day",
    newWeekBand: "New week · {theme}",
    // The side deck: an extra card after the day is kept. Extras pay nothing.
    extraLabel: "Draw an extra",
    extraNote: "Extras never count toward your days.",
    extraA11y: "Draw an extra card. Extras don't count toward your days.",
    extraDone: "Did it",
    extraPutBack: "Put it back",
    extraNotToday: "Not today",
    extraEmpty: "That's the deck for today.",
    extraFailed: "Couldn't save that. Try again.",
    historyLabel: "Kept so far",
    historyRowLabel: "Day {day}",
    // The board region: its title and meta, the diary, the future week sheet.
    boardTitle: "The board",
    boardMeta: "{weeks} weeks · {days} daily actions",
    nowLabel: "now",
    diaryLabel: "The diary",
    diaryExtra: "+1 extra",
    diaryNoteA11y: "has a line",
    futureWeekA11y: "Week {week}, {theme}. Opens on day {day}.",
    futureSheetNote: "The cards turn over on their day.",
    checkInRow: "Check in",
    // The weekly check-in: its offer card, the hand, and the result.
    checkIn: {
      title: "Week {week} check-in",
      line: "Two questions about {dimension}. About a minute.",
      cta: "Check in",
      overline: "This week",
      upHeading: "{dimension}, up {n} since day 1",
      levelHeading: "{dimension}: {score}",
      levelLine: "Weeks vary. It'll show in the next one.",
      done: "Done",
      failed: "Couldn't save your check-in. Try again.",
    },
    // The kept-day sheet.
    keptSheetTitle: "Day {day} · {date}",
    keptSheetFeelLabel: "How it felt",
    keptSheetKeptLabel: "Kept",
    keptSheetWhyLabel: "Why it works",
    // A line on a kept day: the kept card's button, then the sheet's field.
    addLine: "Add a line",
    yourLine: "Your line",
    lineEdit: "Edit",
    lineField: "A line about this day, optional",
    lineSave: "Save",
    lineDelete: "Delete line",
    lineCounter: "{n} left",
    lineSaveFailed: "Couldn't save your line. Try again.",
    programCompleteState: {
      heading: "Program complete",
      body: "All {total} days of {program}, kept.",
      cta: "Choose your next program",
    },
    // The screen that button opens. The empty state has no body on purpose.
    nextProgram: {
      overline: "After {program}",
      title: "Your next program",
      stateLabel: "Your relationship now",
      chooseCta: "Start this program",
      lockedLabelOne: "Unlocks after 1 more program",
      lockedLabelOther: "Unlocks after {count} more programs",
      startError: "Couldn't start {program}. Try again.",
      backA11y: "Back to Today",
      emptyState: {
        heading: "Every program that fits is done",
        cta: "Back to Today",
      },
    },
    errorState: {
      heading: "Couldn't load today's action.",
      body: "Your streak is safe. Try again in a moment.",
      cta: "Try again",
    },
    noProgramState: {
      heading: "No program yet",
      body: "Finish the quiz and we'll build your first week.",
      cta: "Finish the quiz",
    },
    noActionState: {
      heading: "Today's action isn't ready yet.",
      body: "Check back shortly. Your streak is safe.",
    },
    firstRunCta: "Begin day 1",
    firstRunCaption: "Your first tile fills when you finish.",
  },
  celebration: {
    continueCta: "Continue",
    finalCta: "Done",
    reflectionPrompt: "How did that feel?",
    // Values must stay in sync with the `reflection` check constraint.
    reflectionOptions: [
      { value: "easy", label: "Easy" },
      { value: "insightful", label: "Insightful" },
      { value: "challenging", label: "Challenging" },
    ],
    // The plaque's heading and line, and its two counters ("Days kept 6 of 20").
    actionComplete: {
      heading: "Another day kept",
      body: "That's one more day of showing up for them.",
    },
    plaqueKeptLabel: "Days kept",
    plaqueWeekLabel: "This week",
    plaqueOfLabel: "of {total}",
    // Above the week's pop-up page on the board.
    weekBoardOverline: "{program} · your board",
    weekComplete: {
      heading: "Week {week} complete",
      body: "{program}, one week deeper. Consistency is the whole trick.",
    },
    programComplete: {
      heading: "{program} complete",
      body: "Every day of it, done. Take a look at how your profile has shifted.",
      cta: "See how you've changed",
    },
    // The finale's board, read as one element.
    finaleBoardLabel: "{total} days, every one kept",
    // Under the finale's book while its pages turn: one per week.
    finaleBookCaption: "Week {week}",
    // The finale's sealed note: the button that opens it, and the line above it once open.
    finaleNoteOpen: "Open your note",
    finaleNoteOverline: "You wrote this on {date}",
    errorState: {
      heading: "Couldn't load your celebration.",
      body: "Your day is still kept.",
      cta: "Back to Today",
    },
  },
  profile: {
    title: "Profile",
    proLabel: "Pro",
    livingSituationLabels: {
      cohabitants: "Living together",
      separated: "Living apart",
      ldr: "Long distance",
    },
    statActionsLabel: "Actions done",
    statStreakLabel: "Day streak",
    statFocusLabel: "Focus",
    statEmptyValue: "—",
    chartTitle: "Your six dimensions",
    legendNow: "Now",
    legendDay1: "Day 1",
    strengthLabel: "Strongest",
    focusLabel: "Where to grow",
    yearsTogether: "{n} years",
    yearTogether: "{n} year",
    feltLabel: "How it's felt",
    // {word} is the reflection word, lower-cased; {dimension} the dimension's name.
    feltPattern: "Mostly {word} on {dimension} days.",
    linesWritten: "{n} lines written",
    lineWritten: "{n} line written",
    blindSpotLabel: "Your blind spot",
    blindSpotDiffer: "You named {picked}. Your lowest score is {lowest}.",
    blindSpotMatch: "You named {picked}, and it's your lowest score too.",
    manageSubscriptionLabel: "Manage subscription",
    signOutLabel: "Sign out",
    signOutConfirm: {
      heading: "Sign out?",
      body: "Your progress stays with your account. Sign back in to pick up where you left off.",
      cta: "Sign out",
    },
    signOutCancelLabel: "Cancel",
    noScoresState: {
      heading: "Your six dimensions",
      body: "They appear here once you finish the quiz.",
      cta: "Take the quiz",
    },
    errorState: {
      heading: "Couldn't load your profile.",
      body: "Check your connection and try again.",
      cta: "Try again",
    },
    // The chart is a picture; a screen reader gets its six values instead.
    // `{values}` is the six `chartValueLabel`s, joined.
    chartLabel: "Your six dimensions: {values}",
    chartValueLabel: "{name} {score} out of 100",
    reminderTitle: "Daily reminder",
    reminderSubtitle: "A nudge when the day's action is still waiting.",
    reminderPresets: [
      { time: "09:00", label: "Morning" },
      { time: "19:00", label: "Evening" },
      { time: "21:00", label: "Night" },
    ],
    reminderNotificationTitle: "Today's action is waiting",
    reminderNotificationBody:
      "A few minutes is all it takes. Keep your streak going.",
    reminderDeniedState: {
      heading: "Notifications are turned off for this app.",
      cta: "Open settings",
    },
  },
} as const;
