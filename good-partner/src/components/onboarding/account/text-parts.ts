// A copy line split around one `{token}`, so the value can render bold (10 §5.4). Pure; text-parts.check.mjs.

export type TextPart = { text: string; bold: boolean };

/** Every `{token}` in `template` becomes a bold part holding `value`; the text between stays plain. Empty plain
 *  parts are dropped; a bold part is kept even when `value` is empty. */
export function splitAround(template: string, token: string, value: string): TextPart[] {
  const pieces = template.split(`{${token}}`);
  const parts: TextPart[] = [];
  pieces.forEach((piece, i) => {
    if (i > 0) parts.push({ text: value, bold: true });
    if (piece) parts.push({ text: piece, bold: false });
  });
  return parts;
}
