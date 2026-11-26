import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PostHogMaskView } from "posthog-react-native";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ClockRise, RiseOnCue, useOnArrivalTouch } from "@/components/animation";
import { SelectOneInput } from "@/components/onboarding/inputs/select-one-input";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StepLayer } from "@/components/onboarding/step-motion";
import { transitionMs, type LayerMove } from "@/components/onboarding/step-transition";
import type { TodayController } from "@/components/scenes/home/today-controller";
import { HUD_ROW, useHudInsets, type RegionId } from "@/components/stage/stage";
import { useClip } from "@/components/stage/use-clip";
import { dealContact } from "@/components/table/deal-pose";
import { Deck } from "@/components/table/deck";
import { QuestionCard } from "@/components/table/question-card";
import { ThemedText } from "@/components/themed-text";
import { Button, ButtonHeight } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { InlineNotice } from "@/components/ui/inline-notice";
import { ScoreDeltaRow } from "@/components/ui/score-delta-row";
import { Motion } from "@/constants/motion";
import { useInsertCheckIn } from "@/hooks/use-check-ins";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useProfileRow } from "@/hooks/use-profile-row";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import { scoreDimension } from "@/utils/scoring/calculate-scores";
import {
  checkInBlindspot,
  checkInOutcome,
  handQuestions,
  type CheckInOffer,
  type CheckInOutcome,
} from "@/utils/scoring/check-in";
import type { DimensionScores } from "@/utils/supabase/types/database";

/** Where a check-in plays: the region it was started from (spec §6.7). */
export type CheckInRegion = Extract<RegionId, "today" | "board" | "profile">;

const TABLE = Motion.table;
const C = Motion.checkIn;
/** The quiz's moves, as the wizard times them (`table-flow`). */
const MOVE_MS = {
  throwMs: TABLE.throw.ms,
  drawAt: TABLE.draw.at,
  drawTotal: dealContact(TABLE.draw.shape) + TABLE.draw.shape.settle,
  undrawMs: TABLE.draw.shape.wind + TABLE.draw.shape.flight,
  // The quiz's in-round turn; a check-in never plays one, but the clip table is shared.
  turnMs: Math.max(TABLE.turn.outMs, TABLE.turn.inMs),
  unturnMs: Math.max(TABLE.turn.backOutMs, TABLE.turn.backInMs),
  panMs: Motion.camera.pan.ms,
  nightMs: Motion.duration.slow,
};
/** The result's clip: its last beat, "Done", rising over `duration.base`. */
const RESULT_MS = C.doneAt + Motion.duration.base;
const RESULT_CUES = [
  { at: C.headingAt, id: "heading" },
  { at: C.doneAt, id: "done" },
];
const RESULT_PEAKS = ["heading", "done"];
const SCORE_MAX = 100;

/**
 * The hand's move in flight, on the hand's clock:
 * - `draw`: the first card drawn from the deck as the region's content fades;
 * - `deck`: a card thrown as the next is drawn (the quiz's card to card);
 * - `throw`: the last card thrown, for the result or to leave. Kept after it
 *   lands while the write is out, so a failure can play it back;
 * - `return`: Reduce Motion's form of that playback, the card fading back in.
 */
type HandMove =
  | { kind: "draw"; card: number }
  | { kind: "deck"; out: number; card: number }
  | { kind: "throw"; out: number; then: "result" | "leave" }
  | { kind: "return"; card: number };

function moveMs(m: HandMove | null): number {
  if (m === null) return 0;
  switch (m.kind) {
    case "draw":
      return transitionMs("draw", MOVE_MS);
    case "deck":
      return transitionMs("deck", MOVE_MS);
    case "throw":
    case "return":
      return TABLE.throw.ms;
  }
}

/**
 * - `hand`: a card on the table, waiting for its pick;
 * - `writing`: the hand thrown, the insert out (the result waits at `rowAt`);
 * - `result`: the server kept it, the result plays;
 * - `failed`: the insert failed; the last card is back with its pick.
 */
type Phase = "hand" | "writing" | "result" | "failed";

type Started = {
  region: CheckInRegion;
  offer: CheckInOffer;
  programId: number;
  questions: OnboardingQuestion[];
  /** Today's day-number at the start: a rollover ends a check-in on Today. */
  day: number;
};

