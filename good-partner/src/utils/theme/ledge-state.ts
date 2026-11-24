// A value import, so it is relative and carries its extension: `ledge-state.check.mjs`
// loads this in plain Node, which resolves neither `@/…` nor an extensionless
// path. `allowImportingTsExtensions` lets TypeScript accept it; Metro resolves
// the exact file name before trying extensions.
import { FAMILY, type FamilyName } from "./family.ts";

/** `solid` is the family's face on its ledge; `soft` its wash on the wash's ledge. */
export type LedgeTone = "solid" | "soft";

/**
 * How far the face sits below rest, in points. A pressed face drops into its
 * slab; a disabled one never moves. Selection has no say: a selected piece
 * stays raised (spec §6) and travels like any other.
 */
export function ledgeOffset(s: {
  pressed: boolean;
  disabled: boolean;
  depth: number;
}): number {
  return s.pressed && !s.disabled ? s.depth : 0;
}

/** The light class is the neutral soft piece's own, so light is unchanged. */
const RAISED_FACE = "bg-neutral-soft dark:bg-navy-2-dark";
const RAISED_SLAB = "bg-neutral-soft-ledge dark:bg-navy-track-dark";
const RAISED_OUTLINE = "border-neutral-soft-ledge dark:border-navy-track-dark";

/**
 * The classes that paint a piece: face, slab, and the face's 2px outline,
 * which is always the slab's colour so the two read as one object.
 *
 * Selected: the face keeps its own colour and the outline and slab turn
 * lavender (`action-face`) — the frame says "chosen", the face still says
 * what it is.
 *
 * `raised`: a soft neutral piece standing on the navy ground. In light it is
 * the same white piece as anywhere. In dark its own fill (`card`, darker than
 * the navy) would read as a hole in the ground, so it is lifted to `navy-2`
 * with a `navy-track` outline and slab: a raised surface. The text on it keeps
 * the paper tokens, which are light in dark.
 *
 * Every value is a literal from `FAMILY` (or one of the literals below), never
 * assembled from a name.
 */
export function ledgeClasses(s: {
  family: FamilyName;
  tone: LedgeTone;
  selected: boolean;
  raised?: boolean;
}): { face: string; slab: string; outline: string } {
  const f = FAMILY[s.family];
  let face = s.tone === "solid" ? f.faceBg : f.softBg;
  const lift = !!s.raised && s.family === "neutral" && s.tone === "soft";
  if (lift) face = RAISED_FACE;
  if (lift && !s.selected) {
    return { face, slab: RAISED_SLAB, outline: RAISED_OUTLINE };
  }
  if (s.selected) {
    return {
      face,
      slab: FAMILY.action.faceBg,
      outline: FAMILY.action.faceBorder,
    };
  }
  return s.tone === "solid"
    ? { face, slab: f.ledgeBg, outline: f.ledgeBorder }
    : { face, slab: f.softLedgeBg, outline: f.softLedgeBorder };
}
