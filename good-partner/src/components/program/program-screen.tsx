import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useAppNav } from "@/components/shell/nav";
import { useRegionHeading } from "@/components/stage/region";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Link, LinkRow } from "@/components/ui/link";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { gaps } from "@/constants/copy-gaps/program";
import { useCopy } from "@/hooks/use-copy";
import { useLoop } from "@/hooks/use-loop";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { fill } from "@/utils/fill";
import type { Program } from "@/utils/sanity/types/program";
import { FreeBlock } from "./free-block";
import { PROGRAM_SWAP } from "./motion";
import { previewRows, programRows } from "./program-rows";
import { ReasonCard } from "./reason-card";
import { StageList } from "./stage-list";

/** Actions in a stage. */
const STAGE_SIZE = 5;
/** A link that takes no press while Start is in flight. */
const DISABLED_OPACITY = 0.5;

export type ProgramScreenProps =
  | { form: "live" }
  | {
      form: "locked";
      program: Program;
      reason: string;
      starting?: boolean;
      /** Default true: the "other programs" link. */
      showOthers?: boolean;
      onStart(): void;
      onSeeOthers(): void;
    };

/**
 * The program screen (D §9), live on `board` or locked (onboarding step 7, the next-program screen). Draws its
 * own `ScreenShell` and pinned foot in both forms; the host wraps it in no scroll and publishes no footer.
 */
export function ProgramScreen(p: ProgramScreenProps): ReactNode {
  if (p.form === "locked")
    return (
      <LockedForm
        program={p.program}
        reason={p.reason}
        starting={p.starting ?? false}
        showOthers={p.showOthers ?? true}
        onStart={p.onStart}
        onSeeOthers={p.onSeeOthers}
      />
    );
  return <LiveForm />;
}

/**
 * The locked form (onboarding step 7, the lab's `screen(o)` at `program`; the next-program screen): the name,
 * its one reason in a card, the meta line, the four stages with stage 1 open and 2 to 4 locked in the
 * preview look; pinned, the free block, Start and See other programs. No price, no action, no state.
 *
 * A pick from the sheet changes `program`: the scroll is back at the top at once and the body fades in over
 * `PROGRAM_SWAP.fadeMs`. Reduce Motion: it is simply there.
 */
function LockedForm({
  program,
  reason,
  starting,
  showOthers,
  onStart,
  onSeeOthers,
}: {
  program: Program;
  reason: string;
  starting: boolean;
  showOthers: boolean;
  onStart(): void;
  onSeeOthers(): void;
}) {
  const copy = useCopy();
  const ps = copy.today.programScreen;
  const heading = useRegionHeading();
  const reduceMotion = useReduceMotion();
  // Whether the program on screen has changed since mount: only a change fades.
  const [shown, setShown] = useState(program.programId);
  const [changed, setChanged] = useState(false);
  if (program.programId !== shown) {
    setShown(program.programId);
    setChanged(true);
  }
  const total = program.stages.length * STAGE_SIZE;

  return (
    <ScreenShell
      // A new program is a new scroll, at its top.
      key={program.programId}
      footer={
        <>
          <FreeBlock text={ps.freeBlock} />
          <Button onPress={onStart} loading={starting} haptic="press">
            {ps.startCta}
          </Button>
          {showOthers ? (
            <LinkRow>
              <View
                pointerEvents={starting ? "none" : "auto"}
                style={starting ? { opacity: DISABLED_OPACITY } : undefined}
              >
                <Link
                  tone="quiet"
                  onPress={() => (starting ? undefined : onSeeOthers())}
                >
                  {ps.otherProgramsCta}
                </Link>
              </View>
            </LinkRow>
          ) : null}
        </>
      }
    >
      <Animated.View
        entering={
          changed && !reduceMotion
            ? FadeIn.duration(PROGRAM_SWAP.fadeMs)
            : undefined
        }
        className="gap-[24px]"
      >
        <View className="gap-[12px]">
          <View className="gap-[4px]">
            <ThemedText type="overline">{ps.eyebrow}</ThemedText>
            <ThemedText ref={heading} type="display" accessibilityRole="header">
              {program.name}
            </ThemedText>
          </View>
          <ReasonCard dimensionId={program.primaryDimension} reason={reason} />
          <ThemedText type="meta">
            {fill(ps.meta, { stages: program.stages.length, actions: total })}
          </ThemedText>
        </View>
        <StageList
          rows={previewRows()}
          stages={program.stages}
          form="locked"
          total={total}
        />
      </Animated.View>
    </ScreenShell>
  );
}

