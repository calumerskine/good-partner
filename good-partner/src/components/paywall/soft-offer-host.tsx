import { useEffect, useRef, type ReactNode } from "react";
import { useAppNav } from "@/components/shell/nav";
import { useStillness } from "@/components/shell/use-stillness";
import { useModalOpen } from "@/components/stage/stage";
import { useCopy } from "@/hooks/use-copy";
import { useEntitlements } from "@/hooks/use-entitlements";
import { useLoop } from "@/hooks/use-loop";
import { useStoreOffer } from "@/hooks/use-store-offer";
import { softOfferWait } from "@/utils/loop/paywall";
import { softOfferArmed } from "@/utils/paywall/soft-offer";
import { useAppActive } from "./use-app-active";

/**
 * The soft offer's trigger (13 §4.4), mounted once in the home scene's overlay. Draws nothing. Armed on action 1's
 * Done card for someone who has bought nothing, with nothing over Today and something to sell; once the screen has
 * been still for `variants.soft.waitSeconds` (4 s unset) it calls `nav.openPaywall('soft')`, at most once per
 * mount. The shell stamps `soft_offer_seen_at` there, which disarms it for good. A touch, a sheet, leaving Today or
 * the background each start the wait again.
 */
export function SoftOfferHost(): ReactNode {
  const loop = useLoop();
  const entitlements = useEntitlements();
  const nav = useAppNav();
  const copy = useCopy();
  const store = useStoreOffer();
  const active = useAppActive();
  const modalOpen = useModalOpen();
  const armed =
    !modalOpen &&
    softOfferArmed({
      view: loop.view,
      ready: loop.status === "ready",
      seenAt: loop.profile?.softOfferSeenAt ?? null,
      entitlements,
      region: nav.region,
      full: nav.full,
      appActive: active,
      // An unread customer (ruling 31) may have paid: the paywall would only show the store-trouble panel.
      store: entitlements.source === "unread" ? "none" : store.status,
    });
  const still = useStillness(softOfferWait(copy.paywall.variants.soft.waitSeconds), armed);

  const fired = useRef(false);
  const open = nav.openPaywall;
  useEffect(() => {
    if (!still || !armed || fired.current) return;
    fired.current = true;
    open("soft");
  }, [still, armed, open]);

  return null;
}
