import { useCallback, useState } from 'react'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import type { StepScreenProps } from '../step-types'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'

export function QuizPreambleStepScreen({
  step,
  onNext,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'quizPreambleStep') return null
  const s = step

  const [visible, setVisible] = useState(true)

  const handleNext = useCallback(() => {
    setVisible(false)
    setTimeout(onNext, Motion.duration.base)
  }, [onNext])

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
      <FadeIn visible={visible} delay={Motion.stagger.base}>
        <ThemedText className="text-center">{s.subtitle}</ThemedText>
      </FadeIn>
      {s.estimatedTime ? (
        <FadeIn visible={visible} delay={Motion.stagger.base * 2}>
          <ThemedText className="text-center opacity-60">{s.estimatedTime}</ThemedText>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
