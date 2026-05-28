import { useCallback, useState } from 'react'
import { Pressable } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function WelcomeStepScreen({ step, onNext, onBack, isFirst, isLast, onSkipToSignIn }: StepScreenProps) {
  if (step._type !== 'welcomeStep') return null
  const s = step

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

  return (
    <ScreenShell onNext={handleNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaText} controlsConfig={s.controlsConfig}>
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText className="opacity-60 text-center">
            {s.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}
      {onSkipToSignIn ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <Pressable onPress={onSkipToSignIn} className="items-center pt-4">
            <ThemedText type="small" className="opacity-60 underline">
              Already have an account? Sign in
            </ThemedText>
          </Pressable>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
