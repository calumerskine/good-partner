import { useRef, useState } from "react";
import { gaps } from "@/constants/copy-gaps/paywall";
import { useCopy } from "@/hooks/use-copy";
import { usePurchase, useRestore } from "@/hooks/use-store";
import { track } from "@/utils/analytics";
import { haptics } from "@/utils/haptics";
import type { PaywallVariant } from "@/utils/loop/types";
import type { BuyTarget } from "@/utils/paywall/model";

/** Which control is running: every other one waits. */
export type Busy = null | "main" | "oneShot" | "monthly" | "restore";

/**
 * Buy, restore and close for one showing (13 §4.3): one at a time, a `Notice` line for what went wrong, the
 * haptics and the analytics. `onPurchased` is called once, after customer info is refreshed; `leave` is the close
 * path (the frame's `onClose`, or the soft layer's slide down). A close is refused while anything runs.
 */
export function usePaywallActions(i: { variant: PaywallVariant; onPurchased(): void; leave(): void }) {
  const copy = useCopy().paywall;
  const purchase = usePurchase();
  const restoreCall = useRestore();
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState("");
  const purchased = useRef(false);
  const variant = i.variant;

  const finish = () => {
    if (purchased.current) return;
    purchased.current = true;
    i.onPurchased();
  };

  /** True when it bought. */
  async function buy(target: BuyTarget, which: "main" | "oneShot" | "monthly"): Promise<boolean> {
    if (busy !== null || purchased.current) return false;
    setNotice("");
    setBusy(which);
    track("purchase_started", { variant, target: target.kind });
    const { kind } = await purchase.mutateAsync(target);
    setBusy(null);
    if (kind === "bought") {
      haptics.success();
      track("purchase_completed", { variant, target: target.kind });
      finish();
      return true;
    }
    track("purchase_failed", { variant, target: target.kind, reason: kind });
    if (kind === "pending") setNotice(gaps.pending);
    if (kind === "failed") {
      haptics.warn();
      setNotice(copy.store.purchaseError);
    }
    return false;
  }

  async function restore(): Promise<void> {
    if (busy !== null || purchased.current) return;
    setNotice("");
    setBusy("restore");
    const { kind } = await restoreCall.mutateAsync();
    setBusy(null);
    track("restore_completed", { variant, restored: kind === "restored", outcome: kind });
    if (kind === "restored") finish();
    else setNotice(kind === "nothing" ? copy.store.restoreError : gaps.restoreFailed);
  }

  function close(): void {
    if (busy !== null || purchased.current) return;
    track("paywall_dismissed", { variant });
    i.leave();
  }

  return { busy, notice, buy, restore, close, clearNotice: () => setNotice("") };
}
