// The store's current offering as the paywall reads it (13 §4.1, §5). Pure. Checked by offer.check.mjs.
// The status, launch, `launchEnds` and headline rules are F4's `storeOfferOf` (Rulings §4.2), called here so the
// app holds them once; this file adds the package ids and the plain snapshot the screen and the gallery draw from.
import type { DayKey } from "@/types/domain";
import { storeOfferOf } from "../../hooks/store-rules.ts";

export type StorePackage = { id: string; productId: string; priceString: string };
export type OfferingShape = { identifier: string; metadata: Record<string, unknown>; packages: StorePackage[] };
export type StoreSnapshot = { current: OfferingShape | null; standard: OfferingShape | null };

/** The package identifiers this build sells: RevenueCat's annual and monthly, and the custom `upgrade`. */
export const PACKAGE = { annual: "$rc_annual", monthly: "$rc_monthly", upgrade: "upgrade" } as const;

/** A program's one-shot package in each offering: "program_3". */
export const programPackageId = (programId: number): string => `program_${programId}`;

/** The SDK's offering, structurally: what `Purchases.getOfferings()` returns, typed only as far as it is read. */
type OfferingLike = {
  identifier: string;
  metadata?: Record<string, unknown> | null;
  availablePackages?: { identifier: string; product?: { identifier?: string; priceString?: string } | null }[];
};
export type OfferingsLike = { current: OfferingLike | null; all?: Record<string, OfferingLike> | null };

function shapeOf(o: OfferingLike | null | undefined): OfferingShape | null {
  if (!o) return null;
  return {
    identifier: o.identifier,
    metadata: o.metadata ?? {},
    packages: (o.availablePackages ?? []).map((p) => ({
      id: p.identifier,
      productId: p.product?.identifier ?? "",
      priceString: p.product?.priceString ?? "",
    })),
  };
}

/** The plain snapshot of the SDK's offerings: the current one, and `standard` (read only for `{standardAnnual}`). */
export function snapshotOf(o: OfferingsLike | null | undefined): StoreSnapshot | null {
  if (!o) return null;
  return { current: shapeOf(o.current), standard: shapeOf(o.all?.standard) };
}

const sdkForm = (o: OfferingShape) => ({
  identifier: o.identifier,
  metadata: o.metadata,
  availablePackages: o.packages.map((p) => ({ identifier: p.id })),
});

const hasPackage = (o: OfferingShape | null, id: string) => !!o && o.packages.some((p) => p.id === id);

/** What the screen needs from the current offering. `none`: no snapshot, no current, or no annual package. */
export function readOffering(s: StoreSnapshot | null): {
  status: "ready" | "none";
  launch: boolean;
  launchEnds: DayKey | null;
  headline: string | null;
  offeringId: string | null;
  has: { annual: boolean; monthly: boolean; upgrade: boolean };
} {
  const current = s?.current ?? null;
  const offer = storeOfferOf({ current: current ? sdkForm(current) : null });
  const status = offer.status === "ready" ? "ready" : "none";
  return {
    status,
    launch: offer.launch,
    launchEnds: offer.launchEnds,
    headline: offer.headline,
    offeringId: offer.offeringId,
    has: {
      annual: hasPackage(current, PACKAGE.annual),
      monthly: hasPackage(current, PACKAGE.monthly),
      upgrade: hasPackage(current, PACKAGE.upgrade),
    },
  };
}

/** An offering with the annual package, so F4's rule reads its metadata. */
const sellable = (identifier: string, metadata: Record<string, unknown>) =>
  storeOfferOf({ current: { identifier, metadata, availablePackages: [{ identifier: PACKAGE.annual }] } });

/** `metadata.launchEnds` when it is a real "YYYY-MM-DD", else null. */
export function launchEndsOf(metadata: Record<string, unknown>): DayKey | null {
  return sellable("", metadata).launchEnds;
}

/** `metadata.headline`, trimmed, when it is a non-empty string, else null. */
export function headlineOf(metadata: Record<string, unknown>): string | null {
  return sellable("", metadata).headline;
}

/** Launch pricing: `metadata.pricing === 'launch'`, or, only when `pricing` is absent, the identifier `launch`. */
export function isLaunch(o: OfferingShape): boolean {
  return sellable(o.identifier, o.metadata).launch;
}
