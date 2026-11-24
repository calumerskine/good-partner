import { createContext, use, useEffect, useState, type ReactNode } from "react";
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  cancelAnimation,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { Colors } from "@/theme";
import { cameraAt, worldTransform, type Cell, type Size } from "./camera";

/**
 * The one stage (spec §10 A). The app is a tabletop seen from above; every
 * screen is a region of it at a fixed cell, and going somewhere is a camera
 * move, not a route. Layers, bottom to top:
 *
 *   ground   — the table's colour: canvas by day, navy at night.
 *   world    — every region, at its cell, under one camera transform.
 *   overlay  — above the world and outside the camera: carried objects, sheets,
 *              the paywall gate.
 *   HUD      — the top row, the footer button and the tab bar. Outside the
 *              camera, never moves with it, and owns the safe-area insets.
 *
 * The app mounts exactly one stage, for its whole life: onboarding and home
 * are scenes on the same table (the wizard one screen left of Today), so a
 * hand-off between them is a camera move, not a remount (spec §10 A, C).
 *
 * Its seam is `go(region, move)`. In this build every `Move` is a cut — which is
 * also the Reduce Motion form — so the whole app runs on the stage before any
 * camera animation exists. Pans, drops and pull-outs land behind `go`.
 */

export type RegionId = "wizard" | "today" | "board" | "profile";

/** Where each region sits on the table, in screens. */
export const CELLS: Record<RegionId, Cell> = {
  wizard: { col: -1, row: 0 },
  today: { col: 0, row: 0 },
  board: { col: 0, row: 1 },
  profile: { col: 1, row: 0 },
};

/**
 * The table's extent, in screens: the smallest box holding every cell. The
 * world view is exactly this box, so every region lies inside its parent's
 * bounds — Android does not deliver a touch to a child outside its parent.
 */
const cols = Object.values(CELLS).map((c) => c.col);
const rows = Object.values(CELLS).map((c) => c.row);
export const WORLD = {
  col: Math.min(...cols),
  row: Math.min(...rows),
  cols: Math.max(...cols) - Math.min(...cols) + 1,
  rows: Math.max(...rows) - Math.min(...rows) + 1,
};

/** The reference's footer bottom padding (`.hud-foot`), a floor where there is no home indicator. */
const FOOTER_FLOOR = 22;

export type Move =
  | { kind: "cut" }
  | { kind: "pan"; ms: number; pull: number }
  | { kind: "drop" }
  | { kind: "pull-out" };

export type StageController = {
  region: RegionId;
  go(to: RegionId, move?: Move): void;
  /** Ends any move in flight at its destination. A HUD press calls this first. */
  snap(): void;
  camera: { x: SharedValue<number>; y: SharedValue<number>; k: SharedValue<number> };
  /** 0 = day (canvas ground), 1 = night (navy ground). */
  night: SharedValue<number>;
  setNight(on: boolean, ms?: number): void;
  /** The stage's measured size. Written by `Stage`; read by `go` to place the camera. */
  size: SharedValue<Size>;
};

/**
 * The app's one controller. `initial` is read once — the camera starts at rest
 * on that region, so the first frame is already the right one.
 */
export function useStageController(initial: RegionId): StageController {
  const win = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const [region, setRegion] = useState<RegionId>(initial);
  const [start] = useState(() =>
    cameraAt(CELLS[initial], { w: win.width, h: win.height }),
  );
  const size = useSharedValue<Size>({ w: win.width, h: win.height });
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);
  const k = useSharedValue(start.k);
  const night = useSharedValue(0);
  const nightTarget = useSharedValue(0);
  // Where the camera is going, not where the render that made this closure
  // thought it was: `go(a)` then `snap()` in one handler must stay on `a`.
  const destination = useSharedValue<RegionId>(initial);

  const cutTo = (to: RegionId) => {
    const c = cameraAt(CELLS[to], size.get());
    cancelAnimation(x);
    cancelAnimation(y);
    cancelAnimation(k);
    x.set(c.x);
    y.set(c.y);
    k.set(c.k);
  };

  return {
    region,
    // Every move is a cut in this build; `move` names the intent so the camera
    // animation can land behind this seam without touching a caller.
    go(to) {
      destination.set(to);
      cutTo(to);
      setRegion(to);
    },
    snap() {
      cutTo(destination.get());
      cancelAnimation(night);
      night.set(nightTarget.get());
    },
    camera: { x, y, k },
    night,
    setNight(on, ms = 0) {
      const target = on ? 1 : 0;
      nightTarget.set(target);
      cancelAnimation(night);
      // Reduce Motion: Snap — the same end state, no fade.
      if (ms > 0 && !reduceMotion) {
        night.set(withTiming(target, { duration: ms, easing: Motion.easing.inOut }));
      } else {
        night.set(target);
      }
    },
    size,
  };
}

type StageContext = {
  controller: StageController;
  size: Size;
  /** How much of the screen the HUD covers, top and bottom, safe area included. */
  hud: { top: number; bottom: number };
  setCovers: (update: (n: number) => number) => void;
  setModals: (update: (n: number) => number) => void;
};

const StageCtx = createContext<StageContext | null>(null);

function useStageContext(): StageContext {
  const ctx = use(StageCtx);
  if (!ctx) throw new Error("useStage must be used inside a <Stage>");
  return ctx;
}

/** The controller of the stage this component is on. */
export function useStage(): StageController {
  return useStageContext().controller;
}

/** @internal — `Region` places itself with these. */
export function useStageLayout(): { controller: StageController; size: Size } {
  const { controller, size } = useStageContext();
  return { controller, size };
}

/**
 * What a region's content must clear: the HUD's height at the top and the
 * bottom, safe area included. The HUD owns the insets, so a region pads by
 * these instead of reading the safe area itself.
 */
