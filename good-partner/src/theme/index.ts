import "@/global.css";
import { Platform } from "react-native";

export const BottomTabInset = Platform.select({ ios: 10, android: 30 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Hex mirrors of the semantic tokens in `global.css`, for the APIs that cannot
 * take a class name — lucide icons, Skia, `ActivityIndicator`, the ruler ticks.
 * `global.css` is the source of truth for anything rendered with `className`;
 * this file must be edited alongside it.
 */
export const Colors = {
  light: {
    canvas: "#F9F8F6",
    canvasSubtle: "#F1EFEA",
    surface: "#FFFFFF",
    content: "#14120F",
    contentMuted: "#6B645C",
    primary: "#14120F",
    border: "#E4E0D8",
    borderStrong: "#CEC8BC",
    track: "#E4E0D8",
    accent: "#4F46E5",
    accentSoft: "#EDECFC",
    success: "#047857",
    successSoft: "#ECFDF5",
    danger: "#DC2626",
    buttonPrimaryText: "#F4F1EC",
  },
  dark: {
    canvas: "#171519",
    canvasSubtle: "#1F1D23",
    surface: "#1D1B21",
    content: "#F4F1EC",
    contentMuted: "#A49DA8",
    primary: "#F4F1EC",
    border: "#2E2A33",
    borderStrong: "#423C48",
    track: "#2E2A33",
    accent: "#A29BFF",
    accentSoft: "#221F3D",
    success: "#34D399",
    successSoft: "#0C2A20",
    danger: "#F87171",
    buttonPrimaryText: "#14120F",
  },
} as const;

export type ColorScheme = keyof typeof Colors;
export type ColorToken = keyof (typeof Colors)["light"];

/** The subset a CMS editor is allowed to point an accent or tint at. */
export const AccentTokens = ["accent", "content", "success", "contentMuted"] as const;
export type AccentToken = (typeof AccentTokens)[number];

/** Horizontal margin of every screen, applied by `Screen` unless overridden. */
export const ScreenGutter = 20;

/** 8px spatial grid. Mirrors `--spacing-*`; use classes where you can. */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
} as const;

/** Mirrors `--radius-*`. */
export const Radii = {
  sm: 4,
  card: 12,
  pill: 999,
} as const;
