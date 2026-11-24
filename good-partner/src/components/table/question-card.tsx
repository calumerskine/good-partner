import type { ReactNode } from "react";
import { View } from "react-native";
import { OnNavyReset } from "@/components/ui/navy";

/**
 * A quiz question as a card on the table (`.qslot .qface` in
 * `effects-table.css`): white, a 2px outline in the neutral slab colour, radius
 * 20, padding 20, the heading and the answers 20 apart. Flat and outlined with
 * no slab, because the card itself does not press — its answers do.
 *
 * At rest for now: the throw-away and the draw from the deck (spec §9, scene
 * transitions) are Tasks 22–23.
 */
export function QuestionCard({ children }: { children: ReactNode }) {
  return (
    <View className="gap-[20px] rounded-[20px] border-[2px] border-card-ledge bg-card p-[20px] dark:border-card-ledge-dark dark:bg-card-dark">
      <OnNavyReset>{children}</OnNavyReset>
    </View>
  );
}
