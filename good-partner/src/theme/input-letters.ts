import type { TextStyle } from "react-native";

/** A text field's letter spacing, named on every `TextInput` (the stills, phase B): iOS reuses a TextInput's native
 *  view, and a spacing the new field leaves unset keeps the last field's, so the code field's 10 px tracking came back
 *  on the email field after it. Plain letters unless the field asks for its own. Put it in the field's `style`. */
export function letterSpacingOf(tracking = 0): Pick<TextStyle, "letterSpacing"> {
  return { letterSpacing: tracking };
}