export function useHudInsets(): { top: number; bottom: number } {
  return useStageContext().hud;
}

/**
 * An overlay that draws a full-screen modal of its own (the kept-day sheet)
 * takes the HUD away while it is up, so the tab bar does not sit on top of the
 * modal's own controls. The celebrations draw their Continue in the HUD
 * instead, and the scene hands the stage no tab bar while one plays.
 */
export function useCoverHud(covered: boolean): void {
  // Off a stage (the capture gallery's bare screens) there is no HUD to cover.
  const setCovers = use(StageCtx)?.setCovers;
  useEffect(() => {
    if (!covered || !setCovers) return;
    setCovers((n) => n + 1);
    return () => setCovers((n) => n - 1);
  }, [covered, setCovers]);
}

/**
 * An overlay that is modal (the kept-day sheet) takes the world out of the
 * screen reader while it is up. iOS honours the sheet's own
 * `accessibilityViewIsModal`; Android has no such flag, so without this
 * TalkBack could swipe from the sheet onto Today behind the scrim.
 */
export function useModalOverlay(open: boolean): void {
  const setModals = use(StageCtx)?.setModals;
  useEffect(() => {
    if (!open || !setModals) return;
    setModals((n) => n + 1);
    return () => setModals((n) => n - 1);
  }, [open, setModals]);
}

/**
 * What a scene hands the stage: its HUD (top row, footer, tab bar) and its
 * overlay (sheets, the paywall gate) — everything outside the camera.
 */
export type StageHud = {
  top?: ReactNode;
  footer?: ReactNode;
  tabs?: ReactNode;
  overlay?: ReactNode;
};

type StageProps = StageHud & {
  controller: StageController;
  children: ReactNode;
};

export function Stage({ controller, top, footer, tabs, overlay, children }: StageProps) {
  const win = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [size, setSize] = useState<Size>({ w: win.width, h: win.height });
  const [topHeight, setTopHeight] = useState(0);
  const [bottomHeight, setBottomHeight] = useState(0);
  const [covers, setCovers] = useState(0);
  const [modals, setModals] = useState(0);

  const { camera, night, size: sizeValue } = controller;
  const day = Colors[scheme].canvas;
  const navy = Colors[scheme].navy;

  const groundStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(night.get(), [0, 1], [day, navy]),
  }));

  const worldStyle = useAnimatedStyle(() => {
    const s = sizeValue.get();
    const t = worldTransform(
      { x: camera.x.get(), y: camera.y.get(), k: camera.k.get() },
      s,
    );
    // `worldTransform` scales about the world's origin; RN scales this view
    // about its own centre, so shift by the difference.
    const cx = (WORLD.col + WORLD.cols / 2) * s.w;
    const cy = (WORLD.row + WORLD.rows / 2) * s.h;
    return {
      transform: [
        { translateX: t.translateX - cx * (1 - t.scale) },
        { translateY: t.translateY - cy * (1 - t.scale) },
        { scale: t.scale },
      ],
    };
  });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w === size.w && h === size.h) return;
    setSize({ w, h });
    sizeValue.set({ w, h });
    // Re-seat the camera on the region it rests on, at the new size.
    const c = cameraAt(CELLS[controller.region], { w, h });
    camera.x.set(c.x);
    camera.y.set(c.y);
    camera.k.set(c.k);
  };

  const covered = covers > 0;
  const hasTop = top != null;
  const hasBottom = footer != null || tabs != null;
  const showTop = !covered && hasTop;
  const showBottom = !covered && hasBottom;
  // The insets follow what the HUD holds, not whether it is drawn this frame: a
  // sheet or a celebration covering the HUD must not shrink the region under it
  // (its scroll would clamp and jump). The last measured height stands in
  // while the HUD is hidden.
  const hud = {
    top: Math.max(insets.top, hasTop ? topHeight : 0),
    bottom: Math.max(insets.bottom, hasBottom ? bottomHeight : 0),
  };

  return (
    <StageCtx value={{ controller, size, hud, setCovers, setModals }}>
      <View className="flex-1 overflow-hidden" onLayout={onLayout}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, groundStyle]}
        />
        <Animated.View
          accessibilityElementsHidden={modals > 0}
          importantForAccessibility={modals > 0 ? "no-hide-descendants" : "auto"}
          style={[
            {
              position: "absolute",
              left: WORLD.col * size.w,
              top: WORLD.row * size.h,
              width: WORLD.cols * size.w,
              height: WORLD.rows * size.h,
            },
            worldStyle,
          ]}
        >
          {children}
        </Animated.View>
        {overlay != null ? (
          <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            {overlay}
          </View>
        ) : null}
        {showTop ? (
          <View
            pointerEvents="box-none"
            className="absolute left-0 right-0 top-0"
            style={{ paddingTop: insets.top }}
            onLayout={(e) => setTopHeight(e.nativeEvent.layout.height)}
          >
            {top}
          </View>
        ) : null}
        {showBottom ? (
          <View
            pointerEvents="box-none"
            className="absolute bottom-0 left-0 right-0"
            onLayout={(e) => setBottomHeight(e.nativeEvent.layout.height)}
          >
            {footer != null ? (
              // The footer sits on the ground, so at night it is navy too.
              <Animated.View
                className={
                  tabs != null
                    ? "gap-[8px] px-[20px] pb-[14px] pt-[14px]"
                    : "gap-[8px] px-[20px] pt-[14px]"
                }
                style={[
                  tabs != null ? null : { paddingBottom: Math.max(insets.bottom, FOOTER_FLOOR) },
                  groundStyle,
                ]}
              >
                {footer}
              </Animated.View>
            ) : null}
            {tabs}
          </View>
        ) : null}
      </View>
    </StageCtx>
  );
}
