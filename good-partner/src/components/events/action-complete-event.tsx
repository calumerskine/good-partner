import { useState } from "react";
import { View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { ThemedText } from "@/components/themed-text";
import { Pill } from "@/components/ui/pill";
import { Copy } from "@/constants/copy";
import { useTodayPage } from "@/hooks/use-pages";
import { fill } from "@/utils/fill";
import { saveReflection } from "@/utils/supabase/api/completions";
import type { ActionCompletePayload } from "@/utils/supabase/types/event-queue";
import type { ReflectionValue } from "@/utils/sanity/types/pages";
import { Celebration } from "./celebration";
import type { EventScreenProps } from "./event-screen-props";

export function ActionCompleteEvent({
  event,
  onDismiss,
  isLast,
}: EventScreenProps) {
  const page = useTodayPage();
  const payload = event.payload as ActionCompletePayload;

  const [selected, setSelected] = useState<ReflectionValue | null>(null);
  const reflect = useMutation({ mutationFn: saveReflection });

  const c = page.data;
  const state = c?.actionCompleteState;
  const vars = { day: payload.day_number };

  const options = c?.reflectionOptions?.length
    ? c.reflectionOptions
    : Copy.celebration.reflectionOptions;

  // Optimistic on purpose: the reflection is a nicety, and blocking the
  // celebration on a write — or bouncing the choice back out — would cost more
  // than the datum is worth. The next fetch of completions is the source of truth.
  const choose = (value: ReflectionValue) => {
    setSelected(value);
    reflect.mutate({
      programId: payload.program_id,
      dayNumber: payload.day_number,
      reflection: value,
    });
  };

  return (
    <Celebration
      numeral={String(payload.day_number)}
      heading={fill(
        state?.heading ?? Copy.celebration.actionComplete.heading,
        vars,
      )}
      body={fill(state?.body ?? Copy.celebration.actionComplete.body, vars)}
      cta={
        isLast
          ? (c?.celebrationFinalCta ?? Copy.celebration.finalCta)
          : (c?.celebrationContinueCta ?? Copy.celebration.continueCta)
      }
      onDismiss={onDismiss}
    >
      <View className="gap-3 border-t border-border dark:border-border-dark pt-5">
        <ThemedText
          type="labelMono"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {c?.reflectionPrompt ?? Copy.celebration.reflectionPrompt}
        </ThemedText>
        <View className="flex-row flex-wrap gap-2">
          {options.map((option) => (
            <Pill
              key={option.value}
              selected={selected === option.value}
              onPress={() => choose(option.value)}
            >
              {option.label}
            </Pill>
          ))}
        </View>
      </View>
    </Celebration>
  );
}
