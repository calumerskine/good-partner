import { HolographicCoinScreen } from "@/components/holographic-coin/holographic-coin-screen";
import { Screen } from "@/components/screen";

export default function CoinScreen() {
  return (
    <Screen
      padding={{ top: 32, x: 16 }}
      edges={["top", "left", "right", "bottom"]}
    >
      <HolographicCoinScreen visible={true} onDismiss={() => {}} />
    </Screen>
  );
}
