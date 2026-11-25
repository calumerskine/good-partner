import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import { AccessibilityInfo, BackHandler, View } from "react-native";
import { Rise, RiseHold } from "@/components/animation";
import { FieldError } from "@/components/onboarding/inputs/field";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import {
  AlternativeRow,
  LockedRow,
  matchReason,
  ProgramHero,
} from "@/components/program/program-offer";
import { useRegionHeading } from "@/components/stage/region";
import { useStage } from "@/components/stage/stage";
import { StateView } from "@/components/state-view";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { IconButton } from "@/components/ui/icon-button";
import { Ledge } from "@/components/ui/ledge";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { Copy } from "@/constants/copy";
import { useAppConfig, useChrome } from "@/hooks/use-app-config";
import { useAuth } from "@/hooks/use-auth";
import { useCompletedPrograms } from "@/hooks/use-completed-programs";
import { useOnboardingFlow } from "@/hooks/use-onboarding-steps";
import { useTodayPage } from "@/hooks/use-pages";
import { useProfileRow } from "@/hooks/use-profile-row";
import { usePrograms } from "@/hooks/use-programs";
import { useScreenReader } from "@/hooks/use-screen-reader";
import { cn } from "@/utils/cn";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { computeCurrentDayInfo } from "@/utils/program/compute-day";
import { actionQueryKey, fetchAction } from "@/utils/sanity/api/action";
import type { AppDimension } from "@/utils/sanity/types/app-config";
import type { ResultsStep } from "@/utils/sanity/types/onboarding";
import type { Program, RelationshipState } from "@/utils/sanity/types/program";
import { programOffer, rankPrograms, type ProgramOffer } from "@/utils/scoring/match-program";
import { weakestTwo } from "@/utils/scoring/weakest";
import { completedActionsQueryKey, fetchCompletedActions } from "@/utils/supabase/api/completions";
import {
  completedProgramsQueryKey,
  startNextProgram,
} from "@/utils/supabase/api/next-program";
import { toRelationshipState } from "@/utils/supabase/api/onboarding";
import { profileRowQueryKey } from "@/utils/supabase/api/profile";
import {
  latestProgramQueryKey,
  userProgressQueryKey,
} from "@/utils/supabase/api/user-progress";
import { FAMILY } from "@/utils/theme/family";
import { todayCopy, type TodayCopy } from "./today-controller";

/** The UI capture gallery only: the screen as a failed start leaves it. */
export type NextProgramCapture = { startFailed?: boolean };

type StateOption = { value: RelationshipState; label: string };

type NextCopy = TodayCopy["nextProgram"];

/** What the offer's rows say about why a program fits. */
type Reasons = {
  dimensions: AppDimension[];
  weakest: { id: string }[];
  templates: { weakest: string; fallback: string };
};

/**
 * What the next-program screen reads that Today does not, read while Today
 * shows the finished program (`on`), so the screen's first entry opens on its
 * content rather than its skeleton. Observers, not one-off prefetches: the
 * data is kept while Today waits on "Choose your next program". Nothing here
 * is read back, so the caller never re-renders for it.
 */
export function usePrefetchNextProgram(on: boolean): void {
  useCompletedPrograms({ enabled: on });
  useOnboardingFlow({ enabled: on });
  useProfileRow({ enabled: on });
}

/**
 * "Your next program" (Decision 3): the region above Today, reached from the
 * finished program's "Choose your next program".
 *
 * One screen: the back icon, "After {program}" over the title, the
 * relationship as it is now (the quiz's own `relationship_state` options,
 * preselected from the profile), and under it the offer — the best match as
 * the navy card, up to two others under "Or start with", and the programs a
 * lock still holds back. With nothing left to offer for the answer, the empty
 * state takes the offer's place and the control stays above it.
 *
 * The answer is local until a program is started: `startNextProgram` saves it
 * with the enrolment. The region is not kept (`Region`), so each entry from
 * Today starts again from the profile's answer.
 *
 * Motion: on entry the blocks rise in the results step's order (the full
 * `content-rise`, once per program), held until the camera has landed so the
 * show plays on arrival rather than under the pan (`RiseHold`). A changed
 * answer re-deals only the offer, quickly (`Rise` `quick`: within 300 ms, no
 * landing beat), because it may be flipped several times. Under Reduce Motion
 * the move is a cut and both are the Fade.
 */
