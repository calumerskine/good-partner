import { useCallback, useState } from 'react'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { Link } from '@/components/ui/link'
import { ThemedText } from '@/components/themed-text'
import { Copy } from '@/constants/copy'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function WelcomeStepScreen({ step, onNext, onBack, isFirst, isLast, onSkipToSignIn }: StepScreenProps) {
  const [visible, setVisible] = useState(true)

  const handleNext = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

  // Hooks must run before any early return, or the hook order changes
  // between renders when the step type does.
  if (step._type !== 'welcomeStep') return null
  const s = step

  return (
    <ScreenShell onNext={handleNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaText} controlsConfig={s.controlsConfig}>
      <FadeIn visible={visible}>
        <ThemedText type="display">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn visible={visible} delay={Motion.stagger.base}>
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {s.subtitle}
          </ThemedText>
        </FadeIn>
      ) : null}
      {onSkipToSignIn ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <Link onPress={onSkipToSignIn} className="items-start pt-2">
            {s.signInPrompt ?? Copy.welcome.signInPrompt}
          </Link>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
