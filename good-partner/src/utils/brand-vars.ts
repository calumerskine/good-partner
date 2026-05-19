import type { ColorSchemeName } from "react-native";
import { COLORS } from "@/constants/theme";
import type {
  BrandTheme,
  BrandThemeColors,
} from "@/utils/sanity/types/brand-theme";

const PALETTE_TO_VAR: Record<keyof BrandThemeColors, `--${string}`> = {
  text: "--color-text",
  background: "--color-bg",
  backgroundElement: "--color-bg-element",
  backgroundSelected: "--color-bg-selected",
  textSecondary: "--color-text-secondary",
};

export type ResolvedBrandPalette = {
  [K in keyof BrandThemeColors]-?: string;
};

/** Active light/dark palette: Sanity override per scheme, else static COLORS. */
export function resolveBrandPalette(
  brandTheme: BrandTheme | null | undefined,
  scheme: ColorSchemeName | null | undefined,
): ResolvedBrandPalette {
  const mode = scheme === "dark" ? "dark" : "light";
  const fromSanity = brandTheme?.[mode];
  console.log("fromSanity", fromSanity);
  const fallback = COLORS[mode];
  console.log("fallback", fallback);
  console.log("theme", {
    text: fromSanity?.text ?? fallback.text,
    background: fromSanity?.background ?? fallback.background,
    backgroundElement:
      fromSanity?.backgroundElement ?? fallback.backgroundElement,
    backgroundSelected:
      fromSanity?.backgroundSelected ?? fallback.backgroundSelected,
    textSecondary: fromSanity?.textSecondary ?? fallback.textSecondary,
  });
  return {
    text: fromSanity?.text ?? fallback.text,
    background: fromSanity?.background ?? fallback.background,
    backgroundElement:
      fromSanity?.backgroundElement ?? fallback.backgroundElement,
    backgroundSelected:
      fromSanity?.backgroundSelected ?? fallback.backgroundSelected,
    textSecondary: fromSanity?.textSecondary ?? fallback.textSecondary,
  };
}

/** Values for NativeWind `VariableContextProvider` (propagates to all className children). */
export function brandVariableProviderValue(
  palette: ResolvedBrandPalette,
): Record<`--${string}`, string> {
  return {
    [PALETTE_TO_VAR.text]: palette.text,
    [PALETTE_TO_VAR.background]: palette.background,
    [PALETTE_TO_VAR.backgroundElement]: palette.backgroundElement,
    [PALETTE_TO_VAR.backgroundSelected]: palette.backgroundSelected,
    [PALETTE_TO_VAR.textSecondary]: palette.textSecondary,
  };
}
