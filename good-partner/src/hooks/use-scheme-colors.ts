import { useColorScheme } from '@/hooks/use-color-scheme'
import { useBrandTheme } from '@/utils/sanity/api/brand-theme'
import { resolveBrandPalette } from '@/utils/brand-vars'

export function useSchemeColors() {
  const scheme = useColorScheme()
  const { data: brandTheme } = useBrandTheme()
  return resolveBrandPalette(brandTheme, scheme)
}
