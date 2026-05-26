import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import type { StepScreenProps } from '../step-types'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'

export function WelcomeStepScreen({
  step,
  onNext,
  onSkipToSignIn,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'welcomeStep') return null
  const s = step

  const [visible, setVisible] = useState(true)

  const handleNext = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

  const handleSignIn = useCallback(() => {
    setVisible(false)
    setTimeout(() => onSkipToSignIn?.(), Motion.duration.base)
  }, [onSkipToSignIn])

  return (
    <ScreenShell
      onNext={handleNext}
      isFirst={isFirst}
      isLast={isLast}
      nextLabel={s.ctaText}
    >
      <FadeIn visible={visible}>
        <ThemedText type="subtitle" className="text-center">
          {s.title}
        </ThemedText>
      </FadeIn>
      <FadeIn visible={visible}>
        <ThemedText className="text-center">{s.subtitle}</ThemedText>
      </FadeIn>
      {onSkipToSignIn ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <View className="items-center">
            <Pressable onPress={handleSignIn} className="py-2">
              <ThemedText className="opacity-60 text-xs">
                Already have an account? Sign in
              </ThemedText>
            </Pressable>
          </View>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
