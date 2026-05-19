import { StyleSheet, TextInput } from 'react-native'
import { useSchemeColors } from '@/hooks/use-scheme-colors'

type Props = {
  value:    number | undefined
  onChange: (value: number) => void
}

export function NumberInput({ value, onChange }: Props) {
  const colors = useSchemeColors()
  return (
    <TextInput
      style={styles.input}
      className="bg-[--color-bg-element] text-[--color-text]"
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
      placeholderTextColor={colors.textSecondary}
    />
  )
}

const styles = StyleSheet.create({
  input: {
    paddingHorizontal: 16,
    paddingVertical:   16,
    borderRadius:      8,
    borderCurve:       'continuous',
    fontSize:          16,
  },
})
