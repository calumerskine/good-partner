import type { ReactNode } from "react";
import { ProgramScreen } from "./program-screen";

/**
 * The `board` region: the live program screen. Android's back here is the home scene's one handler
 * (`planBack` closes the program; Rulings §0.2), so this registers none.
 */
export function ProgramRegion(): ReactNode {
  return <ProgramScreen form="live" />;
}
