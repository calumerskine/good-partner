import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { cn } from "@/utils/cn";
import { fill } from "@/utils/fill";
import type { PaywallTimelineEntry } from "@/utils/sanity/types/paywall";

type PaywallTimelineProps = {
  entries: readonly PaywallTimelineEntry[];
  /** Variables for `{days}` in either the label or the body. */
  vars?: Record<string, string | number>;
};

/**
 * Today → billing day, as a card of dated steps (`timelineV2` on the trial
 * frame): a dot per step on a rule, today's in lavender, the rest in the
 * strong border colour.
 *
 * The one thing that stops a free week reading as a trap is being able to see
 * the whole of it at once, so the whole week is one card. Static: nothing on
 * it presses, and nothing in it is progress.
 */
export function PaywallTimeline({ entries, vars }: PaywallTimelineProps) {
  if (entries.length === 0) return null;
  const text = (s: string) => (vars ? fill(s, vars) : s);

  return (
    <Card>
      {entries.map((entry, index) => {
        const last = index === entries.length - 1;
        return (
          <View key={entry._key ?? index} className="flex-row items-stretch gap-[14px]">
            <View className="w-[16px] items-center">
              <View
                className={cn(
                  "mt-[3px] h-[16px] w-[16px] rounded-full",
                  index === 0
                    ? "bg-action-face dark:bg-action-face-dark"
                    : "bg-border-strong dark:bg-border-strong-dark",
                )}
              />
              {last ? null : (
                <View className="my-[4px] w-[3px] flex-1 bg-border dark:bg-border-dark" />
              )}
            </View>
            <View className={last ? "flex-1 gap-[4px]" : "flex-1 gap-[4px] pb-[18px]"}>
              <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
                {text(entry.label)}
              </ThemedText>
              <ThemedText type="label">{text(entry.title)}</ThemedText>
              {entry.body ? (
                <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
                  {text(entry.body)}
                </ThemedText>
              ) : null}
            </View>
          </View>
        );
      })}
    </Card>
  );
}
