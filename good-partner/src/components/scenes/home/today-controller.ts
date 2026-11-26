import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useCaptureWrite, type CaptureWrite } from "@/components/dev/capture-write";
import type { StepHud } from "@/components/onboarding/step-hud";
import type { RegionId, StageController } from "@/components/stage/stage";
import { useStamp, type Stamp } from "@/components/table/use-stamp";
import type { CompletionRow } from "@/utils/program/celebration-plan";
import type { HistoryRow } from "@/components/ui/history-list";
import type { ExtraWhyProps } from "@/components/ui/extra-card";
import type { ShuffleSheetProps } from "@/components/ui/shuffle-sheet";
import type { KeptDaySheetProps } from "@/components/ui/kept-day-sheet";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useAction, useActionSummaries } from "@/hooks/use-action";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useCheckIns } from "@/hooks/use-check-ins";
import { useCompleteDay, type CompleteDay } from "@/hooks/use-complete-day";
import { useCompletedActions } from "@/hooks/use-completions";
import { useDayArrival } from "@/hooks/use-day-arrival";
import { useDayKey } from "@/hooks/use-day-key";
import { useDoneArrival } from "@/hooks/use-done-arrival";
import { useExtras, useInsertExtra } from "@/hooks/use-extras";
import { useLibrary } from "@/hooks/use-library";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useTodayPage } from "@/hooks/use-pages";
import { useProfileRow } from "@/hooks/use-profile-row";
import { usePrograms } from "@/hooks/use-programs";
import { useSaveNote } from "@/hooks/use-save-note";
import { useShuffleDay } from "@/hooks/use-shuffle-day";
import { useLatestProgram } from "@/hooks/use-user-progress";
import { momentLabels } from "@/utils/action/moment-labels";
import { sourceCitations } from "@/utils/action/source-forms";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { clearLineDraft, readLineDraft, writeLineDraft } from "@/utils/local/line-draft";
import { readSideDeck, writeSideDeck } from "@/utils/local/side-deck";
import { boardWeeks, type BoardWeek } from "@/utils/program/board-weeks";
import { computeCurrentDayInfo, DAYS_PER_WEEK } from "@/utils/program/compute-day";
import {
  doneBlocks,
  doneCueFor,
  doneSchedule,
  doneSettleMs,
  type DoneBlock,
  type DoneCue,
  type DoneSchedule,
} from "@/utils/program/done-arrival";
import { lineStartText, lineToSave } from "@/utils/program/line";
import { exchangeDays, shuffleChoices, weekAuthoredIds } from "@/utils/program/shuffle";
import {
  EMPTY_SIDE_DECK,
  extrasDay,
  localDay,
  seededOrder,
  sideDeckKey,
  sideDeckPool,
  sideDeckShown,
  sideDeckStep,
  sideDeckView,
  withServerExtra,
  type SideDeckEvent,
  type SideDeckState,
} from "@/utils/program/side-deck";
import { computeStreak } from "@/utils/program/streak";
import { tomorrowInfo, type TomorrowInfo } from "@/utils/program/tomorrow";
import { todayDay } from "@/utils/program/today-day";
import type { TileState } from "@/utils/program/tile-state";
import { todayKind, todayLoading, type TodayKind } from "@/utils/program/today-kind";
import type { Action } from "@/utils/sanity/types/action";
import type { TodayPage } from "@/utils/sanity/types/pages";
import {
  checkInBlindspot,
  checkInOffers,
  handQuestions,
  weekCheckIn,
  type CheckInOffer,
} from "@/utils/scoring/check-in";
import { useSplashGone } from "@/utils/splash";

export type { TodayKind } from "@/utils/program/today-kind";

/** Every string Today draws: the CMS field, else the local fallback. `||`, so
 *  an emptied field falls back too rather than drawing a blank. The
 *  next-program screen draws from the same document (`nextProgram`). */
