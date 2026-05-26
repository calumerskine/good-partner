import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { rankPrograms, type RankedProgram } from "@/utils/scoring/match-program";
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

const MIN_PROGRAMS = 3;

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
  const [rankedPrograms, setRankedPrograms] = useState<RankedProgram[]>([]);
  const matchedProgram = answers.matchedProgram as Program | null | undefined;

  useEffect(() => {
    if (matched.current || !programs || programs.length === 0) return;
    matched.current = true;

    const dimensionScores =
      (answers.dimensionScores as DimensionScores) ?? ({} as DimensionScores);
    const blindspotDimension =
      (answers.blindspotDimension as string | null) ?? null;
    const openText = (answers.openText as string | null) ?? null;
    const relationshipState = (answers.relationship_state as string) ?? "";
    const livingSituation = (answers.living_situation as string | null) ?? null;

    const ranked = rankPrograms({
      dimensionScores: dimensionScores as Record<string, number>,
      relationshipState,
      programs,
    });

    setRankedPrograms(ranked);

    const topMatch = ranked[0]?.program ?? null;

    if (answers.matchedProgram === undefined) {
      onAnswer("matchedProgram", topMatch);

      saveSQLiteResults(db, {
        dimensionScores,
        blindspotDimension,
        openText,
        selectedProgramId: topMatch?.programId ?? null,
      }).catch((err) =>
        console.warn("Failed to update SQLite with program:", err),
      );

      supabase.auth
        .getUser()
        .then(({ data: { user } }) => {
          if (!user) return;
          saveSupabaseResults(user.id, {
            dimensionScores,
            blindspotDimension,
            livingSituation,
            relationshipState,
          }).catch((err) =>
            console.warn("Failed to save Supabase results:", err),
          );
          if (topMatch) {
            enrollInProgram(user.id, topMatch).catch((err) =>
              console.warn("Failed to enroll in program:", err),
            );
          }
        })
        .catch(() => {});
    }
  }, [programs]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelect = useCallback(
    (program: Program) => {
      onAnswer("matchedProgram", program);
      supabase.auth
        .getUser()
        .then(({ data: { user } }) => {
          if (!user) return;
          enrollInProgram(user.id, program).catch((err) =>
            console.warn("Failed to update enrollment:", err),
          );
        })
        .catch(() => {});
    },
    [onAnswer],
  );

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
  const displayPrograms = rankedPrograms.slice(0, Math.max(MIN_PROGRAMS, rankedPrograms.length));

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
      ) : (
        <>
          <FadeIn visible={visible}>
            <ThemedText type="subtitle" className="text-center">
              {step.title}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base}>
            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {displayPrograms.map(({ program, eligible }, index) => {
                const isSelected = matchedProgram?.programId === program.programId;
                const isBestMatch = index === 0 && eligible;
                return (
                  <Pressable
                    key={program.programId}
                    onPress={() => handleSelect(program)}
                    style={styles.card}
                    className={
                      isSelected
                        ? "bg-canvas-subtle dark:bg-canvas-subtle-dark"
                        : "bg-canvas dark:bg-canvas-dark"
                    }
                  >
                    <View style={styles.cardHeader}>
                      <ThemedText style={styles.cardName}>
                        {program.name}
                      </ThemedText>
                      {isBestMatch ? (
                        <ThemedText type="small" className="opacity-60">
                          Best match
                        </ThemedText>
                      ) : !eligible ? (
                        <ThemedText type="small" className="opacity-40">
                          Alternative
                        </ThemedText>
                      ) : null}
                    </View>
                    <ThemedText type="small" className="opacity-60">
                      {program.primaryDimension} · {program.supportingDimension}
                    </ThemedText>
                    <ThemedText type="small" className="opacity-40">
                      {program.weeks.length}{" "}
                      {program.weeks.length === 1 ? "week" : "weeks"}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>
          </FadeIn>
        </>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: {
    maxHeight: 420,
  },
  listContent: {
    gap: 8,
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 8,
    borderCurve: "continuous",
    gap: 4,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardName: {
    flex: 1,
    marginRight: 8,
  },
});
