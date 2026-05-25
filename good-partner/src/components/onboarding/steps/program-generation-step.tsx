import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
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
import type { StepScreenProps } from "../step-types";
import { Canvas } from "@shopify/react-native-skia";
import { NeuralNet } from "../neural-net";

// Total duration of the neural net animation — controls appear when it peaks
const LOADER_DURATION_MS = 10_000;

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
  const s = step;

  const db = useSQLiteContext();
  const { data: programs } = usePrograms();
  // Ref so the timer callback always sees the latest programs value, even if loaded after mount
  const programsRef = useRef(programs);
  programsRef.current = programs ?? programsRef.current;

  const messages = s.loadingMessages ?? [];

  const [visible, setVisible] = useState(true);
  const [msgIdx, setMsgIdx] = useState(0);
  const [msgVisible, setMsgVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const t = timers.current;

    if (messages.length > 1) {
      const window = LOADER_DURATION_MS * 1.3;
      const perMsg = Math.floor(window / messages.length);

      for (let i = 1; i < messages.length; i++) {
        const at = i * perMsg;
        // Fade out current message just before the switch
        t.push(
          setTimeout(() => setMsgVisible(false), at - Motion.duration.base),
        );
        // Switch index and fade in next message
        t.push(
          setTimeout(() => {
            setMsgIdx(i);
            setMsgVisible(true);
          }, at),
        );
      }
    }

    // Reveal controls and run matching after the full loader duration
    t.push(
      setTimeout(async () => {
        try {
          setControlsVisible(true);

          const dimensionScores = (answers.dimensionScores as DimensionScores) ?? {} as DimensionScores;
          const blindspotDimension = (answers.blindspotDimension as string | null) ?? null;
          const openText = (answers.openText as string | null) ?? null;
          // Keys match Sanity question.key convention (snake_case)
          const relationshipState = (answers.relationship_state as string) ?? "";
          const livingSituation = (answers.living_situation as string | null) ?? null;

          const currentPrograms = programsRef.current;
          if (!currentPrograms || currentPrograms.length === 0) {
            console.warn("Programs not loaded when matching — storing null");
            onAnswer("matchedProgram", null);
            return;
          }

          // Match program
          const matchedResult = matchProgram({
            dimensionScores: dimensionScores as Record<string, number>,
            relationshipState,
            programs: currentPrograms,
          });

          onAnswer("matchedProgram", matchedResult?.program ?? null);

          // Save to SQLite
          try {
            await saveSQLiteResults(db, {
              dimensionScores,
              blindspotDimension,
              openText,
              selectedProgramId: matchedResult?.program.programId ?? null,
            });
          } catch (err) {
            console.warn("Failed to save onboarding results to SQLite:", err);
          }

          // Save to Supabase if authenticated
          try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
              await saveSupabaseResults(user.id, {
                dimensionScores,
                blindspotDimension,
                livingSituation,
                relationshipState,
              });
              if (matchedResult?.program) {
                await enrollInProgram(user.id, matchedResult.program);
              }
            }
          } catch (err) {
            console.warn("Failed to save onboarding results to Supabase:", err);
          }
        } catch (err) {
          console.warn("Program matching failed:", err);
          onAnswer("matchedProgram", null);
        }
      }, LOADER_DURATION_MS),
    );

    return () => {
      t.forEach(clearTimeout);
      t.length = 0;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleNext = useCallback(() => {
    setVisible(false);
    setTimeout(onNext, Motion.duration.base);
  }, [onNext]);

  const handleBack = useCallback(() => {
    if (!onBack) return;
    setVisible(false);
    setTimeout(onBack, Motion.duration.base);
  }, [onBack]);

  return (
    <ScreenShell
      onNext={handleNext}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      showControls={controlsVisible && visible}
      background={
        <Canvas style={StyleSheet.absoluteFill}>
          <NeuralNet />
        </Canvas>
      }
    >
      {messages.length > 0 && (
        <FadeIn visible={msgVisible && visible} slide={false}>
          <ThemedText type="subtitle" className="text-center">
            {messages[msgIdx]}
          </ThemedText>
        </FadeIn>
      )}
    </ScreenShell>
  );
}
