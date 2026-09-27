/**
 * Local fallbacks for CMS-driven copy. Every string here has a matching field
 * on the `config`, `todayPage`, `profilePage` or `paywallPage` singleton in
 * Sanity (or, for `trial`, on the flow's paywall step) — this is what renders
 * when the field is empty or the fetch failed.
 *
 * `Copy.chrome` mirrors `config.chrome`, which loads before any screen renders,
 * so every string here is CMS-driven after boot. The only local-only UI is the
 * root "Failed to load app config" screen, which renders because config failed. `Copy.paywall.loadingPlans` and the two
 * purchase error strings are the same case — the store, not the CMS, decides
 * when they appear.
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
    programLengthLabel: "{weeks} weeks · {actions} daily actions",
    continueCta: "Continue",
    finishCta: "Get started",
    backCta: "Back",
  },
  bridge: {
    contextLabel: "Targeting {dimension}",
    title: "One action a day. Starting now.",
    insight:
      "{dimension} was your lowest score at {score}. {program} opens on it — day one is {minutes} minutes.",
    actionEyebrow: "Day 01",
    ctaLabel: "Commit to day 1",
    /** The one string here with no Sanity field — the insight aside's eyebrow.
     *  Task 3 authored no field for it; add one before making it editable. */
    insightLabel: "Why this one",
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
    restoreLabel: "Restore purchase",
    dismissLabel: "Not now",
    termsLabel: "Terms of Service",
    privacyLabel: "Privacy Policy",
    loadingPlans: "Loading plans…",
    purchaseError: "Purchase failed. Please try again.",
    restoreError: "No previous purchase found.",
    noOfferingState: {
      heading: "Plans aren't available right now.",
      body: "Check your connection and try again — you can keep going in the meantime.",
      cta: "Continue",
    },
  },
  today: {
    title: "Today",
    stepCaption: "of {total} · {minutes} min",
    streakLabel: "{days} days running",
    actionTitle: "Today's action",
    completeCta: "Mark as done",
    rationaleLabel: "Why this matters",
    doneTodayHeading: "Kept for today",
    doneTodayBody: "Day {day} opens tomorrow",
    historyLabel: "Kept so far",
    historyRowLabel: "Day {day}",
    programCompleteState: {
      heading: "Program complete",
      body: "You finished all {total} days of {program}. That's {total} days of showing up.",
    },
    errorState: {
      heading: "Couldn't load today's action.",
      cta: "Try again",
    },
    noProgramState: {
      heading: "No active program — complete onboarding to get started",
    },
    noActionState: {
      heading: "Today's action isn't available right now.",
      body: "Check back shortly.",
    },
    focusLabel: "Primary focus · {dimension}",
    firstRunCta: "Begin day 1",
    firstRunCaption: "Your first mark lands when you complete this.",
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
    actionComplete: {
      heading: "Another day kept",
      body: "That's one more day of showing up for them.",
    },
    weekComplete: {
      heading: "Week {week} complete",
      body: "{program}, one week deeper. Consistency is the whole trick.",
    },
    programComplete: {
      heading: "{program} complete",
      body: "Every day of it, done. Take a look at how your profile has shifted.",
    },
    errorState: {
      heading: "Couldn't load your celebrations.",
      cta: "Back to Today",
    },
  },
  profile: {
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
    strengthLabel: "Strongest",
    focusLabel: "Where to grow",
    manageSubscriptionLabel: "Manage subscription",
    noScoresState: {
      heading: "Your scores appear here once you finish the quiz.",
    },
    errorState: {
      heading: "Couldn't load your profile.",
    },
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
