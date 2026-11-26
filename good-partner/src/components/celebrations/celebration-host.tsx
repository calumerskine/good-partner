import { useQueryClient } from "@tanstack/react-query";
import { Component, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { ActionEnd } from "@/components/celebrations/action-end";
import { CelebrationError } from "@/components/celebrations/celebration-error";
import {
  IDLE,
  currentTier,
  direct,
  isLast,
  recoveredDay,
  type DirectorEvent,
  type DirectorState,
  type Tier,
} from "@/components/celebrations/director";
import { ProgramEnd } from "@/components/celebrations/program-end";
import { WeekEnd } from "@/components/celebrations/week-end";
import { acceptsPress } from "@/components/onboarding/hud-guard";
import { PaywallScreen } from "@/components/paywall/paywall-screen";
import { tileLabelFor, type TodayController } from "@/components/scenes/home/today-controller";
import { useModalOverlay, type StageController, type StageHud } from "@/components/stage/stage";
import { Button } from "@/components/ui/button";
import { OnNavyProvider } from "@/components/ui/navy";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import { useAccess } from "@/hooks/use-access";
import { useAppConfig } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useAcknowledgeEvents, useEventQueue } from "@/hooks/use-event-queue";
import { useOnboardingNote } from "@/hooks/use-onboarding-note";
import { useTodayPage } from "@/hooks/use-pages";
import { usePrograms } from "@/hooks/use-programs";
import { track } from "@/utils/analytics";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { noteForFinale, type OnboardingNote } from "@/utils/onboarding/note";
import { eventsForCompletion, planFromQueue, type QueueRow } from "@/utils/program/celebration-plan";
import { DAYS_PER_WEEK } from "@/utils/program/compute-day";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import type { TodayPage } from "@/utils/sanity/types/pages";
import { markNoteOpened, onboardingNoteQueryKey } from "@/utils/supabase/api/onboarding-note";

/** The UI capture gallery only: a celebration already on the table, or the launch recovery run against a seeded queue. */
export type CelebrationCapture = {
  /** Played in order from idle: `completed`, then any `continue`s. */
  events?: DirectorEvent[];
  /** The day the completion kept. */
  day?: number;
  /** Let the launch recovery read the (seeded) queue. */
  recover?: boolean;
  /** Play the moments as the app does (the week's drop and pop-up); otherwise each tier is drawn at rest. */
  live?: boolean;
  /**
   * A sealed note for the finale. The gallery seeds it into the sandbox's
   * cache under `onboardingNoteQueryKey`, so the host reads it through
   * `useOnboardingNote` as the app does (never fetched here, never written:
   * opening it in the gallery stamps nothing). `delayMs`: it resolves that
   * long after the scenario starts, to show a late note is ignored (Decision 6).
   */
  note?: { note: OnboardingNote; delayMs?: number };
};

/** What the celebration was built from at T0 (flows/celebrations-profile.md §2.4). */
type Snapshot = { day: number; week: number };

type Show = {
  director: DirectorState;
  snapshot: Snapshot;
  /** What to acknowledge when the last tier is left: a recovery's ids, or every
   *  unprocessed row for a live completion (its rows are written by a trigger
   *  and never read before the end). Null: nothing (the error state). */
  ack: string[] | "all" | null;
  /** Bumps for every celebration started, so its tiers' effects key apart. */
  seq: number;
  /**
   * The week or the program just left by Continue, still drawn on the board
   * while the camera moves away from it (up to Today, or across to Profile);
   * cleared once the camera has left the board.
   */
  parting: { seq: number; tier: "week" | "program" } | null;
  /** Bumps each time the finale hands over to Profile, so the spider draws again. */
  finale: number;
};

const EMPTY: Show = {
  director: IDLE,
  snapshot: { day: 1, week: 1 },
  ack: null,
  seq: 0,
  parting: null,
  finale: 0,
};

const KNOWN: ReadonlySet<Tier> = new Set<Tier>(["action", "week", "program"]);
/** A queue row of a type this build does not know draws the error state. */
const known = (t: Tier | undefined): Tier => (t && KNOWN.has(t) ? t : "error");

function start(s: Show, event: DirectorEvent, snapshot: Snapshot, ack: Show["ack"]): Show {
  const director = direct(s.director, event);
  if (director === s.director) return s;
  return { director, snapshot, ack, seq: s.seq + 1, parting: null, finale: s.finale };
}

