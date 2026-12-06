/** A text field's cursor and selection colour, from the theme's accent (the walk, D8: left to the system tint, the
 *  caret all but vanished on the dark letter). Spread onto every `TextInput`: `{...caretColors(Colors[scheme])}`. */
export function caretColors(palette: { accent: string }): { selectionColor: string; cursorColor: string } {
  return { selectionColor: palette.accent, cursorColor: palette.accent };
}
