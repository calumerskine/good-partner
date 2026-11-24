import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { CELLS, useStageLayout, WORLD, type RegionId } from "./stage";

/**
 * Today and Profile are kept once visited, so a tab switch keeps each one's
 * scroll position and state. The wizard and the board are passed through: they
 * unmount when the camera leaves them.
 */
const KEPT: ReadonlySet<RegionId> = new Set<RegionId>(["today", "profile"]);

/**
 * One screen of the table, placed at its cell. Renders only what the camera
 * sees: its children mount while it is the active region (or, for a kept
 * region, once it has been visited), and an inactive region is hidden from the
 * screen reader and takes no touches (spec §9 Accessibility).
 */
export function Region({ id, children }: { id: RegionId; children: ReactNode }) {
  const { controller, size } = useStageLayout();
  const active = controller.region === id;
  const [visited, setVisited] = useState(active);
  // Render-phase latch, not an effect: the region must already be mounted on
  // the frame the camera arrives.
  if (active && !visited) setVisited(true);

  if (!active && !(KEPT.has(id) && visited)) return null;

  const cell = CELLS[id];
  return (
    <View
      pointerEvents={active ? "auto" : "none"}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      style={{
        position: "absolute",
        // Placed within the world view, whose top-left is the table's corner.
        left: (cell.col - WORLD.col) * size.w,
        top: (cell.row - WORLD.row) * size.h,
        width: size.w,
        height: size.h,
      }}
    >
      {children}
    </View>
  );
}
