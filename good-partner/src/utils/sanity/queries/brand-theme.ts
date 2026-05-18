export const brandThemeQuery = `
  *[_type == "brandTheme"][0] {
    _id,
    light { text, background, backgroundElement, backgroundSelected, textSecondary },
    dark { text, background, backgroundElement, backgroundSelected, textSecondary }
  }
`
