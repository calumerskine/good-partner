/**
 * The table's camera, as pure maths (spec §9 "The world", §10 A).
 *
 * The app is one tabletop seen from above. Every region is one screen on it,
 * placed at a `Cell` counted in screens; the camera is the world point at the
 * screen's centre plus a zoom. Pure and worklet-safe — `Stage` calls these on
 * the UI thread — and covered by `camera.check.mjs`.
 */

export type Size = { w: number; h: number };

/** A region's place on the table, in screens. */
export type Cell = { col: number; row: number };

/** The world point at the screen's centre, and zoom. */
export type Camera = { x: number; y: number; k: number };

/** The camera at rest on a region: its centre, at zoom 1. */
export function cameraAt(cell: Cell, size: Size): Camera {
  "worklet";
  return {
    x: (cell.col + 0.5) * size.w,
    y: (cell.row + 0.5) * size.h,
    k: 1,
  };
}

/**
 * The world view's transform for a camera, with the world's transform origin
 * at its top-left: scale about the origin, then translate so the camera's world
 * point lands on the screen's centre. At rest on a region this is a whole number
 * of screens.
 */
export function worldTransform(
  c: Camera,
  size: Size,
): { translateX: number; translateY: number; scale: number } {
  "worklet";
  return {
    translateX: size.w / 2 - c.x * c.k,
    translateY: size.h / 2 - c.y * c.k,
    scale: c.k,
  };
}

/**
 * A pan from one camera to another. `u` runs 0..1 and is already eased; the
 * zoom dips by `pull` at the middle of the move (a parabola, so it is exactly
 * zero at both ends) — the camera pulls out a little to travel.
 */
export function panAt(from: Camera, to: Camera, u: number, pull: number): Camera {
  "worklet";
  const dip = 1 - pull * 4 * u * (1 - u);
  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u,
    k: (from.k + (to.k - from.k) * u) * dip,
  };
}
