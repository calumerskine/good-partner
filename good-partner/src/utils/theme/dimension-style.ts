// Type-only on purpose: `dimension-style.check.mjs` loads this in plain Node,
// which cannot resolve `@/…` — type imports are erased before resolution.
import type { FamilyName } from "@/utils/theme/family";

export type GlyphName =
  | "leaf"
  | "heart"
  | "lightning"
  | "shield"
  | "compass"
  | "anchor"
  | "circle";

export type DimensionStyle = {
  family: FamilyName;
  glyph: GlyphName;
  /** False for anything that is not one of the six dimensions. */
  known: boolean;
};

const DIMENSIONS = {
  presence: { family: "presence", glyph: "leaf" },
  expression: { family: "expression", glyph: "heart" },
  initiative: { family: "initiative", glyph: "lightning" },
  resilience: { family: "resilience", glyph: "shield" },
  curiosity: { family: "curiosity", glyph: "compass" },
  reliability: { family: "reliability", glyph: "anchor" },
} as const satisfies Record<string, { family: FamilyName; glyph: GlyphName }>;

type DimensionId = keyof typeof DIMENSIONS;

const isDimension = (id: string): id is DimensionId =>
  Object.hasOwn(DIMENSIONS, id);

/**
 * A dimension id from the CMS or the database → its family and glyph.
 *
 * Total on purpose: the id arrives over the network, so an unknown, empty or
 * missing one gets the neutral circle rather than a crash.
 */
export function resolveDimension(id: string | null | undefined): DimensionStyle {
  if (id != null && isDimension(id)) return { ...DIMENSIONS[id], known: true };
  return { family: "neutral", glyph: "circle", known: false };
}