export function NextProgramRegion({
  onDone,
  capture,
}: {
  /** Back to Today: the back icon, the empty state's button, or a started program. */
  onDone: () => void;
  capture?: NextProgramCapture;
}) {
  const stage = useStage();
  const active = stage.region === "next";
  // The camera is on this region and at rest: the entry deal may play.
  const landed = active && stage.leaving === null;
  const screenReader = useScreenReader();
  const heading = useRegionHeading();
  const chrome = useChrome();
  const page = useTodayPage();
  const config = useAppConfig();
  const flow = useOnboardingFlow();
  const programsQ = usePrograms();
  const completedQ = useCompletedPrograms();
  const row = useProfileRow();
  const userId = useAuth().session?.user?.id;
  const queryClient = useQueryClient();
  // Null until the user changes it: the profile's answer shows through.
  const [chosen, setChosen] = useState<RelationshipState | null>(null);
  // Once the answer has changed, the offer re-deals at the quick pace.
  const [redealt, setRedealt] = useState(false);

  const copy = todayCopy(page.data ?? undefined).nextProgram;

  const start = useMutation({
    mutationFn: startNextProgram,
    // Awaited before the mutation leaves `pending`, so the button stays loading
    // and the control disabled until Today already holds the new program: the
    // camera pans down onto its first run, not onto the finished board.
    onSuccess: async (_, input) => {
      // Day 1's action, keyed and fetched as Today's own (`useAction`).
      const day1 = computeCurrentDayInfo(1, input.program).actionId;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: userProgressQueryKey }),
        queryClient.invalidateQueries({ queryKey: latestProgramQueryKey }),
        queryClient.invalidateQueries({ queryKey: completedProgramsQueryKey }),
        queryClient.invalidateQueries({ queryKey: profileRowQueryKey(input.userId) }),
        // Today waits for the program's completions; with none cached it would
        // meet the pan as its skeleton (as the wizard's hand-off once did).
        queryClient.prefetchQuery({
          queryKey: completedActionsQueryKey(input.program.programId),
          queryFn: () => fetchCompletedActions(input.program.programId),
        }),
        // …and for the open day's action: without it Today goes
        // program-complete → skeleton → first-run under the pan.
        day1
          ? queryClient.prefetchQuery({
              queryKey: actionQueryKey(day1),
              queryFn: () => fetchAction(day1),
            })
          : null,
      ]);
      onDone();
    },
    onError: (_, input) => {
      haptics.warn();
      AccessibilityInfo.announceForAccessibility(
        fill(copy.startError, { program: input.program.name }),
      );
    },
  });
  const pending = start.isPending;

  // Each entry from Today starts from the profile's answer, at the full deal.
  // The region unmounts once the camera has left it, which usually does this;
  // the latch covers a return while it is still leaving (still mounted).
  const [entered, setEntered] = useState(active);
  if (entered !== active) {
    setEntered(active);
    if (active) {
      setChosen(null);
      setRedealt(false);
    }
  }
  // …and a failed start from the last visit is not this visit's.
  const resetStart = start.reset;
  useEffect(() => {
    if (active) resetStart();
  }, [active, resetStart]);

  // Android's hardware back does what the icon does, while this is on camera.
  const onHardwareBack = useEffectEvent(() => {
    if (!pending) onDone();
    return true;
  });
  useEffect(() => {
    if (!active) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", onHardwareBack);
    return () => sub.remove();
  }, [active]);

  const steps = flow.data?.steps ?? [];
  const results = steps.find((s): s is ResultsStep => s._type === "resultsStep");
  const question = steps
    .flatMap((s) => (s._type === "quizStep" ? (s.questions ?? []) : []))
    .find((q) => q.key === "relationship_state");
  // Only the three known values: anything else would match no program.
  const options: StateOption[] = (question?.options ?? []).flatMap((o) => {
    const value = toRelationshipState(o.value);
    return value ? [{ value, label: o.label }] : [];
  });

  const programs = programsQ.data ?? [];
  const completed = completedQ.data ?? { ids: [] };
  const scores: Record<string, number> = row.data?.dimension_scores ?? {};
  const state = chosen ?? row.data?.relationship_state ?? null;
  const last = programs.find((p) => p.programId === completed.last);

  const r = Copy.results;
  const reasons: Reasons = {
    dimensions: config.data?.dimensions ?? [],
    weakest: weakestTwo(scores, config.data?.dimensions ?? []),
    templates: {
      weakest: results?.matchReasonWeakest ?? r.matchReasonWeakest,
      fallback: results?.matchReasonDefault ?? r.matchReasonDefault,
    },
  };

  const offer: ProgramOffer | null = state
    ? programOffer(
        rankPrograms({
          dimensionScores: scores,
          relationshipState: state,
          programs,
          completedProgramIds: completed.ids,
          // jsonb hands the scores back shortest key first: ties break in
          // config order instead, as `weakestTwo` breaks them for the copy.
          order: reasons.dimensions.map((d) => d.id),
        }),
        { alternatives: 2, after: last?.nextPrograms ?? [] },
      )
    : null;

  // Only a read with nothing to show: a background refetch that fails over
  // data already here keeps the screen.
  const loadFailed = (q: { isError: boolean; data: unknown }) => q.isError && q.data === undefined;
  const failed = [programsQ, completedQ, row, flow, config].some(loadFailed);
  const loading = [programsQ, completedQ, row, flow, config].some((q) => q.isLoading);
  const retry = () => {
    for (const q of [programsQ, completedQ, row, flow, config]) {
      if (q.isError) void q.refetch();
    }
  };

  const choose = (program: Program) => {
    if (pending || !state || !userId) return;
    // In the capture gallery the sandbox blocks the write (every mutation
    // throws before it runs), so a press there shows the error state.
    start.mutate({ userId, program, relationshipState: state });
  };

  const select = (value: RelationshipState) => {
    if (pending || value === state) return;
    setChosen(value);
    setRedealt(true);
    // A failure belongs to the offer it was tried on.
    start.reset();
  };

  const back = () => {
    if (!pending) onDone();
  };

  const failedProgram = start.isError
    ? start.variables?.program
    : capture?.startFailed && start.isIdle
      ? offer?.best?.program
      : undefined;
  const startError = failedProgram
    ? fill(copy.startError, { program: failedProgram.name })
    : undefined;

  return (
    <ScreenShell>
      {/* With a screen reader on, nothing waits: focus goes to the heading on
          landing, and a heading still unseen there would not take it. */}
      <RiseHold held={!landed && !screenReader}>
        <View className="gap-[16px]">
          <IconButton
            name="back"
            onPress={back}
            // Back waits for a start in flight, like Android's back.
            disabled={pending}
            accessibilityLabel={copy.backA11y}
          />
          <Rise index={0}>
            <View className="gap-[4px]">
              {last ? (
                <ThemedText
                  type="overline"
                  className="text-content-muted dark:text-content-muted-dark"
                >
                  {fill(copy.overline, { program: last.name })}
                </ThemedText>
              ) : null}
              <ThemedText ref={heading} type="display" accessibilityRole="header">
                {copy.title}
              </ThemedText>
            </View>
          </Rise>
        </View>

        {failed ? (
          <Rise index={1}>
            <Card>
              <StateView
                kind="error"
                heading={chrome.genericError.heading}
                body={chrome.genericError.body}
                action={{ label: chrome.retry, onPress: retry }}
              />
            </Card>
          </Rise>
        ) : loading ? (
          <SkeletonGroup label={chrome.loading} className="gap-[24px]">
            <Skeleton className="h-[84px] w-full rounded-[16px]" />
            <Skeleton className="h-[300px] w-full rounded-[22px]" />
            <Skeleton className="h-[72px] w-full rounded-[16px]" />
          </SkeletonGroup>
        ) : (
          <>
            {options.length > 0 ? (
              <Rise index={1}>
                <StateControl
                  label={copy.stateLabel}
                  options={options}
                  value={state}
                  disabled={pending}
                  onChange={select}
                />
              </Rise>
            ) : null}
            {offer ? (
              <Offer
                // A new answer is a new deal: the offer remounts and rises again.
                key={state ?? "none"}
                offer={offer}
                pace={redealt ? "quick" : "full"}
                copy={copy}
                results={results}
                reasons={reasons}
                doneCount={completed.ids.length}
                pendingId={pending ? (start.variables?.program.programId ?? null) : null}
                failedId={failedProgram?.programId ?? null}
                startError={startError}
                onChoose={choose}
                onDone={onDone}
              />
            ) : null}
          </>
        )}
      </RiseHold>
    </ScreenShell>
  );
}

