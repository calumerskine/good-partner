import { View } from "react-native";
import { Sheet } from "@/components/sheet";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";

/**
 * "See other options" (13 §4.5): the monthly plan, one row and the button that buys it, through the paywall's own
 * purchase path. Reachable only when the offering has a monthly package. Nothing closes it while a purchase runs.
 */
export function OtherOptionsSheet({
  open,
  onClose,
  title,
  priceLine,
  cta,
  notice,
  busy,
  disabled,
  onBuy,
}: {
  open: boolean;
  onClose(): void;
  title: string;
  /** The filled monthly price; null hides the row. */
  priceLine: string | null;
  cta: string;
  notice: string;
  /** This sheet's purchase is running. */
  busy: boolean;
  /** Another store call is running. */
  disabled: boolean;
  onBuy(): void;
}) {
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={title} locked={busy}>
      <SheetHeader title={title} />
      {priceLine ? (
        <View className="min-h-[44px] justify-center">
          <ThemedText type="label">{priceLine}</ThemedText>
        </View>
      ) : null}
      <Notice text={notice} />
      <Button haptic="press" loading={busy} disabled={disabled} onPress={onBuy}>
        {cta}
      </Button>
    </Sheet>
  );
}
