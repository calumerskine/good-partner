import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";

export type SheetHeaderProps = { title: string; sub?: string };

/** A sheet's title and the line under it (the lab's `sheetR1` head). First inside a `Sheet`'s children; the
 *  close button is the `Sheet`'s. */
export function SheetHeader({ title, sub }: SheetHeaderProps) {
  return (
    <View className="gap-[4px]">
      <ThemedText type="subhead" accessibilityRole="header">
        {title}
      </ThemedText>
      {sub ? (
        <ThemedText type="body" className="text-content-muted dark:text-content-muted-dark">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}
