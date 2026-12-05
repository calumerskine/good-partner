import { ThemedText } from "@/components/themed-text";
import { Card } from "@/components/ui/card";
import { DimensionToken } from "@/components/ui/dimension-token";
import type { DimensionId } from "@/types/domain";

/**
 * The program's one reason in a white card of its own (the lab's `reasonCardR1`, round 2 §3): the primary
 * dimension's token, then the reason. Nothing else. One element to the reader: the reason.
 */
export function ReasonCard({
  dimensionId,
  reason,
}: {
  dimensionId: DimensionId;
  reason: string;
}) {
  return (
    <Card
      accessible
      accessibilityLabel={reason}
      className="flex-row items-center gap-[14px] px-[16px] py-[14px]"
    >
      <DimensionToken dimensionId={dimensionId} size={40} />
      <ThemedText type="body" className="flex-1">
        {reason}
      </ThemedText>
    </Card>
  );
}
