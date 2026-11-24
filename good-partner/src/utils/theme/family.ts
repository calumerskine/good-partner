/**
 * Every class a piece of a family can wear, as complete literals — Tailwind
 * only generates a class it can see written out, so none of these is built
 * from a name. Each is a light class, a space, then its `dark:` pair.
 *
 * No value imports from `@/`: `family.check.mjs` loads this in plain Node.
 */
export const FamilyNames = [
  "action",
  "done",
  "destructive",
  "neutral",
  "presence",
  "expression",
  "initiative",
  "resilience",
  "curiosity",
  "reliability",
] as const;

export type FamilyName = (typeof FamilyNames)[number];

export type FamilyClasses = {
  /** The piece's face. */
  faceBg: string;
  /** The slab under it. */
  ledgeBg: string;
  /** A label or glyph on the face. */
  onText: string;
  /** The wash. */
  softBg: string;
  /** The wash's slab. */
  softLedgeBg: string;
  /** Text on paper. */
  inkText: string;
  /** The piece's 2px outline is its slab colour; `faceBorder` is for a ring. */
  faceBorder: string;
  ledgeBorder: string;
  softLedgeBorder: string;
};

export const FAMILY: Record<FamilyName, FamilyClasses> = {
  action: {
    faceBg: "bg-action-face dark:bg-action-face-dark",
    ledgeBg: "bg-action-ledge dark:bg-action-ledge-dark",
    onText: "text-action-on dark:text-action-on-dark",
    softBg: "bg-action-soft dark:bg-action-soft-dark",
    softLedgeBg: "bg-action-soft-ledge dark:bg-action-soft-ledge-dark",
    inkText: "text-action-ink dark:text-action-ink-dark",
    faceBorder: "border-action-face dark:border-action-face-dark",
    ledgeBorder: "border-action-ledge dark:border-action-ledge-dark",
    softLedgeBorder: "border-action-soft-ledge dark:border-action-soft-ledge-dark",
  },
  done: {
    faceBg: "bg-done-face dark:bg-done-face-dark",
    ledgeBg: "bg-done-ledge dark:bg-done-ledge-dark",
    onText: "text-done-on dark:text-done-on-dark",
    softBg: "bg-done-soft dark:bg-done-soft-dark",
    softLedgeBg: "bg-done-soft-ledge dark:bg-done-soft-ledge-dark",
    inkText: "text-done-ink dark:text-done-ink-dark",
    faceBorder: "border-done-face dark:border-done-face-dark",
    ledgeBorder: "border-done-ledge dark:border-done-ledge-dark",
    softLedgeBorder: "border-done-soft-ledge dark:border-done-soft-ledge-dark",
  },
  destructive: {
    faceBg: "bg-destructive-face dark:bg-destructive-face-dark",
    ledgeBg: "bg-destructive-ledge dark:bg-destructive-ledge-dark",
    onText: "text-destructive-on dark:text-destructive-on-dark",
    softBg: "bg-destructive-soft dark:bg-destructive-soft-dark",
    softLedgeBg: "bg-destructive-soft-ledge dark:bg-destructive-soft-ledge-dark",
    inkText: "text-destructive-ink dark:text-destructive-ink-dark",
    faceBorder: "border-destructive-face dark:border-destructive-face-dark",
    ledgeBorder: "border-destructive-ledge dark:border-destructive-ledge-dark",
    softLedgeBorder: "border-destructive-soft-ledge dark:border-destructive-soft-ledge-dark",
  },
  neutral: {
    faceBg: "bg-neutral-face dark:bg-neutral-face-dark",
    ledgeBg: "bg-neutral-ledge dark:bg-neutral-ledge-dark",
    onText: "text-neutral-on dark:text-neutral-on-dark",
    softBg: "bg-neutral-soft dark:bg-neutral-soft-dark",
    softLedgeBg: "bg-neutral-soft-ledge dark:bg-neutral-soft-ledge-dark",
    inkText: "text-neutral-ink dark:text-neutral-ink-dark",
    faceBorder: "border-neutral-face dark:border-neutral-face-dark",
    ledgeBorder: "border-neutral-ledge dark:border-neutral-ledge-dark",
    softLedgeBorder: "border-neutral-soft-ledge dark:border-neutral-soft-ledge-dark",
  },
  presence: {
    faceBg: "bg-presence-face dark:bg-presence-face-dark",
    ledgeBg: "bg-presence-ledge dark:bg-presence-ledge-dark",
    onText: "text-presence-on dark:text-presence-on-dark",
    softBg: "bg-presence-soft dark:bg-presence-soft-dark",
    softLedgeBg: "bg-presence-soft-ledge dark:bg-presence-soft-ledge-dark",
    inkText: "text-presence-ink dark:text-presence-ink-dark",
    faceBorder: "border-presence-face dark:border-presence-face-dark",
    ledgeBorder: "border-presence-ledge dark:border-presence-ledge-dark",
    softLedgeBorder: "border-presence-soft-ledge dark:border-presence-soft-ledge-dark",
  },
  expression: {
    faceBg: "bg-expression-face dark:bg-expression-face-dark",
    ledgeBg: "bg-expression-ledge dark:bg-expression-ledge-dark",
    onText: "text-expression-on dark:text-expression-on-dark",
    softBg: "bg-expression-soft dark:bg-expression-soft-dark",
    softLedgeBg: "bg-expression-soft-ledge dark:bg-expression-soft-ledge-dark",
    inkText: "text-expression-ink dark:text-expression-ink-dark",
    faceBorder: "border-expression-face dark:border-expression-face-dark",
    ledgeBorder: "border-expression-ledge dark:border-expression-ledge-dark",
    softLedgeBorder: "border-expression-soft-ledge dark:border-expression-soft-ledge-dark",
  },
  initiative: {
    faceBg: "bg-initiative-face dark:bg-initiative-face-dark",
    ledgeBg: "bg-initiative-ledge dark:bg-initiative-ledge-dark",
    onText: "text-initiative-on dark:text-initiative-on-dark",
    softBg: "bg-initiative-soft dark:bg-initiative-soft-dark",
    softLedgeBg: "bg-initiative-soft-ledge dark:bg-initiative-soft-ledge-dark",
    inkText: "text-initiative-ink dark:text-initiative-ink-dark",
    faceBorder: "border-initiative-face dark:border-initiative-face-dark",
    ledgeBorder: "border-initiative-ledge dark:border-initiative-ledge-dark",
    softLedgeBorder: "border-initiative-soft-ledge dark:border-initiative-soft-ledge-dark",
  },
  resilience: {
    faceBg: "bg-resilience-face dark:bg-resilience-face-dark",
    ledgeBg: "bg-resilience-ledge dark:bg-resilience-ledge-dark",
    onText: "text-resilience-on dark:text-resilience-on-dark",
    softBg: "bg-resilience-soft dark:bg-resilience-soft-dark",
    softLedgeBg: "bg-resilience-soft-ledge dark:bg-resilience-soft-ledge-dark",
    inkText: "text-resilience-ink dark:text-resilience-ink-dark",
    faceBorder: "border-resilience-face dark:border-resilience-face-dark",
    ledgeBorder: "border-resilience-ledge dark:border-resilience-ledge-dark",
    softLedgeBorder: "border-resilience-soft-ledge dark:border-resilience-soft-ledge-dark",
  },
  curiosity: {
    faceBg: "bg-curiosity-face dark:bg-curiosity-face-dark",
    ledgeBg: "bg-curiosity-ledge dark:bg-curiosity-ledge-dark",
    onText: "text-curiosity-on dark:text-curiosity-on-dark",
    softBg: "bg-curiosity-soft dark:bg-curiosity-soft-dark",
    softLedgeBg: "bg-curiosity-soft-ledge dark:bg-curiosity-soft-ledge-dark",
    inkText: "text-curiosity-ink dark:text-curiosity-ink-dark",
    faceBorder: "border-curiosity-face dark:border-curiosity-face-dark",
    ledgeBorder: "border-curiosity-ledge dark:border-curiosity-ledge-dark",
    softLedgeBorder: "border-curiosity-soft-ledge dark:border-curiosity-soft-ledge-dark",
  },
  reliability: {
    faceBg: "bg-reliability-face dark:bg-reliability-face-dark",
    ledgeBg: "bg-reliability-ledge dark:bg-reliability-ledge-dark",
    onText: "text-reliability-on dark:text-reliability-on-dark",
    softBg: "bg-reliability-soft dark:bg-reliability-soft-dark",
    softLedgeBg: "bg-reliability-soft-ledge dark:bg-reliability-soft-ledge-dark",
    inkText: "text-reliability-ink dark:text-reliability-ink-dark",
    faceBorder: "border-reliability-face dark:border-reliability-face-dark",
    ledgeBorder: "border-reliability-ledge dark:border-reliability-ledge-dark",
    softLedgeBorder: "border-reliability-soft-ledge dark:border-reliability-soft-ledge-dark",
  },
};
