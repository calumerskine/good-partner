import { useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AccessibilityInfo,
  findNodeHandle,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useFixture } from "@/components/dev/fixture-provider";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useAppNav } from "@/components/shell/nav";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { Notice } from "@/components/ui/notice";
import { AfterSkeleton, useLoadHandoff } from "@/components/ui/skeleton";
import { Motion } from "@/constants/motion";
import { useAuth } from "@/contexts/auth-context";
import { useCopy } from "@/hooks/use-copy";
import { readLoop, useLoop, type Loop } from "@/hooks/use-loop";
import { useMilestones } from "@/hooks/use-milestones";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { useSequences } from "@/hooks/use-sequences";
import { stageTitle } from "@/utils/content/format";
import { getDealtMark, setDealtMark } from "@/utils/local/today";
import { haptics } from "@/utils/haptics";
import { beatOf } from "@/utils/loop/beat";
import { swapTarget } from "@/utils/loop/swap-target";
import type { CompletionRow } from "@/utils/supabase/api/rows";
import type { BeatForm } from "./beat";
import { CardContent, CardFooter, type DealtAs } from "./card-body";
import { DoneContent } from "./done-body";
import { FeedbackSheet } from "./feedback-sheet";
import { TodayLayout } from "./layout";
import { LockedCard } from "./locked-card";
import { TodayMotion } from "./motion";
import { NoteSheet } from "./note-sheet";
import { RestContent, RestFooter } from "./rest-body";
import { useTodaySeed } from "./scenario-seed";
import { SwapSheet } from "./swap-sheet";
import { TodayHead } from "./today-head";
import { TodaySkeleton } from "./today-skeleton";
import {
  bodyOf,
  dealKindOf,
  dealMark,
  intentStep,
  ringPulseOf,
  swapShown,
  swapsLeft,
  type Body,
  type DealKind,
} from "./today-screen";
import { useBeat } from "./use-beat";
import { useTodayFlow, type TodayFlow } from "./use-today-flow";
import { WhenSheet } from "./when-sheet";

/** The first card shown in this process is a cold start's (07 §4.4: `fade` for a card already dealt today). */
let coldStart = true;

/**
 * S1's `today` region (07 §4): reads `useLoop()` once and draws one body, chosen by `bodyOf`. Every body with a
 * program stands on one `ScreenShell` with the corner piece and the header, so the header stays put while the body
 * under it changes (a card becoming Done, One more today's card replacing Done) and the corner piece the card is
 * dealt from outlives every card. Sheets are the region's, after the shell.
 *
 * `fresh` is true on the first mount after onboarding: the arrive deal then calls `onArrived()` as it starts, or at
 * once when there is no card to deal.
 */
