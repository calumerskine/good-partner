import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'

export function ProgramGenerationStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== 'programGenerationStep') return null
  const s = step
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      <ThemedText themeColor="textSecondary">[Step type: programGenerationStep]</ThemedText>
      <View style={styles.nav}>
        {!isFirst ? (
          <Pressable onPress={onBack} style={styles.button}><ThemedText>Back</ThemedText></Pressable>
        ) : (
          <View />
        )}
        <Pressable onPress={onNext} style={styles.button}><ThemedText>Continue</ThemedText></Pressable>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: Spacing.four, gap: Spacing.four },
  nav: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.two },
  button: { padding: Spacing.two },
})
