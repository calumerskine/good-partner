import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StubLabel } from "@/components/dev/stub";
import { FullScreenFrame } from "@/components/shell/full-screen-frame";
import type { PaywallVariant } from "@/utils/loop/types";

/**
 * S6's paywall. In `full` it draws its own `FullScreenFrame`; in `over` (the soft offer) it draws its scrim,
 * panel and motion over a live Today. Stub until S6: two buttons.
 */
export function PaywallScreen(p: {
  variant: PaywallVariant;
  presentation: "full" | "over";
  onClose(): void;
  onPurchased(): void;
}): ReactNode {
  return p.presentation === "full" ? <FullPaywall {...p} /> : <OverPaywall {...p} />;
}

type Props = { variant: PaywallVariant; onClose(): void; onPurchased(): void };

function FullPaywall({ variant, onClose, onPurchased }: Props) {
  return (
    <FullScreenFrame onClose={onClose}>
      <StubLabel
        name={`paywall-${variant}`}
        buttons={[{ label: "Purchase", onPress: onPurchased, testID: "stub-paywall-purchase" }]}
      />
    </FullScreenFrame>
  );
}

function OverPaywall({ variant, onClose, onPurchased }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" className="absolute inset-0 justify-end">
      <View className="h-[320px] rounded-t-[28px] bg-card dark:bg-card-dark" style={{ paddingBottom: insets.bottom }}>
        <StubLabel
          name={`paywall-${variant}`}
          buttons={[
            { label: "Not now", onPress: onClose, testID: "stub-paywall-close" },
            { label: "Purchase", onPress: onPurchased, testID: "stub-paywall-purchase" },
          ]}
        />
      </View>
    </View>
  );
}
