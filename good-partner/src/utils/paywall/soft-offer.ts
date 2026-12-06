// When the soft offer may start its wait of stillness (13 §4.4, §5). Pure. Checked by soft-offer.check.mjs.
import type { FullScreen } from "@/components/shell/nav";
import type { RegionId } from "@/components/stage/stage";
import type { Instant } from "@/types/domain";
import type { Entitlements, TodayView } from "@/utils/loop/types";
import { softOfferDue, softOfferWindow } from "../loop/paywall.ts";

/**
 * F2's window (action 1's Done card) and due (once, to someone who has bought nothing), plus: the loop is ready,
 * the camera is on Today, no full screen is up, the app is in the foreground, and the store has something to sell.
 */
export function softOfferArmed(i: {
  view: TodayView;
  ready: boolean;
  seenAt: Instant | null;
  entitlements: Entitlements;
  region: RegionId;
  full: FullScreen | null;
  appActive: boolean;
  store: "loading" | "ready" | "none";
}): boolean {
  if (!i.ready || i.region !== "today" || i.full !== null || !i.appActive || i.store !== "ready") return false;
  if (!softOfferWindow({ view: i.view }) || i.view.kind !== "done") return false;
  return softOfferDue({ slot: i.view.slot, shown: i.seenAt !== null, entitlements: i.entitlements });
}
