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

/**
 * The classes that paint a piece: face, slab, and the face's 2px outline,
 * which is always the slab's colour so the two read as one object.
 *
 * Selected: the face keeps its own colour and the outline and slab turn
 * lavender (`action-face`) — the frame says "chosen", the face still says
 * what it is.
 *
 * Every value is a literal from `FAMILY`, never assembled from a name.
 */
export function ledgeClasses(s: {
  family: FamilyName;
  tone: LedgeTone;
  selected: boolean;
}): { face: string; slab: string; outline: string } {
  const f = FAMILY[s.family];
  const face = s.tone === "solid" ? f.faceBg : f.softBg;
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
