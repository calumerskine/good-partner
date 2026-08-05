import { useCallback, useMemo, useState } from 'react'
import { Pressable, View } from 'react-native'
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases'
import RevenueCatUI from 'react-native-purchases-ui'
import { useQueryClient } from '@tanstack/react-query'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { Link } from '@/components/ui/link'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import {
  customerInfoQueryKey,
  useOffering,
  usePurchase,
  useRestorePurchases,
} from '@/hooks/use-subscription'
import { cn } from '@/utils/cn'
import { mergePaywallPackages, type PaywallRow } from '@/utils/paywall/merge-packages'
import { isRevenueCatConfigured } from '@/utils/revenuecat'
import { syncSubscription } from '@/utils/supabase/api/subscription'
import type { StepScreenProps } from '../step-types'

/** Used when the CMS has not authored the step-level copy. */
const BASELINE_TITLE = 'Go further'
const BASELINE_CTA = 'Subscribe'

export function PaywallStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  const [visible, setVisible] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const offeringId = step._type === 'paywallStep' ? step.offeringId : undefined
  const cmsPackages = step._type === 'paywallStep' ? step.packages : undefined
  const { data: offering, isLoading } = useOffering(offeringId)
  const purchase = usePurchase()
  const restore = useRestorePurchases()
  const queryClient = useQueryClient()

  // What is for sale comes from RevenueCat; how it reads comes from Sanity.
  // With no CMS entries this is still the full offering under its store titles.
  const rows: PaywallRow[] = useMemo(
    () => mergePaywallPackages(offering?.availablePackages ?? [], cmsPackages),
    [offering, cmsPackages],
  )

  // Defaults to the first row — CMS order, so the recommended plan — until the user picks.
  const selected: PurchasesPackage | undefined =
    rows.find((r) => r.pkg.identifier === selectedId)?.pkg ?? rows[0]?.pkg

  const advance = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

  const handleBack = useCallback(() => {
    if (!onBack) return
    setVisible(false)
    setTimeout(onBack, Motion.duration.base)
  }, [onBack])

  const handlePurchase = useCallback(() => {
    // No offerings (or RevenueCat unconfigured) — don't trap the user in onboarding.
    if (!selected) {
      advance()
      return
    }
    setError(null)
    purchase.mutate(selected, {
      onSuccess: advance,
      onError: (e: any) => {
        if (e?.userCancelled) return
        setError(e?.message ?? 'Purchase failed. Please try again.')
      },
    })
  }, [selected, purchase, advance])

  const handleRestore = useCallback(() => {
    setError(null)
    restore.mutate(undefined, {
      onSuccess: (wasPremium) => {
        if (wasPremium) advance()
        else setError('No previous purchase found.')
      },
      onError: (e: any) => setError(e?.message ?? 'Restore failed. Please try again.'),
    })
  }, [restore, advance])

  // The RevenueCat-hosted paywall reports the transaction; advancing is left to
  // `onDismiss`, which also fires on a successful purchase (so we don't advance twice).
  const handleEntitled = useCallback(
    ({ customerInfo }: { customerInfo: CustomerInfo }) => {
      syncSubscription(customerInfo)
        .catch(() => {})
        .finally(() => queryClient.invalidateQueries({ queryKey: customerInfoQueryKey }))
    },
    [queryClient],
  )

  // Hooks must run before any early return, or the hook order changes
  // between renders when the step type does.
  if (step._type !== 'paywallStep') return null
  const s = step

  if (s.useRevenueCatPaywall && isRevenueCatConfigured) {
    // A named offering must resolve before rendering, or the paywall flashes the
    // current one first. No id means "current", which the component resolves itself.
    if (offeringId && isLoading) return null
    return (
      <View className="flex-1">
        <RevenueCatUI.Paywall
          options={offering ? { offering } : undefined}
          onPurchaseCompleted={handleEntitled}
          onRestoreCompleted={handleEntitled}
          onDismiss={onNext}
        />
      </View>
    )
  }

  return (
    <ScreenShell
      onNext={handlePurchase}
      onBack={handleBack}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaLabel ?? BASELINE_CTA}
      nextLoading={purchase.isPending || restore.isPending}
      controlsConfig={s.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="displaySerif">{s.title ?? BASELINE_TITLE}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText type="bodySans" className="text-content-muted dark:text-content-muted-dark">
            {s.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
        {/* Features as a ruled list, not ticks: the checkmark column was the
            one place `success` appeared outside a completion. */}
        <View className="border-t border-border dark:border-border-dark">
          {(s.features ?? []).map((feature, index) => (
            <View
              key={index}
              className="border-b border-border dark:border-border-dark py-3"
            >
              <ThemedText type="bodySans">{feature}</ThemedText>
            </View>
          ))}
        </View>
      </FadeIn>
      <FadeIn visible={visible} delay={Motion.stagger.base * 3}>
        <View className="gap-2">
          {isLoading ? (
            <ThemedText type="labelMono" className="text-content-muted dark:text-content-muted-dark">
              Loading plans…
            </ThemedText>
          ) : (
            rows.map((row) => (
              <Pressable
                key={row.pkg.identifier}
                onPress={() => setSelectedId(row.pkg.identifier)}
                accessibilityRole="radio"
                accessibilityState={{ selected: row.pkg.identifier === selected?.identifier }}
                accessibilityLabel={`${row.title}, ${row.priceString}`}
                className={cn(
                  // Same selection language as the quiz options: the border
                  // goes to ink, nothing else changes.
                  'gap-2 rounded-sm border px-4 py-4 active:opacity-70',
                  row.pkg.identifier === selected?.identifier
                    ? 'border-content dark:border-content-dark bg-canvas-subtle dark:bg-canvas-subtle-dark'
                    : 'border-border dark:border-border-dark',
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
                      <ThemedText
                        type="statusBadge"
                        className="text-accent dark:text-accent-dark"
                      >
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
      <FadeIn visible={visible} delay={Motion.stagger.base * 4}>
        <View className="gap-3">
          {rows.length > 0 ? <Link onPress={handleRestore}>Restore purchase</Link> : null}
          <Link onPress={advance}>Skip for now</Link>
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
