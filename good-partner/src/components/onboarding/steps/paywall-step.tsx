import { useCallback, useState } from 'react'
import { View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { Link } from '@/components/ui/link'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function PaywallStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  const [visible, setVisible] = useState(true)

  const handleNext = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

  const handleBack = useCallback(() => {
    if (!onBack) return
    setVisible(false)
    setTimeout(onBack, Motion.duration.base)
  }, [onBack])

  // Hooks must run before any early return, or the hook order changes
  // between renders when the step type does.
  if (step._type !== 'paywallStep') return null
  const s = step

  return (
    <ScreenShell onNext={handleNext} onBack={handleBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel} controlsConfig={s.controlsConfig}>
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="opacity-60 text-center">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
        <View className="gap-3">
          {(s.features ?? []).map((feature, index) => (
            <View key={index} className="flex-row items-center gap-2">
              <ThemedText className="text-green-500">✓</ThemedText>
              <ThemedText className="opacity-80">{feature}</ThemedText>
            </View>
          ))}
        </View>
      </FadeIn>
      <FadeIn visible={visible} delay={Motion.stagger.base * 3}>
        <Link onPress={handleNext} className="pt-2">
          Skip for now
        </Link>
      </FadeIn>
    </ScreenShell>
  )
}
