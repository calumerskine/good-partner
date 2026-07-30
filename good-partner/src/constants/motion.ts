import { Easing } from "react-native-reanimated";

export const Motion = {
  duration: { fast: 150, base: 250, slow: 400, xslow: 600 },
  easing: {
    standard: Easing.out(Easing.cubic),
    enter: Easing.out(Easing.exp),
    exit: Easing.in(Easing.cubic),
  },
  spring: { damping: 20, stiffness: 180 },
  /** A mark landing. Lower damping than `spring` on purpose — the overshoot is
   *  the point, where a button press wants none. */
  springBouncy: { damping: 11, stiffness: 200 },
  stagger: { tight: 50, base: 80, loose: 130 },
  distance: { sm: 8, base: 12, lg: 40 },
} as const;
