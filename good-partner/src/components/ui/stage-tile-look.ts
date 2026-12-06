// How each tile of a stage is drawn, by variant and state (05 §4.6; the lab's `stageTilesR1`, `.wt`, `.wt.lg`).
// Pure, so `stage-tile-look.check.mjs` holds the table in plain Node; `stage-tiles.tsx` draws what it says.
import type { TileState } from "@/utils/loop/types";

export type TileVariant = "today" | "program";

export type TileLook = {
  /** `pressable`: a piece on its slab that presses. `inert`: the same drawing, no press (Today's header).
   *  `static`: a piece lying flat, no slab. `flat`: a plain track-coloured block. */
  kind: "pressable" | "inert" | "static" | "flat";
  family: "done" | "action" | "neutral" | null;
  tone: "solid" | "soft" | null;
  /** The slab, when there is one. */
  depth: "control" | "sm" | null;
  radius: "card" | "tile";
  /** The face's height. */
  face: 54 | 56;
  /** What the face carries: the check, or the action's number in one of the object type keys. */
  glyph: "check" | "tileNumberLg" | "tileNumberLgLater" | "tileNumber" | "tileNumberFlat";
  /** The current tile's ring: 3 of gap, 3 of ring. */
  ring: boolean;
  role: "button" | "image";
  /** What lifts a tile with no slab so its face lines up with its neighbours' (the sm slab is 4). */
  lift: 0 | 4;
  /** The face's outline is the family's soft ledge, not its ledge (v2 `.ledge.static:not(.hue-gray)`). */
  softEdge: boolean;
};

export function tileLook(variant: TileVariant, state: TileState, pressable: boolean): TileLook {
  if (variant === "today") {
    // Every tile on Today is a piece, as the owner drew it; only a done one presses.
    if (state === "done")
      return { kind: pressable ? "pressable" : "inert", family: "done", tone: "solid", depth: "control", radius: "card", face: 54, glyph: "check", ring: false, role: pressable ? "button" : "image", lift: 0, softEdge: false };
    if (state === "current")
      return { kind: "inert", family: "action", tone: "solid", depth: "control", radius: "card", face: 54, glyph: "tileNumberLg", ring: true, role: "image", lift: 0, softEdge: false };
    return { kind: "inert", family: "neutral", tone: "soft", depth: "control", radius: "card", face: 54, glyph: "tileNumberLgLater", ring: false, role: "image", lift: 0, softEdge: false };
  }
  if (state === "done")
    return pressable
      ? { kind: "pressable", family: "done", tone: "solid", depth: "sm", radius: "tile", face: 56, glyph: "check", ring: false, role: "button", lift: 0, softEdge: false }
      : { kind: "static", family: "done", tone: "solid", depth: null, radius: "tile", face: 56, glyph: "check", ring: false, role: "image", lift: 4, softEdge: false };
  // The lab as built: the v2 `.solid > .face` shadow overrides `.tile-piece.today`'s ring, and a static piece has no
  // slab and no margin, so it stands on the row's baseline, outlined in the soft ledge (screen review M2).
  if (state === "current")
    return { kind: "static", family: "action", tone: "solid", depth: null, radius: "tile", face: 56, glyph: "tileNumber", ring: false, role: "image", lift: 0, softEdge: true };
  return { kind: "flat", family: null, tone: null, depth: null, radius: "tile", face: 56, glyph: "tileNumberFlat", ring: false, role: "image", lift: 4, softEdge: false };
}

/** Whether tile `n` plays `today-ring-pulse`: it is the one named, it wears today's ring, and motion is on. */
export function pulses(i: { pulse: number | null | undefined; n: number; state: TileState; reduceMotion: boolean }): boolean {
  return i.pulse !== null && i.pulse !== undefined && i.pulse === i.n && i.state === "current" && !i.reduceMotion;
}

/** The emanating ring at progress `p` (0..1, eased): it grows from the steady ring to `to` and fades from `from` to
 *  nothing. At exactly 0 (before its delay is up) it is not drawn. */
export function ringPulseFrame(p: number, to: number, from: number): { scale: number; opacity: number } {
  "worklet";
  if (p <= 0) return { scale: 1, opacity: 0 };
  return { scale: 1 + (to - 1) * p, opacity: from * (1 - p) };
}
