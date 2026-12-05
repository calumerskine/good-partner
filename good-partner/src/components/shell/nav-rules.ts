// The shell's routing as pure rules (06 §5.1). Imports `@/` only as types and its siblings by relative path.
import type { RegionId } from "@/components/stage/stage";

/** Android's back on the home regions: the shell's one handler. */
export function planBack(f: { region: RegionId }): "closeProgram" | "goToday" | "system" {
  if (f.region === "board") return "closeProgram";
  if (f.region === "next" || f.region === "profile") return "goToday";
  return "system";
}
