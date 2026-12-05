import { useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { View } from "react-native";
import Animated, { FadeOut, ReduceMotion } from "react-native-reanimated";
import { useFixture } from "@/components/dev/fixture-provider";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { Deck } from "@/components/table/deck";
import { Notice } from "@/components/ui/notice";
import { AfterSkeleton, useLoadHandoff } from "@/components/ui/skeleton";
import { gaps } from "@/constants/copy-gaps/today";
import { Motion } from "@/constants/motion";
import { useAuth } from "@/contexts/auth-context";
import { useCopy } from "@/hooks/use-copy";
import { useLoop, type Loop } from "@/hooks/use-loop";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { useSequences } from "@/hooks/use-sequences";
import { stageTitle } from "@/utils/content/format";
import { getDealtMark, setDealtMark } from "@/utils/local/today";
import { swapTarget } from "@/utils/loop/swap-target";
import {
  CardContent,
  CardFooter,
  type CardView,
  type DealtAs,
} from "./card-body";
import { LockedCard } from "./locked-card";
import { TodayMotion } from "./motion";
import { RestContent, RestFooter } from "./rest-body";
import { TodayHead } from "./today-head";
import { TodaySkeleton } from "./today-skeleton";
import {
  bodyOf,
  dealKindOf,
  dealMark,
  swapShown,
  swapsLeft,
  type Body,
  type DealKind,
} from "./today-screen";
import { SwapSheet } from "./swap-sheet";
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
  const flow = useTodayFlow(loop);
  const copy = useCopy();
  const qc = useQueryClient();
  const fixture = useFixture();
  const reduced = useReduceMotion();
  const { userId } = useAuth();
  const deckRef = useRef<View>(null);
  const [flying, setFlying] = useState(false);
  const swap = useSwapLink(loop);

  const view = loop.view;
  const action = view.kind === "card" ? loop.action(view.slot) : null;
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
            body={gaps.noProgramBody}
          />
        )}
      </ScreenShell>
    );
  }

  const program = loop.program!;
  const position = loop.position!;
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
      />
    ) : body === "locked" && view.kind === "locked" ? (
      <LockedBody loop={loop} slot={view.slot} flow={flow} />
    ) : body === "rest" ? (
      <RestContent loop={loop} />
    ) : null;

  const footer =
    body === "card" && view.kind === "card" ? (
      <CardFooter
        view={view as CardView}
        flow={flow}
        swap={swap(view.slot)}
        rise={riseOf(dealing?.kind ?? "none")}
        onDidIt={() => undefined}
        didItBusy={flow.busy === "didIt"}
      />
    ) : body === "locked" ? (
      flow.notice ? (
        <Notice text={flow.notice} />
      ) : null
    ) : body === "rest" ? (
      <RestFooter loop={loop} flow={flow} />
    ) : null;

  return (
    <>
      <AfterSkeleton after={handoff}>
        <ScreenShell
          flying={flying}
          backdrop={<Deck anchorRef={deckRef} />}
          footer={footer}
        >
          <TodayHead
            key={riseKey}
            program={program}
            position={position}
            arrive={riseKey !== "" && riseKey === dealing?.id}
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
        </ScreenShell>
      </AfterSkeleton>
      <WhenSheet flow={flow} now={loop.now} />
      <SwapSheet flow={flow} />
    </>
  );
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
      className="grow gap-[24px]"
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