export function todayCopy(c: TodayPage | undefined) {
  const t = Copy.today;
  const n = c?.nextProgram;
  const nf = t.nextProgram;
  const state = (
    s: { heading?: string; body?: string; cta?: string } | undefined,
    f: { heading: string; body?: string; cta?: string },
  ) => ({
    heading: s?.heading || f.heading,
    body: s?.body || f.body || "",
    cta: s?.cta || f.cta || "",
  });
  return {
    dayWord: c?.dayWord || t.dayWord,
    streakUnit: c?.streakUnit || t.streakUnit,
    weekCaption: c?.weekCaption || t.weekCaption,
    tileLabel: c?.tileLabel || t.tileLabel,
    keptTileLabel: c?.keptTileLabel || t.keptTileLabel,
    todayTileLabel: c?.todayTileLabel || t.todayTileLabel,
    nextTileLabel: c?.nextTileLabel || t.nextTileLabel,
    boardWeekLabel: c?.boardWeekLabel || t.boardWeekLabel,
    boardA11y: c?.boardA11y || t.boardA11y,
    deckLabel: c?.deckLabel || t.deckLabel,
    deckA11yLabel: c?.deckA11yLabel || t.deckA11yLabel,
    cardFlipHint: c?.cardFlipHint || t.cardFlipHint,
    cardBackHint: c?.cardBackHint || t.cardBackHint,
    minutesUnit: c?.minutesUnit || t.minutesUnit,
    momentLabels: momentLabels(c),
    sourcesLine: c?.sourcesLine || t.sourcesLine,
    sourcesMore: c?.sourcesMore || t.sourcesMore,
    swapNote: {
      ldr: c?.swapNote?.ldr || t.swapNote.ldr,
      separated: c?.swapNote?.separated || t.swapNote.separated,
    } as Partial<Record<string, string>>,
    completeCta: c?.completeCta || t.completeCta,
    shuffleCta: c?.shuffleCta || t.shuffleCta,
    shuffleTitle: c?.shuffleTitle || t.shuffleTitle,
    shuffleFailed: c?.shuffleFailed || t.shuffleFailed,
    shuffleDayLabel: c?.shuffleDayLabel || t.shuffleDayLabel,
    firstRunCta: c?.firstRunCta || t.firstRunCta,
    writeFailedNotice: c?.writeFailedNotice || t.writeFailedNotice,
    loadFailedNotice: c?.loadFailedNotice || t.loadFailedNotice,
    doneTodayHeading: c?.doneTodayHeading || t.doneTodayHeading,
    doneTodayBody: c?.doneTodayBody || t.doneTodayBody,
    tomorrowLabel: c?.tomorrowLabel || t.tomorrowLabel,
    tomorrowOverline: c?.tomorrowOverline || t.tomorrowOverline,
    lastDayOverline: c?.lastDayOverline || t.lastDayOverline,
    newWeekBand: c?.newWeekBand || t.newWeekBand,
    extraLabel: c?.extraLabel || t.extraLabel,
    extraNote: c?.extraNote || t.extraNote,
    extraA11y: c?.extraA11y || t.extraA11y,
    extraDone: c?.extraDone || t.extraDone,
    extraPutBack: c?.extraPutBack || t.extraPutBack,
    extraNotToday: c?.extraNotToday || t.extraNotToday,
    extraEmpty: c?.extraEmpty || t.extraEmpty,
    extraFailed: c?.extraFailed || t.extraFailed,
    historyLabel: c?.historyLabel || t.historyLabel,
    historyRowLabel: c?.historyRowLabel || t.historyRowLabel,
    boardTitle: c?.boardTitle || t.boardTitle,
    boardMeta: c?.boardMeta || t.boardMeta,
    nowLabel: c?.nowLabel || t.nowLabel,
    diaryLabel: c?.diaryLabel || t.diaryLabel,
    diaryExtra: c?.diaryExtra || t.diaryExtra,
    diaryNoteA11y: c?.diaryNoteA11y || t.diaryNoteA11y,
    futureWeekA11y: c?.futureWeekA11y || t.futureWeekA11y,
    futureSheetNote: c?.futureSheetNote || t.futureSheetNote,
    checkInRow: c?.checkInRow || t.checkInRow,
    checkIn: {
      title: c?.checkIn?.title || t.checkIn.title,
      line: c?.checkIn?.line || t.checkIn.line,
      cta: c?.checkIn?.cta || t.checkIn.cta,
      overline: c?.checkIn?.overline || t.checkIn.overline,
      upHeading: c?.checkIn?.upHeading || t.checkIn.upHeading,
      levelHeading: c?.checkIn?.levelHeading || t.checkIn.levelHeading,
      levelLine: c?.checkIn?.levelLine || t.checkIn.levelLine,
      done: c?.checkIn?.done || t.checkIn.done,
      failed: c?.checkIn?.failed || t.checkIn.failed,
    },
    keptSheetTitle: c?.keptSheetTitle || t.keptSheetTitle,
    keptSheetFeelLabel: c?.keptSheetFeelLabel || t.keptSheetFeelLabel,
    keptSheetKeptLabel: c?.keptSheetKeptLabel || t.keptSheetKeptLabel,
    keptSheetWhyLabel: c?.keptSheetWhyLabel || t.keptSheetWhyLabel,
    addLine: c?.addLine || t.addLine,
    yourLine: c?.yourLine || t.yourLine,
    lineEdit: c?.lineEdit || t.lineEdit,
    lineField: c?.lineField || t.lineField,
    lineSave: c?.lineSave || t.lineSave,
    lineDelete: c?.lineDelete || t.lineDelete,
    lineCounter: c?.lineCounter || t.lineCounter,
    lineSaveFailed: c?.lineSaveFailed || t.lineSaveFailed,
    programCompleteState: state(c?.programCompleteState, t.programCompleteState),
    errorState: state(c?.errorState, t.errorState),
    noProgramState: state(c?.noProgramState, t.noProgramState),
    noActionState: state(c?.noActionState, t.noActionState),
    nextProgram: {
      overline: n?.overline || nf.overline,
      title: n?.title || nf.title,
      stateLabel: n?.stateLabel || nf.stateLabel,
      chooseCta: n?.chooseCta || nf.chooseCta,
      lockedLabelOne: n?.lockedLabelOne || nf.lockedLabelOne,
      lockedLabelOther: n?.lockedLabelOther || nf.lockedLabelOther,
      startError: n?.startError || nf.startError,
      backA11y: n?.backA11y || nf.backA11y,
      emptyState: state(n?.emptyState, nf.emptyState),
    },
  };
}

export type TodayCopy = ReturnType<typeof todayCopy>;

/** A tile's spoken name, by its state: for the week track and the board. */
export function tileLabelFor(copy: TodayCopy) {
  return (day: number, state: TileState) =>
    fill(
      state === "kept" || state === "just"
        ? copy.keptTileLabel
        : state === "today"
          ? copy.todayTileLabel
          : state === "next"
            ? copy.nextTileLabel
            : copy.tileLabel,
      { day },
    );
}

/** Zero-pads a day against the program's length, so the log's numbers line up. */
function padDay(day: number, total: number) {
  return String(day).padStart(String(Math.max(total, 1)).length, "0");
}

/** "Tue 18 Nov" in the device's locale. */
function shortDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

type TodayControllerOptions = {
  /** The stage's region. Today arrives, and re-checks the day, only on `today`. */
  region: RegionId;
  /** The stage, for the commit's dip, the camera in motion and the pan down
   *  to the board. Null off a stage. */
  stage?: StageController | null;
  /** A celebration (or the paywall after one) has the table. The home scene
   *  knows; the celebrations' host is built from this controller. */
  celebrating?: boolean;
  /** "Finish the quiz" (no program): back to the wizard's first question. */
  onFinishQuiz: () => void;
  /** "Choose your next program" (program complete): on to the next-program screen. */
  onChooseNext: () => void;
  /** The UI capture gallery only: open on a kept day, show a failed write, or
   *  play Mark as done against a fake write (`mark-done-commit`'s selector). */
  capture?: { keptDay?: number; writeFailed?: boolean; write?: CaptureWrite };
};

