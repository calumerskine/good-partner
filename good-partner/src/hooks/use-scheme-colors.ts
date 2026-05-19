import { useColorScheme } from 'react-native'
import { COLORS } from '@/constants/theme'

export function useSchemeColors() {
  const scheme = useColorScheme()
  return COLORS[scheme === 'dark' ? 'dark' : 'light']
}
