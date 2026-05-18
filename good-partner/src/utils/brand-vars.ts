import { vars } from 'nativewind'
import type { BrandThemeColors } from '@/utils/sanity/types/brand-theme'

const PALETTE_TO_VAR: Record<keyof BrandThemeColors, string> = {
  text:               '--color-text',
  background:         '--color-bg',
  backgroundElement:  '--color-bg-element',
  backgroundSelected: '--color-bg-selected',
  textSecondary:      '--color-text-secondary',
}

export function brandVarsFromPalette(palette: BrandThemeColors | undefined) {
  if (!palette) return {}
  const resolved: Record<string, string> = {}
  for (const [key, cssVar] of Object.entries(PALETTE_TO_VAR)) {
    const val = (palette as Record<string, string | undefined>)[key]
    if (val) resolved[cssVar] = val
  }
  if (Object.keys(resolved).length === 0) return {}
  return vars(resolved)
}
