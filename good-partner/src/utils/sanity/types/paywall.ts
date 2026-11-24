import type { ScreenState } from "@/utils/sanity/types/pages";

/** Presentation only — the price never comes from here. */
export type PaywallPackage = {
  _key?: string;
  /** Matched against `PurchasesPackage.identifier`, e.g. `$rc_annual`. */
  rcPackageId: string;
  title?: string;
  badge?: string;
  subtitle?: string;
  features?: string[];
};

/** One row of "Today → Day 5 → Day 7". Authored, never computed. */
export type PaywallTimelineEntry = {
  _key?: string;
  label: string;
  title: string;
  body?: string;
};

/**
 * The real paywall, shown after the free week. Every field is optional — a
 * missing one falls back to `Copy.paywall`, so an unpublished document still
 * renders a screen that can take money.
 */
export type PaywallPage = {
  title?: string;
  subtitle?: string;
  timeline?: PaywallTimelineEntry[];
  /** The pitch card's overline, over the features. */
  pitchLabel?: string;
  features?: string[];
  useRevenueCatPaywall?: boolean;
  offeringId?: string;
  packages?: PaywallPackage[];
  ctaLabel?: string;
  noOfferingState?: ScreenState;
  loadingPlansLabel?: string;
  purchaseErrorMessage?: string;
  restoreErrorMessage?: string;
  footnote?: string;
  footnoteAndroid?: string;
  restoreLabel?: string;
  dismissLabel?: string;
  termsLabel?: string;
  termsUrl?: string;
  privacyLabel?: string;
  privacyUrl?: string;
};
