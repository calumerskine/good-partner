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
  /** The Board piece's spoken name, "Board, week {week} of {weeks}". */
  boardA11y?: string;
  deckLabel?: string;
  deckA11yLabel?: string;
  cardFlipHint?: string;
  cardBackHint?: string;
  minutesUnit?: string;
  /** The card's moment tag, by `momentTag` (`all` is never shown). */
  momentLabels?: { solo?: string; presence?: string; conversation?: string };
  /** The card back's sources line, "From {source}". */
  sourcesLine?: string;
  /** Appended when there are more sources, "+{n}". */
  sourcesMore?: string;
  /** The back's note on a day swapped for where the player lives. Variable: {n} (the day). */
  swapNote?: { ldr?: string; separated?: string };
  completeCta?: string;
  writeFailedNotice?: string;
  /** The pill under the card that opens the shuffle. */
  shuffleCta?: string;
  /** The shuffle sheet's heading. Variable: {week}. */
  shuffleTitle?: string;
  /** A shuffle row's day. Variable: {day}. */
  shuffleDayLabel?: string;
  /** Above the rows when a shuffle fails to save. */
  shuffleFailed?: string;
  loadFailedNotice?: string;
  doneTodayHeading?: string;
  doneTodayBody?: string;
  /** Tomorrow's card, spoken first: "Tomorrow: {dimension}, …". */
  tomorrowLabel?: string;
  /** Tomorrow's card's overline, "Day {day} · tomorrow". */
  tomorrowOverline?: string;
  /** Its overline when tomorrow is the program's last day, "Last day". */
  lastDayOverline?: string;
  /** Its band on a week's last day kept, "New week · {theme}". */
  newWeekBand?: string;
  /** The side deck (spec §6.5), the done state's last block: "Draw an extra". */
  extraLabel?: string;
  /** Under it, muted: "Extras never count toward your days." */
  extraNote?: string;
  /** The stack, spoken: "Draw an extra card. Extras don't count toward your days." */
  extraA11y?: string;
  /** The extra card's green button, "Did it". */
  extraDone?: string;
  /** Its text button on the first and second draw, "Put it back". */
  extraPutBack?: string;
  /** Its text button on the last draw, "Not today". */
  extraNotToday?: string;
  /** Where the deck was once the day's draws are spent: "That's the deck for today." */
  extraEmpty?: string;
  /** "Did it" failed to save: "Couldn't save that. Try again." */
  extraFailed?: string;
  historyLabel?: string;
  historyRowLabel?: string;
  /** The board region's display title, "The board". */
  boardTitle?: string;
  /** Under it: "{weeks} weeks · {days} daily actions". */
  boardMeta?: string;
  /** After the current week's theme: "now". */
  nowLabel?: string;
  /** Heads the diary, "The diary". */
  diaryLabel?: string;
  /** After a diary row's reflection when an extra was drawn, "+1 extra". */
  diaryExtra?: string;
  /** Spoken for a diary row that has a line, "has a line". Never the text. */
  diaryNoteA11y?: string;
  /** A future week's chip, spoken: "Week {week}, {theme}. Opens on day {day}." */
  futureWeekA11y?: string;
  /** Under the future week's cards, "The cards turn over on their day." */
  futureSheetNote?: string;
  /** A week's pending check-in, a text button on its theme line. */
  checkInRow?: string;
  /**
   * The weekly check-in (spec §6.7). `title` "Week {week} check-in" and `line`
   * "Two questions about {dimension}. About a minute." on the offer card, with
   * its button `cta`; `overline` over each question; the result's heading,
   * `upHeading` ({dimension}, {n}) or `levelHeading` ({dimension}, {score}) with
   * `levelLine` under it; the footer's `done`; `failed` when the save fails.
   */
  checkIn?: {
    title?: string;
    line?: string;
    cta?: string;
    overline?: string;
    upHeading?: string;
    levelHeading?: string;
    levelLine?: string;
    done?: string;
    failed?: string;
  };
  keptSheetTitle?: string;
  keptSheetFeelLabel?: string;
  keptSheetKeptLabel?: string;
  keptSheetWhyLabel?: string;
  /** The kept card's text button when the day has no line, "Add a line". */
  addLine?: string;
  /** The same button once a line exists, "Your line". */
  yourLine?: string;
  /** In the kept-day sheet, beside a day's line: "Edit". */
  lineEdit?: string;
  /** The card line's accessibility label: "A line about this day, optional". */
  lineField?: string;
  lineSave?: string;
  lineDelete?: string;
  /** The counter in the last 20 characters. Variable: {n}. */
  lineCounter?: string;
  lineSaveFailed?: string;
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
  /** After the living situation: "{n} years". Variable: {n}. */
  yearsTogether?: string;
  /** The same for exactly one year: "{n} year". */
  yearTogether?: string;
  /** The chart's legend once a check-in exists: the solid line, today's shape. */
  legendNow?: string;
  /** The chart's legend: the dashed line, the shape from day 1. */
  legendDay1?: string;
  /** Heading of the reflections section: "How it's felt". */
  feltLabel?: string;
  /** Under the counts: "Mostly {word} on {dimension} days." {word} is lower-cased. */
  feltPattern?: string;
  /** Under the counts when any line is written: "{n} lines written". Never their text. */
  linesWritten?: string;
  /** "{n} line written" for exactly one. */
  lineWritten?: string;
  /** Heading of the blind-spot section. */
  blindSpotLabel?: string;
  /** Named blind spot is not the lowest score. Variables: {picked}, {lowest}. */
  blindSpotDiffer?: string;
  /** Named blind spot is the lowest score. Variable: {picked}. */
  blindSpotMatch?: string;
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
