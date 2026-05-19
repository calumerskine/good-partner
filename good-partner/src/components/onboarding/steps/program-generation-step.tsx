import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import { FadeIn } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import type { StepScreenProps } from "../step-types";
import { Canvas } from "@shopify/react-native-skia";
import { NeuralNet } from "../neural-net";

// Total duration of the neural net animation — controls appear when it peaks
const LOADER_DURATION_MS = 10_000;

export function ProgramGenerationStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== "programGenerationStep") return null;
  const s = step;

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

    // Reveal controls after the full loader duration
    t.push(setTimeout(() => setControlsVisible(true), LOADER_DURATION_MS));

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

  console.log({ messages });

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