/** One question card on the table, and its part in the move under way. */
type HandLayer = { card: number; role: "rest" | "in" | "out"; move: LayerMove };

type CheckInFooterState =
  /** A screen reader is on: no auto-advance, Continue moves on. */
  | { kind: "continue"; dimmed: boolean; onPress: () => void }
  /** The save failed: the notice, and Continue tries again. */
  | { kind: "retry"; notice: string; onPress: () => void }
  /** The result has landed: "Done" returns the region's content. */
  | { kind: "done"; label: string; onPress: () => void }
  /** Nothing to press: the footer keeps its room, so nothing moves. */
  | { kind: "room" };

export type CheckInController = {
  /** The check-in on the table, or null. */
  active: { region: CheckInRegion; week: number; dimension: string } | null;
  /** The back icon was pressed: the hand is being thrown, the content returns. */
  leaving: boolean;
  /** Whether `region`'s own content is away (faded, inert, unspoken). */
  covers(region: CheckInRegion): boolean;
  /** An offer's button. Nothing while Today is busy or a check-in is up. */
  start(region: CheckInRegion, offer: CheckInOffer): void;
  /**
   * The HUD's back icon and Android's back: leaves without saving — the hand
   * is thrown and the region's content returns. Ignored while the write is
   * out; after the result it is "Done".
   */
  back(): void;
  footer: CheckInFooterState;
  /** What `CheckIn` draws. */
  view: CheckInView | null;
};

type CheckInView = {
  layers: HandLayer[];
  questions: OnboardingQuestion[];
  answers: Record<string, string>;
  overline: string;
  pick(value: string): void;
  /** The hand's clock and Reduce Motion. */
  t: SharedValue<number>;
  reduced: boolean;
  /** A touch lands any draw still in the air (as the quiz's does). */
  finishMove(): void;
  result: CheckInResultView | null;
};

type CheckInResultView = {
  t: SharedValue<number>;
  reduced: boolean;
  dimensionId: string;
  name: string;
  from: number | null;
  to: number;
  outcome: CheckInOutcome;
  heading: string;
  line: string | null;
  /** The server kept it. Until then the layer is unseen and unspoken: its row
   *  would read the day-1 score as the result. */
  landed: boolean;
  /** A touch-down lands every beat (once the write has landed). */
  skip(): void;
};

/**
 * The weekly check-in (spec §6.7), held by the home scene: it decides the HUD
 * (the back icon, the footer) and hides the region the check-in plays in. The
 * region draws `CheckIn` over its own content (`CheckInCover`).
 *
 * The hand is the quiz's: the dimension's scored questions, each a
 * `QuestionCard` drawn from a small deck (`table.draw`) and thrown away
 * (`table.throw`), on one clock. A pick auto-advances after `delay.advance`
 * (Continue instead with a screen reader on); `select` is the pick's own
 * haptic, from its row. The second pick throws the hand and writes the
 * check-in, never optimistically: the result's clock waits at `rowAt` for the
 * write, and a failed write brings the last card back (the throw reversed)
 * with `inline-notice` and `warn`. The answers go to the insert only.
 */
