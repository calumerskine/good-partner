import type { ReactNode } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { MarkArt } from "@/components/ui/mark-art";

/**
 * No scores to read (the lab's empty `stateView` in a flat card, with no button): `StateView`'s look, but its
 * heading does not claim the region. The identity card's heading stays the one the camera's arrival focuses (§4.5).
 */
export function EmptyScores({ heading }: { heading: string }): ReactNode {
  return (
    <Card>
      <View className="items-start gap-[20px]">
        <MarkArt kind="empty" />
        <ThemedText type="subhead" accessibilityRole="header">
          {heading}
        </ThemedText>
      </View>
    </Card>
  );
}
