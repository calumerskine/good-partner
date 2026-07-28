import { useState } from "react";
import { View } from "react-native";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react-native";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { Copy } from "@/constants/copy";
import { TokenHex } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useTodayPage } from "@/hooks/use-pages";
import { fill } from "@/utils/fill";
import { saveReflection } from "@/utils/supabase/api/completions";
import type { ActionCompletePayload } from "@/utils/supabase/types/event-queue";
import type { ReflectionValue } from "@/utils/sanity/types/pages";
import type { EventScreenProps } from "./event-screen-props";

export function ActionCompleteEvent({
  event,
  onDismiss,
  isLast,
}: EventScreenProps) {
  const scheme = useColorScheme();
  const tokens = scheme === "dark" ? TokenHex.dark : TokenHex.light;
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
    <Screen padding={{ top: 32, x: 24, bottom: 24 }}>
      <View className="flex-1 items-center justify-center gap-8">
        <View className="items-center gap-4">
          <View className="rounded-full bg-success-soft dark:bg-success-soft-dark p-5">
            <CheckCircle2 size={48} color={tokens.success} />
          </View>
          <ThemedText type="cardTitle" className="text-center">
            {fill(
              state?.heading ?? Copy.celebration.actionComplete.heading,
              vars,
            )}
          </ThemedText>
          <ThemedText className="text-content-muted dark:text-content-muted-dark text-center">
            {fill(state?.body ?? Copy.celebration.actionComplete.body, vars)}
          </ThemedText>
        </View>

        <View className="items-center gap-3">
          <ThemedText
            type="smallBold"
            className="text-content-muted dark:text-content-muted-dark text-center"
          >
            {c?.reflectionPrompt ?? Copy.celebration.reflectionPrompt}
          </ThemedText>
          <View className="flex-row flex-wrap items-center justify-center gap-2">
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
      </View>

      <Button onPress={onDismiss}>
        {isLast
          ? (c?.celebrationFinalCta ?? Copy.celebration.finalCta)
          : (c?.celebrationContinueCta ?? Copy.celebration.continueCta)}
      </Button>
    </Screen>
  );
}
