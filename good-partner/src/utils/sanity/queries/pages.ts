export const profilePageQuery = /* groq */ `
  *[_type == "profilePage"][0] {
    title,
    proLabel,
    livingSituationLabels { cohabitants, separated, ldr },
    statActionsLabel,
    statStreakLabel,
    statFocusLabel,
    statEmptyValue,
    chartTitle,
    subtitle,
    strengthLabel,
    focusLabel,
    manageSubscriptionLabel,
    noScoresState { heading, body, cta },
    errorState { heading, body, cta },
  }
`;

export const todayPageQuery = /* groq */ `
  *[_type == "todayPage"][0] {
    title,
    subtitle,
    dayCounterLabel,
    streakLabel,
    actionTitle,
    completeCta,
    rationaleLabel,
    durationLabel,
    doneTodayHeading,
    doneTodayBody,
    historyLabel,
    historyRowLabel,
    programCompleteState { heading, body, cta },
    reflectionPrompt,
    reflectionOptions[] { value, label },
    actionCompleteState { heading, body, cta },
    weekCompleteState { heading, body, cta },
    programCompleteEventState { heading, body, cta },
    celebrationContinueCta,
    celebrationFinalCta,
    celebrationErrorState { heading, body, cta },
    errorState { heading, body, cta },
    noProgramState { heading, body, cta },
    noActionState { heading, body, cta },
  }
`;
