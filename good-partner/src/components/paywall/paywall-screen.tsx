import { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import type { CustomerInfo, PurchasesPackage } from "react-native-purchases";
import RevenueCatUI from "react-native-purchases-ui";
import { useQueryClient } from "@tanstack/react-query";
import { FadeIn } from "@/components/animation";
import { PaywallTimeline } from "@/components/paywall/paywall-timeline";
import { Screen } from "@/components/screen";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { Copy } from "@/constants/copy";
import { Motion } from "@/constants/motion";
import {
  customerInfoQueryKey,
  useOffering,
  usePurchase,
  useRestorePurchases,
} from "@/hooks/use-subscription";
import { usePaywallPage } from "@/hooks/use-pages";
import { errorReason, track } from "@/utils/analytics";
import { cn } from "@/utils/cn";
import { mergePaywallPackages, type PaywallRow } from "@/utils/paywall/merge-packages";
import { isRevenueCatConfigured } from "@/utils/revenuecat";
import { syncSubscription } from "@/utils/supabase/api/subscription";

type PaywallScreenProps = {
  /**
   * The week-one prompt can be waved away; the day-8 gate cannot. Either way
   * `onDismiss` must be wired — see `showDismiss`, which overrides this when
   * there is nothing purchasable to hold anyone for.
   */
  dismissible?: boolean;
  /**
   * Which of the two mounts this is. Analytics only — the screen renders the
   * same either way, but "asked after the free week's fifth action" and "blocked
   * on day eight" convert nothing alike, and merging them hides both.
   */
  source: "week_one" | "gate";
  onDismiss: () => void;
};

/**
 * The real paywall: the screen that asks for money, once the free week has done
 * its work. Onboarding never shows this — it shows `PaywallStepScreen`, which
 * promises the week and sells nothing.
 *
 * Two mounts, one screen: the prompt after the first week's actions are done,
 * and the hard gate in `AppShell` once the week is spent. They share the CMS
 * copy; the only difference is whether there is a way out.
 */
export function PaywallScreen({ dismissible = false, source, onDismiss }: PaywallScreenProps) {
  const { data: page, isLoading: pageLoading } = usePaywallPage();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: offering, isLoading } = useOffering(page?.offeringId);
  const purchase = usePurchase();
  const restore = useRestorePurchases();
  const queryClient = useQueryClient();

  // What is for sale comes from RevenueCat; how it reads comes from Sanity.
  // With no CMS entries this is still the full offering under its store titles.
  const rows: PaywallRow[] = useMemo(
    () => mergePaywallPackages(offering?.availablePackages ?? [], page?.packages),
    [offering, page?.packages],
  );

  // Defaults to the first row — CMS order, so the recommended plan — until the
  // user picks.
  const selected: PurchasesPackage | undefined =
    rows.find((r) => r.pkg.identifier === selectedId)?.pkg ?? rows[0]?.pkg;

  /** The user chose to leave, as opposed to the screen closing behind a purchase. */
  const handleDismiss = useCallback(() => {
    track("paywall_dismissed", { source, packages: rows.length });
    onDismiss();
  }, [source, rows.length, onDismiss]);

  const handlePurchase = useCallback(() => {
    if (!selected) {
      // The CTA on a screen with nothing to sell — a way out, not a purchase.
      handleDismiss();
      return;
    }
    setError(null);
    track("purchase_started", { source, package_id: selected.identifier });
    purchase.mutate(selected, {
      // The gate lifts itself once the entitlement lands, but the week-one
      // prompt is an overlay somebody has to close.
      onSuccess: () => {
        track("purchase_completed", { source, package_id: selected.identifier });
        onDismiss();
      },
      onError: (e: any) => {
        // Backing out of the store sheet is not a failure, but it is the single
        // biggest bucket on any paywall and has to be countable separately.
        track("purchase_failed", {
          source,
          package_id: selected.identifier,
          reason: e?.userCancelled ? "cancelled" : errorReason(e),
        });
        if (e?.userCancelled) return;
        setError(e?.message ?? Copy.paywall.purchaseError);
      },
    });
  }, [selected, source, purchase, onDismiss, handleDismiss]);

  const handleRestore = useCallback(() => {
    setError(null);
    restore.mutate(undefined, {
      onSuccess: (wasPremium) => {
        // `restored: false` is a real support signal — someone who believes they
        // have paid and is still looking at the paywall.
        track("restore_completed", { source, restored: wasPremium });
        if (wasPremium) onDismiss();
        else setError(Copy.paywall.restoreError);
      },
      onError: (e: any) => {
        track("restore_completed", { source, restored: false, reason: errorReason(e) });
        setError(e?.message ?? Copy.paywall.purchaseError);
      },
    });
  }, [restore, source, onDismiss]);

  // The RevenueCat-hosted paywall reports the transaction; closing is left to
  // `onDismiss`, which also fires on a successful purchase.
  const handleEntitled = useCallback(
    ({ customerInfo }: { customerInfo: CustomerInfo }) => {
      syncSubscription(customerInfo)
        .catch(() => {})
        .finally(() => queryClient.invalidateQueries({ queryKey: customerInfoQueryKey }));
    },
    [queryClient],
  );

  const c = page;
  // No local fallback: by the time this screen appears the free week is behind
  // the user, so a "Today → Day 7" ledger is only honest if a plan on offer
  // actually carries an introductory period. That is the editor's call.
  const timeline = c?.timeline ?? [];
  const nothingToSell = !isLoading && rows.length === 0;
  // A store that returns nothing — offline, or an offering nobody configured —
  // must not brick the app behind a screen with no buyable row on it.
  const showDismiss = dismissible || nothingToSell;
  // Named once and used twice — the render branch below and the view event must
  // never disagree about which screen the user was actually shown.
  const hostedPaywall = Boolean(c?.useRevenueCatPaywall) && isRevenueCatConfigured;

  // Deferred until both fetches have settled, because until then the screen has
  // not decided which of the two paywalls it is or whether it has anything to
  // sell — firing on mount would record every view as an empty authored one.
  // `packages: 0` is the stranding case the dismiss escape hatch exists for.
  const resolved = !pageLoading && !isLoading;
  useEffect(() => {
    if (!resolved) return;
    track("paywall_viewed", {
      source,
      variant: hostedPaywall ? "revenuecat" : "authored",
      packages: rows.length,
      dismissible,
    });
  }, [resolved, source, dismissible, rows.length, hostedPaywall]);

  // `useRevenueCatPaywall` decides which of two entirely different screens this
  // is, so nothing may render until the document has answered — otherwise the
  // authored layout flashes for a frame before the hosted one replaces it.
  if (pageLoading) return null;

  if (hostedPaywall) {
    // A named offering must resolve before rendering, or the paywall flashes
    // the current one first. No id means "current", which it resolves itself.
    if (c?.offeringId && isLoading) return null;
    return (
      <View className="flex-1">
        <RevenueCatUI.Paywall
          options={offering ? { offering } : undefined}
          onPurchaseCompleted={handleEntitled}
          onRestoreCompleted={handleEntitled}
          onDismiss={handleDismiss}
        />
      </View>
    );
  }

  return (
    <Screen
      scroll
      padding={{ top: 32, x: 24 }}
      contentContainerStyle={{ gap: 24, paddingBottom: 40 }}
    >
      <FadeIn>
        <View className="gap-2">
          <ThemedText type="displaySerif">{c?.title ?? Copy.paywall.title}</ThemedText>
          <ThemedText type="bodySans" className="text-content-muted dark:text-content-muted-dark">
            {c?.subtitle ?? Copy.paywall.subtitle}
          </ThemedText>
        </View>
      </FadeIn>

      {timeline.length > 0 ? (
        <FadeIn delay={Motion.stagger.base}>
          <PaywallTimeline entries={timeline} />
        </FadeIn>
      ) : null}

      {c?.features?.length ? (
        <FadeIn delay={Motion.stagger.base * 2}>
          {/* Features as a ruled list, not ticks: the checkmark column was the
              one place `success` appeared outside a completion. */}
          <View className="border-t border-border dark:border-border-dark">
            {c.features.map((feature, index) => (
              <View key={index} className="border-b border-border dark:border-border-dark py-3">
                <ThemedText type="bodySans">{feature}</ThemedText>
              </View>
            ))}
          </View>
        </FadeIn>
      ) : null}

      <FadeIn delay={Motion.stagger.base * 3}>
        <View className="gap-2">
          {isLoading ? (
            <ThemedText type="labelMono" className="text-content-muted dark:text-content-muted-dark">
              {Copy.paywall.loadingPlans}
            </ThemedText>
          ) : nothingToSell ? (
            <View className="gap-2">
              <ThemedText type="bodySans">
                {c?.noOfferingState?.heading ?? Copy.paywall.noOfferingState.heading}
              </ThemedText>
              <ThemedText
                type="captionSans"
                className="text-content-muted dark:text-content-muted-dark"
              >
                {c?.noOfferingState?.body ?? Copy.paywall.noOfferingState.body}
              </ThemedText>
            </View>
          ) : (
            rows.map((row) => (
              <Pressable
                key={row.pkg.identifier}
                onPress={() => setSelectedId(row.pkg.identifier)}
                accessibilityRole="radio"
                accessibilityState={{ selected: row.pkg.identifier === selected?.identifier }}
                accessibilityLabel={`${row.title}, ${row.priceString}`}
                className={cn(
                  // Same selection language as the quiz options: the border goes
                  // to ink, nothing else changes.
                  "gap-2 rounded-sm border px-4 py-4 active:opacity-70",
                  row.pkg.identifier === selected?.identifier
                    ? "border-content dark:border-content-dark bg-canvas-subtle dark:bg-canvas-subtle-dark"
                    : "border-border dark:border-border-dark",
                )}
              >
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1 gap-1">
                    <ThemedText type="labelSans">{row.title}</ThemedText>
                    {row.subtitle ? (
                      <ThemedText
                        type="captionSans"
                        className="text-content-muted dark:text-content-muted-dark"
                      >
                        {row.subtitle}
                      </ThemedText>
                    ) : null}
                  </View>
                  <View className="items-end gap-1">
                    {row.badge ? (
                      <ThemedText type="statusBadge" className="text-accent dark:text-accent-dark">
                        {row.badge}
                      </ThemedText>
                    ) : null}
                    {/* The one string that never comes from the CMS. */}
                    <ThemedText type="ledgerNumber">{row.priceString}</ThemedText>
                  </View>
                </View>
                {row.features.map((feature, index) => (
                  <ThemedText
                    key={index}
                    type="captionSans"
                    className="text-content-muted dark:text-content-muted-dark"
                  >
                    {feature}
                  </ThemedText>
                ))}
              </Pressable>
            ))
          )}
          {error ? (
            <ThemedText type="captionSans" className="text-danger dark:text-danger-dark">
              {error}
            </ThemedText>
          ) : null}
        </View>
      </FadeIn>

      <FadeIn delay={Motion.stagger.base * 4}>
        <View className="gap-3">
          <Button
            onPress={handlePurchase}
            // Disabled while the offering is in flight: with no row resolved yet
            // the CTA would fall through to "dismiss" and wave the gate away.
            disabled={isLoading}
            loading={purchase.isPending || restore.isPending}
          >
            {nothingToSell
              ? (c?.noOfferingState?.cta ?? Copy.paywall.noOfferingState.cta)
              : (c?.ctaLabel ?? Copy.paywall.ctaLabel)}
          </Button>
          <ThemedText
            type="captionSans"
            className="text-center text-content-muted dark:text-content-muted-dark"
          >
            {c?.footnote ?? Copy.paywall.footnote}
          </ThemedText>
        </View>
      </FadeIn>

      <FadeIn delay={Motion.stagger.base * 5}>
        <View className="gap-3">
          {isRevenueCatConfigured ? (
            <Link onPress={handleRestore}>{c?.restoreLabel ?? Copy.paywall.restoreLabel}</Link>
          ) : null}
          {/* Store review requires both to be reachable from the paywall. They
              are only rendered when authored — a link to nowhere is worse. */}
          <View className="flex-row justify-center gap-6">
            {c?.termsUrl ? (
              <Link onPress={() => void Linking.openURL(c.termsUrl!)}>
                {c.termsLabel ?? Copy.paywall.termsLabel}
              </Link>
            ) : null}
            {c?.privacyUrl ? (
              <Link onPress={() => void Linking.openURL(c.privacyUrl!)}>
                {c.privacyLabel ?? Copy.paywall.privacyLabel}
              </Link>
            ) : null}
          </View>
          {showDismiss && !nothingToSell ? (
            <Link onPress={handleDismiss}>{c?.dismissLabel ?? Copy.paywall.dismissLabel}</Link>
          ) : null}
        </View>
      </FadeIn>
    </Screen>
  );
}
