import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Button } from "./button";
import { Card } from "./card";
import { DimensionToken } from "./dimension-token";

type CheckInOfferProps = {
  /** The week's focus dimension: its token leads the card. */
  dimensionId: string;
  /** "Week 1 check-in". */
  title: string;
  /** "Two questions about presence. About a minute." */
  line: string;
  /** "Check in". */
  cta: string;
  onPress: () => void;
  /** Today is busy (spec §6): the button takes no press. */
  disabled: boolean;
};

/**
 * The week's check-in on offer (spec §4, §6.7): a white card with the focus
 * dimension's token, "Week {n} check-in", a line, and a lavender button. Never
 * a gate: the day is already kept, and it simply waits.
 */
export function CheckInOffer({ dimensionId, title, line, cta, onPress, disabled }: CheckInOfferProps) {
  return (
    <Card className="gap-[16px]">
      <View className="flex-row items-center gap-[14px]">
        <DimensionToken dimensionId={dimensionId} size={40} />
        <View className="flex-1 gap-[4px]">
          <ThemedText type="subhead">{title}</ThemedText>
          <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
            {line}
          </ThemedText>
        </View>
      </View>
      <Button variant="filled" intent="primary" disabled={disabled} onPress={onPress}>
        {cta}
      </Button>
    </Card>
  );
}
