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
 * haptics and the purchase and restore analytics (`paywall_viewed` and `paywall_dismissed` are the nav's).
 * `onPurchased` is called once, after customer info is refreshed; `leave` is the close path (the frame's
 * `onClose`, or the soft layer's slide down), called at most once. A close is refused while anything runs.
 *
 * The running call is held in a ref as well as state, set before the first await: a second press in the same
 * frame sees it, and only the call that set it clears it.
 */
export function usePaywallActions(i: { variant: PaywallVariant; onPurchased(): void; leave(): void }) {
  const copy = useCopy().paywall;
  const purchase = usePurchase();
  const restoreCall = useRestore();
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState("");
  const running = useRef<Busy>(null);
  const purchased = useRef(false);
  const left = useRef(false);
  const variant = i.variant;

  const finish = () => {
    if (purchased.current) return;
    purchased.current = true;
    i.onPurchased();
  };

  /** True when it bought. */
  async function buy(target: BuyTarget, which: "main" | "oneShot" | "monthly"): Promise<boolean> {
    if (running.current !== null || purchased.current || left.current) return false;
    running.current = which;
    setNotice("");
    setBusy(which);
    track("purchase_started", { variant, target: target.kind });
    const { kind } = await purchase.mutateAsync(target);
    release(which);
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
    if (running.current !== null || purchased.current || left.current) return;
    running.current = "restore";
    setNotice("");
    setBusy("restore");
    const { kind } = await restoreCall.mutateAsync();
    release("restore");
    track("restore_completed", { variant, restored: kind === "restored", outcome: kind });
    if (kind === "restored") finish();
    else setNotice(kind === "nothing" ? copy.store.restoreError : gaps.restoreFailed);
  }

  /** Only the call that set the busy state clears it. */
  function release(which: Busy): void {
    if (running.current !== which) return;
    running.current = null;
    setBusy(null);
  }

  /** Once: Android's back during the soft layer's slide down does nothing more. */
  function close(): void {
    if (running.current !== null || purchased.current || left.current) return;
    left.current = true;
    i.leave();
  }

  return { busy, notice, buy, restore, close, clearNotice: () => setNotice("") };
}
