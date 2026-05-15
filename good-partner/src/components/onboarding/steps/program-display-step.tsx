import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import type { StepScreenProps } from '../step-types'
import type { ProgramDisplayStep } from '@/utils/sanity/types/onboarding'

export function ProgramDisplayStepScreen({
  step,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  const s = step as ProgramDisplayStep
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.container}
    >
      <ThemedText type="subtitle">{s.title}</ThemedText>
      {s.subtitle ? <ThemedText themeColor="textSecondary">{s.subtitle}</ThemedText> : null}
      <ThemedText themeColor="textSecondary">[Step type: programDisplayStep]</ThemedText>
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