/** Every string the celebrations draw: the CMS field, else the local fallback. */
function celebrationCopy(c: TodayPage | undefined) {
  const f = Copy.celebration;
  const state = (
    s: { heading?: string; body?: string; cta?: string } | undefined,
    d: { heading: string; body: string; cta?: string },
  ) => ({ heading: s?.heading || d.heading, body: s?.body || d.body, cta: s?.cta || d.cta || "" });
  return {
    continueCta: c?.celebrationContinueCta || f.continueCta,
    finalCta: c?.celebrationFinalCta || f.finalCta,
    reflectionPrompt: c?.reflectionPrompt || f.reflectionPrompt,
    reflectionOptions: c?.reflectionOptions?.length ? c.reflectionOptions : f.reflectionOptions,
    action: state(c?.actionCompleteState, f.actionComplete),
    week: state(c?.weekCompleteState, f.weekComplete),
    program: state(c?.programCompleteEventState, f.programComplete),
    error: state(c?.celebrationErrorState, f.errorState),
    plaqueKeptLabel: c?.plaqueKeptLabel || f.plaqueKeptLabel,
    plaqueWeekLabel: c?.plaqueWeekLabel || f.plaqueWeekLabel,
    plaqueOfLabel: c?.plaqueOfLabel || f.plaqueOfLabel,
    weekBoardOverline: c?.weekBoardOverline || f.weekBoardOverline,
    finaleBoardLabel: c?.finaleBoardLabel || f.finaleBoardLabel,
    finaleBookCaption: c?.finaleBookCaption || f.finaleBookCaption,
    finaleNoteOpen: c?.finaleNoteOpen || f.finaleNoteOpen,
    finaleNoteOverline: c?.finaleNoteOverline || f.finaleNoteOverline,
  };
}

/**
 * A render error inside an end state is the error state, not a crash
 * (§5.2): it reports once and draws nothing; the host swaps in the error tier.
 */
class CelebrationBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The week-one paywall, over the table and modal to the screen reader. */
function PaywallLayer({ onDismiss }: { onDismiss: () => void }) {
  useModalOverlay(true);
  return (
    <View accessibilityViewIsModal className="absolute inset-0 bg-canvas dark:bg-canvas-dark">
      <PaywallScreen dismissible source="week_one" onDismiss={onDismiss} />
    </View>
  );
}

type HostOptions = {
  controller: StageController;
  today: TodayController;
  /** The paywall gate is up: nothing celebrates under it, and recovery waits. */
  locked: boolean;
  capture?: CelebrationCapture;
};

export type CelebrationHost = {
  /** The home HUD while a celebration plays or the week-one paywall is up; null otherwise. */
  hud: StageHud | null;
  /**
   * The action's end state, for the slot the dealt card left on Today, with
   * the day its track shows. `cascade`: a live completion, so Today plays
   * `celebrate-action` into it from T0; a recovery shows it at rest.
   */
  today: { day: number; slot: ReactNode; cascade: boolean } | null;
  /** The week's or the program's end state, drawn on the board. */
  board: ReactNode | null;
  /**
   * Counts the finale's hand-overs to Profile ("See how you've changed"):
   * Profile draws its spider again on each, `Motion.program.day.spiderAt`
   * after the ground starts to clear.
   */
  finale: number;
};

/**
 * The director's host (spec §9; flows/celebrations-profile.md §2). Lives in
 * the home scene and starts a celebration from one of two things:
 *
 * - **completed**: the row the day's write returned (`today.complete.row`), at
 *   the moment it arrives. Never from the event queue.
 * - **recovered**: at launch only, an unacknowledged queue (the app was killed
 *   before Continue). Read once per signed-in user, the first time their
 *   queue (never an anonymous read: see `useEventQueue`) and Today have both
 *   settled; never again, so a live completion's own rows — the queue is
 *   re-read after every write — never play a second time.
 *
 * Each tier is an end state on the table, not a route: the action on Today,
 * the week on the board (`go("board")`), the program on the board at night
 * (`setNight(true)`). Leaving the last tier cuts back to Today, or to Profile
 * from the program's "See how you've changed", and acknowledges the queue in
 * one call, not awaited. The week drops to the board and plays its own clip
 * (its `success` on the lead tile's pop), and its Continue pans back up with the
 * week still drawn until the camera has left. The program pulls the camera
 * right out and pushes in on the board, its clip bringing the night down and
 * firing the emblem's two heavies; its "See how you've changed" brings the
 * daylight back and pans to Profile, the night board drawn until the camera
 * has left. Every other tier's peak haptic fires once, as Reduce Motion's
 * 100 ms fade would land.
 */
