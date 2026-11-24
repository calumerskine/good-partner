/**
 * The table's camera, as pure maths (spec §9 "The world", §10 A).
 *
 * The app is one tabletop seen from above. Every region is one screen on it,
 * placed at a `Cell` counted in screens; the camera is the world point at the
 * screen's centre plus a zoom. Pure and worklet-safe — `Stage` calls these on
 * the UI thread — and covered by `camera.check.mjs`.
 */

import { bezierAt } from "../table/deal-pose.ts";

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

/** The finale's pull-out: `out` ms away to zoom `k`, then `in` ms back to rest. */
export type PullOut = { out: number; in: number; k: number };

/**
 * `celebrate-program`'s camera (`effects-table.js`, 0–1100 ms): the camera
 * pulls right out to the point halfway between `via`'s region and the target —
 * Today and the board, both small on one table — at zoom `shape.k`, then
 * pushes in on the target. `q` runs 0..1 linear in time over the whole move;
 * each leg is eased on its own (`ease`, the reference's ease-in-out).
 */
export function pullOutAt(
  from: Camera,
  via: Camera,
  to: Camera,
  q: number,
  shape: PullOut,
  ease: readonly [number, number, number, number],
): Camera {
  "worklet";
  const total = shape.out + shape.in;
  const ms = Math.max(0, Math.min(1, q)) * total;
  const mid = { x: (via.x + to.x) / 2, y: (via.y + to.y) / 2, k: shape.k };
  if (ms < shape.out) {
    const u = bezierAt(ease, ms / shape.out);
    return {
      x: from.x + (mid.x - from.x) * u,
      y: from.y + (mid.y - from.y) * u,
      k: from.k + (mid.k - from.k) * u,
    };
  }
  if (ms >= total) return { x: to.x, y: to.y, k: to.k };
  const u = bezierAt(ease, (ms - shape.out) / shape.in);
  return {
    x: mid.x + (to.x - mid.x) * u,
    y: mid.y + (to.y - mid.y) * u,
    k: mid.k + (to.k - mid.k) * u,
  };
}
