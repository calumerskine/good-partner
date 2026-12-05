import type { ReactNode } from "react";
import { View } from "react-native";
import { StubLabel } from "@/components/dev/stub";
import { Sheet } from "@/components/sheet";

/** S2's sheet for a done action, mounted once by the home scene in the overlay. Stub until S2. */
export function DoneActionSheet({
  target,
  onClose,
}: {
  target: { runId: string; slot: number } | null;
  onClose(): void;
}): ReactNode {
  return (
    <Sheet open={target !== null} onClose={onClose} accessibilityLabel="Done action">
      <View className="h-[200px]">
        <StubLabel name="done-action" />
      </View>
    </Sheet>
  );
}
