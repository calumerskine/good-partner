import type { ReactNode } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DimensionToken } from "@/components/ui/dimension-token";
import { cn } from "@/utils/cn";
import type { MeModel } from "./me-model";

/**
 * What the scores say, a line each (the lab's `insightsR1`): Strongest, Where to grow, and the blind spot when one
 * was named. One flat card, the rows divided.
 */
export function Insights({ rows }: { rows: MeModel["insights"] }): ReactNode {
  return (
    <Card className="px-[18px] py-[4px]">
      {rows.map((r, i) => (
        <View
          key={r.label}
          accessible
          className={cn(
            "flex-row items-center gap-[14px] py-[14px]",
            i > 0 && "border-t-[2px] border-border dark:border-border-dark",
          )}
        >
          <DimensionToken dimensionId={r.id} size={36} />
          <View className="flex-1 gap-[4px]">
            <ThemedText type="meta">{r.label}</ThemedText>
            <ThemedText type="label">{r.line}</ThemedText>
          </View>
        </View>
      ))}
    </Card>
  );
}
