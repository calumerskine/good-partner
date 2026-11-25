import { useState } from "react";
import { View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Animated from "react-native-reanimated";
import { CascadePill, usePromptFade } from "@/components/table/cascade";
import { Plaque, type PlaqueCounter } from "@/components/table/plaque";
import { ThemedText } from "@/components/themed-text";
import { Pill } from "@/components/ui/pill";
import type { ReflectionOption, ReflectionValue } from "@/utils/sanity/types/pages";
import {
  completedActionsQueryKey,
  reflectionCountsQueryKey,
  saveReflection,
} from "@/utils/supabase/api/completions";
import type { CompletedAction } from "@/utils/supabase/types/completions";

type ActionEndProps = {
  programId: number;
  day: number;
  title: string;
  body: string;
  counters: readonly [PlaqueCounter, PlaqueCounter];
  prompt: string;
  options: readonly ReflectionOption[];
};

/**
 * `celebrate-action` at rest, in the slot the dealt card left on Today: the
 * plaque, then "How did that feel?" and its pills (`.celbox`). The tile above
 * is already mint and the counters already read one more. The footer's
 * Continue is the scene's.
 *
 * A pick is taken on its press (the pill fires `select` on press-in) and
 * saved; a failed save shows nothing — the reflection is a nicety, and the day
 * is kept either way. A saved one is written into the completions cache, so
 * the kept-day sheet shows it without a refetch.
 */
export function ActionEnd({ programId, day, title, body, counters, prompt, options }: ActionEndProps) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<ReflectionValue | null>(null);
  const reflect = useMutation({
    mutationFn: saveReflection,
    onSuccess: (_, input) => {
      queryClient.setQueryData<CompletedAction[]>(completedActionsQueryKey(input.programId), (old) =>
        old?.map((c) => (c.dayNumber === input.dayNumber ? { ...c, reflection: input.reflection } : c)),
      );
      // Profile's "how it's felt" counts this one.
      void queryClient.invalidateQueries({ queryKey: reflectionCountsQueryKey });
    },
  });

  // Under the cascade the prompt fades in and the pills are dealt; at rest, here.
  const promptStyle = usePromptFade();

  const choose = (value: ReflectionValue) => {
    if (value === selected) return;
    setSelected(value);
    reflect.mutate({ programId, dayNumber: day, reflection: value });
  };

  return (
    <View className="gap-[18px]">
      <Plaque title={title} body={body} counters={counters} />
      <View className="items-center gap-[10px]">
        <Animated.View style={promptStyle}>
          <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
            {prompt}
          </ThemedText>
        </Animated.View>
        <View className="flex-row flex-wrap justify-center gap-[8px]">
          {options.map((o, i) => (
            <CascadePill key={o.value} index={i}>
              <Pill selected={selected === o.value} onPress={() => choose(o.value)}>
                {o.label}
              </Pill>
            </CascadePill>
          ))}
        </View>
      </View>
    </View>
  );
}