/**
 * "Your relationship now": the quiz's three answers as one row of pieces
 * (`lab-seg`). A pick is `select-mark` on a piece with no marker — the frame
 * and slab turn lavender on the press frame, the label takes the action ink —
 * with the `select` haptic, only when the answer changes. Disabled while a
 * program is being started.
 */
function StateControl({
  label,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  options: StateOption[];
  value: RelationshipState | null;
  disabled: boolean;
  onChange: (value: RelationshipState) => void;
}) {
  return (
    <View className="gap-[10px]">
      <ThemedText type="label" className="font-gabarito-bold">
        {label}
      </ThemedText>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        className="flex-row gap-[8px]"
      >
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <Ledge
              key={o.value}
              className="flex-1"
              selected={selected}
              disabled={disabled}
              onPress={() => onChange(o.value)}
              haptic={selected ? "none" : "select"}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              accessibilityLabel={o.label}
              faceClassName="items-center justify-center px-[6px] py-[14px]"
            >
              <ThemedText
                type="label"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                className={cn(
                  "text-center",
                  selected && cn(FAMILY.action.inkText, "font-gabarito-semi-bold"),
                )}
              >
                {o.label}
              </ThemedText>
            </Ledge>
          );
        })}
      </View>
    </View>
  );
}

/**
 * The offer for one answer, dealt as a unit: the best match (no Preview — the
 * home stage has no overview to open), the others, then the locked programs.
 * A failed start shows under the piece that was pressed. With no best match,
 * the empty state in its place.
 *
 * `full` deals it after the heading and the control (indexes 2–4, as the
 * results step deals its program part); `quick` re-deals it in place from 0.
 */
