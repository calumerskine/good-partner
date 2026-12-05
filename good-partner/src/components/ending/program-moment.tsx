import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, View, type Text } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import { useClip } from "@/components/stage/use-clip";
import { Confetti } from "@/components/table/confetti";
import { graphAt, momentCues, riseAt } from "@/components/table/program-pose";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { OnNavyProvider } from "@/components/ui/navy";
import { Notice } from "@/components/ui/notice";
import { ScoreDelta } from "@/components/ui/score-delta";
import { Spider } from "@/components/ui/spider";
import { Spinner } from "@/components/ui/spinner";
import { gaps } from "@/constants/copy-gaps/ending";
import { Motion } from "@/constants/motion";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useLoop } from "@/hooks/use-loop";
import { useMilestones } from "@/hooks/use-milestones";
import { usePrograms } from "@/hooks/use-programs";
import { Colors } from "@/theme";
import type { DimensionId } from "@/types/domain";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { daysTaken } from "@/utils/loop/position";
import { scores } from "@/utils/loop/scores";
import { MOMENT } from "./motion";
import { bonusStep, momentShows, programCompleteEvent } from "./rules";
import { StageSeals } from "./stage-seals";

/** The graph's largest size (the lab's 330), and the room the bonus line under it takes. */
const GRAPH_MAX = 330;
const BONUS_ROW = 32;
const TICKS = ["tick0", "tick1", "tick2", "tick3"] as const;

/**
 * The program moment (14 §4.2), after action 20: one of the two night screens. The stages done, the graph arriving
 * with the outline of where the program started, the bonus landing mint on the program's dimension, confetti once,
 * the title and the days. One button, Continue, and no close.
 */
export function ProgramMoment({ runId, onContinue }: { runId: string; onContinue(): void }): ReactNode {
  return <ProgramMomentContent runId={runId} onContinue={onContinue} />;
}

/**
 * The moment's screen. `initialAtRest` (the gallery) opens it at rest without playing it. Continue acknowledges
 * the run's `program_complete` (it resolves after the events refetch), then calls `onContinue` once.
 */
