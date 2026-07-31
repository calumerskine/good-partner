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
 * Everything below is optional on purpose. A missing field is the normal case,
 * not an error — `src/constants/copy.ts` holds the fallback for each one.
 */
export type TodayPage = {
  title?: string;
  subtitle?: string;
  dayCounterLabel?: string;
  streakLabel?: string;
  /** `ruler` | `dots` | `minimalBar` — validated by `resolveProgressStyle`. */
  progressStyle?: string;
  stepCaption?: string;
  actionTitle?: string;
  completeCta?: string;
  rationaleLabel?: string;
  durationLabel?: string;
  doneTodayHeading?: string;
  doneTodayBody?: string;
  historyLabel?: string;
  historyRowLabel?: string;
  programCompleteState?: ScreenState;
  reflectionPrompt?: string;
  reflectionOptions?: ReflectionOption[];
  actionCompleteState?: ScreenState;
  weekCompleteState?: ScreenState;
  programCompleteEventState?: ScreenState;
  celebrationContinueCta?: string;
  celebrationFinalCta?: string;
  celebrationErrorState?: ScreenState;
  errorState?: ScreenState;
  noProgramState?: ScreenState;
  noActionState?: ScreenState;
  focusLabel?: string;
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
  strengthLabel?: string;
  focusLabel?: string;
  manageSubscriptionLabel?: string;
  noScoresState?: ScreenState;
  errorState?: ScreenState;
  reminderTitle?: string;
  reminderSubtitle?: string;
  reminderPresets?: ReminderPreset[];
  reminderNotificationTitle?: string;
  reminderNotificationBody?: string;
  reminderDeniedState?: ScreenState;
};
