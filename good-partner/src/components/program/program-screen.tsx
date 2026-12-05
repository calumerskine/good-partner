import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useAppNav } from "@/components/shell/nav";
import { useRegionHeading } from "@/components/stage/region";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { gaps } from "@/constants/copy-gaps/program";
import { useCopy } from "@/hooks/use-copy";
import { useLoop } from "@/hooks/use-loop";
import type { Program } from "@/utils/sanity/types/program";
import { programRows } from "./program-rows";
import { StageList } from "./stage-list";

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
  if (p.form === "locked") return null;
  return <LiveForm />;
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
      <IconButton name="back" onPress={() => nav.closeProgram()} accessibilityLabel={gaps.backA11y} />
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
          action={{ label: copy.chrome.retryCta, onPress: () => void qc.refetchQueries({ type: "active" }) }}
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
        <StateView kind="plain" heading={copy.chrome.genericErrorState.heading} />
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
          <Button onPress={() => nav.openPaywall("gate")}>{copy.today.locked.cta}</Button>
        ) : undefined
      }
    >
      {back}
      <View className="gap-[4px]">
        <ThemedText type="overline">{copy.today.programScreen.eyebrow}</ThemedText>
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