export type TodayController = {
  kind: TodayKind;
  /** The day on screen: the open day, or the one just kept. */
  day: number;
  totalDays: number;
  keptToday: boolean;
  /** Null when the completions could not be read: hidden, never shown as 0. */
  streak: number | null;
  program: { id: number; name: string; week: number; weekTheme: string } | null;
  action: Action | null;
  /**
   * The back's note when today's card was swapped for where the player lives
   * ("Picked for long distance. Day {n} was written for…"). Null when the day
   * is as authored, or until the profile read lands.
   */
  swapNote: string | null;
  /** Today's action's dimension: its id and its configured name ("" if none). */
  dimension: { id: string | null; name: string };
  /**
   * How Today arrives for this day-number (`useDayArrival`), with the first
   * run told apart: S2 never deals (the bridge dealt day 1), it rises. Every
   * form is a cut in this build; the motion pass plays it.
   */
  arrival: "deal" | "fade" | "first-run" | "none";
  /** The dealt card shows its reason. Back to the front when the day changes. */
  flipped: boolean;
  flip(): void;
  /** The day's write. */
  complete: CompleteDay;
  /** The commit (`mark-done-commit`): the card stamped, waiting, tossed. */
  stamp: Stamp;
  /** The kept row once its card has landed on today's tile: T0 of the celebration. */
  landed: CompletionRow | null;
  /** The kept days, most recent first: the diary on the board. `extra`: an
   *  extra was done that day (the diary's "+1 extra"). */
  history: (HistoryRow & { hasLine: boolean; extra: boolean })[];
  /**
   * Tomorrow's card, face down (spec §6.3): the done state only, and only when
   * tomorrow's action resolved. Null on the last day, for a missing action,
   * and in every other kind — so nothing of it outlives a rollover.
   */
  tomorrow: (TomorrowInfo & { action: Action }) | null;
  /**
   * The done state's arrival (spec §6.3). `cue` says whether its blocks wait
   * (laid out, unshown: a celebration has the table, or the camera is still
   * coming back), play from T0, or stand at rest; `at` is each block's start
   * from T0 (kept card 0, streak 200, then the blocks present from 600,
   * `stagger.base` apart). The check-in offer and the side deck add their
   * entries through `doneBlocks`.
   */
  doneArrival: {
    /** Each piece's cue: the kept card never waits (it is at rest while the
     *  camera drops away and back on a week's last day); a block not there at
     *  T0 is at rest. */
    cue(piece: DoneBlock | "kept"): DoneCue;
    at: DoneSchedule;
    /** A touch-down landed every beat: later mounts are at rest. */
    settle(): void;
  };
  /** The board region's content: each week's theme line, and what a week ahead
   *  holds. Empty without a program. */
  board: {
    weeks: BoardWeek[];
    /** By week (index 0 is week 1): the outcome and the five actions' ids. */
    plans: { outcome: string | null; actionIds: string[] }[];
    /** A dimension's configured name; "" for an unknown one. */
    dimensionName(id: string | null | undefined): string;
  };
  /**
   * The weekly check-in's offers (spec §6.7). None until the program's
   * check-ins have been read (a taken week never flashes), and none for a
   * dimension the quiz has no questions for. The weeks waiting on the board
   * are `board.weeks[].checkIn`.
   */
  checkIn: {
    /** Days 5, 10 and 15, kept: the done state's offer block. */
    today: CheckInOffer | null;
    /** The program complete, week 4 untaken: Today's S5 and Profile. */
    week4: CheckInOffer | null;
    /** A week waiting on the board, by its number; null if it isn't. */
    board(week: number): CheckInOffer | null;
  };
  /**
   * The side deck (spec §6.5): the done state's last block. Null — the block
   * is absent, never an error — outside the done state, until the library and
   * the profile have been read, for an empty pool, and until the action the
   * block shows has been read. A rollover leaves it behind with the kept group.
   */
  sideDeck: SideDeck | null;
  /** The extra's why, in a sheet: open from its title. Null when closed. */
  extraSheet: ExtraWhyProps | null;
  closeExtra(): void;
  /**
   * The open day's shuffle: today's card exchanged for a later day's in the
   * same week (that day takes today's). Null outside first-run and active, and
   * on a week's last day, when there is nothing left to pick.
   */
  shuffle: { label: string; disabled: boolean; open(): void } | null;
  /** The shuffle's picker, in a sheet. Null when closed. */
  shuffleSheet: ShuffleSheetProps | null;
  /** Nothing closes it while its write is in flight. */
  shuffleSaving: boolean;
  closeShuffle(): void;
  keptDay: number | null;
  /** The open kept-day sheet's content, from the cache. Null when closed. */
  keptSheet: KeptDaySheetProps | null;
  openKept(day: number): void;
  /**
   * "Add a line" / "Your line" (spec §6.4): opens the day's kept-day sheet in
   * edit mode, with the local draft in the field if one was left. Nothing
   * while busy, or while a sheet is already up.
   */
  openLine(day: number): void;
  /** Closes the sheet. Ignored while a line's save is in flight. */
  closeKept(): void;
  /** A line's save is in flight: the kept-day sheet holds until it lands. */
  lineSaving: boolean;
  /** The sheet is open to write: it holds a field, so it rides the keyboard. */
  lineEditing: boolean;
  /** The one button, or null (done, no action, loading). The day's write
   *  (first run, active) is drawn under the card; the rest by the HUD. */
  footer: StepHud["footer"];
  /** Mint for the day's write, lavender for the states' buttons. */
  footerIntent: "success" | "primary";
  /** `inline-notice` above the button: a failed write, or a retry that failed. */
  notice: string | null;
  retry(): void;
  /**
   * Today is busy (spec §6, "Inert while busy"): the stamp holds or its card
   * is returning, the write is pending, the day's card is being dealt, a
   * celebration is up, or the camera is moving. Every pressable added on top
   * of Today's own — the Board piece first — ignores presses while it is.
   */
  busy: boolean;
  /** The Board piece: the camera pans down to the board on `camera.tabPan`
   *  (never `drop`, the week's move). Nothing while busy. */
  openBoard(): void;
  /** Today's card reports its deal: in flight, then landed (or unmounted). */
  reportDeal(playing: boolean): void;
  copy: TodayCopy;
};

/** The side deck's day as Today draws it (spec §6.5). */
export type SideDeck = {
  /** The stack, the card in hand, or the deck spent for today. */
  view: "stack" | "card" | "empty";
  /** Cards left on the stack today. */
  remaining: number;
  /** The card in hand is the day's last: "Not today", not "Put it back". */
  last: boolean;
  /** The card in hand, read. */
  card: { id: string; action: Action; done: boolean } | null;
  /** "Did it" is out (`button-loading`; never optimistic). */
  saving: boolean;
  /** The last "Did it" failed: `inline-notice`, and the buttons stay. */
  failed: boolean;
  /** Today is busy for a reason of its own (the extra's write aside): every
   *  press here is ignored. */
  inert: boolean;
  /** Each is ignored (false) while busy or when it doesn't apply. */
  draw(): boolean;
  putBack(): boolean;
  notToday(): boolean;
  done(): void;
  openWhy(): void;
};