export function ProgramMomentContent({
  runId,
  onContinue,
  initialAtRest = false,
}: {
  runId: string;
  onContinue(): void;
  initialAtRest?: boolean;
}): ReactNode {
  const loop = useLoop();
  const programs = usePrograms();
  const config = useAppConfig();
  const copy = useCopy();
  const milestones = useMilestones();

  const run = loop.run?.id === runId ? loop.run : (loop.history.find((r) => r.id === runId) ?? null);
  const program = run ? (programs.data?.find((p) => p.programId === run.programId) ?? null) : null;
  const dimensions = config.data?.dimensions ?? null;
  const shows = momentShows({
    loop: loop.status,
    programsPending: programs.isPending,
    configPending: config.isPending,
    run: run !== null,
    program: program !== null,
    dimensions: dimensions !== null,
    baseline: loop.baseline !== null,
    scores: loop.scores !== null,
  });
  const ready = shows === "scene";
  // Only a pending query holds Continue; once settled, a scene that cannot be drawn leaves it live (review 1).
  const loading = shows === "waiting";

  // Everything the scene says, once it can be drawn.
  const view = (() => {
    if (!ready || !run || !program || !dimensions || !loop.baseline) return null;
    const primary: DimensionId = program.primaryDimension;
    const completedPrimaries = [...loop.history, ...(loop.run ? [loop.run] : [])]
      .filter((r) => r.status === "completed")
      .flatMap((r) => {
        const p = programs.data?.find((x) => x.programId === r.programId);
        return p ? [p.primaryDimension] : [];
      });
    const step = bonusStep({
      baseline: loop.baseline,
      completions: [...loop.history.flatMap((r) => r.completions), ...(loop.run?.completions ?? [])],
      steps: config.data?.scoreSteps ?? { perAction: 0, completionBonus: 0 },
      completedPrimaries,
      primary,
      score: scores,
    });
    const name = dimensions.find((d) => d.id === primary)?.name ?? primary;
    const days = daysTaken({
      programId: run.programId,
      enrolledOn: run.enrolledOn,
      sequence: [],
      completions: run.completions.map((c) => ({ slot: c.slot, dayKey: c.dayKey, dimension: c.dimension })),
    });
    const lines = copy.today.celebrationLines;
    const heading = run.completions.find((c) => c.slot === 20)?.celebrationLine ?? lines.programEnd[0] ?? "";
    const stats = days === null ? null : fill(lines.programEndStats, { n: 20, days });
    const graphLabel = fill(gaps.momentGraphA11y, { dimension: name, from: step.from, to: step.to });
    const themes = program.stages.map((s) => s.theme);
    return { step, name, heading, stats, graphLabel, themes, words: [heading, stats, graphLabel].filter(Boolean).join(". ") };
  })();

  const [landed, setLanded] = useState(initialAtRest);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const handed = useRef(false);
  const begun = useRef(initialAtRest);
  const cancelTriumph = useRef<(() => void) | null>(null);
  const title = useRef<Text>(null);

  const clip = useClip({
    duration: MOMENT.end,
    cues: momentCues(MOMENT),
    peaks: ["bonus"],
    guardMs: MOMENT.guard,
    startAtEnd: initialAtRest,
    onCue: (id) => {
      const tick = TICKS.indexOf(id as (typeof TICKS)[number]);
      if (tick >= 0) haptics.tick(tick as 0 | 1 | 2 | 3);
      else if (id === "bonus") {
        setLanded(true);
        cancelTriumph.current?.();
        cancelTriumph.current = haptics.triumph();
      }
    },
  });
  const t = clip.t;

  // A screen that leaves inside the triumph's gap must not buzz after.
  useEffect(() => () => cancelTriumph.current?.(), []);

  // Once: the moment plays the first time it can be drawn, and the title is read with the stats and the graph.
  const words = view?.words ?? null;
  useEffect(() => {
    if (words === null || begun.current) return;
    begun.current = true;
    clip.play();
    if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, "focus");
    AccessibilityInfo.announceForAccessibility(words);
  }, [words, clip]);

  const titleStyle = useAnimatedStyle(() => {
    const p = riseAt(t.get(), MOMENT.title.at, MOMENT.title.ms, MOMENT.title.rise, Motion.bezier.out);
    return { opacity: p.opacity, transform: [{ translateY: p.y }] };
  });
  const graphStyle = useAnimatedStyle(() => {
    const p = graphAt(t.get(), MOMENT, Motion.spring.bounce);
    return { opacity: p.opacity, transform: [{ scale: p.scale }] };
  });
  const bonusStyle = useAnimatedStyle(() => {
    const b = MOMENT.bonusLine;
    const p = riseAt(t.get(), b.at, b.ms, b.rise, Motion.bezier.out);
    return { opacity: p.opacity, transform: [{ translateY: p.y }] };
  });

  const next = async () => {
    if (busy || handed.current || clip.guarded()) return;
    clip.halt();
    setBusy(true);
    setFailed(false);
    try {
      const id = programCompleteEvent(milestones.pending, runId);
      if (id) await milestones.acknowledge([id]);
      handed.current = true;
      onContinue();
    } catch {
      haptics.warn();
      // Not left half-drawn behind the notice: at rest, the bonus landed.
      clip.skip();
      setLanded(true);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    if (clip.playing && !clip.guarded()) clip.skip();
  };

  const foot = (
    <View className="gap-[12px]">
      {failed ? <Notice text={gaps.continueError} /> : null}
      <Button onPress={() => void next()} loading={loading || busy}>
        {copy.today.programEnd.continueCta}
      </Button>
    </View>
  );

  if (view === null || !run || !program || !dimensions || !loop.scores) {
    return (
      <FullScreenFrame night footer={<OnNavyProvider value>{foot}</OnNavyProvider>}>
        <OnNavyProvider value>
          <View className="flex-1 items-center justify-center">
            {loading ? <Spinner color={Colors.light.navyInk} /> : null}
          </View>
        </OnNavyProvider>
      </FullScreenFrame>
    );
  }

  const { step, name, heading, stats, graphLabel, themes } = view;
  const size = Math.max(0, Math.min(GRAPH_MAX, area.w, area.h - BONUS_ROW));

  return (
    <FullScreenFrame night footer={<OnNavyProvider value>{foot}</OnNavyProvider>}>
      <OnNavyProvider value>
        <Pressable accessible={false} onPress={skip} className="flex-1">
          {clip.playing && !clip.reduced ? (
            <Confetti t={t} shape={MOMENT} dimensionIds={dimensions.map((d) => d.id)} />
          ) : null}
          <View className="flex-1 gap-[20px] px-5 pb-[8px]" style={{ zIndex: 1 }}>
            <View className="gap-[12px]">
              <ThemedText type="overline">{program.name}</ThemedText>
              <StageSeals
                t={t}
                shape={MOMENT}
                themes={themes}
                label={fill(gaps.stagesDoneA11y, { count: themes.length, names: themes.join(", ") })}
              />
            </View>
            <View
              className="flex-1 items-center justify-center gap-[4px]"
              onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
            >
              {size > 0 ? (
                <Animated.View style={graphStyle}>
                  <Spider
                    dimensions={dimensions.map((d) => ({ id: d.id, name: d.name }))}
                    scores={loop.scores}
                    size={size}
                    labels
                    printed
                    ghost={run === loop.run ? loop.startScores : null}
                    step={step}
                    active={landed}
                    night
                    accessibilityLabel={graphLabel}
                  />
                </Animated.View>
              ) : null}
              <Animated.View style={bonusStyle}>
                <ScoreDelta name={name} from={step.from} to={step.to} tone="mint" play={initialAtRest ? undefined : landed} />
              </Animated.View>
            </View>
            <Animated.View className="items-center gap-[8px]" style={titleStyle}>
              <ThemedText ref={title} type="display" accessibilityRole="header" className="text-center">
                {heading}
              </ThemedText>
              {stats ? (
                <ThemedText type="meta" className="text-center">
                  {stats}
                </ThemedText>
              ) : null}
            </Animated.View>
          </View>
        </Pressable>
      </OnNavyProvider>
    </FullScreenFrame>
  );
}
