import { Motion } from "@/constants/motion";

/**
 * A full screen's rise (`presentation: 'full'` and the three ending screens):
 * in, it fades up from `rise` px below over `inMs` on ease-out; out, the
 * reverse over `outMs` on ease-in. Reduce Motion: opacity only, at
 * `Motion.reduce.fade`.
 */
export const FULL_SCREEN = { rise: 36, inMs: 320, outMs: Motion.duration.sheetOut } as const;