export function useCheckIn({ today }: { today: TodayController }): CheckInController {
  const flowQ = useOnboardingFlow();
  const rowQ = useProfileRow();
  const insert = useInsertCheckIn();
  const screenReader = useScreenReader();
  const copy = today.copy.checkIn;

  const [started, setStarted] = useState<Started | null>(null);
  const [card, setCard] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>("hand");
  const [move, setMove] = useState<HandMove | null>(null);
  const [run, setRun] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [doneShown, setDoneShown] = useState(false);
  // The result's clock may not pass `rowAt` until the server has kept it.
  const landed = useSharedValue(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Which check-in a write's outcome belongs to: a leave or a rollover
  // orphans the one in flight.
  const attempt = useRef(0);
  // The result's heading, for the cue that announces it (a cue can fire in
  // the same handler that set the score, before a render).
  const headingRef = useRef("");

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clearTimer, []);

  const result = useClip({
    duration: RESULT_MS,
    cues: RESULT_CUES,
    peaks: RESULT_PEAKS,
    gate: { at: C.rowAt, open: landed },
    onCue: (id) => {
      // The heading is announced as it rises (spec §8).
      if (id === "heading") AccessibilityInfo.announceForAccessibility(headingRef.current);
      if (id === "done") setDoneShown(true);
    },
  });

  // Back to no check-in. The result's clock stops where it stands, so no cue
  // fires on a closed check-in and the layer fades out as it stands
  // (`CheckInCover`); the next start resets it. Render-safe: state only, plus
  // the clock, which the rollover defers to its effect.
  const resetState = () => {
    setStarted(null);
    setMove(null);
    setLeaving(false);
    setPhase("hand");
    setDoneShown(false);
  };
  const close = () => {
    clearTimer();
    attempt.current += 1;
    result.halt();
    resetState();
  };

  const hand = useClip({
    duration: moveMs(move),
    onEnd: () => {
      if (move?.kind === "throw") {
        // Thrown for the result: it stays thrown while the write is out.
        if (move.then === "leave") close();
        return;
      }
      setMove(null);
    },
  });

  // Each move: the clock back to 0 before the first frame is painted, then the
  // clip plays (as the wizard's moves do).
  useLayoutEffect(() => {
    if (run > 0) hand.t.set(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run]);
  useEffect(() => {
    if (run > 0) hand.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per move
  }, [run]);

  // The write landed and its score is drawn: the result may pass `rowAt`.
  // Under Reduce Motion it starts only now, at its end state.
  useEffect(() => {
    if (phase !== "result") return;
    landed.set(true);
    if (result.reduced) result.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per landing
  }, [phase]);

  // A rollover under a check-in on Today: the day it was offered on is gone,
  // and the check-in with it (render-phase, so the new day never draws under
  // it). Its timer and any write still out are orphaned after the commit.
  const rolled = started?.region === "today" && started.day !== today.day;
  const [rollovers, setRollovers] = useState(0);
  if (rolled) {
    resetState();
    setRollovers((n) => n + 1);
  }
  const orphan = useEffectEvent(() => {
    clearTimer();
    attempt.current += 1;
    result.halt();
  });
  useEffect(() => {
    if (rollovers > 0) orphan();
  }, [rollovers]);

  const nextMove = (m: HandMove) => {
    setMove(m);
    setRun((n) => n + 1);
  };

  const dimension = started?.offer.dimension ?? "";
  const name = today.board.dimensionName(dimension);
  const baselineRaw = started
    ? rowQ.data?.dimension_scores?.[dimension as keyof DimensionScores]
    : undefined;
  const baseline = typeof baselineRaw === "number" ? baselineRaw : null;
  const outcome = score === null ? null : checkInOutcome(baseline, score);
  /** The result's heading: "{dimension}, up {n} since day 1", or "{dimension}: {score}". */
  const headingFor = (kept: CheckInOutcome, s: number) =>
    kept.kind === "up"
      ? fill(copy.upHeading, { dimension: name, n: kept.by })
      : fill(copy.levelHeading, { dimension: name, score: s });
  const heading = score === null || outcome === null ? "" : headingFor(outcome, score);

  /** A save that can't be made: `warn`, said aloud, the notice over Continue. */
  const fail = () => {
    haptics.warn();
    AccessibilityInfo.announceForAccessibility(copy.failed);
    setPhase("failed");
  };

  const submit = (s: Started, picked: Record<string, string>, last: number) => {
    // The profile row went unread since the start (a refetch failed under it):
    // never scored without its blind-spot penalty — a failed save, retryable.
    const blindspot = checkInBlindspot(rowQ.data);
    if (blindspot === undefined) {
      fail();
      return;
    }
    const computed = scoreDimension({
      questions: s.questions,
      answers: picked,
      dimension: s.offer.dimension,
      blindspotDimension: blindspot,
    });
    // Every card is answered by here, but an option can carry no score in the
    // CMS: nothing to save, said as a failed save (the card stays put).
    if (computed === null) {
      fail();
      return;
    }
    const id = attempt.current;
    setPhase("writing");
    setDoneShown(false);
    landed.set(false);
    nextMove({ kind: "throw", out: last, then: "result" });
    // Played from the throw, held at `rowAt` until the write lands.
    if (!result.reduced) result.play();
    insert.mutate(
      {
        programId: s.programId,
        weekNumber: s.offer.week,
        dimension: s.offer.dimension,
        answers: picked,
        score: computed,
      },
      {
        // The score the server kept: a retry that finds the week already
        // stored shows what was stored.
        onSuccess: (row) => {
          if (attempt.current !== id) return;
          headingRef.current = headingFor(checkInOutcome(baseline, row.score), row.score);
          setScore(row.score);
          setPhase("result");
        },
        // Never logged: the error can carry the answers.
        onError: () => {
          if (attempt.current !== id) return;
          fail();
          result.reset();
          // The throw played back: the card comes up from where it went.
          if (hand.reduced) nextMove({ kind: "return", card: last });
          else hand.rewind(TABLE.throw.ms, 0, () => setMove(null));
        },
      },
    );
  };

  const advance = (picked: Record<string, string>) => {
    clearTimer();
    if (!started || leaving) return;
    if (phase !== "hand" && phase !== "failed") return;
    // A card still in the air lands first.
    if (move && move.kind !== "throw") hand.skip();
    if (card < started.questions.length - 1) {
      setCard(card + 1);
      nextMove({ kind: "deck", out: card, card: card + 1 });
      return;
    }
    submit(started, picked, card);
  };

  const pick = (value: string) => {
    if (!started || leaving || (phase !== "hand" && phase !== "failed")) return;
    const question = started.questions[card];
    if (!question) return;
    const changed = answers[question.key] !== value;
    const picked = { ...answers, [question.key]: value };
    setAnswers(picked);
    // A pick of the answer already chosen starts no timer; with a screen
    // reader on, Continue is the only way on.
    if (!changed || screenReader) return;
    clearTimer();
    timer.current = setTimeout(() => advance(picked), Motion.delay.advance);
  };

  const start = (region: CheckInRegion, offer: CheckInOffer) => {
    if (started || today.busy || !today.program) return;
    // Not until the profile row is read: the score needs its blind spot.
    if (checkInBlindspot(rowQ.data) === undefined) return;
    const questions = handQuestions(flowQ.data?.steps, offer.dimension);
    if (questions.length === 0) return;
    attempt.current += 1;
    setStarted({ region, offer, programId: today.program.id, questions, day: today.day });
    setCard(0);
    setAnswers({});
    setPhase("hand");
    setScore(null);
    setDoneShown(false);
    setLeaving(false);
    landed.set(false);
    result.reset();
    nextMove({ kind: "draw", card: 0 });
  };

  const back = () => {
    if (!started || leaving) return;
    // Inert while the write is out: its outcome is always seen.
    if (phase === "writing") return;
    if (phase === "result") {
      close();
      return;
    }
    clearTimer();
    attempt.current += 1;
    if (move && move.kind !== "throw") hand.skip();
    setLeaving(true);
    nextMove({ kind: "throw", out: card, then: "leave" });
  };

  // The cards on the table: the one in play, and one leaving it.
  const layers: HandLayer[] = [];
  if (started && (phase === "hand" || phase === "failed") && move?.kind !== "throw") {
    const arriving =
      (move?.kind === "draw" || move?.kind === "deck" || move?.kind === "return") &&
      move.card === card;
    layers.push({
      card,
      role: arriving ? "in" : "rest",
      move: !arriving ? "rest" : move.kind === "return" ? "unthrow" : "draw",
    });
  }
  if (started && (move?.kind === "deck" || move?.kind === "throw")) {
    layers.push({ card: move.out, role: "out", move: "throw" });
  }

  const showResult =
    started !== null &&
    !leaving &&
    (phase === "result" || (phase === "writing" && !result.reduced));

  const value = started ? answers[started.questions[card]?.key ?? ""] : undefined;
  const footer: CheckInFooterState = !started
    ? { kind: "room" }
    : phase === "failed"
      ? { kind: "retry", notice: copy.failed, onPress: () => advance(answers) }
      : phase === "result" && doneShown
        ? { kind: "done", label: copy.done, onPress: close }
        : phase === "hand" && screenReader && !leaving
          ? {
              kind: "continue",
              dimmed: value === undefined,
              // Dimmed, it still presses (PAT-3): no answer yet, so it warns.
              onPress: () => (value === undefined ? haptics.warn() : advance(answers)),
            }
          : { kind: "room" };

  return {
    active: started
      ? { region: started.region, week: started.offer.week, dimension: started.offer.dimension }
      : null,
    leaving,
    covers: (region) => started?.region === region && !leaving,
    start,
    back,
    footer,
    view: started
      ? {
          layers,
          questions: started.questions,
          answers,
          overline: copy.overline,
          pick,
          t: hand.t,
          reduced: hand.reduced,
          finishMove: () => {
            if (move && move.kind !== "throw" && hand.playing) hand.skip();
          },
          result: showResult
            ? {
                t: result.t,
                reduced: result.reduced,
                dimensionId: dimension,
                name,
                from: baseline,
                to: score ?? baseline ?? 0,
                outcome: outcome ?? { kind: "level" },
                heading,
                line: outcome?.kind === "level" ? copy.levelLine : null,
                landed: phase === "result",
                skip: () => {
                  if (phase === "result") result.skip();
                },
              }
            : null,
        }
      : null,
  };
}

/**
 * A region under a check-in: its own content fades out over `dur-fast` as the
 * hand is dealt (inert and unspoken while away) and back when the check-in is
 * done or left; the check-in plays over it. Reduce Motion: the Fade, 100 ms.
 */
export function CheckInCover({
  flow,
  region,
  children,
}: {
  flow: CheckInController;
  region: CheckInRegion;
  children: ReactNode;
}) {
  const reduced = useReduceMotion();
  const here = flow.active?.region === region;
  const away = flow.covers(region);
  const shown = useSharedValue(away ? 0 : 1);
  useEffect(() => {
    shown.set(
      withTiming(away ? 0 : 1, {
        duration: reduced ? Motion.reduce.fade : Motion.duration.fast,
        easing: away ? Motion.easing.in : Motion.easing.out,
      }),
    );
  }, [away, reduced, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const ms = reduced ? Motion.reduce.fade : Motion.duration.fast;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View
        pointerEvents={away ? "none" : "auto"}
        accessibilityElementsHidden={away}
        importantForAccessibility={away ? "no-hide-descendants" : "auto"}
        style={[StyleSheet.absoluteFill, style]}
      >
        {children}
      </Animated.View>
      {here ? (
        <Animated.View
          pointerEvents={flow.leaving ? "none" : "auto"}
          exiting={FadeOut.duration(ms).easing(Motion.easing.in).reduceMotion(ReduceMotion.Never)}
          style={StyleSheet.absoluteFill}
        >
          <CheckIn flow={flow} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/**
 * The check-in on the table: the hand while it is in play, then the result.
 * Region-agnostic: it fills the region it is drawn in, clear of the HUD's
 * floating back row (`HUD_ROW`). A thrown card goes over what is under it.
 */
export function CheckIn({ flow }: { flow: CheckInController }) {
  const hud = useHudInsets();
  const view = flow.view;
  if (!view) return null;
  const topInset = hud.top + HUD_ROW;
  const total = view.questions.length;
  return (
    <View style={StyleSheet.absoluteFill} onTouchStart={view.finishMove}>
      {view.result ? <CheckInResult result={view.result} topInset={topInset} /> : null}
      {view.layers.map((layer) => {
        const question = view.questions[layer.card];
        if (!question) return null;
        return (
          <StepLayer
            key={`card-${layer.card}`}
            scope={`check-in:${layer.card}`}
            motion={{
              role: layer.role,
              move: layer.move,
              dir: 1,
              t: view.t,
              reduced: view.reduced,
              arrival: "advance",
              // A touch snaps the move (`finishMove`) and its pick always lands:
              // the quiz's past-halfway rule is not applied here.
              takesPick: () => true,
            }}
          >
            <HandCard
              question={question}
              value={view.answers[question.key]}
              onPick={layer.role === "out" ? noop : view.pick}
              overline={view.overline}
              // The deck holds this card and the ones after it.
              deckCount={total - layer.card}
              topInset={topInset}
            />
          </StepLayer>
        );
      })}
    </View>
  );
}

const noop = () => {};

/** One question, as the quiz draws it: "This week" over its own wording. */
function HandCard({
  question,
  value,
  onPick,
  overline,
  deckCount,
  topInset,
}: {
  question: OnboardingQuestion;
  value: string | undefined;
  onPick: (value: string) => void;
  overline: string;
  deckCount: number;
  topInset: number;
}) {
  // The deck's centre: the card is drawn from it.
  const deckRef = useRef<View>(null);
  return (
    <ScreenShell topInset={topInset} deck={<Deck count={deckCount} anchorRef={deckRef} />}>
      <QuestionCard deckRef={deckRef}>
        {/* Session replay never sees the answers (PostHog's mask view); the
            mask is on the wrapper only, so the options stay readable. */}
        <PostHogMaskView>
          <View className="gap-[20px]">
            <View className="gap-[4px]">
              <ThemedText
                type="overline"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {overline}
              </ThemedText>
              <ThemedText type="heading" accessibilityRole="header">
                {question.title}
              </ThemedText>
              {question.subtext ? (
                <ThemedText
                  type="caption"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {question.subtext}
                </ThemedText>
              ) : null}
            </View>
            <SelectOneInput options={question.options ?? []} value={value} onChange={onPick} />
          </View>
        </PostHogMaskView>
      </QuestionCard>
    </ScreenShell>
  );
}

/** Inside the result's `ArrivalScope`: a touch-down lands every beat. */
function SkipOnTouch({ onTouch }: { onTouch: () => void }) {
  useOnArrivalTouch(onTouch);
  return null;
}

/**
 * The result (spec §6.7): the score row rises at `rowAt` with its bar at the
 * day-1 value and a tick there; at `growAt` a higher score grows and counts
 * up, a same or lower one snaps; the heading and its line rise at
 * `headingAt`. No haptic: the pick's `select` answered the touch. Reduce
 * Motion: the whole result fades in at its end state.
 */
function CheckInResult({ result, topInset }: { result: CheckInResultView; topInset: number }) {
  const { t } = result;
  return (
    <Animated.View
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden={!result.landed}
      importantForAccessibility={result.landed ? "auto" : "no-hide-descendants"}
      entering={
        result.reduced
          ? FadeIn.duration(Motion.reduce.fade).reduceMotion(ReduceMotion.Never)
          : undefined
      }
    >
      <ScreenShell topInset={topInset}>
        <SkipOnTouch onTouch={result.skip} />
        <View className="flex-1 justify-center gap-[24px]">
          <ClockRise t={t} at={C.headingAt}>
            <View className="gap-[8px]">
              <ThemedText type="heading" accessibilityRole="header">
                {result.heading}
              </ThemedText>
              {result.line ? (
                <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
                  {result.line}
                </ThemedText>
              ) : null}
            </View>
          </ClockRise>
          <ClockRise t={t} at={C.rowAt}>
            <Card>
              <ScoreDeltaRow
                dimensionId={result.dimensionId}
                name={result.name}
                from={result.from}
                to={result.to}
                max={SCORE_MAX}
                t={t}
                growAt={C.growAt}
                grows={result.outcome.kind === "up"}
                accessibilityLabel={`${result.name}, ${result.to}`}
              />
            </Card>
          </ClockRise>
        </View>
      </ScreenShell>
    </Animated.View>
  );
}

/**
 * The check-in's footer in the HUD: Continue with a screen reader on, the
 * failed save's notice over Continue, or "Done" rising once the result has
 * landed. Between them it keeps a button's room, so the table never moves
 * under it.
 */
export function CheckInFooter({
  flow,
  continueLabel,
}: {
  flow: CheckInController;
  continueLabel: string;
}) {
  const f = flow.footer;
  if (f.kind === "room") return <View pointerEvents="none" style={{ height: ButtonHeight }} />;
  if (f.kind === "done") {
    return (
      <RiseOnCue cue="play" at={0}>
        <Button variant="filled" onPress={f.onPress}>
          {f.label}
        </Button>
      </RiseOnCue>
    );
  }
  return (
    <>
      {f.kind === "retry" ? <InlineNotice message={f.notice} /> : null}
      <Button
        variant="filled"
        dimmed={f.kind === "continue" && f.dimmed}
        onPress={f.onPress}
      >
        {continueLabel}
      </Button>
    </>
  );
}
