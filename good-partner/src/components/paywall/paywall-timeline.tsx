import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { fill } from "@/utils/fill";
import type { PaywallTimelineEntry } from "@/utils/sanity/types/paywall";

type PaywallTimelineProps = {
  entries: readonly PaywallTimelineEntry[];
  /** Variables for `{days}` in either the label or the body. */
  vars?: Record<string, string | number>;
};

/**
 * Today → billing day, as ruled rows.
 *
 * The one thing that stops a free week reading as a trap is being able to see
 * the whole of it at once, so this is a plain ledger: when in the mono column,
 * what in the text column. No ticks, no icons — the same ruled-block language
 * as the rest of the app, and no colour, because nothing here is progress.
 */
export function PaywallTimeline({ entries, vars }: PaywallTimelineProps) {
  if (entries.length === 0) return null;

  return (
    <View className="border-t border-border dark:border-border-dark">
      {entries.map((entry, index) => (
        <View
          key={entry._key ?? index}
          className="flex-row gap-4 border-b border-border dark:border-border-dark py-3"
        >
          <ThemedText
            type="labelMono"
            className="w-16 shrink-0 text-content-muted dark:text-content-muted-dark"
          >
            {vars ? fill(entry.label, vars) : entry.label}
          </ThemedText>
          <View className="flex-1 gap-1">
            <ThemedText type="labelSans">
              {vars ? fill(entry.title, vars) : entry.title}
            </ThemedText>
            {entry.body ? (
              <ThemedText
                type="captionSans"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {vars ? fill(entry.body, vars) : entry.body}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