export function TodayRegion({
  fresh,
  onArrived,
}: {
  fresh: boolean;
  onArrived(): void;
}): ReactNode {
  const loop = useLoop();
  const seed = useTodaySeed();
  const nav = useAppNav();
  // What follows Did it waits, unseen, until the Feedback closes (07 §4.9).
  const [revealed, setRevealed] = useState(
    !(seed?.beat || seed?.sheet === "feedback"),
  );
  const latest = latestCompletion(loop);
  /** The Done card, where focus goes when the Feedback closes (07 §4.10). */
  const doneRef = useRef<View>(null);
  const onFeedbackClosed = () => {
    setRevealed(true);
    if (latest?.slot === 20) {
      nav.openEnding();
      return;
    }
    requestAnimationFrame(() => {
      const node = doneRef.current ? findNodeHandle(doneRef.current) : null;
      if (node !== null) AccessibilityInfo.setAccessibilityFocus(node);
    });
  };
  const flow = useTodayFlow(loop, { onFeedbackClosed });
  const copy = useCopy();
  const qc = useQueryClient();
  const fixture = useFixture();
  const reduced = useReduceMotion();
  const screenReader = useScreenReader();
  const milestones = useMilestones();
  const { userId } = useAuth();
  const deckRef = useRef<View>(null);
  const [flying, setFlying] = useState(false);
  const swap = useSwapLink(loop);
  const beat = useBeat({
    onFeedback: () => {
      if (latest) flow.feedback.open(latest);
      else setRevealed(true);
    },
  });
  /** The slot Did it has written, waiting for the view to show it done. */
  const [written, setWritten] = useState<number | null>(null);
  /** One more today bought through the gate: the Done it was pressed on, `<key>:<slot>`. */
  const [pullFor, setPullFor] = useState<string | null>(null);
  const [sawPaywall, setSawPaywall] = useState(false);

  const view = loop.view;
  const action =
    view.kind === "card" || view.kind === "done"
      ? loop.action(view.slot)
      : null;
  let body: Body = bodyOf(loop.status, view);
  // A card the CMS has no action for, or a run without its program, is an error, never a blank card.
  if (
    body !== "skeleton" &&
    body !== "error" &&
    body !== "noProgram" &&
    (!loop.program || !loop.position)
  )
    body = "error";
  if (body === "card" && !action) body = "error";
  const handoff = useLoadHandoff(body === "skeleton");

  // ── the deal, chosen once per card (render-phase latch: the card mounts already knowing how it arrives) ──
  const cardId =
    body === "card" && view.kind === "card" && view.state !== "closed" && action
      ? `${loop.run?.id}:${dealMark(loop.key, view.slot)}:${action.actionId}`
      : null;
  const [dealt, setDealt] = useState<DealtAs | null>(null);
  const [riseKey, setRiseKey] = useState("");
  if (cardId !== null && view.kind === "card" && dealt?.id !== cardId) {
    const mark =
      fixture || !userId || !loop.run
        ? null
        : getDealtMark(userId, loop.run.id);
    const kind: DealKind = fixture
      ? "none"
      : dealKindOf({
          mark,
          key: loop.key,
          slot: view.slot,
          cause: flow.next ?? (coldStart ? "coldStart" : "mount"),
          reduced,
        });
    // A new card shows its front (07 §4.3: the flip resets on a new slot), whatever brought it.
    if (dealt !== null) flow.setFlipped(false);
    setDealt({ id: cardId, kind });
    // The header rises in reading order on an arrive deal: it is remounted for each.
    if (kind === "arrive") setRiseKey(cardId);
  }
  const dealing = cardId !== null && dealt?.id === cardId ? dealt : null;

  const onDealStart = () => {
    coldStart = false;
    if (!fixture && userId && loop.run && view.kind === "card")
      setDealtMark(userId, loop.run.id, dealMark(loop.key, view.slot));
    flow.takeNext();
    onArrived();
  };

  // With no card to deal, the arrival is spent at once.
  const arrivedNow = useEffectEvent(() => onArrived());
  const settled = body !== "skeleton";
  const noDeal = cardId === null;
  useEffect(() => {
    if (fresh && settled && noDeal) arrivedNow();
  }, [fresh, settled, noDeal]);

  // ── Did it (07 §4.8): the lift at the press, the write, the gate on the write and the view ──
  const didIt = async () => {
    if (flow.busy || beat.waiting) return;
    const v = loop.view;
    if (v.kind !== "card") return;
    const form: BeatForm =
      reduced || screenReader ? "reduced" : beatOf({ oneMore: v.pulled });
    flow.setNotice(null);
    flow.setFlipped(false);
    setRevealed(false);
    setWritten(null);
    beat.start(form, v.slot);
    flow.setBusy("didIt");
    try {
      await flow.actions.didIt();
      setWritten(v.slot);
    } catch {
      // Another device may have done it first: the refetch shows the slot done, and the action is saved.
      const after = readLoop(qc, userId).view;
      const doneElsewhere =
        (after.kind === "done" && (after.slot === v.slot || after.final)) ||
        after.kind === "complete";
      if (doneElsewhere) {
        setWritten(v.slot);
      } else {
        haptics.warn();
        flow.setNotice(copy.today.status.saveFailed);
        beat.fail();
        setRevealed(true);
      }
    } finally {
      flow.setBusy(null);
    }
  };
  const shownDone =
    beat.run !== null &&
    ((view.kind === "done" && (view.slot === beat.run.slot || view.final)) ||
      view.kind === "complete");
  const land = useEffectEvent(() => {
    beat.land();
    const line = latest?.celebrationLine;
    if (screenReader)
      AccessibilityInfo.announceForAccessibility(
        line
          ? `${copy.today.states.doneStatus}. ${line}`
          : copy.today.states.doneStatus,
      );
  });
  const gateOpens =
    beat.waiting && written !== null && written === beat.run?.slot && shownDone;
  useEffect(() => {
    if (gateOpens) land();
  }, [gateOpens]);

  // ── the evening notification's Did it (07 §4.8) ──
  const step = intentStep({
    intent: nav.intent,
    status: loop.status,
    view,
    busy: flow.busy !== null || beat.waiting,
  });
  const onIntent = useEffectEvent(() => {
    nav.consumeIntent();
    if (step === "run") void didIt();
  });
  // On the next frame: the press it stands for runs as an event, not inside the effect.
  useEffect(() => {
    if (step !== "run" && step !== "drop") return;
    const frame = requestAnimationFrame(() => onIntent());
    return () => cancelAnimationFrame(frame);
  }, [step]);

  // ── One more today (07 §4.10b) ──
  const pullNow = async () => {
    flow.setNotice(null);
    flow.setNext("oneMore");
    const ok = await flow.attempt("oneMore", () => flow.actions.oneMore());
    if (!ok) flow.setNext(null);
  };
  const oneMore = () => {
    if (view.kind !== "done") return;
    if (view.opensPaywall) {
      setPullFor(dealMark(loop.key, view.slot));
      setSawPaywall(false);
      flow.openPaywall();
      return;
    }
    void pullNow();
  };
  // Pull after purchase: access opens while no full screen is up and the view is still that Done.
  const here = view.kind === "done" ? dealMark(loop.key, view.slot) : null;
  const nextOpen =
    view.kind === "done" &&
    view.nextSlot !== null &&
    loop.access(view.nextSlot) === "open";
  const fullUp = nav.full !== null;
  if (pullFor !== null && fullUp && !sawPaywall) setSawPaywall(true);
  const pullStep =
    pullFor === null || fullUp
      ? "none"
      : pullFor === here && nextOpen
        ? "pull"
        : sawPaywall
          ? "clear"
          : "none";
  const onPull = useEffectEvent(() => {
    setPullFor(null);
    if (pullStep === "pull") void pullNow();
  });
  useEffect(() => {
    if (pullStep === "none") return;
    const frame = requestAnimationFrame(() => onPull());
    return () => cancelAnimationFrame(frame);
  }, [pullStep]);

  // ── stage events: acknowledged once their slot is done and Done has been revealed (07 §4.10a, risk 10) ──
  const run = loop.run;
  const doneCount = run?.completions.length ?? 0;
  const stageIds = revealed
    ? milestones.pending
        .filter(
          (e) =>
            e.type === "stage_complete" &&
            e.runId === run?.id &&
            e.slot <= doneCount,
        )
        .map((e) => e.id)
    : [];
  const acked = useRef(new Set<string>());
  const ackKey = stageIds.join(",");
  const acknowledge = useEffectEvent(() => {
    const ids = stageIds.filter((id) => !acked.current.has(id));
    if (ids.length === 0 || fixture) return;
    for (const id of ids) acked.current.add(id);
    milestones.acknowledge(ids).catch(() => {
      for (const id of ids) acked.current.delete(id);
    });
  });
  useEffect(() => {
    if (ackKey) acknowledge();
  }, [ackKey]);

  const pagePose = beat.pose;
  const dip = useAnimatedStyle(() => ({
    transform: [{ translateY: pagePose.get().pageY }],
  }));
  const cardLift = useAnimatedStyle(() => {
    const p = pagePose.get();
    return { transform: [{ translateY: p.y }, { scale: p.scale }] };
  });

  const retry = () => {
    void qc.refetchQueries({ type: "active" });
  };

  if (body === "skeleton" || body === "error" || body === "noProgram") {
    return (
      <ScreenShell>
        {body === "skeleton" ? (
          <TodaySkeleton />
        ) : body === "error" ? (
          <StateView
            kind="error"
            heading={copy.chrome.genericErrorState.heading}
            body={copy.chrome.genericErrorState.body}
            action={{ label: copy.chrome.retryCta, onPress: retry }}
          />
        ) : (
          <StateView
            kind="empty"
            heading={copy.today.status.noProgramTitle}
            body={copy.today.status.noProgramBody}
          />
        )}
      </ScreenShell>
    );
  }

  const program = loop.program!;
  const position = loop.position!;
  const pulse = ringPulseOf(dealing?.kind ?? "none", position.tiles, TodayMotion.ringPulse);
  const doneBeat = beat.run
    ? { pose: beat.pose, t: beat.t, form: beat.run.form }
    : null;
  const content =
    body === "card" && view.kind === "card" && action ? (
      <CardContent
        view={view}
        action={action}
        flow={flow}
        dealt={dealing}
        deckRef={deckRef}
        onDealStart={onDealStart}
        onFlying={setFlying}
        beatStyle={beat.run ? cardLift : undefined}
      />
    ) : body === "done" && view.kind === "done" ? (
      <DoneContent
        loop={loop}
        view={view}
        action={action}
        completion={run?.completions.find((c) => c.slot === view.slot) ?? null}
        flow={flow}
        beat={doneBeat}
        revealed={revealed}
        onOneMore={oneMore}
        focusRef={doneRef}
      />
    ) : body === "locked" && view.kind === "locked" ? (
      <LockedBody loop={loop} slot={view.slot} flow={flow} />
    ) : body === "rest" ? (
      <RestContent
        loop={loop}
        beat={beat.run?.slot === 20 ? doneBeat : null}
        revealed={revealed}
      />
    ) : null;

  const footer =
    body === "card" && view.kind === "card" ? (
      <CardFooter
        view={view}
        flow={flow}
        swap={swap(view.slot)}
        rise={riseOf(dealing?.kind ?? "none")}
        onDidIt={() => void didIt()}
        didItBusy={flow.busy === "didIt"}
      />
    ) : body === "locked" ? (
      flow.notice ? (
        <Notice text={flow.notice} />
      ) : null
    ) : body === "rest" && revealed ? (
      <RestFooter loop={loop} flow={flow} />
    ) : null;

  const feedbackKind =
    (latest && loop.action(latest.slot)?.feedbackType) ?? "reaction";

  return (
    <>
      <AfterSkeleton after={handoff}>
        <ScreenShell
          flying={flying}
          backdrop={<Deck anchorRef={deckRef} />}
          footer={footer}
        >
          <Animated.View style={[{ flexGrow: 1, gap: TodayLayout.gap }, dip]}>
            <TodayHead
              key={riseKey}
              program={program}
              position={position}
              arrive={riseKey !== "" && riseKey === dealing?.id}
              justDone={beat.tile?.slot ?? null}
              justDelay={beat.tile?.delay ?? 0}
              pulse={pulse?.tile ?? null}
              pulseDelay={pulse?.delay ?? 0}
              onPill={flow.openProgram}
              onDoneTile={flow.openDoneAction}
            />
            <BodyGroup
              body={body}
              dayKey={loop.key}
              leaving={flow.next === "oneMore" ? "oneMore" : "rollover"}
            >
              {content}
            </BodyGroup>
          </Animated.View>
        </ScreenShell>
      </AfterSkeleton>
      {beat.catching ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={beat.skip}
          accessible={false}
          importantForAccessibility="no"
        />
      ) : null}
      <WhenSheet flow={flow} now={loop.now} />
      <SwapSheet flow={flow} />
      <FeedbackSheet flow={flow} completion={latest} kind={feedbackKind} />
      <NoteSheet flow={flow} completion={latest} kind={feedbackKind} />
    </>
  );
}

