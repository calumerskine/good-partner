import "@/global.css";
import { Platform } from "react-native";

export const COLORS = {
  light: {
    text:               "#000000",
    background:         "#ffffff",
    backgroundElement:  "#F0F0F3",
    backgroundSelected: "#E0E1E6",
    textSecondary:      "#60646C",
  },
  dark: {
    text:               "#ffffff",
    background:         "#000000",
    backgroundElement:  "#212225",
    backgroundSelected: "#2E3135",
    textSecondary:      "#B0B4BA",
  },
} as const

export type ThemeColor =
  | 'text'
  | 'background'
  | 'backgroundElement'
  | 'backgroundSelected'
  | 'textSecondary'

export const ColorVars: Record<ThemeColor, string> = {
  text:               'var(--color-text)',
  background:         'var(--color-bg)',
  backgroundElement:  'var(--color-bg-element)',
  backgroundSelected: 'var(--color-bg-selected)',
  textSecondary:      'var(--color-text-secondary)',
}

export const Fonts = Platform.select({
  ios: {
    sans:    "system-ui",
    serif:   "ui-serif",
    rounded: "ui-rounded",
    mono:    "ui-monospace",
  },
  default: {
    sans:    "normal",
    serif:   "serif",
    rounded: "normal",
    mono:    "monospace",
  },
  web: {
    sans:    "var(--font-display)",
    serif:   "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono:    "var(--font-mono)",
  },
})

export const BottomTabInset  = Platform.select({ ios: 10, android: 30 }) ?? 0
export const MaxContentWidth = 800
