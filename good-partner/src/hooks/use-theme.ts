import { useThemeColors } from '@/contexts/theme-context'
import { useColorScheme } from '@/hooks/use-color-scheme'

export function useTheme() {
  const scheme = useColorScheme()
  const colors = useThemeColors()
  const theme = scheme === 'unspecified' ? 'light' : scheme
  return colors[theme]
}