/** The run's newest completion: the one Did it has just written, and the one Done and its sheets are about. */
function latestCompletion(loop: Loop): CompletionRow | null {
  const all = loop.run?.completions ?? [];
  return all.length > 0 ? all[all.length - 1] : null;
}

/** When the pinned controls rise for a deal of this kind (07 §4.4); null when nothing is dealt. */
function riseOf(kind: DealKind): number | null {
  if (kind === "arrive") return TodayMotion.controls.arrive;
  if (kind === "oneMore" || kind === "swap") return TodayMotion.controls.dealt;
  return null;
}

/**
 * The body under the header, one group per body and day. Done leaving is the only exit that shows: on One more today
 * its blocks fade and drop (07 §4.4); when the day turns over under it (`day-rollover`), it fades out over
 * `duration.fast` and the new day's card is dealt behind it.
 */
function BodyGroup({
  body,
  dayKey,
  leaving,
  children,
}: {
  body: Body;
  dayKey: string;
  leaving: "oneMore" | "rollover";
  children: ReactNode;
}) {
  const reduced = useReduceMotion();
  const ms = reduced ? Motion.reduce.fade : Motion.duration.fast;
  const exiting =
    body !== "done"
      ? undefined
      : leaving === "oneMore"
        ? FadeOut.duration(TodayMotion.oneMoreOut.ms).easing(Motion.easing.in)
        : FadeOut.duration(ms)
            .easing(Motion.easing.in)
            .reduceMotion(ReduceMotion.Never);
  return (
    <Animated.View
      key={`${body}:${dayKey}`}
      exiting={exiting}
      className="grow"
      style={{ gap: TodayLayout.gap }}
    >
      {children}
    </Animated.View>
  );
}

