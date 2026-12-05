import type { ReactNode } from "react";
import { View } from "react-native";
import { StubLabel } from "@/components/dev/stub";
import { Sheet } from "@/components/sheet";
import type { Clock } from "@/types/domain";

/** S4's morning or evening time sheet, mounted once by the home scene in the overlay. Stub until S4. */
export function ClockSettingSheet({
  which,
  onClose,
}: {
  which: "morning" | "evening" | null;
  onClose(): void;
  initial?: Clock;
}): ReactNode {
  return (
    <Sheet open={which !== null} onClose={onClose} accessibilityLabel="Clock setting">
      <View className="h-[200px]">
        <StubLabel name={`clock-${which ?? "none"}`} />
      </View>
    </Sheet>
  );
}
