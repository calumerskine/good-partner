import { useCallback, useState } from 'react'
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
import { isRevenueCatConfigured } from '@/utils/revenuecat'
import { syncSubscription } from '@/utils/supabase/api/subscription'
import type { StepScreenProps } from '../step-types'

export function PaywallStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  const [visible, setVisible] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const offeringId = step._type === 'paywallStep' ? step.offeringId : undefined
  const { data: offering, isLoading } = useOffering(offeringId)
  const packages: PurchasesPackage[] = offering?.availablePackages ?? []
  const purchase = usePurchase()
  const restore = useRestorePurchases()
  const queryClient = useQueryClient()

  // Defaults to the first package until the user picks one.
  const selected: PurchasesPackage | undefined =
    packages.find((p: PurchasesPackage) => p.identifier === selectedId) ?? packages[0]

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
      nextLabel={s.ctaLabel}
      nextLoading={purchase.isPending || restore.isPending}
      controlsConfig={s.controlsConfig}
    >
      <FadeIn visible={visible}>
        <ThemedText type="displaySerif">{s.title}</ThemedText>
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
            packages.map((pkg: PurchasesPackage) => (
              <Pressable
                key={pkg.identifier}
                onPress={() => setSelectedId(pkg.identifier)}
                accessibilityRole="radio"
                accessibilityState={{ selected: pkg.identifier === selected?.identifier }}
                className={cn(
                  // Same selection language as the quiz options: the border
                  // goes to ink, nothing else changes.
                  'flex-row items-center justify-between gap-3 rounded-sm border px-4 py-4 active:opacity-70',
                  pkg.identifier === selected?.identifier
                    ? 'border-content dark:border-content-dark bg-canvas-subtle dark:bg-canvas-subtle-dark'
                    : 'border-border dark:border-border-dark',
                )}
              >
                <ThemedText type="labelSans">{pkg.product.title}</ThemedText>
                <ThemedText type="ledgerNumber">{pkg.product.priceString}</ThemedText>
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
          {packages.length > 0 ? <Link onPress={handleRestore}>Restore purchase</Link> : null}
          <Link onPress={advance}>Skip for now</Link>
        </View>
      </FadeIn>
    </ScreenShell>
  )
}