/** The locked body (07 §4.11): the next stage, readable, behind the gate. */
function LockedBody({
  loop,
  slot,
  flow,
}: {
  loop: Loop;
  slot: number;
  flow: TodayFlow;
}) {
  const copy = useCopy();
  const program = loop.program!;
  const n = Math.ceil(slot / 5);
  const stage = program.stages[n - 1];
  return (
    <LockedCard
      title={stageTitle(copy, n, stage.theme)}
      intent={stage.intent}
      cta={copy.today.locked.cta}
      onPress={flow.openPaywall}
    />
  );
}

/** The swap link for a slot (07 §4.3, risk 6): shown while swaps are left, the slot is unswapped, and the CMS has a
 *  replacement that is not already in the sequence. */
function useSwapLink(
  loop: Loop,
): (slot: number) => { shown: boolean; left: number } {
  const copy = useCopy();
  const run = loop.run;
  const sequences = useSequences(run?.programId ?? null);
  return (slot) => {
    const perProgram = copy.today.swap.perProgram;
    const swapsUsed = run?.swaps.length ?? 0;
    const entry = sequences.data?.find((s) => s.profile === run?.profile)
      ?.slots[slot - 1];
    const target = run && entry ? swapTarget(entry, run.sequence) : null;
    return {
      shown: swapShown({
        perProgram,
        swapsUsed,
        slotSwapped: run?.swaps.some((s) => s.slot === slot) ?? false,
        target,
      }),
      left: swapsLeft({ perProgram, swapsUsed }),
    };
  };
}
