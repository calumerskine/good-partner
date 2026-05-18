import { createContext, useContext } from 'react'
import { Colors } from '@/constants/theme'
import type { BrandTheme } from '@/utils/sanity/types/brand-theme'

type ColorPalette = {
  text: string
  background: string
  backgroundElement: string
  backgroundSelected: string
  textSecondary: string
}

type ThemeColors = { light: ColorPalette; dark: ColorPalette }

export const ThemeContext = createContext<ThemeColors>(Colors)

export function useThemeColors(): ThemeColors {
  return useContext(ThemeContext)
}

export function mergeBrandTheme(base: ThemeColors, cms: BrandTheme | null | undefined): ThemeColors {
  if (!cms) return base
  return {
    light: cms.light ? { ...base.light, ...filterDefined(cms.light) } : base.light,
    dark: cms.dark ? { ...base.dark, ...filterDefined(cms.dark) } : base.dark,
  }
}

function filterDefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v != null),
  ) as Partial<T>
}
