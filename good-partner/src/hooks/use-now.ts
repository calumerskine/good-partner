import { useSyncExternalStore } from "react";
import type { WallMs } from "@/types/domain";
import { readWall, subscribeClock } from "@/utils/local/clock";
import { useOverrides } from "./overrides";

/** The wall clock, re-read on each bump (each minute, on foreground, after a loop action); a fixture's own inside one. */
export function useNow(): WallMs {
  const wall = useSyncExternalStore(subscribeClock, readWall);
  return useOverrides()?.now ?? wall;
}