/**
 * Everything Today knows, in one place. Holds every hook Today uses — all of
 * them, before anything branches — and derives the screen's kind (the eight of
 * flows/today.md §2.1; S0 is the splash and S9 is the sheet over a kind).
 *
 * Lives in the home scene, not the region: the scene draws the footer from
 * `footer` and the kept-day sheet in the stage's overlay layer, and hands the
 * row a write returns to the celebrations. That puts it above the `<Stage>`,
 * so the stage's region comes in as `region` rather than from `useStage()`.
 */
export function useTodayController({
  region,
  stage = null,
  celebrating = false,
  onFinishQuiz,
  onChooseNext,
  capture,
}: TodayControllerOptions): TodayController {
  const page = useTodayPage();
  const config = useAppConfig();
  const copy = todayCopy(page.data ?? undefined);
  const splashGone = useSplashGone();
  const focused = region === "today";

  // Re-renders when the calendar day or "done today" changes (resume, focus).
  useDayKey(focused);
  const progressQ = useLatestProgram();
  const programsQ = usePrograms();
  const progress = progressQ.data ?? null;
  const derived = progress ? todayDay(progress) : null;
  const program = progress
    ? (programsQ.data?.find((p) => p.programId === progress.programId) ?? null)
    : null;
  const info = program && derived ? computeCurrentDayInfo(derived.day, program, progress?.swaps) : null;
  const actionQ = useAction(info?.actionId ?? undefined);
  // The profile row: a swapped day's note (spec §6.2) names the player's
  // situation, the side deck's pool fits it, and a check-in is scored with its
  // blind spot. Read on every load (the check-in's `useCheckIn` reads the same
  // key unconditionally), but Today never waits on it: the note, the deck and
  // the check-in offers are simply absent until it lands.
  // A swap made for where the player lives, not a shuffle: a shuffled day's
  // card is one its own week authors (or a living-situation sibling of one,
  // which carries that note with it).
  const swapped =
    !!info?.authoredActionId &&
    info.actionId !== info.authoredActionId &&
    !!program &&
    !!derived &&
    !weekAuthoredIds(derived.day, program).includes(info.actionId ?? "");
  const keptNow = !!derived?.keptToday && !derived.complete;
  const profileQ = useProfileRow();
  // Tomorrow's card: fetched as soon as the day is kept (the write's cache
  // patch, under the celebration), so it is usually in the cache by T0. It is
  // optional: it never holds Today, and a failing read gives up after one retry.
  const tomorrowPlan =
    program && derived && progress && keptNow
      ? tomorrowInfo(derived.day, progress.totalActions, program, progress.swaps)
      : null;
  const tomorrowQ = useAction(tomorrowPlan?.actionId ?? undefined, { retry: 1 });
  // The week's check-in (spec §6.7): the weeks taken, and the quiz its
  // questions come from (never the library). Neither holds Today.
  const checkInsQ = useCheckIns(progress?.programId);
  const flowQ = useOnboardingFlow();
  // Never offered before the profile row is read: the score needs its blind spot.
  const askable = (o: CheckInOffer | null | undefined) =>
    o &&
    checkInBlindspot(profileQ.data) !== undefined &&
    handQuestions(flowQ.data?.steps, o.dimension).length > 0
      ? o
      : null;
  const offersAt = (p: { day: number; keptToday: boolean; complete: boolean }) =>
    program && progress && !checkInsQ.isPending
      ? checkInOffers({
          ...p,
          totalDays: progress.totalActions,
          program,
          taken: checkInsQ.taken,
        })
      : null;
  const offerNow =
    keptNow && derived
      ? askable(
          offersAt({ day: derived.day, keptToday: derived.keptToday, complete: derived.complete })
            ?.today,
        )
      : null;
  // The side deck (spec §6.5). The library is read in the background once the
  // day is kept — never on Today's first load — and anything missing leaves
  // the block out. Its day is the done-today day (the 4-hour grace), its order
  // is the pool shuffled by the user and that day, and what has been drawn is
  // on the device (`extra:<userId>:<day>`); the server hears only "Did it".
  // Never in the capture gallery: its fixtures are not the user's days, and a
  // draw or a "Did it" there would write the real user's.
  const deckOn = keptNow && !capture;
  const userId = useAuth().session?.user?.id;
  const libraryQ = useLibrary({ enabled: deckOn });
  const extrasQ = useExtras();
  const insertExtra = useInsertExtra();
  const extraDay = extrasDay(new Date(), progress?.lastCompletedAt ?? null);
  const deckKey = userId && deckOn ? sideDeckKey(userId, extraDay) : null;
  const [deckLatch, setDeckLatch] = useState<{ key: string | null; state: SideDeckState }>(
    () => ({ key: null, state: EMPTY_SIDE_DECK }),
  );
  // Read once per day (render-phase, as `lastDealt` is), so a re-open draws the
  // same card at rest on its first frame.
  let deckStored = deckLatch.state;
  if (deckLatch.key !== deckKey) {
    deckStored = deckKey && userId ? readSideDeck(userId, extraDay) : EMPTY_SIDE_DECK;
    setDeckLatch({ key: deckKey, state: deckStored });
  }
  const profileRow = profileQ.data;
  const pool =
    deckOn && libraryQ.data && profileRow !== undefined
      ? sideDeckPool(
          libraryQ.data,
          {
            livingSituation: profileRow?.living_situation ?? null,
            relationshipState: profileRow?.relationship_state ?? null,
          },
          [
            ...(program?.weeks ?? []).flatMap((w) => w.actions ?? []),
            ...Object.values(progress?.swaps ?? {}),
          ],
        )
      : [];
  const deckOrder = seededOrder(pool, `${userId ?? ""}:${extraDay}`);
  // The day's extra on the server (another device, a reinstall) wins.
  const deck = withServerExtra(
    deckStored,
    extrasQ.data?.find((e) => e.day === extraDay)?.actionId ?? null,
  );
  const deckView = sideDeckView(deck, deckOrder);
  // The card in hand, and the next one on the stack: read ahead, so a draw has
  // its face the moment it leaves the stack.
  const extraQ = useAction(deck.current ?? undefined, { retry: 1 });
  const nextExtraQ = useAction(
    deckView.kind !== "empty" && !deckView.last && !deck.done
      ? deckOrder[deck.draws]
      : undefined,
    { retry: 1 },
  );
  const sideDeckNow = sideDeckShown({
    kept: deckOn && deckKey !== null,
    libraryLoaded: !!libraryQ.data && profileRow !== undefined,
    poolSize: deckOrder.length,
    view: deckView.kind,
    cardReady: deckView.kind === "card" ? !!extraQ.data : !!nextExtraQ.data,
  });
  // The extra whose why is open, by day and card: a new day never opens on it.
  const [extraWhy, setExtraWhy] = useState<string | null>(null);

  // The done blocks there now (the kind is not known yet: `keptNow` stands in).
  const presentBlocks = {
    offer: offerNow !== null,
    tomorrow: !!tomorrowPlan && !!tomorrowQ.data,
    sideDeck: sideDeckNow,
  };
  const blocksNow = keptNow ? doneBlocks("done", presentBlocks) : [];
  const completionsQ = useCompletedActions(progress?.programId);
  const realWrite = useCompleteDay();
  // The gallery's Write selector: a fake write on the day on screen.
  const fakeWrite = useCaptureWrite(
    capture?.write,
    progress && derived && info?.actionId
      ? { programId: progress.programId, dayNumber: derived.day, actionId: info.actionId }
      : null,
  );
  const complete = capture?.write ? fakeWrite : realWrite;
  const stamp = useStamp({ complete, stage });
  // T0 of the arrival is the later of the data and the splash (§3.1): the deal
  // is not consumed while the splash still covers Today.
  // Never in the capture gallery: its fixtures would overwrite the real
  // user's `lastDealtDay`.
  const rawArrival = useDayArrival(focused && splashGone && !capture);

  const completions = completionsQ.data ?? [];
  const log = [...completions].sort((a, b) => b.dayNumber - a.dayNumber);
  const summariesQ = useActionSummaries(log.map((row) => row.actionId));

  const day = derived?.day ?? 1;
  // The done state's arrival: T0 is Today visible and uncovered after a
  // celebration (Continue on an ordinary day, the pan back up landing on a
  // week's last day, the paywall dismissed when it follows).
  const doneTiming = { ...Motion.done, stagger: Motion.stagger.base };
  const done = useDoneArrival(
    {
      day,
      kept: keptNow,
      celebrating,
      focused,
      still: stage === null || stage.leaving === null,
      blocks: blocksNow,
    },
    doneSettleMs(doneSchedule(blocksNow, doneTiming), Motion.duration.base),
  );
  const [flip, setFlip] = useState<{ day: number; flipped: boolean }>({ day, flipped: false });
  const [keptDay, setKeptDay] = useState<number | null>(capture?.keptDay ?? null);
  // The kept-day sheet is open to write a line, with the field's first text.
  const [lineEdit, setLineEdit] = useState<{ day: number; initial: string } | null>(null);
  const saveNote = useSaveNote();
  const [retryState, setRetryState] = useState<"idle" | "pending" | "failed">("idle");
  // The day-number a failed write's notice belongs to (see below).
  const [failureDay, setFailureDay] = useState(day);

  // A failed write is said aloud and felt once, on the frame it fails (§4).
  const writeFailed = complete.state === "failed";
  const writeFailedNotice = copy.writeFailedNotice;
  useEffect(() => {
    if (!writeFailed) return;
    haptics.warn();
    AccessibilityInfo.announceForAccessibility(writeFailedNotice);
  }, [writeFailed, writeFailedNotice]);

  // The open day's kind and streak, held while a stamped card is on the
  // table (see `kind` and `streak` below).
  const [openKind, setOpenKind] = useState<TodayKind>("active");
  // Today has arrived once: from then on the kept-day titles are a refresh,
  // not a reason to go back to the skeleton (see `loading` below).
  const [arrived, setArrived] = useState(false);
  const [streakBefore, setStreakBefore] = useState<number | null>(null);
  // The day's card is in the air off the deck (`deal-in`), as its region says.
  const [dealing, setDealing] = useState(false);

  // The shuffle (open day only): the later days of the week, and their titles.
  const [shuffleOpen, setShuffleOpen] = useState<number | null>(null);
  const shuffleDay = useShuffleDay();
  const openDay = derived?.openDay ?? null;
  const choices =
    program && progress && openDay !== null
      ? shuffleChoices(openDay, progress.totalActions, program, progress.swaps)
      : [];
  const choicesQ = useActionSummaries(choices.map((c) => c.actionId));

  // ── Derivations; no hooks below this line. ──────────────────────────────

  const needsAction = !!derived && !derived.complete && !derived.keptToday;
  // A refetch that fails over data already shown keeps the data: only a load
  // with nothing to show is an error (§3.7, "a background refetch never…").
  const loadFailed = (q: { isError: boolean; data: unknown }) => q.isError && q.data === undefined;
  const errored =
    loadFailed(progressQ) || loadFailed(programsQ) || (needsAction && loadFailed(actionQ));
  // One skeleton, one arrival: the masthead waits for the streak and the
  // history, its titles and dimensions included, so the log never draws "Day 6"
  // first and the kept-day sheet never opens on a fallback (§3.5, §3.7).
  const loading = todayLoading({
    progress: progressQ.isLoading,
    programs: programsQ.isLoading,
    page: page.isLoading,
    action: actionQ.isLoading,
    needsAction,
    completions: completionsQ.isLoading,
    hasProgress: progress !== null,
    // Only the first arrival waits for the titles. A commit adds a row to the
    // log on the press; on day 1 that is the titles' first fetch, with nothing
    // to keep showing, and waiting for it swapped Today for the skeleton and
    // faded it back in under the stamp — the whole table blinked.
    summaries: summariesQ.isLoading && !arrived,
    keptDays: log.length,
  });
  if (!arrived && !loading) setArrived(true);

  const kindNow = todayKind({
    loading,
    errored,
    hasProgress: progress !== null,
    complete: derived?.complete ?? false,
    keptToday: derived?.keptToday ?? false,
    hasAction: !!info?.actionId && !!actionQ.data,
    completedActions: progress?.completedActions ?? 0,
  });

  // While the stamped card is on the table — waiting for its write, then
  // tossed onto today's tile — Today stays on the open day: the row's cache
  // patch would otherwise swap it for "done" (or, on the last day, "program
  // complete") under the card in flight. Released on the landing.
  if ((kindNow === "active" || kindNow === "first-run") && kindNow !== openKind) {
    setOpenKind(kindNow);
  }
  const kind: TodayKind =
    stamp.holding && (kindNow === "done" || kindNow === "program-complete") ? openKind : kindNow;
  const keptToday = kind === kindNow ? (derived?.keptToday ?? false) : false;

  // A retry that failed is over once Today has left the error state.
  if (kind !== "error" && retryState === "failed") setRetryState("idle");

  const action = actionQ.data ?? null;
  const dimensions = config.data?.dimensions ?? [];
  const dimensionName = (id: string | null | undefined) =>
    dimensions.find((d) => d.id === id)?.name ?? "";
  const dimensionId = action?.primaryDimensionTag ?? null;

  // A failed completions read hides the streak rather than claiming 0. Held
  // with the open day while the card is on the table: the cascade rolls it up.
  const streakNow = loadFailed(completionsQ)
    ? null
    : computeStreak(completions.map((c) => c.completedAt));
  if (!stamp.holding && streakBefore !== streakNow) setStreakBefore(streakNow);
  const streak = stamp.holding ? streakBefore : streakNow;

  const reflections = page.data?.reflectionOptions?.length
    ? page.data.reflectionOptions
    : Copy.celebration.reflectionOptions;
  const feelOf = (value: string | null) =>
    value ? (reflections.find((o) => o.value === value)?.label ?? null) : null;
  const titleOf = (actionId: string, dayNumber: number) =>
    summariesQ.data?.[actionId]?.title ?? fill(copy.historyRowLabel, { day: dayNumber });
  const totalDays = progress?.totalActions ?? 0;

  // The check-in's offers against the day on screen (the open day while the
  // stamp holds, so nothing is offered under the card in flight).
  const offers = offersAt({ day, keptToday, complete: kind === "program-complete" });
  const boardOffers = (offers?.board ?? []).flatMap((week) => {
    const o = program ? askable(weekCheckIn(program, week)) : null;
    return o ? [o] : [];
  });
  const checkIn: TodayController["checkIn"] = {
    today: kind === "done" ? askable(offers?.today) : null,
    week4: kind === "program-complete" ? askable(offers?.profileWeek4) : null,
    board: (week) => boardOffers.find((o) => o.week === week) ?? null,
  };

  // The board's theme lines: the program's weeks against the day on screen,
  // one past the end once every day is kept, with the weeks whose check-in waits.
  const boardDay = kind === "program-complete" ? totalDays + 1 : day;
  const board: TodayController["board"] = {
    weeks:
      program && totalDays > 0
        ? boardWeeks(program, boardDay, keptToday, boardOffers.map((o) => o.week))
        : [],
    plans: (program?.weeks ?? []).map((w, wi) => ({
      outcome: w.outcome ?? null,
      // The swapped sibling, where the enrolment holds one for that day.
      actionIds: (w.actions ?? []).map(
        (id, i) =>
          progress?.swaps?.[String(wi * DAYS_PER_WEEK + i + 1)] ?? id.replace(/^action-/, ""),
      ),
    })),
    dimensionName,
  };

  // Tomorrow's card, in the done state alone: a rollover (a new day-number,
  // open) leaves it behind with the kept group.
  const tomorrowAction = tomorrowQ.data ?? null;
  const tomorrow =
    kind === "done" && tomorrowPlan && tomorrowAction
      ? { ...tomorrowPlan, action: tomorrowAction }
      : null;
  // The side deck, in the done state alone: a rollover leaves it behind.
  const sideDeckOn = kind === "done" && sideDeckNow;
  const doneArrival: TodayController["doneArrival"] = {
    cue: (piece) => doneCueFor(done.state, piece),
    at: doneSchedule(
      doneBlocks(kind, {
        offer: checkIn.today !== null,
        tomorrow: tomorrow !== null,
        sideDeck: sideDeckOn,
      }),
      doneTiming,
    ),
    settle: done.settle,
  };

  // Busy for a reason of Today's own; an extra's write in flight is the rest.
  const busyOwn =
    stamp.phase !== "idle" ||
    complete.state === "pending" ||
    dealing ||
    celebrating ||
    (stage !== null && stage.leaving !== null);
  const busy = busyOwn || insertExtra.isPending;

  // One step of the day's side deck, kept on the device. False when it doesn't
  // apply (a second press, the day gone).
  const stepDeck = (event: SideDeckEvent) => {
    if (!userId || deckKey === null) return false;
    const next = sideDeckStep(deck, event, deckOrder);
    if (next === deck) return false;
    writeSideDeck(userId, extraDay, next);
    setDeckLatch({ key: deckKey, state: next });
    return true;
  };
  const extraAction = extraQ.data ?? null;
  const sideDeck: SideDeck | null = sideDeckOn
    ? {
        view: deckView.kind,
        remaining: deckView.remaining,
        last: deckView.last,
        card:
          deck.current !== null && extraAction
            ? { id: deck.current, action: extraAction, done: deck.done }
            : null,
        saving: insertExtra.isPending,
        failed: insertExtra.isError,
        inert: busyOwn,
        draw: () => {
          if (busy) return false;
          insertExtra.reset();
          return stepDeck("draw");
        },
        putBack: () => {
          if (busy) return false;
          insertExtra.reset();
          return stepDeck("putBack");
        },
        notToday: () => {
          if (busy) return false;
          insertExtra.reset();
          const left = stepDeck("notToday");
          // Said once, as the card goes (spec §8).
          if (left) AccessibilityInfo.announceForAccessibility(copy.extraEmpty);
          return left;
        },
        // Never optimistic: the card turns done when the server has kept it.
        done: () => {
          const id = deck.current;
          if (busy || id === null || deck.done || !userId || deckKey === null) return;
          const from = deck;
          const order = deckOrder;
          const key = deckKey;
          const day = extraDay;
          insertExtra.mutate(
            { actionId: id, day },
            {
              onSuccess: () => {
                const next = sideDeckStep(from, "done", order);
                writeSideDeck(userId, day, next);
                setDeckLatch((l) => (l.key === key ? { key, state: next } : l));
              },
              // The buttons stay; the notice says it in place.
              onError: () => {
                haptics.warn();
                AccessibilityInfo.announceForAccessibility(copy.extraFailed);
              },
            },
          );
        },
        openWhy: () => {
          if (busy || keptDay !== null || deck.current === null) return;
          setExtraWhy(`${extraDay}:${deck.current}`);
        },
      }
    : null;
  const whyCard = sideDeck?.card ?? null;
  const extraSheet: ExtraWhyProps | null =
    whyCard && extraWhy === `${extraDay}:${whyCard.id}`
      ? {
          title: whyCard.action.title,
          dimensionId: whyCard.action.primaryDimensionTag ?? null,
          dimensionName: dimensionName(whyCard.action.primaryDimensionTag),
          whyLabel: copy.keptSheetWhyLabel,
          why: whyCard.action.rationale || undefined,
          sources: sourceCitations(whyCard.action.sources),
        }
      : null;
  // The diary's "+1 extra": an extra's day is its kept day's local date.
  const extraDays = new Set((extrasQ.data ?? []).map((e) => e.day));

  const history: TodayController["history"] = log.map((row) => ({
    key: row.id,
    day: row.dayNumber,
    number: padDay(row.dayNumber, totalDays),
    title: titleOf(row.actionId, row.dayNumber),
    feel: feelOf(row.reflection) ?? "",
    // That a line exists, never its text.
    hasLine: row.note !== null,
    extra: extraDays.has(localDay(new Date(row.completedAt))),
  }));

  const keptRow = keptDay === null ? null : completions.find((c) => c.dayNumber === keptDay);
  const programId = progress?.programId;
  // The text to open the field with: the draft left behind, unless it is stale
  // (it saves to the line already there), in which case the line wins and the
  // draft goes. Read at the press, never in a render.
  const lineStart = (row: { dayNumber: number; note: string | null }) => {
    if (!userId || programId === undefined) return row.note ?? "";
    const start = lineStartText(readLineDraft(userId, programId, row.dayNumber), row.note);
    if (start.clearDraft) clearLineDraft(userId, programId, row.dayNumber);
    return start.text;
  };
  const dismissKept = () => {
    setKeptDay(null);
    setLineEdit(null);
    saveNote.reset();
  };
  // A save in flight holds the sheet (the scrim, the close button, a drag and
  // Android's back all ignore it, see `Sheet`'s `locked`): its outcome is
  // always seen, and the notice and the warn always have a sheet to land in.
  const closeKept = () => {
    if (saveNote.isPending) return;
    dismissKept();
  };
  const saveLine = (text: string) => {
    if (!keptRow || programId === undefined || saveNote.isPending) return;
    const note = lineToSave(text);
    const dayNumber = keptRow.dayNumber;
    // Nothing changed: no write, just done.
    if (note === keptRow.note) {
      if (userId) clearLineDraft(userId, programId, dayNumber);
      dismissKept();
      return;
    }
    // The draft is cleared where the write lands (`useSaveNote`), not here.
    saveNote.mutate(
      { programId, dayNumber, note, draftUserId: userId },
      {
        onSuccess: dismissKept,
        // The text stays in the field and in the draft: nothing is lost. The
        // line itself is never read out or logged.
        onError: () => {
          haptics.warn();
          AccessibilityInfo.announceForAccessibility(copy.lineSaveFailed);
        },
      },
    );
  };
  const keptSummary = keptRow ? summariesQ.data?.[keptRow.actionId] : undefined;
  const keptSheet: KeptDaySheetProps | null = keptRow
    ? {
        title: fill(copy.keptSheetTitle, {
          day: keptRow.dayNumber,
          date: shortDate(keptRow.completedAt),
        }),
        actionTitle: titleOf(keptRow.actionId, keptRow.dayNumber),
        dimensionId: keptSummary?.dimension ?? null,
        dimensionName: dimensionName(keptSummary?.dimension),
        feelLabel: copy.keptSheetFeelLabel,
        feel: feelOf(keptRow.reflection),
        keptLabel: copy.keptSheetKeptLabel,
        whyLabel: copy.keptSheetWhyLabel,
        why: keptSummary?.rationale || undefined,
        sources: sourceCitations(keptSummary?.sources),
        line: {
          saved: keptRow.note,
          edit: lineEdit?.day === keptRow.dayNumber ? { initial: lineEdit.initial } : null,
          inert: busy,
          saving: saveNote.isPending,
          failed: saveNote.isError,
          onEdit: () => {
            if (busy) return;
            saveNote.reset();
            setLineEdit({ day: keptRow.dayNumber, initial: lineStart(keptRow) });
          },
          onChange: (text) => {
            if (userId && programId !== undefined) {
              writeLineDraft(userId, programId, keptRow.dayNumber, text);
            }
          },
          onSave: saveLine,
          onDelete: () => saveLine(""),
          copy: {
            add: copy.addLine,
            your: copy.yourLine,
            edit: copy.lineEdit,
            field: copy.lineField,
            save: copy.lineSave,
            delete: copy.lineDelete,
            counter: copy.lineCounter,
            failed: copy.lineSaveFailed,
          },
        },
      }
    : null;

  const retry = () => {
    if (retryState === "pending") return;
    setRetryState("pending");
    const fetches: Promise<{ isError: boolean }>[] = [
      progressQ.refetch(),
      programsQ.refetch(),
    ];
    if (needsAction && info?.actionId && actionQ.isError) fetches.push(actionQ.refetch());
    void Promise.all(fetches).then((results) => {
      if (results.some((r) => r.isError)) {
        setRetryState("failed");
        haptics.warn();
        AccessibilityInfo.announceForAccessibility(copy.loadFailedNotice);
      } else {
        setRetryState("idle");
      }
    });
  };

  const writing = kind === "first-run" || kind === "active";

  // A failed write belongs to the day it was tried on. Cleared when the
  // day-number changes, or when Today leaves the open day (the write landed
  // after all and a refetch found it kept), so a later day never opens on a
  // notice for a write nobody tried that day. Render-phase, like the flip.
  if (failureDay !== day) {
    setFailureDay(day);
    if (writeFailed) complete.clearFailure();
  } else if (writeFailed && !writing && kind !== "loading") {
    complete.clearFailure();
  }
  const footer: StepHud["footer"] = writing
    ? {
        label: kind === "first-run" ? copy.firstRunCta : copy.completeCta,
        // Loading from the press to the landing: the card is on the table.
        state: complete.state === "pending" || stamp.holding ? "loading" : "ready",
        haptic: "press",
        // The press is taken on its frame; after a failure it retries, and the
        // notice goes with the press (the state leaves `failed`). The card is
        // stamped only for a write that started.
        // The capture gallery's fixtures are not the user's days: never write
        // them (its Write selector writes nothing).
        onPress: () => {
          if (capture && !capture.write) return;
          if (complete.commit()) stamp.begin();
        },
      }
    : kind === "error"
      ? {
          label: copy.errorState.cta,
          state: retryState === "pending" ? "loading" : "ready",
          haptic: "tap",
          onPress: retry,
        }
      : kind === "no-program"
        ? { label: copy.noProgramState.cta, state: "ready", haptic: "tap", onPress: onFinishQuiz }
        : kind === "program-complete"
          ? { label: copy.programCompleteState.cta, state: "ready", haptic: "tap", onPress: onChooseNext }
          : null;

  // The shuffle: only on the open day's card, and only with a day left to pick.
  const sheetUp = keptDay !== null || extraSheet !== null;
  const shuffle: TodayController["shuffle"] =
    writing && openDay !== null && choices.length > 0
      ? {
          label: copy.shuffleCta,
          disabled: busy,
          open: () => {
            if (busy || sheetUp) return;
            shuffleDay.reset();
            setShuffleOpen(openDay);
          },
        }
      : null;
  const pickShuffle = (pickDay: number) => {
    const choice = choices.find((c) => c.day === pickDay);
    if (!choice || !program || !progress || openDay === null || shuffleDay.isPending) return;
    // The gallery's fixtures are not the user's days: never write them.
    if (capture) return;
    shuffleDay.mutate(
      {
        programId: progress.programId,
        swaps: exchangeDays(openDay, choice, program, progress.swaps),
        actionId: choice.actionId,
      },
      {
        onSuccess: () => {
          setShuffleOpen(null);
          setFlip({ day: openDay, flipped: false });
        },
        onError: () => {
          haptics.warn();
          AccessibilityInfo.announceForAccessibility(copy.shuffleFailed);
        },
      },
    );
  };
  const summaries = choicesQ.data ?? {};
  const shuffleSheet: ShuffleSheetProps | null =
    shuffle && shuffleOpen === openDay
      ? {
          title: fill(copy.shuffleTitle, { week: info?.weekNumber ?? 1 }),
          loading: choicesQ.isLoading,
          options: choices.flatMap((c) => {
            const summary = summaries[c.actionId];
            if (!summary) return [];
            return [
              {
                day: c.day,
                title: summary.title,
                dimensionId: summary.dimension,
                dimensionName: dimensionName(summary.dimension),
                meta: [
                  fill(copy.shuffleDayLabel, { day: c.day }),
                  summary.minutes ? `${summary.minutes} ${copy.minutesUnit}` : null,
                ]
                  .filter(Boolean)
                  .join(" · "),
              },
            ];
          }),
          savingDay: shuffleDay.isPending
            ? (choices.find((c) => c.actionId === shuffleDay.variables?.actionId)?.day ?? null)
            : null,
          notice: shuffleDay.isError ? copy.shuffleFailed : null,
          onPick: pickShuffle,
        }
      : null;

  const notice =
    writing && (writeFailed || capture?.writeFailed)
      ? copy.writeFailedNotice
      : kind === "error" && retryState === "failed"
        ? copy.loadFailedNotice
        : null;

  return {
    kind,
    day,
    totalDays,
    keptToday,
    streak,
    program: progress
      ? {
          id: progress.programId,
          name: program?.name ?? progress.programName,
          week: info?.weekNumber ?? 1,
          weekTheme: info?.weekTheme ?? "",
        }
      : null,
    action,
    swapNote:
      swapped && profileQ.data?.living_situation
        ? fill(copy.swapNote[profileQ.data.living_situation], { n: day }) || null
        : null,
    dimension: { id: dimensionId, name: dimensionName(dimensionId) },
    arrival: kind === "first-run" && rawArrival !== "none" ? "first-run" : rawArrival,
    flipped: flip.day === day && flip.flipped,
    flip: () =>
      setFlip((f) => ({ day, flipped: f.day === day ? !f.flipped : true })),
    complete,
    stamp,
    landed: stamp.landed,
    history,
    tomorrow,
    doneArrival,
    board,
    checkIn,
    sideDeck,
    extraSheet,
    closeExtra: () => setExtraWhy(null),
    shuffle,
    shuffleSheet,
    shuffleSaving: shuffleDay.isPending,
    closeShuffle: () => setShuffleOpen(null),
    keptDay: keptSheet ? keptDay : null,
    keptSheet,
    // Only a day that has a completion row opens; a second tap while open is
    // ignored (§5).
    openKept: (n) => {
      if (keptDay !== null || extraSheet !== null) return;
      if (!completions.some((c) => c.dayNumber === n)) return;
      setKeptDay(n);
    },
    openLine: (n) => {
      if (busy || keptDay !== null || extraSheet !== null) return;
      const row = completions.find((c) => c.dayNumber === n);
      if (!row) return;
      saveNote.reset();
      setKeptDay(n);
      setLineEdit({ day: n, initial: lineStart(row) });
    },
    closeKept,
    lineSaving: saveNote.isPending,
    lineEditing: keptSheet?.line?.edit != null,
    footer,
    footerIntent: writing ? "success" : "primary",
    notice,
    retry,
    busy,
    openBoard: () => {
      if (busy || stage === null) return;
      stage.go("board", { kind: "pan", ...Motion.camera.tabPan });
    },
    reportDeal: (playing) => setDealing(playing),
    copy,
  };
}
