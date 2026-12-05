import { View } from "react-native";
import { objectType, ThemedText } from "@/components/themed-text";
import { cn } from "@/utils/cn";

/**
 * Stage 1 is free, said in lavender above Start (the lab's `freeBlockR1`, round 4 §1). 14/20 semibold: the
 * link style a size down, a control-style label inside a part, as the lab draws it.
 */
export function FreeBlock({ text }: { text: string }) {
  return (
    <View className="rounded-[14px] bg-accent-soft px-[14px] py-[10px] dark:bg-accent-soft-dark">
      <ThemedText
        className={cn(
          objectType.link,
          "text-[14px] text-center text-accent dark:text-accent-dark",
        )}
      >
        {text}
      </ThemedText>
    </View>
  );
}
