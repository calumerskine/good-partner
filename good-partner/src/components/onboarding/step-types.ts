// src/components/onboarding/step-types.ts
import type { AppDimension } from '@/utils/sanity/types/app-config'
import type { OnboardingQuestion } from '@/utils/sanity/types/onboarding'
import type { FlatStep, StepPart } from './flatten-steps'

export type { StepHud } from './step-hud'

export type StepScreenProps = {
  step: FlatStep
  /** Which screen of a split step this is — the same as `step.part`. */
  part?: StepPart
  dimensions: AppDimension[]
  allQuestions: OnboardingQuestion[]
  answers: Record<string, any>
  onAnswer: (key: string, value: any) => void
  onNext: () => void
  /** On, past the program overview: "Choose this program" commits, so it goes
   *  straight to the account (the overview is "Preview"'s). */
  onCommit?: () => void
  /** The wizard's back. The HUD's back icon runs it; a step only says whether it shows. */
  onBack?: () => void
  onComplete: () => void | Promise<void>
  onSkipToSignIn?: () => void
  onGoToStart?: () => void
  /** Nothing to go back to: the step shows no back icon. */
  isFirst: boolean
  isLast: boolean
  /** Questions still to come in the quiz, this one included: the deck's count. */
  questionsLeft?: number
  /** The dimension name of the round that ends just before this step (`doneBefore`), if
   *  one does: the plate's label, or the blind-spot heading's, starts with "{it} done" (§5). */
  doneName?: string
  /** The UI gallery only (`capture-scenarios`): a state to show at rest instead of reaching it by play. */
  capture?: { sealed?: boolean }
}
