import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, View, type HostInstance } from "react-native";
import { CELLS, RegionIdCtx, useStageLayout, WORLD, type RegionId } from "./stage";

/**
 * Today and Profile are kept once visited, so a tab switch keeps each one's
 * scroll position and state. The wizard and the board are passed through: they
 * unmount when the camera leaves them.
 */
const KEPT: ReadonlySet<RegionId> = new Set<RegionId>(["today", "profile"]);

type HeadingSlot = { current: HostInstance | null };

const HeadingCtx = createContext<HeadingSlot | null>(null);

/**
 * A ref for the region's heading: after a camera move lands on the region,
 * screen-reader focus goes here (spec §9 Accessibility) — when the move ends,
 * not before. The last heading mounted wins, so each state of a region (Today's
 * masthead, its error view) can claim it. Off a region it is a no-op.
 */
export function useRegionHeading(): (node: HostInstance | null) => void {
  const slot = use(HeadingCtx);
  return (node) => {
    if (slot && node) slot.current = node;
  };
}

/**
 * One screen of the table, placed at its cell. Renders only what the camera
 * sees: its children mount while it is the active region (or, for a kept
 * region, once it has been visited), and stay for the length of a move away
 * from it so both ends of the move are on screen. A region that is not active
 * is hidden from the screen reader and takes no touches (spec §9
 * Accessibility).
 */
export function Region({ id, children }: { id: RegionId; children: ReactNode }) {
  const { controller, size } = useStageLayout();
  const active = controller.region === id;
  const leaving = controller.leaving === id;
  const [visited, setVisited] = useState(active);
  const [heading] = useState<HeadingSlot>(() => ({ current: null }));
  // Render-phase latch, not an effect: the region must already be mounted on
  // the frame the camera arrives.
  if (active && !visited) setVisited(true);

  // Each landed move: focus this region's heading if the camera is on it.
  const { arrivals } = controller;
  const seen = useRef(arrivals);
  useEffect(() => {
    if (seen.current === arrivals) return;
    seen.current = arrivals;
    if (!active || heading.current === null) return;
    AccessibilityInfo.sendAccessibilityEvent(heading.current, "focus");
  }, [arrivals, active, heading]);

  if (!active && !leaving && !(KEPT.has(id) && visited)) return null;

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
      <RegionIdCtx value={id}>
        <HeadingCtx value={heading}>{children}</HeadingCtx>
      </RegionIdCtx>
    </View>
  );
}