function Offer({
  offer,
  pace,
  copy,
  results,
  reasons,
  doneCount,
  pendingId,
  failedId,
  startError,
  onChoose,
  onDone,
}: {
  offer: ProgramOffer;
  pace: "full" | "quick";
  copy: NextCopy;
  results: ResultsStep | undefined;
  reasons: Reasons;
  doneCount: number;
  /** The program being started, while the write is in flight. */
  pendingId: number | null;
  /** The program whose start failed: its piece carries `startError`. */
  failedId: number | null;
  startError: string | undefined;
  onChoose: (program: Program) => void;
  onDone: () => void;
}) {
  const at = pace === "quick" ? 0 : 2;
  const r = Copy.results;
  const why = (program: Program) =>
    matchReason(program, reasons.dimensions, reasons.weakest, reasons.templates);
  const { best, alternatives, locked } = offer;
  // Under the row that was pressed; under the best match when that is the one
  // (or, should the failed program have left the offer, as the one in view).
  const failedRow = alternatives.some((a) => a.program.programId === failedId);
  const errorFor = (id: number) => (failedId === id ? startError : undefined);

  if (!best) {
    return (
      <Rise index={at} pace={pace}>
        <Card>
          <StateView
            kind="empty"
            heading={copy.emptyState.heading}
            body={copy.emptyState.body}
            action={{ label: copy.emptyState.cta, onPress: onDone }}
          />
        </Card>
      </Rise>
    );
  }

  return (
    <>
      <Rise index={at} pace={pace}>
        <View>
          <ProgramHero
            // Nothing is carried to or from this screen: no `CarrySlot`s, so
            // the card cannot be found by, or hidden for, another carry.
            carry={false}
            program={best.program}
            bestMatch={best.eligible}
            bestMatchLabel={results?.bestMatchLabel ?? r.bestMatchLabel}
            reason={why(best.program)}
            chooseLabel={copy.chooseCta}
            loading={pendingId === best.program.programId}
            onChoose={() => onChoose(best.program)}
          />
          <FieldError message={failedRow ? undefined : startError} />
        </View>
      </Rise>
      {alternatives.length > 0 ? (
        <Rise index={at + 1} pace={pace}>
          <View className="gap-[12px]">
            <ThemedText
              type="overline"
              className="text-content-muted dark:text-content-muted-dark"
            >
              {results?.alternativesLabel ?? r.alternativesLabel}
            </ThemedText>
            {alternatives.map((alt) => (
              <View key={alt.program.programId}>
                <AlternativeRow
                  program={alt.program}
                  reason={why(alt.program)}
                  loading={pendingId === alt.program.programId}
                  onPress={() => onChoose(alt.program)}
                />
                <FieldError message={errorFor(alt.program.programId)} />
              </View>
            ))}
          </View>
        </Rise>
      ) : null}
      {locked.length > 0 ? (
        <Rise index={at + 2} pace={pace}>
          <View className="gap-[12px]">
            {locked.map((l) => {
              // GROQ hands back null for an unset lock.
              const count = (l.program.minCompletedPrograms ?? 0) - doneCount;
              return (
                <LockedRow
                  key={l.program.programId}
                  program={l.program}
                  label={
                    count === 1
                      ? copy.lockedLabelOne
                      : fill(copy.lockedLabelOther, { count })
                  }
                />
              );
            })}
          </View>
        </Rise>
      ) : null}
    </>
  );
}
