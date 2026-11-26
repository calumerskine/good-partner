import type { RegionId } from "./stage";

/**
 * The regions kept once visited: Today, the board and Profile. A tab switch or
 * a trip down to the board and back keeps each one's scroll position and state
 * (spec §6.6, "Reaching it"). The wizard is passed through: it unmounts when
 * the camera leaves it.
 *
 * Its own module, without JSX, so `region-kept.check.mjs` can import it.
 */
export const KEPT: ReadonlySet<RegionId> = new Set<RegionId>(["today", "board", "profile"]);
