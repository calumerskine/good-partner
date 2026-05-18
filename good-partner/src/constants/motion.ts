export const Motion = {
  duration: {
    fast: 150,
    base: 250,
    slow: 400,
  },
  spring: {
    damping: 20,
    stiffness: 180,
  },
  stagger: 80,              // ms between FadeIn children
  slideDistance: 12,        // px — upward slide distance on FadeIn entrance
  slideDistanceLarge: 40,   // px — upward slide distance on SlideUp entrance
} as const;
