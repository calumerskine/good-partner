export type BrandThemeColors = {
  text?: string
  background?: string
  backgroundElement?: string
  backgroundSelected?: string
  textSecondary?: string
}

export type BrandTheme = {
  _id: string
  light?: BrandThemeColors
  dark?: BrandThemeColors
}
