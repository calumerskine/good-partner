import type { PaywallVariant } from "@/utils/loop/types";
import type { FullScreen } from "./nav";

/** The paywall's variant as the host passes it. Task 7 re-reads it while the store offer loads. */
export function usePaywallVariant(full: FullScreen): PaywallVariant | null {
  return full.screen === "paywall" ? full.variant : null;
}
