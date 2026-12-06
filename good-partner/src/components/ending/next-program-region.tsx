import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { BackHandler, View } from "react-native";
import { Rise, RiseHold } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { OtherProgramsSheet } from "@/components/program/other-programs-sheet";
import { TextAction } from "@/components/ui/text-action";
import { useAppNav } from "@/components/shell/nav";
import { useRegionHeading } from "@/components/stage/region";
import { useOptionalStage } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { objectType, ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { EFFORT_FILLED, EffortBars } from "@/components/ui/effort-meter";
import { IconButton } from "@/components/ui/icon-button";
import { LinkRow } from "@/components/ui/link";
import { NavyCard } from "@/components/ui/navy";
import { Notice } from "@/components/ui/notice";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/auth-context";
import { useCopy } from "@/hooks/use-copy";
import { useEnrol } from "@/hooks/use-enrol";
import { useLoop } from "@/hooks/use-loop";
import { useNextOffer } from "@/hooks/use-next-offer";
import { usePrograms } from "@/hooks/use-programs";
import { useScreenReader } from "@/hooks/use-screen-reader";
import type { RelationshipState } from "@/types/domain";
import { stageTitle } from "@/utils/content/format";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { canStart } from "@/utils/loop/access";
import type { Program } from "@/utils/sanity/types/program";
import {
  lockedLabel,
  nextChoice,
  priorRunCount,
  START_IDLE,
  startHoldLeft,
  startReaction,
  startStep,
  type Offered,
  type StartEvent,
  type StartOutcome,
  type StartRecord,
} from "./rules";
import { spokenJoin } from "@/utils/spoken";

const STATES: RelationshipState[] = ["thriving", "drifting", "strained"];
/** Actions in a stage. */
const STAGE_SIZE = 5;

/**
 * A start outlives the region (code review 14, N2; review 16, I1): once the hold lets back go, the camera leaves and
 * the region unmounts while `enrolProgram` may still be running, and a later visit mounts a new screen. The start
 * writes its state and its outcome here (`startStep`), and whichever screen is showing reacts (`startReaction`).
 */
let startRecord: StartRecord = START_IDLE;
const startListeners = new Set<() => void>();
const startStore = {
  get: (): StartRecord => startRecord,
  dispatch(e: StartEvent): StartRecord {
    const next = startStep(startRecord, e);
    if (next !== startRecord) {
      startRecord = next;
      startListeners.forEach((l) => l());
    }
    return next;
  },
  subscribe(l: () => void): () => void {
    startListeners.add(l);
    return () => {
      startListeners.delete(l);
    };
  },
};

/**
 * The `next` region (14 §4.4): a subscriber's next program. The state asked again, one recommended program as the
 * screen's one navy card, Start this program, the others behind See other programs. Starting saves the state
 * answered and enrols a second run, then Today. Android's back here is the home scene's (to Today, Rulings §0.2),
 * except while a start is pending, when this holds it.
 */
export function NextProgramRegion(): ReactNode {
  return <NextProgramContent />;
}

/**
 * The next-program screen. `initialState` and `initialSheet` (the gallery) open it on another state or with the
 * sheet up. Every entry to the region starts from the profile's state, with no pick and the sheet closed.
 */
export function NextProgramContent({
  initialState,
  initialSheet = false,
}: {
  initialState?: RelationshipState;
  initialSheet?: boolean;
}): ReactNode {
  const stage = useOptionalStage();
  const active = stage === null || stage.region === "next";
  // The camera is on this region and at rest: the entry deal may play.
  const landed = active && (stage === null || stage.leaving === null);
  const screenReader = useScreenReader();
  const heading = useRegionHeading();
  const copy = useCopy();
  const np = copy.today.nextProgram;
  const ps = copy.today.programScreen;
  const nav = useAppNav();
  const loop = useLoop();
  const programs = usePrograms();
  const enrol = useEnrol();
  const qc = useQueryClient();
  const { userId } = useAuth();

  const [chosen, setChosen] = useState<RelationshipState | null>(initialState ?? null);
  const [pick, setPick] = useState<number | null>(null);
  const [sheet, setSheet] = useState(initialSheet);
  const record = useSyncExternalStore(startStore.subscribe, startStore.get);
  const pending = record.since !== null;
  /** The pending start has held back and the close for `START_HOLD_MS`: both work again. */
  const [released, setReleased] = useState(false);
  const holding = pending && !released;
  const [failed, setFailed] = useState<string | null>(null);
  // Once the answer or the pick has changed, the card re-deals at the quick pace.
  const [redealt, setRedealt] = useState(false);
  /** What was being started: held on screen while the start lands, so nothing re-deals under the pan. */
  const [starting, setStarting] = useState<Offered | null>(null);
  /** The finished program, for the overline, captured on entry. */
  const [finished, setFinished] = useState<string | null>(null);

  // Each entry starts from the profile's state. The region unmounts once the camera has left it, which usually
  // does this; the latch covers a return while it is still leaving.
  const [entered, setEntered] = useState(active);
  if (entered !== active) {
    setEntered(active);
    if (active) {
      setChosen(null);
      setPick(null);
      setSheet(false);
      // A failure that landed while the region was away is shown on the way back (the reaction below).
      setFailed(null);
      setRedealt(false);
      setStarting(null);
      setFinished(null);
    }
  }
  if (active && finished === null && loop.program && loop.run?.status === "completed") setFinished(loop.program.name);

  // Always with a state, so the offer is read even once the new run is active (a start landing).
  const offer = useNextOffer(chosen ?? loop.profile?.relationshipState ?? undefined);
  const state = chosen ?? offer.state;
  const choice = nextChoice({
    recommended: offer.recommended,
    others: offer.others,
    locked: offer.locked,
    pick,
    lockedLabel: (n) => lockedLabel(n, { one: np.lockedLabelOne, other: np.lockedLabelOther }),
  });
  const shown = starting ?? choice.shown;
  const loading = !starting && (offer.status === "loading" || programs.isLoading || loop.status === "loading");
  const errored = !starting && !loading && offer.status === "error";
  const open =
    shown !== null &&
    canStart({
      programId: shown.program.programId,
      priorRuns: priorRunCount(loop.run, loop.history),
      entitlements: loop.entitlements,
    }) === "open";

  // How a start ended, for the screen on display: this one, or one mounted after the user left and came back. A
  // failure is shown while the loop is on the run it was tried from; a landing pans to Today; a stale one is dropped.
  const reaction = startReaction(record, {
    active,
    userId,
    ready: loop.status === "ready",
    run: loop.run ? { id: loop.run.id, status: loop.run.status } : null,
  });
  const [took, setTook] = useState<StartOutcome | null>(null);
  if (reaction.kind === "fail" && took !== record.outcome) {
    setTook(record.outcome);
    setStarting(null);
    setFailed(reaction.message);
  }
  const outcome = record.outcome;
  const react = reaction.kind;
  useEffect(() => {
    if (react === "none") return;
    if (react === "fail") haptics.warn();
    if (react === "today") nav.goToday();
    if (outcome !== null && startStore.get().outcome === outcome) startStore.dispatch({ type: "taken" });
  }, [react, outcome, nav]);

  // Android back while a start is pending is held, as the close is: the shell's handler would pan to Today. The
  // hold is capped (`START_HOLD_MS`): a stalled start must not trap the user, so after the cap back is the shell's
  // again and a failure that lands later waits for the user's return. Registered only while held, so it is the
  // latest listener and wins; the rest of the time back is the shell's (Rulings §0.2).
  const since = record.since;
  useEffect(() => {
    if (since === null) return;
    const left = startHoldLeft(since, Date.now());
    const sub = left > 0 ? BackHandler.addEventListener("hardwareBackPress", () => true) : null;
    const timer = setTimeout(() => {
      sub?.remove();
      setReleased(true);
    }, left);
    return () => {
      clearTimeout(timer);
      sub?.remove();
      setReleased(false);
    };
  }, [since]);

  const close = () => {
    if (!holding) nav.goToday();
  };

  const changeState = (v: RelationshipState) => {
    if (pending) return;
    setChosen(v);
    setPick(null);
    // A failure belongs to the offer it was tried on.
    setFailed(null);
    setRedealt(true);
  };

  const pickOther = (id: number) => {
    setPick(id);
    setSheet(false);
    setFailed(null);
    setRedealt(true);
  };

  const start = async () => {
    if (pending || !shown || !open) return;
    const before = startStore.get();
    const at = startStore.dispatch({ type: "start", at: Date.now(), runId: loop.run?.id ?? null, userId });
    // Refused: a start is already pending (another screen's).
    if (at === before) return;
    setFailed(null);
    setStarting(shown);
    // The outcome goes to the store, not to this screen: the screen showing when it settles reacts to it. A user who
    // has left is not pulled back from wherever they went; one who came back sees it.
    try {
      const run = await enrol({ programId: shown.program.programId, state });
      startStore.dispatch({ type: "settle", outcome: { kind: "landed", runId: run.id } });
    } catch {
      const message = fill(np.startError, { program: shown.program.name });
      startStore.dispatch({ type: "settle", outcome: { kind: "failed", message } });
    }
  };

  const head = (
    <View className="gap-[16px]">
      <IconButton name="x" onPress={close} disabled={holding} accessibilityLabel={np.backA11y} />
      <Rise index={0}>
        <View className="gap-[4px]">
          {finished ? <ThemedText type="overline">{fill(np.overline, { program: finished })}</ThemedText> : null}
          <ThemedText ref={heading} type="display" accessibilityRole="header">
            {np.title}
          </ThemedText>
        </View>
      </Rise>
    </View>
  );

  const inert = pending || loading;
  const control = (
    <Rise index={1}>
      {/* Segmented takes no `disabled`: while inert it is one element, said as disabled, so a screen reader can
          neither reach a choice nor miss that it cannot (TalkBack's click skips hit testing; changeState guards). */}
      <View
        pointerEvents={inert ? "none" : "auto"}
        style={{ opacity: loading ? 0.5 : 1 }}
        accessible={inert}
        accessibilityRole={inert ? "radiogroup" : undefined}
        accessibilityLabel={inert ? `${np.stateLabel}, ${copy.onboarding.setup.stateOptions[state]}` : undefined}
        accessibilityState={inert ? { disabled: true } : undefined}
      >
        <Segmented<RelationshipState>
          label={np.stateLabel}
          options={STATES.map((v) => ({ value: v, label: copy.onboarding.setup.stateOptions[v] }))}
          value={state}
          onChange={changeState}
        />
      </View>
    </Rise>
  );

  const empty = !loading && !errored && shown === null;
  let body: ReactNode;
  if (loading) {
    body = (
      <SkeletonGroup label={copy.chrome.loadingLabel} className="gap-[16px]">
        <Skeleton className="h-[320px] w-full rounded-[22px]" />
      </SkeletonGroup>
    );
  } else if (errored) {
    body = (
      <StateView
        kind="error"
        heading={copy.chrome.genericErrorState.heading}
        body={copy.chrome.genericErrorState.body}
        // Every active query: the failure may be a program's sequences, not the programs.
        action={{ label: copy.chrome.retryCta, onPress: () => void qc.refetchQueries({ type: "active" }) }}
      />
    );
  } else if (shown === null) {
    body = <StateView kind="empty" heading={np.emptyState.heading} />;
  } else {
    body = (
      <View className="gap-[16px]">
        {/* A new state or pick is a new deal: the card remounts and rises again. */}
        <Rise key={`${state}:${shown.program.programId}`} index={2} pace={redealt ? "quick" : "full"}>
          <PickCard program={shown.program} reason={shown.reason} />
        </Rise>
        {failed ? <Notice text={failed} /> : null}
      </View>
    );
  }

  const foot = empty ? (
    <Button onPress={() => nav.goToday()}>{np.emptyState.cta}</Button>
  ) : (
    <>
      <Button onPress={() => void start()} haptic="press" loading={pending} disabled={loading || errored || !open}>
        {np.chooseCta}
      </Button>
      {!loading && !errored && choice.showLink ? (
        <LinkRow>
          <TextAction
            tone="quiet"
            disabled={pending}
            onPress={() => {
              if (!pending) setSheet(true);
            }}
          >
            {ps.otherProgramsCta}
          </TextAction>
        </LinkRow>
      ) : null}
    </>
  );

  // With a screen reader on, nothing waits: focus goes to the heading on landing.
  const held = !landed && !screenReader;
  return (
    <>
      <ScreenShell
        footer={
          <RiseHold held={held}>
            <Rise index={3}>
              <View className="gap-[4px]">{foot}</View>
            </Rise>
          </RiseHold>
        }
      >
        <RiseHold held={held}>
          {head}
          {control}
          {body}
        </RiseHold>
      </ScreenShell>
      <OtherProgramsSheet
        open={sheet && !loading && !errored}
        onClose={() => setSheet(false)}
        title={ps.otherProgramsTitle}
        rows={choice.rows}
        locked={choice.locked}
        onPick={pickOther}
      />
    </>
  );
}

/**
 * The recommended program (the lab's `nextPickR1`): the screen's one navy anchor, flat, since Start is pinned in
 * the foot. Its name, its one reason, the meta line, then the four stages, each with its effort bars and said with
 * its effort word.
 */
function PickCard({ program, reason }: { program: Program; reason: string }) {
  const copy = useCopy();
  const total = program.stages.length * STAGE_SIZE;
  return (
    <NavyCard>
      <View className="gap-[8px]">
        <ThemedText type="subhead">{program.name}</ThemedText>
        <ThemedText type="body" className="font-gabarito-medium">
          {reason}
        </ThemedText>
        <ThemedText type="meta">{fill(copy.today.programScreen.meta, { stages: program.stages.length, actions: total })}</ThemedText>
      </View>
      <View className="gap-[10px] border-t-2 border-navy-track pt-[14px] dark:border-navy-track-dark">
        {program.stages.map((s, i) => {
          const title = stageTitle(copy, i + 1, s.theme);
          return (
            <View
              key={i}
              accessible
              accessibilityLabel={spokenJoin([title, copy.chrome.effortLabels[s.intensity]])}
              className="flex-row items-center justify-between gap-[12px]"
            >
              <ThemedText className={`shrink ${objectType.link}`}>{title}</ThemedText>
              <EffortBars filled={EFFORT_FILLED[s.intensity]} tone="navy" />
            </View>
          );
        })}
      </View>
    </NavyCard>
  );
}
