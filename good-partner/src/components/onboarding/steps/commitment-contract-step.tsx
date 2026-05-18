import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function CommitmentContractStepScreen({ step, onNext, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'commitmentContractStep') return null
  const s = step
  return (
    <ScreenShell onNext={onNext} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      <FadeIn delay={Motion.stagger.base}>
        <ThemedText themeColor="textSecondary">[Step type: commitmentContractStep]</ThemedText>
      </FadeIn>
    </ScreenShell>
  )
}
