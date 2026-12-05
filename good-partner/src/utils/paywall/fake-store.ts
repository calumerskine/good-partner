// Named stand-in stores for the gallery (13 §7, §8). The one place in the app where a price is written down: these
// are the paywall doc's figures standing in for what the store would return, never shown outside the gallery, and
// outside prices.check.mjs's scan by their path. The monthly figure is invented: the owner has not set one.
import type { OfferingShape, StorePackage, StoreSnapshot } from "./offer.ts";

const STAND_IN = { launch: "$34.99", standard: "$49.99", oneShot: "$14.99", upgrade: "$35", monthly: "$6.99" } as const;

const pkg = (id: string, productId: string, priceString: string): StorePackage => ({ id, productId, priceString });

const programs = (): StorePackage[] =>
  Array.from({ length: 8 }, (_, i) => pkg(`program_${i + 1}`, `gp_program_${i + 1}`, STAND_IN.oneShot));

function offering(identifier: "launch" | "standard", extra: StorePackage[] = []): OfferingShape {
  const annual = pkg("$rc_annual", `gp_annual_${identifier}`, STAND_IN[identifier]);
  return { identifier, metadata: { pricing: identifier }, packages: [annual, ...programs(), ...extra] };
}

const monthly = pkg("$rc_monthly", "gp_monthly", STAND_IN.monthly);
const upgrade = pkg("upgrade", "gp_upgrade", STAND_IN.upgrade);

export const FAKE_STORE: Record<"launchOnly" | "standardOnly" | "withMonthly" | "withUpgrade" | "none", StoreSnapshot | null> = {
  /** Launch pricing current; `standard` beside it for `{standardAnnual}`. */
  launchOnly: { current: offering("launch"), standard: offering("standard") },
  standardOnly: { current: offering("standard"), standard: offering("standard") },
  withMonthly: { current: offering("standard", [monthly]), standard: offering("standard") },
  withUpgrade: { current: offering("standard", [upgrade]), standard: offering("standard") },
  none: null,
};
