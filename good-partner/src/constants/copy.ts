/**
 * Local fallbacks for CMS-driven copy. Every string here has a matching field
 * on the `config`, `todayPage` or `profilePage` singleton in Sanity — this is
 * what renders when the field is empty or the fetch failed.
 *
 * `Copy.chrome.loading` is deliberately not CMS-driven: it renders while the
 * CMS fetch is still in flight.
 */
export const Copy = {
  chrome: {
    todayTabLabel: "Today",
    profileTabLabel: "Profile",
    retryCta: "Try again",
    loading: "Loading…",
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
  today: {
    title: "Today",
    dayCounterLabel: "Day {day} of {total}",
    stepCaption: "of {total} · {minutes} min",
    streakLabel: "{days} days running",
    actionTitle: "Today's action",
    completeCta: "Mark as done",
    rationaleLabel: "Why this matters",
    durationLabel: "{minutes} min",
    doneTodayHeading: "Day {day}, kept",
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
      heading: "Day {day} done",
      body: "That's one more day of showing up for them.",
    },
    weekComplete: {
      heading: "Week {week} complete",
      body: "{days} days running on {program}. Consistency is the whole trick.",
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
