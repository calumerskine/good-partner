import { View } from 'react-native'
import { Button } from '@expo/ui'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BottomTabInset } from '@/constants/theme'
import { SpiderGraph } from '../spider-graph'
import type { StepScreenProps } from '../step-types'

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
  isLast,
}: StepScreenProps) {
  if (step._type !== 'spiderGraphStep') return null
  const s = step
  const safeAreaInsets = useSafeAreaInsets()
  const navInset = safeAreaInsets.bottom + BottomTabInset + 8

  const dimensionScores = answers.dimensions as Record<string, number> | undefined
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }))

  return (
    <SpiderGraph
      title={s.title}
      subtitle={s.subtitle}
      dimensions={dimensionsWithAnswers}
      navInset={navInset}
      navigation={
        <>
          {!isFirst ? (
            <Button label="Back" onPress={onBack} variant="text" />
          ) : (
            <View />
          )}
          <Button label={isLast ? 'Get Started' : 'Continue'} onPress={onNext} />
        </>
      }
    />
  )
}