export function useCelebrationHost({ controller, today, locked, capture }: HostOptions): CelebrationHost {
  const page = useTodayPage();
  const config = useAppConfig();
  const programsQ = usePrograms();
  const access = useAccess();
  const userId = useAuth().session?.user?.id ?? null;
  // The signed-in user's queue only: not fetched without a session, keyed by
  // the user, so an anonymous empty read can never count as "nothing to recover".
  const queue = useEventQueue();
  const acknowledge = useAcknowledgeEvents();
  const queryClient = useQueryClient();

  const [show, setShow] = useState<Show>(() =>
    capture?.events
      ? capture.events.reduce<Show>(
          (s, e) =>
            s.director.phase === "idle"
              ? start(s, e, { day: capture.day ?? 1, week: Math.ceil((capture.day ?? 1) / DAYS_PER_WEEK) }, null)
              : { ...s, director: direct(s.director, e) },
          EMPTY,
        )
      : EMPTY,
  );
  // T0 is the stamped card landing on today's tile, not the write's answer.
  const [seenRow, setSeenRow] = useState(today.landed);
  // The user whose launch queue has been read: once per user, never per fetch.
  const [recoveryCheckedFor, setRecoveryCheckedFor] = useState<string | null>(null);
  const [paywall, setPaywall] = useState(false);
  // The finale whose CTA has gone live (its clip's `cta` cue).
  const [ctaFor, setCtaFor] = useState<number | null>(null);
  // A touch on the CTA's place before it is live: the finale's skip.
  const [skipAsk, setSkipAsk] = useState(0);

  // The gallery draws each tier at rest unless a scenario asks for the moment.
  const live = !capture || capture.live === true;

  const copy = celebrationCopy(page.data ?? undefined);
  const { director, snapshot } = show;
  const tier = currentTier(director);

  // The sealed note (§6.7), fetched from the moment a plan holds the finale
  // (a completion's tiers, or a launch queue holding `program_complete`), so
  // it has usually resolved long before the finale mounts. Never on the
  // finale's critical path: unresolved or failed, the finale plays without it.
  // The gallery never fetches it; it reads what the scenario seeded.
  const finaleAhead =
    director.tiers.includes("program") ||
    (queue.data ?? []).some((r) => r.event_type === "program_complete");
  const noteQ = useOnboardingNote(finaleAhead && !capture);
  const playing = director.phase === "playing" && tier !== null;
  const entryKey = playing ? `${show.seq}:${director.index}` : null;

  // ── Starting. Render-phase, keyed on what starts it, so each plays once. ──

  // T0 of a completion: the write resolved with its row and its card landed.
  const row = today.landed;
  if (row !== seenRow) {
    setSeenRow(row);
    if (row && today.totalDays > 0) {
      const tiers = eventsForCompletion(row, today.totalDays);
      const day = row.day_number;
      setShow((s) =>
        start(s, { type: "completed", tiers }, { day, week: Math.ceil(day / DAYS_PER_WEEK) }, "all"),
      );
      today.closeKept();
    }
  }

  // At launch: an unacknowledged queue. Waits for Today (the end states draw
  // from it) and for the gate; never in the gallery unless a scenario asks.
  const queueSettled = queue.isSuccess || queue.isError;
  const mayRecover =
    !locked && controller.region !== "wizard" && (capture ? capture.recover === true : true);
  if (
    userId !== null &&
    recoveryCheckedFor !== userId &&
    mayRecover &&
    queueSettled &&
    today.kind !== "loading"
  ) {
    setRecoveryCheckedFor(userId);
    const rows = queue.data ?? [];
    const untouched =
      director.phase === "idle" && today.complete.row === null && today.complete.state === "idle";
    if (untouched && rows.length > 0) {
      const plan = planFromQueue(rows as unknown as QueueRow[]);
      const recovered = recoveredDay(rows, today.totalDays);
      // No program to draw it on: a shell that cannot be built is the error
      // state, and the rows stay for a later launch (§5.2).
      const event: DirectorEvent =
        today.program && today.totalDays > 0
          ? { type: "recovered", tiers: plan.tiers.map(known) }
          : { type: "failed" };
      setShow((s) => start(s, event, recovered, event.type === "failed" ? null : plan.ackIds));
    }
  }

  // ── Arriving at a tier: the camera, then the peak, the heading, the count. ──

  const applied = useRef<string | null>(null);
  const armedAt = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (entryKey === null || applied.current === entryKey) return;
    applied.current = entryKey;
    armedAt.current = Date.now();
    if (tier === "action") {
      controller.setNight(false);
      controller.go("today");
    } else if (tier === "week") {
      controller.setNight(false);
      // `celebrate-week`: the camera drops down the table to the board, pulling
      // out 8% on the way (a cut under Reduce Motion, and at rest in the gallery).
      controller.go("board", live ? { kind: "drop" } : { kind: "cut" });
    } else if (tier === "program") {
      if (live) {
        // `celebrate-program`: the camera pulls right out over Today and the
        // board and pushes in on the board; the finale's own clip brings the
        // night down on its cue (a cut and a snap under Reduce Motion).
        controller.go("board", { kind: "pull-out", via: "today" });
      } else {
        controller.setNight(true);
        controller.go("board");
      }
    }
    // The error state is an overlay: the camera stays where it is.
  }, [entryKey, tier, controller, live]);

  // What is on the table: a known tier with a program to draw it on, else the
  // error state.
  const drawn: Tier = tier !== null && KNOWN.has(tier) && today.program ? tier : "error";

  const program = today.program
    ? (programsQ.data?.find((p) => p.programId === today.program?.id) ?? null)
    : null;
  const weekTheme = program?.weeks.find((w) => w.weekNumber === snapshot.week)?.theme ?? "";
  const vars = {
    day: snapshot.day,
    week: snapshot.week,
    days: DAYS_PER_WEEK,
    total: today.totalDays,
    program: today.program?.name ?? "",
    theme: weekTheme,
  };
  const heading =
    drawn === "action"
      ? fill(copy.action.heading, vars)
      : drawn === "week"
        ? fill(copy.week.heading, vars)
        : drawn === "program"
          ? fill(copy.program.heading, vars)
          : copy.error.heading;

  // The heading is spoken as the tier arrives; read through a ref so a CMS
  // refetch mid-celebration does not re-fire the haptic with it.
  const spoken = useRef(heading);
  useLayoutEffect(() => {
    spoken.current = heading;
  });
  const source = director.source;
  useEffect(() => {
    if (entryKey === null) return;
    let cancelSecond: (() => void) | undefined;
    // Reduce Motion's form of every tier: the end state after a 100 ms fade,
    // and the peak once, as it lands. The error state celebrates nothing.
    const timer = setTimeout(() => {
      AccessibilityInfo.announceForAccessibility(spoken.current);
      if (drawn === "error") return;
      track("celebration_shown", { tier: drawn, source });
      // A played finale's heavies are its own clip's, on the emblem.
      if (drawn === "program") {
        if (!live) cancelSecond = haptics.triumph();
      }
      // A live day's `success` is the cascade's own, on its T0 (the landing);
      // a played week's is its own clip's, on the lead tile's pop.
      else if (!(drawn === "action" && source === "completion") && !(drawn === "week" && live))
        haptics.success();
    }, Motion.reduce.fade);
    return () => {
      clearTimeout(timer);
      cancelSecond?.();
    };
  }, [entryKey, drawn, source, live]);

  // ── Leaving. ──

  // The first week's actions are done — the free week has made its case, so
  // this is where the real paywall is asked for, once the celebrations are
  // out of the way. Read when the last tier is left, on the day just kept.
  const paywallFollows =
    isRevenueCatConfigured &&
    access.state === "trial" &&
    today.keptToday &&
    today.day === DAYS_PER_WEEK;

  const leave = (to: "today" | "profile") => {
    // From a played week, Continue pans back up the table (460 ms, 4% pull-out:
    // `camera.tabPan`); the week stays on the board until the camera has left.
    const panUp = drawn === "week" && live && to === "today";
    // From a played finale, "See how you've changed": daylight comes back over
    // 400 ms and the camera pans across to Profile, the night board drawn
    // until it has left.
    const toProfile = drawn === "program" && live && to === "profile";
    controller.setNight(false, toProfile ? Motion.program.day.ms : 0);
    controller.go(
      to,
      panUp
        ? { kind: "pan", ...Motion.camera.tabPan }
        : toProfile
          ? { kind: "pan", ...Motion.camera.pan }
          : { kind: "cut" },
    );
    // Not awaited: Today is live at once. A failure leaves the rows for the
    // next launch's recovery, and so does the error state. The gallery's
    // sandbox never writes.
    if (show.ack && drawn !== "error" && !capture) acknowledge.mutate(show.ack);
    if (drawn !== "error" && paywallFollows) setPaywall(true);
    setShow((s) => ({
      ...s,
      director: direct(direct(s.director, { type: "continue" }), { type: "left" }),
      parting: panUp ? { seq: s.seq, tier: "week" } : toProfile ? { seq: s.seq, tier: "program" } : null,
      finale: drawn === "program" && to === "profile" ? s.finale + 1 : s.finale,
    }));
  };

  const onContinue = (to: "today" | "profile") => {
    // Catalogue rule 15: the finger that moved the last tier on is still on
    // the glass where this Continue sits. Input only, so unchanged under
    // Reduce Motion.
    const guard =
      tier === "program" ? Motion.duration.slow : director.index > 0 ? Motion.duration.fast : 0;
    if (!acceptsPress(Date.now(), armedAt.current, guard)) return;
    // A HUD press ends any camera move first, before this one starts.
    controller.snap();
    if (isLast(director)) leave(to);
    else setShow((s) => ({ ...s, director: direct(s.director, { type: "continue" }) }));
  };

  // A render error in an end state, or an unknown tier: the error state, and
  // the queue left alone ("Back to Today does not acknowledge").
  const fail = () =>
    setShow((s) => ({ ...s, director: direct(s.director, { type: "failed" }), ack: null }));

  // ── Drawing. One component per tier, each through its own branch. ──

  const label = tileLabelFor(today.copy);
  const board = {
    day: today.kind === "program-complete" ? today.totalDays + 1 : today.day,
    keptToday: today.keptToday,
    totalDays: today.totalDays,
    tileLabel: label,
    weekLabel: (week: number) => fill(today.copy.boardWeekLabel, { week }),
  };

  // The week's end state: one element, keyed by its celebration, so it is the
  // same mount while it plays and while the camera leaves it (`settle`).
  const weekBoard = (settle: boolean) => (
    <CelebrationBoundary key={show.seq} onError={fail}>
      <WeekEnd
        overline={fill(copy.weekBoardOverline, vars)}
        leadDimensionId={program?.primaryDimension ?? null}
        week={snapshot.week}
        badge={fill(today.copy.boardWeekLabel, { week: snapshot.week })}
        heading={fill(copy.week.heading, vars)}
        body={fill(copy.week.body, vars)}
        board={board}
        play={live}
        settle={settle}
        // A week chained after the day's action: the finger that pressed
        // Continue is still down (rule 15). A recovered week has no such finger.
        guardMs={director.index > 0 ? Motion.week.guard : 0}
      />
    </CelebrationBoundary>
  );

  // The finale's end state: one element, keyed by its celebration, the same
  // mount while it plays and while the camera leaves it for Profile.
  const weekDimensionIds = program
    ? [...program.weeks]
        .sort((a, b) => a.weekNumber - b.weekNumber)
        .map((w) => w.focusDimension ?? program.primaryDimension)
    : [];
  // Only an unopened note, on the first completed program. `ProgramEnd` keeps
  // the one it mounted with, so a later resolve (or this refetch) changes nothing.
  const finaleNote = noteForFinale(noteQ.data);
  const openNote = () => {
    if (capture || userId === null) return;
    // Never throws; refetched once the stamp is written, so the note is not
    // offered again.
    void markNoteOpened(userId).then(() =>
      queryClient.invalidateQueries({ queryKey: onboardingNoteQueryKey(userId) }),
    );
  };
  const programBoard = (settle: boolean) => (
    <CelebrationBoundary key={show.seq} onError={fail}>
      <ProgramEnd
        heading={fill(copy.program.heading, vars)}
        body={fill(copy.program.body, vars)}
        boardLabel={fill(copy.finaleBoardLabel, vars)}
        dimensionIds={(config.data?.dimensions ?? []).map((d) => d.id)}
        weekDimensionIds={weekDimensionIds}
        caption={(week) => fill(copy.finaleBookCaption, { week })}
        board={board}
        play={live}
        settle={settle}
        guardMs={Motion.program.guard}
        onCta={() => setCtaFor(show.seq)}
        skip={skipAsk}
        note={
          finaleNote && { text: finaleNote.text, sealedAt: finaleNote.sealedAt, onOpen: openNote }
        }
        noteCopy={{
          envelope: Copy.quiz.noteEnvelope,
          open: copy.finaleNoteOpen,
          overline: (date) => fill(copy.finaleNoteOverline, { date }),
        }}
      />
    </CelebrationBoundary>
  );

  // The tier just left, while the camera moves away from it; then it is gone.
  const parting = !playing && show.parting !== null && today.program !== null;
  if (show.parting !== null && !playing && controller.leaving !== "board") {
    setShow((s) => ({ ...s, parting: null }));
  }
  const partingBoard =
    parting && controller.leaving === "board"
      ? show.parting?.tier === "program"
        ? programBoard(true)
        : weekBoard(true)
      : null;

  if (paywall) {
    return {
      hud: { overlay: <PaywallLayer onDismiss={() => setPaywall(false)} /> },
      today: null,
      board: partingBoard,
      finale: show.finale,
    };
  }
  if (!playing) return { hud: null, today: null, board: partingBoard, finale: show.finale };
  const cta = isLast(director) && !paywallFollows ? copy.finalCta : copy.continueCta;
  const footer = (
    <Button variant="filled" intent="primary" haptic="tap" onPress={() => onContinue("today")}>
      {cta}
    </Button>
  );

  if (drawn === "action" && today.program) {
    const total = today.totalDays;
    const thisWeek = ((snapshot.day - 1) % DAYS_PER_WEEK) + 1;
    const ofTotal = fill(copy.plaqueOfLabel, { total });
    const ofWeek = fill(copy.plaqueOfLabel, { total: DAYS_PER_WEEK });
    return {
      hud: { footer },
      today: {
        day: snapshot.day,
        cascade: director.source === "completion",
        slot: (
          <CelebrationBoundary key={show.seq} onError={fail}>
            <ActionEnd
              programId={today.program.id}
              day={snapshot.day}
              title={heading}
              body={fill(copy.action.body, vars)}
              counters={[
                {
                  label: copy.plaqueKeptLabel,
                  value: snapshot.day,
                  of: ofTotal,
                  accessibilityLabel: `${copy.plaqueKeptLabel}, ${snapshot.day} ${ofTotal}`,
                  roll: "kept",
                },
                {
                  label: copy.plaqueWeekLabel,
                  value: thisWeek,
                  of: ofWeek,
                  accessibilityLabel: `${copy.plaqueWeekLabel}, ${thisWeek} ${ofWeek}`,
                  roll: "week",
                },
              ]}
              prompt={copy.reflectionPrompt}
              options={copy.reflectionOptions}
            />
          </CelebrationBoundary>
        ),
      },
      board: null,
      finale: show.finale,
    };
  }

  if (drawn === "week" && today.program) {
    return { hud: { footer }, today: null, board: weekBoard(false), finale: show.finale };
  }

  if (drawn === "program" && today.program) {
    // The CTA rises at 2.9 s (the clip's `cta` cue): hidden and inert until
    // then, and a touch on its place skips the finale.
    const ctaLive = !live || ctaFor === show.seq;
    const cta = (
      <OnNavyProvider value>
        <Button variant="filled" intent="primary" haptic="tap" onPress={() => onContinue("profile")}>
          {copy.program.cta}
        </Button>
      </OnNavyProvider>
    );
    return {
      hud: {
        footer: ctaLive ? (
          <Animated.View entering={live ? FadeIn.duration(Motion.program.text.ms) : undefined}>
            {cta}
          </Animated.View>
        ) : (
          <View onTouchStart={() => setSkipAsk((n) => n + 1)}>
            <View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{ opacity: 0 }}
            >
              {cta}
            </View>
          </View>
        ),
      },
      today: null,
      board: programBoard(false),
      finale: show.finale,
    };
  }

  // `drawn === "error"`: the error tier, an unknown one, or no program to draw on.
  return {
    hud: {
      overlay: (
        <CelebrationError
          heading={copy.error.heading}
          body={copy.error.body}
          cta={copy.error.cta}
          onBack={() => onContinue("today")}
        />
      ),
    },
    today: null,
    board: null,
    finale: show.finale,
  };
}
