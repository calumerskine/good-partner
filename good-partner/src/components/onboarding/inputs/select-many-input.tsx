import { Pressable, StyleSheet, View } from 'react-native'
import { ThemedText } from '@/components/themed-text'
import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'
import type { OnboardingQuestionOption } from '@/utils/sanity/types/onboarding'

type Props = {
  options: OnboardingQuestionOption[]
  value: string[]
  onChange: (value: string[]) => void
}

export function SelectManyInput({ options, value, onChange }: Props) {
  const theme = useTheme()

  function toggle(optionValue: string) {
    if (value.includes(optionValue)) {
      onChange(value.filter((v) => v !== optionValue))
    } else {
      onChange([...value, optionValue])
    }
  }

  return (
    <View style={styles.container}>
      {options.map((option) => (
        <Pressable
          key={option.value}
          onPress={() => toggle(option.value)}
          style={[
            styles.option,
            {
              backgroundColor: value.includes(option.value)
                ? theme.backgroundSelected
                : theme.backgroundElement,
            },
          ]}
        >
          <ThemedText>{option.label}</ThemedText>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { gap: Spacing.two },
  option: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
  },
})
