import { StyleSheet, TextInput } from 'react-native'
import { Spacing } from '@/constants/theme'
import { useTheme } from '@/hooks/use-theme'

type Props = {
  value: number | undefined
  onChange: (value: number) => void
}

export function NumberInput({ value, onChange }: Props) {
  const theme = useTheme()
  return (
    <TextInput
      style={[
        styles.input,
        { backgroundColor: theme.backgroundElement, color: theme.text },
      ]}
      keyboardType="numeric"
      value={value !== undefined ? String(value) : ''}
      onChangeText={(text) => {
        if (text === '') {
          onChange(undefined as any)
          return
        }
        const num = parseInt(text, 10)
        if (!isNaN(num)) onChange(num)
      }}
      placeholder="Enter a number"
      placeholderTextColor={theme.textSecondary}
    />
  )
}

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.two,
    borderCurve: 'continuous',
    fontSize: 16,
  },
})
