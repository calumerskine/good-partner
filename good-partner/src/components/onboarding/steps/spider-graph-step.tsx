import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { AppDimension } from '@/utils/sanity/types/app-config'

function renderDimension(dimension: AppDimension & { answer?: number }) {
  console.log({dimension})
  return (
    <View key={dimension.id} style={styles.dimension}>
      <ThemedText type="default">{dimension.name}</ThemedText>
      {dimension.answer ? (
        <ThemedText themeColor="textSecondary">{dimension.answer}</ThemedText>
      ) : null}
      {dimension.color ? (
        <View style={[{ backgroundColor: `#${dimension.color}`, width: 50, height: 50 }]} />
      ) : null}
    </View>
  )
}

export function SpiderGraphStepScreen({
  step,
  dimensions,
  answers,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== 'spiderGraphStep') return null
  const s = step

  const dimensionScores = answers.dimensions as Record<string, number> | undefined
  const dimensionsWithAnswers = dimensions.map((dimension) => ({
    ...dimension,
    answer: dimensionScores?.[dimension.id],
  }))
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      {dimensionsWithAnswers.map(renderDimension)}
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
  container: { padding: Spacing.four, gap: Spacing.four },
  dimension: { gap: Spacing.two },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
