import { createContext, useContext } from 'react'
import type { BrandTheme } from '@/utils/sanity/types/brand-theme'

type ColorPalette = {
  text: string
  background: string
  backgroundElement: string
  backgroundSelected: string
  textSecondary: string
}

type ThemeColors = { light: ColorPalette; dark: ColorPalette }

const defaultColors: ThemeColors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
}

export const ThemeContext = createContext<ThemeColors>(defaultColors)

export function useThemeColors(): ThemeColors {
  return useContext(ThemeContext)
}

export function mergeBrandTheme(base: ThemeColors, cms: BrandTheme | null | undefined): ThemeColors {
  if (!cms) return base
  return {
    light: { ...base.light, ...filterDefined(cms.light) },
    dark: { ...base.dark, ...filterDefined(cms.dark) },
  }
}

function filterDefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v != null),
  ) as Partial<T>
}
