import type { ReactNode } from "react";
import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { SheetHeader } from "@/components/ui/sheet-header";
import type { Program } from "@/utils/sanity/types/program";
import { LockedRow, ProgramRow } from "./program-row";

/**
 * Behind the See other programs link (onboarding step 7, the next-program screen): `rows` in the order given, each a
 * piece in its program's primary dimension, then `locked`, flat and grey, last. A pick calls `onPick` and does
 * not close the sheet: the host closes it and swaps the program, as the lab's `obPick`. No rows and no locked
 * rows: the header only (hosts hide the link then). Motion is the `Sheet`'s; rows do not stagger.
 */
export function OtherProgramsSheet(p: {
  open: boolean;
  onClose(): void;
  title: string;
  rows: { program: Program; reason: string }[];
  locked?: { program: Program; label: string }[];
  onPick(programId: number): void;
}): ReactNode {
  const locked = p.locked ?? [];
  return (
    <Sheet open={p.open} onClose={p.onClose} accessibilityLabel={p.title}>
      <View className="gap-[16px]">
        {/* Clear of the `Sheet`'s pinned close button. */}
        <View className="pr-[52px]">
          <SheetHeader title={p.title} />
        </View>
        {p.rows.length + locked.length > 0 ? (
          <View className="gap-[12px]">
            {p.rows.map((r) => (
              <ProgramRow
                key={r.program.programId}
                program={r.program}
                reason={r.reason}
                onPress={() => p.onPick(r.program.programId)}
              />
            ))}
            {locked.map((l) => (
              <LockedRow
                key={l.program.programId}
                program={l.program}
                label={l.label}
              />
            ))}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}
