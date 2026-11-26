/** Fixed set — mirrors the `reflection` check constraint in Supabase. */
export type ReflectionValue = "easy" | "insightful" | "challenging";

export type ReflectionOption = {
  value: ReflectionValue;
  label: string;
};

/** Fixed set — mirrors the `living_situation` check constraint in Supabase. */
export type LivingSituation = "cohabitants" | "separated" | "ldr";

/**
 * Copy for an empty, blocked or errored screen. Every part is optional: a
 * half-filled document must still render, so callers fall back per field.
 */
export type ScreenState = {
  heading?: string;
  body?: string;
  cta?: string;
};

/**
 * The next-program screen's copy. `emptyState` has a heading and a button only;
 * its body was cut on purpose.
 */
export type NextProgramCopy = {
  /** Variable: {program} */
  overline?: string;
  title?: string;
  stateLabel?: string;
  chooseCta?: string;
  /** 1 program to go. A whole string, not a plural template. */
  lockedLabelOne?: string;
  /** 2+ to go. Variable: {count} */
  lockedLabelOther?: string;
  /** Variable: {program} */
  startError?: string;
  backA11y?: string;
  emptyState?: ScreenState;
};

/**
 * Everything below is optional on purpose. A missing field is the normal case,
 * not an error — `src/constants/copy.ts` holds the fallback for each one.
 */
export type TodayPage = {
  dayWord?: string;
  streakUnit?: string;
  weekCaption?: string;
  tileLabel?: string;
  keptTileLabel?: string;
  todayTileLabel?: string;
  nextTileLabel?: string;
  boardWeekLabel?: string;
  deckLabel?: string;
  deckA11yLabel?: string;
  cardFlipHint?: string;
  cardBackHint?: string;
  minutesUnit?: string;
  completeCta?: string;
  writeFailedNotice?: string;
  loadFailedNotice?: string;
  doneTodayHeading?: string;
  doneTodayBody?: string;
  historyLabel?: string;
  historyRowLabel?: string;
  keptSheetTitle?: string;
  keptSheetFeelLabel?: string;
  keptSheetKeptLabel?: string;
  programCompleteState?: ScreenState;
  nextProgram?: NextProgramCopy;
  reflectionPrompt?: string;
  reflectionOptions?: ReflectionOption[];
  actionCompleteState?: ScreenState;
  weekCompleteState?: ScreenState;
  programCompleteEventState?: ScreenState;
  celebrationContinueCta?: string;
  celebrationFinalCta?: string;
  celebrationErrorState?: ScreenState;
  plaqueKeptLabel?: string;
  plaqueWeekLabel?: string;
  plaqueOfLabel?: string;
  weekBoardOverline?: string;
  finaleBoardLabel?: string;
  finaleBookCaption?: string;
  finaleNoteOpen?: string;
  finaleNoteOverline?: string;
  errorState?: ScreenState;
  noProgramState?: ScreenState;
  noActionState?: ScreenState;
  firstRunCta?: string;
  firstRunCaption?: string;
};

/** A selectable reminder time. `time` is 24-hour "HH:MM" in the user's timezone. */
export type ReminderPreset = {
  time: string;
  label: string;
};

export type ProfilePage = {
  title?: string;
  proLabel?: string;
  livingSituationLabels?: Partial<Record<LivingSituation, string>>;
  statActionsLabel?: string;
  statStreakLabel?: string;
  statFocusLabel?: string;
  statEmptyValue?: string;
  chartTitle?: string;
  subtitle?: string;
  chartLabel?: string;
  chartValueLabel?: string;
  strengthLabel?: string;
  focusLabel?: string;
  manageSubscriptionLabel?: string;
  signOutLabel?: string;
  signOutConfirm?: ScreenState;
  signOutCancelLabel?: string;
  noScoresState?: ScreenState;
  errorState?: ScreenState;
  reminderTitle?: string;
  reminderSubtitle?: string;
  reminderPresets?: ReminderPreset[];
  reminderNotificationTitle?: string;
  reminderNotificationBody?: string;
  reminderDeniedState?: ScreenState;
};
