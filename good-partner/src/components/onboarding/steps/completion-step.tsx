import { FadeIn } from '@/components/animation'
import { ScreenShell } from '@/components/onboarding/screen-shell'
import { ThemedText } from '@/components/themed-text'
import { Motion } from '@/constants/motion'
import type { StepScreenProps } from '../step-types'

export function CompletionStepScreen({ step, onComplete, onBack, isFirst, isLast }: StepScreenProps) {
  if (step._type !== 'completionStep') return null
  const s = step
  return (
    <ScreenShell onNext={onComplete} onBack={onBack} isFirst={isFirst} isLast={isLast} nextLabel={s.ctaLabel}>
      <FadeIn>
        <ThemedText type="subtitle">{s.title}</ThemedText>
      </FadeIn>
      {s.subtitle ? (
        <FadeIn delay={Motion.stagger.base}>
          <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText>
        </FadeIn>
      ) : null}
    </ScreenShell>
  )
}
