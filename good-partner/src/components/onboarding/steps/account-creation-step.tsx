import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function AccountCreationStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'accountCreationStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger.base}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
      <FadeIn delay={Motion.stagger.base * 2}>
        <ThemedText themeColor="textSecondary">[Step type: accountCreationStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
