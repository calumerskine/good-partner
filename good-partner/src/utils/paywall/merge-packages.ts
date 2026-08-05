import type { PurchasesPackage } from "react-native-purchases";
import type { PaywallPackage } from "@/utils/sanity/types/onboarding";

/** One purchasable row: CMS words, RevenueCat money, RevenueCat package. */
export type PaywallRow = {
  /**
   * The RevenueCat package, whole — this is what goes to the purchase handler.
   * Never reconstruct a package from the fields below.
   */
  pkg: PurchasesPackage;
  title: string;
  badge?: string;
  subtitle?: string;
  features: string[];
  /** Always RevenueCat's localised string. The CMS cannot author a price. */
  priceString: string;
};

/**
 * RevenueCat decides what exists, Sanity decides how it reads.
 *
 * Rows are built from the RevenueCat offering, so copy for a package the store
 * is not selling shows nothing rather than a row that cannot be bought, and a
 * package with no CMS entry still sells under its store product title — which
 * is also the whole fallback when Sanity is empty, missing or failed.
 * Order follows the CMS list (an editor puts the one they want taken first);
 * anything unmatched keeps RevenueCat's order, after them.
 */
export function mergePaywallPackages(
  rcPackages: PurchasesPackage[],
  cmsPackages?: PaywallPackage[],
): PaywallRow[] {
  const cms = cmsPackages ?? [];
  const rank = (pkg: PurchasesPackage) => {
    const i = cms.findIndex((c) => c.rcPackageId === pkg.identifier);
    return i === -1 ? cms.length : i;
  };

  return [...rcPackages]
    .sort((a, b) => rank(a) - rank(b))
    .map((pkg) => {
      const copy = cms.find((c) => c.rcPackageId === pkg.identifier);
      return {
        pkg,
        title: copy?.title || pkg.product.title,
        badge: copy?.badge,
        subtitle: copy?.subtitle,
        features: copy?.features ?? [],
        priceString: pkg.product.priceString,
      };
    });
}
