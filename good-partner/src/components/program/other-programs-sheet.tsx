import type { ReactNode } from "react";
import { View } from "react-native";
import { StubLabel } from "@/components/dev/stub";
import { Sheet } from "@/components/sheet";
import type { Program } from "@/utils/sanity/types/program";

/** S2's other-programs sheet. `onPick` does not close it; the caller does. Stub until S2. */
export function OtherProgramsSheet(p: {
  open: boolean;
  onClose(): void;
  title: string;
  rows: { program: Program; reason: string }[];
  locked?: { program: Program; label: string }[];
  onPick(programId: number): void;
}): ReactNode {
  return (
    <Sheet open={p.open} onClose={p.onClose} accessibilityLabel={p.title}>
      <View className="h-[200px]">
        <StubLabel name="other-programs" />
      </View>
    </Sheet>
  );
}
