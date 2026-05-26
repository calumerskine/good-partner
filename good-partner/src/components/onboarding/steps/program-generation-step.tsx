import { useCallback, useEffect, useRef, useState } from "react";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { matchProgram } from "@/utils/scoring/match-program";
import { saveOnboardingResults as saveSQLiteResults } from "@/utils/sqlite/onboarding";
import {
  saveOnboardingResults as saveSupabaseResults,
  enrollInProgram,
} from "@/utils/supabase/api/onboarding";
import { supabase } from "@/utils/supabase/client";
import type { DimensionScores } from "@/utils/supabase/types/database";
import { usePrograms } from "@/hooks/use-programs";
import { useSQLiteContext } from "expo-sqlite";
import type { StepScreenProps } from "../step-types";
import type { Program } from "@/utils/sanity/types/program";

export function ProgramGenerationStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "programGenerationStep") return null;

  const db = useSQLiteContext();
  const { data: programs } = usePrograms();
  const matched = useRef(false);

  const [visible, setVisible] = useState(true);
  const matchedProgram = answers.matchedProgram as Program | null | undefined;

  useEffect(() => {
    if (matched.current || !programs || programs.length === 0) return;
    matched.current = true;

    if (answers.matchedProgram !== undefined) return;

    const dimensionScores = (answers.dimensionScores as DimensionScores) ?? ({} as DimensionScores);
    const blindspotDimension = (answers.blindspotDimension as string | null) ?? null;
    const openText = (answers.openText as string | null) ?? null;
    const relationshipState = (answers.relationship_state as string) ?? "";
    const livingSituation = (answers.living_situation as string | null) ?? null;

    const result = matchProgram({
      dimensionScores: dimensionScores as Record<string, number>,
      relationshipState,
      programs,
    });

    onAnswer("matchedProgram", result?.program ?? null);

    saveSQLiteResults(db, {
      dimensionScores,
      blindspotDimension,
      openText,
      selectedProgramId: result?.program.programId ?? null,
    }).catch((err) => console.warn("Failed to update SQLite with program:", err));

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      saveSupabaseResults(user.id, { dimensionScores, blindspotDimension, livingSituation, relationshipState })
        .catch((err) => console.warn("Failed to save Supabase results:", err));
      if (result?.program) {
        enrollInProgram(user.id, result.program)
          .catch((err) => console.warn("Failed to enroll in program:", err));
      }
    }).catch(() => {});
  }, [programs]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  const isLoading = matchedProgram === undefined;

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      showControls={!isLoading && visible}
    >
      {isLoading ? (
        <FadeIn visible={visible}>
          <ThemedText type="subtitle" className="text-center">
            Finding your program…
          </ThemedText>
        </FadeIn>
      ) : matchedProgram ? (
        <>
          <FadeIn visible={visible}>
            <ThemedText type="subtitle" className="text-center">
              {step.title}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base}>
            <ThemedText type="title" className="text-center">
              {matchedProgram.name}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
            <ThemedText className="opacity-60">
              Primary focus: {matchedProgram.primaryDimension}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * 3}>
            <ThemedText className="opacity-60">
              Supporting: {matchedProgram.supportingDimension}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * 4}>
            <ThemedText className="opacity-60">
              {matchedProgram.weeks.length} {matchedProgram.weeks.length === 1 ? "week" : "weeks"}
            </ThemedText>
          </FadeIn>
        </>
      ) : (
        <FadeIn visible={visible}>
          <ThemedText type="subtitle" className="text-center">
            {step.title}
          </ThemedText>
        </FadeIn>
      )}
    </ScreenShell>
  );
}
