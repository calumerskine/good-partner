// Type-only on purpose: `npm run check` runs this file through Node, which
// cannot resolve `@/…` — but type imports are erased before resolution.
// Nothing here may import a *value* from the app.
import type { ColorToken } from "@/theme";

/**
 * The CMS → theme bridge.
 *
 * Editors choose from a fixed vocabulary of *named* accents and tints, never
 * raw hex. Two reasons: a hand-typed colour has no dark-mode counterpart, and
 * nothing stops it from landing at 1.8:1 on the canvas. Every name here has
 * been checked at AA in both schemes, so a content edit cannot break contrast.
 *
 * Everything is optional and every unknown value falls back — a half-filled or
 * stale document must still render. This is a trust boundary: the values
 * arrive over the network from a system with its own release cycle.
 */

export const AccentNames = ["indigo", "ink", "emerald", "muted"] as const;
export type AccentName = (typeof AccentNames)[number];

export const TintNames = ["none", "indigo", "warm"] as const;
export type TintName = (typeof TintNames)[number];

export const HeadingFonts = ["serif", "sans"] as const;
export type HeadingFont = (typeof HeadingFonts)[number];

export const ProgressStyles = ["ruler", "dots", "minimalBar"] as const;
export type ProgressStyle = (typeof ProgressStyles)[number];

export const BadgeVariants = ["bare", "soft", "outline"] as const;
export type BadgeVariant = (typeof BadgeVariants)[number];

/** Authored on a Sanity document to override this one item's look. */
export type VisualStyle = {
  accent?: AccentName;
  surfaceTint?: TintName;
  headingFont?: HeadingFont;
};

export type ResolvedVisualStyle = {
  /** Index into `Colors[scheme]` — for lucide / Skia / raw style props. */
  accentToken: ColorToken;
  accentTextClass: string;
  surfaceClass: string;
  /** Feeds straight into `<ThemedText type=…>`. */
  headingType: "headingSerif" | "headingSans";
};

const ACCENT_TOKEN: Record<AccentName, ColorToken> = {
  indigo: "accent",
  ink: "content",
  emerald: "success",
  muted: "contentMuted",
};

const ACCENT_TEXT: Record<AccentName, string> = {
  indigo: "text-accent dark:text-accent-dark",
  ink: "text-content dark:text-content-dark",
  emerald: "text-success dark:text-success-dark",
  muted: "text-content-muted dark:text-content-muted-dark",
};

const ACCENT_BORDER: Record<AccentName, string> = {
  indigo: "border-accent dark:border-accent-dark",
  ink: "border-content dark:border-content-dark",
  emerald: "border-success dark:border-success-dark",
  muted: "border-border-strong dark:border-border-strong-dark",
};

/** Soft fills exist only for the two accents that have a checked pale pair. */
const ACCENT_SOFT: Record<AccentName, string> = {
  indigo: "bg-accent-soft dark:bg-accent-soft-dark",
  ink: "bg-canvas-subtle dark:bg-canvas-subtle-dark",
  emerald: "bg-success-soft dark:bg-success-soft-dark",
  muted: "bg-canvas-subtle dark:bg-canvas-subtle-dark",
};

const TINT_SURFACE: Record<TintName, string> = {
  none: "bg-surface dark:bg-surface-dark",
  indigo: "bg-accent-soft dark:bg-accent-soft-dark",
  warm: "bg-canvas-subtle dark:bg-canvas-subtle-dark",
};

function oneOf<T extends string>(
  allowed: readonly T[],
  value: string | undefined,
  fallback: T,
): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function resolveVisualStyle(
  style: VisualStyle | undefined | null,
): ResolvedVisualStyle {
  const accent = oneOf(AccentNames, style?.accent, "indigo");
  const tint = oneOf(TintNames, style?.surfaceTint, "none");
  const heading = oneOf(HeadingFonts, style?.headingFont, "serif");

  return {
    accentToken: ACCENT_TOKEN[accent],
    accentTextClass: ACCENT_TEXT[accent],
    surfaceClass: TINT_SURFACE[tint],
    headingType: heading === "serif" ? "headingSerif" : "headingSans",
  };
}

export function resolveProgressStyle(value: string | undefined | null) {
  return oneOf(ProgressStyles, value ?? undefined, "ruler");
}

/** How one tag value (`easy`, `insightful`, …) should be drawn. */
export type BadgeStyle = {
  value: string;
  label?: string;
  tone?: AccentName;
  variant?: BadgeVariant;
  uppercase?: boolean;
};

export type ResolvedBadge = {
  label: string;
  containerClass: string;
  textClass: string;
};

/**
 * Looks a tag value up in the CMS-authored badge map. An unmapped value still
 * renders — as its own name in the muted bare style — because a new action tag
 * shipping before its badge entry must not blank the tag out.
 */
export function resolveBadge(
  styles: BadgeStyle[] | undefined | null,
  value: string | undefined | null,
): ResolvedBadge | null {
  if (!value) return null;
  const found = (styles ?? []).find((s) => s?.value === value);
  const tone = oneOf(AccentNames, found?.tone, "indigo");
  const variant = oneOf(BadgeVariants, found?.variant, "bare");
  const label = found?.label?.trim() || value;

  return {
    label: found?.uppercase === false ? label : label.toUpperCase(),
    containerClass:
      variant === "soft"
        ? `rounded-pill px-2.5 py-1 ${ACCENT_SOFT[tone]}`
        : variant === "outline"
          ? `rounded-pill border px-2.5 py-1 ${ACCENT_BORDER[tone]}`
          : "",
    textClass: ACCENT_TEXT[tone],
  };
}
