import { useCallback, useState } from 'react'
import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'
import type { Program } from '@/utils/sanity/types/program'

export function ProgramDisplayStepScreen({ step, answers, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'programDisplayStep') return null
  const s = step

  const matchedProgram = answers.matchedProgram as Program | null | undefined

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
    <ScreenShell onNext={handleNext} onBack={handleBack} isFirst={isFirst} isLast={isLast}>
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
      {matchedProgram ? (
        <>
          <FadeIn visible={visible} delay={Motion.stagger.base * (s.subtitle ? 2 : 1)}>
            <ThemedText type="title" className="text-center">
              {matchedProgram.name}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * (s.subtitle ? 3 : 2)}>
            <ThemedText className="opacity-60">
              Primary focus: {matchedProgram.primaryDimension}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * (s.subtitle ? 4 : 3)}>
            <ThemedText className="opacity-60">
              Supporting: {matchedProgram.supportingDimension}
            </ThemedText>
          </FadeIn>
          <FadeIn visible={visible} delay={Motion.stagger.base * (s.subtitle ? 5 : 4)}>
            <ThemedText className="opacity-60">
              Duration: {matchedProgram.weeks.length} weeks
            </ThemedText>
          </FadeIn>
        </>
      ) : (
        <FadeIn visible={visible} delay={Motion.stagger.base * (s.subtitle ? 2 : 1)}>
          <ThemedText className="opacity-60 text-center">
            Finding your program…
          </ThemedText>
        </FadeIn>
      )}
    </ScreenShell>
  )
}