/**
 * The live form (the lab's `programBody`): the back icon in the content's first row, the program's name, its
 * four stages in the user's real state, and for a user without access the lock on 2 to 4 with "Continue my
 * program" pinned. No motion of its own: the camera pans it in, and it is opened often.
 */
function LiveForm() {
  const loop = useLoop();
  const nav = useAppNav();
  const copy = useCopy();
  const qc = useQueryClient();
  const heading = useRegionHeading();

  const back = (
    <View className="flex-row">
      <IconButton
        name="back"
        onPress={() => nav.closeProgram()}
        accessibilityLabel={gaps.backA11y}
      />
    </View>
  );

  if (loop.status === "loading")
    return (
      <ScreenShell>
        {back}
        <LiveSkeleton label={copy.chrome.loadingLabel} />
      </ScreenShell>
    );

  if (loop.status === "error")
    return (
      <ScreenShell>
        {back}
        <StateView
          kind="error"
          heading={copy.chrome.genericErrorState.heading}
          action={{
            label: copy.chrome.retryCta,
            onPress: () => void qc.refetchQueries({ type: "active" }),
          }}
        />
      </ScreenShell>
    );

  const run = loop.run;
  if (run === null) return <ScreenShell>{back}</ScreenShell>;

  const program = loop.program;
  if (program === null)
    return (
      <ScreenShell>
        {back}
        <StateView
          kind="plain"
          heading={copy.chrome.genericErrorState.heading}
        />
      </ScreenShell>
    );

  const { rows, anyLocked } = programRows({
    done: run.completions.map((c) => c.slot),
    view: loop.view,
    access: loop.access,
  });

  return (
    <ScreenShell
      footer={
        anyLocked ? (
          <Button onPress={() => nav.openPaywall("gate")}>
            {copy.today.locked.cta}
          </Button>
        ) : undefined
      }
    >
      {back}
      <View className="gap-[4px]">
        <ThemedText type="overline">
          {copy.today.programScreen.eyebrow}
        </ThemedText>
        <ThemedText ref={heading} type="display" accessibilityRole="header">
          {program.name}
        </ThemedText>
      </View>
      <StageList
        rows={rows}
        stages={program.stages}
        form="live"
        total={run.sequence.length}
        onPressDone={(n) => nav.openDoneAction({ runId: run.id, slot: n })}
      />
    </ScreenShell>
  );
}

/** The live form's shape while the loop loads: eyebrow, title, four stages. No foot. */
function LiveSkeleton({ label }: { label: string }) {
  return (
    <SkeletonGroup label={label} className="gap-[24px]">
      <View className="gap-[4px]">
        <Skeleton className="h-[14px] w-[96px]" />
        <Skeleton className="h-[32px] w-[220px]" />
      </View>
      <View className="gap-[20px]">
        {[1, 2, 3, 4].map((n) => (
          <View key={n} className="gap-[10px]">
            <Skeleton className="h-[20px] w-[180px]" />
            <Skeleton className="h-[14px] w-full" />
            <Skeleton className="h-[14px] w-[70%]" />
            <View className="flex-row gap-[10px]">
              {[1, 2, 3, 4, 5].map((t) => (
                <Skeleton key={t} className="h-[44px] flex-1" />
              ))}
            </View>
          </View>
        ))}
      </View>
    </SkeletonGroup>
  );
}
