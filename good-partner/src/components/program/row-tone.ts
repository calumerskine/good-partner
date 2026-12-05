// A program row's tone (08 §5.2, round 2 §4). Pure, no imports. Checked by row-tone.check.mjs.

const channel = (hex: string, at: number) => {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  return (
    0.2126 * channel(hex, 1) +
    0.7152 * channel(hex, 3) +
    0.0722 * channel(hex, 5)
  );
}

/** WCAG contrast ratio of two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Text on a row is body-sized, so it needs the normal-text ratio. */
const MIN_RATIO = 4.5;

/** A program row's face: the set's face carrying its `on` ink where that reads at 4.5:1, else its tint with its ink (round 2 §4). */
export function rowTone(roles: { face: string; on: string }): "solid" | "soft" {
  return contrastRatio(roles.face, roles.on) >= MIN_RATIO ? "solid" : "soft";
}
