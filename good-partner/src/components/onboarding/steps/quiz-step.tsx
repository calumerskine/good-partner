import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { BottomTabInset, Spacing } from '@/constants/theme'
import { SelectOneInput } from '../inputs/select-one-input'
import { SelectManyInput } from '../inputs/select-many-input'
import { NumberInput } from '../inputs/number-input'
import type { StepScreenProps } from '../step-types'
import type { OnboardingQuestion } from '@/utils/sanity/types/onboarding'
import { useTheme } from '@/hooks/use-theme'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

function renderQuestion(
  question: OnboardingQuestion,
  value: any,
  onChange: (v: any) => void,
) {
  switch (question.type) {
    case 'select_one':
      return (
        <SelectOneInput
          options={question.options ?? []}
          value={value}
          onChange={onChange}
        />
      )
    case 'select_many':
      return (
        <SelectManyInput
          options={question.options ?? []}
          value={value ?? []}
          onChange={onChange}
        />
      )
    case 'number':
      return <NumberInput value={value} onChange={onChange} />
  }
}

export function QuizStepScreen({
  step,
  answers,
  onAnswer,
  onNext,
  onBack,
  isFirst,
}: StepScreenProps) {
  if (step._type !== 'quizStep') return null
  const quizStep = step
  const theme = useTheme();
  const safeAreaInsets = useSafeAreaInsets();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };
  return (
    <ScrollView
    style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInsetAdjustmentBehavior="automatic"
      contentInset={insets}
      contentContainerStyle={styles.container}
    >
      <View style={styles.questions}>
        {(quizStep.questions ?? []).map((question) => (
          <View key={question._key ?? question.key} style={styles.question}>
            <ThemedText type="subtitle">{question.title}</ThemedText>
            {renderQuestion(
              question,
              answers[question.key],
              (v) => onAnswer(question.key, v),
            )}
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
