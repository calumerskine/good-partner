import type { ReactNode } from "react";
import { MeScreen } from "./me-screen";

/**
 * The `profile` region: the Me tab from live data. Android's back here is the home scene's one handler (Rulings
 * §0.2: `profile` goes to Today), so this registers none; an open sheet registers its own.
 */
export function MeRegion(): ReactNode {
  return <MeScreen />;
}
