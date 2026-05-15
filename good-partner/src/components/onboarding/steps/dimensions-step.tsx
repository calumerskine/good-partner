import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { BottomTabInset, Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import { useTheme } from '@/hooks/use-theme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { AppDimension } from '@/utils/sanity/types/app-config'
import { useEffect } from 'react'

function generateDimensionScores(dimensions: AppDimension[]): Record<string, number> {
  return Object.fromEntries(
    dimensions.map((dimension) => [
      dimension.id,
      Math.floor(Math.random() * 100),
    ]),
  )
}

export function DimensionsStepScreen({
  step,
  dimensions,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== 'dimensionsStep') return null
  const dimensionsStep = step
  const theme = useTheme()
  const safeAreaInsets = useSafeAreaInsets()
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  }

  useEffect(() => {
    onAnswer('dimensions', generateDimensionScores(dimensions))
  }, [dimensions])
  
  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInsetAdjustmentBehavior="automatic"
      contentInset={insets}
      contentContainerStyle={styles.container}
    >
      <View style={styles.questions}>
        <ThemedText type="subtitle">{dimensionsStep.title}</ThemedText>
        <ThemedText type="default">{dimensionsStep.subtitle}</ThemedText>
        {dimensions.map((dimension) => (
          <View key={dimension.id} style={styles.question}>
            <ThemedText type="default">{dimension.name}</ThemedText>
            {dimension.description ? (
              <ThemedText themeColor="textSecondary">{dimension.description}</ThemedText>
            ) : null}
            {answers.dimensions?.[dimension.id] != null ? (
              <ThemedText themeColor="textSecondary">
                {answers.dimensions[dimension.id]}
              </ThemedText>
            ) : null}
          </View>
        ))}
        
      </View>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}>
            <ThemedText>Back</ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}>
          <ThemedText>Continue</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: { padding: Spacing.four, gap: Spacing.four },
  questions: { gap: Spacing.four },
  question: { gap: Spacing.two },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  button: { padding: Spacing.two },
})
