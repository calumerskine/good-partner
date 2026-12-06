import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Pill } from "@/components/ui/pill";
import { SheetHeader } from "@/components/ui/sheet-header";
import { useCopy } from "@/hooks/use-copy";
import type { SwapReason } from "@/types/domain";
import type { TodayFlow } from "./use-today-flow";

/**
 * Swap this action (07 §4.7): the reasons as pills, one at a time and a second tap clears it, then Swap it. The sheet
 * is locked while the swap is out; a failure keeps it open with the save-failed line under the button.
 */
export function SwapSheet({ flow }: { flow: TodayFlow }) {
  const s = useCopy().today.swap;
  const busy = flow.busy === "swap";
  return (
    <Sheet
      open={flow.sheet === "swap"}
      onClose={flow.close}
      accessibilityLabel={s.title}
      locked={busy}
    >
      <View className="gap-[16px]">
        <SheetHeader title={s.title} />
        <View className="flex-row flex-wrap gap-[8px]">
          {s.reasons.map((r) => (
            <Pill
              key={r.value}
              selected={flow.reason === r.value}
              onPress={() => flow.pickReason(r.value as SwapReason)}
            >
              {r.label}
            </Pill>
          ))}
        </View>
        <Button
          onPress={flow.swapGo}
          intent="primary"
          haptic="tap"
          loading={busy}
        >
          {s.cta}
        </Button>
        {flow.sheetError ? <Notice text={flow.sheetError} /> : null}
      </View>
    </Sheet>
  );
}
