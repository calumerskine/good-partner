import type { WallMs } from "@/types/domain";
import { toWall } from "@/utils/loop/time";

/**
 * The app's one clock. All shell code reads time here; nothing else calls
 * `Date.now()`. `readWall()` is the reading taken at the last bump, stable
 * between bumps, so a render never sees two times. The shell bumps it on
 * foreground, at each minute boundary and after every loop action. The dev
 * offset moves it (dev panel, the door's fixtures).
 */
let offset = 0;
let wall: WallMs = toWall(new Date(Date.now()));
const listeners = new Set<() => void>();

/** The real time plus the dev offset. */
export function nowDate(): Date {
  return new Date(Date.now() + offset);
}

/** Takes a new reading and tells every reader. */
export function bumpClock(): void {
  wall = toWall(nowDate());
  for (const l of listeners) l();
}

export function readWall(): WallMs {
  return wall;
}

export function subscribeClock(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function setDevOffset(ms: number): void {
  offset = ms;
  bumpClock();
}

export function devOffset(): number {
  return offset;
}
