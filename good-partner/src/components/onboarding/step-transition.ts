/**
 * The onboarding table's moves (`table-flow` in
 * `docs/design/ledge/effects-table.js`), as pure maths: which move plays
 * between two steps, what each of the two steps on screen does in it, and the
 * throw's and the pan's poses. Worklet-safe — the layers' animated styles call
 * these every frame — and covered by `step-transition.check.mjs`. Values come
 * in as arguments (`Motion` in the app, literals in the check).
 *
 * Question cards are dealt and thrown; reading steps sit side by side on the
 * table and the view pans between them; welcome is the night, and leaving it
 * turns the lights up. A jump (resume, sign-in, "Finish the quiz") is a cut.
 */
import { bezierAt, type Bezier } from "../table/deal-pose.ts";

/** What the wizard knows of a step: its type and, for a split step, its part. */
export type StepShape = { type: string; part?: string };

export type Direction = "forward" | "back" | "jump";

export type Transition =
  | "cut"
  | "deck"
  | "throw"
  | "unthrow"
  | "draw"
  | "undraw"
  | "pan"
  | "night-exit"
  | "night-return";

/** What one layer does in a move. */
export type LayerMove =
  | "rest"
  | "throw"
  | "unthrow"
  | "draw"
  | "undraw"
  | "fade"
  | "pan"
  | "night-out"
  | "night-leave"
  | "night-in";

/** A question card: a quiz step that is not its preamble. */
function isCard(s: StepShape): boolean {
  return s.type === "quizStep" && s.part !== "preamble";
}

function isPreamble(s: StepShape): boolean {
  return s.type === "quizStep" && s.part === "preamble";
}

/** The results' scores: "drawn like any card" from the quiz's deck. */
function isScores(s: StepShape): boolean {
  return s.type === "resultsStep" && s.part === "scores";
}

export function transitionFor(from: StepShape, to: StepShape, dir: Direction): Transition {
  if (dir === "jump") return "cut";
  if (from.type === "welcomeStep") return "night-exit";
  if (to.type === "welcomeStep") return "night-return";
  const a = isCard(from);
  const b = isCard(to);
  if (a && b) return "deck";
  // The last question is thrown and the scores are drawn (and back again).
  if ((a && isScores(to)) || (isScores(from) && b)) return "deck";
  // The preamble is the deck's own screen: the first card is drawn from it.
  if (b && isPreamble(from)) return dir === "forward" ? "draw" : "unthrow";
  if (a && isPreamble(to)) return dir === "back" ? "undraw" : "throw";
  if (a) return dir === "forward" ? "throw" : "undraw";
  if (b) return dir === "back" ? "unthrow" : "draw";
  return "pan";
}

/** The outgoing and the incoming step's parts in a move. */
export function layerMoves(t: Transition, dir: Direction): { out: LayerMove; in: LayerMove } {
  switch (t) {
    case "deck":
      return dir === "back" ? { out: "undraw", in: "unthrow" } : { out: "throw", in: "draw" };
    case "throw":
      return { out: "throw", in: "rest" };
    case "unthrow":
      return { out: "fade", in: "unthrow" };
    case "draw":
      return { out: "fade", in: "draw" };
    case "undraw":
      return { out: "undraw", in: "rest" };
    case "pan":
      return { out: "pan", in: "pan" };
    case "night-exit":
      return { out: "night-out", in: "rest" };
    case "night-return":
      return { out: "night-leave", in: "night-in" };
    case "cut":
      return { out: "rest", in: "rest" };
  }
}

export type ThrowShape = { ms: number; x: number; y: number; rx: number; rz: number; sx: number };

export type ThrowPose = { x: number; y: number; rx: number; rz: number; sx: number; opacity: number };

/**
 * The thrown card at `t` ms (`discardClip`): down and away on an ease-in,
 * tipping back and turning, gone on the last frame.
 */
export function throwPose(t: number, s: ThrowShape, ease: Bezier): ThrowPose {
  "worklet";
  const q = t <= 0 ? 0 : t >= s.ms ? 1 : t / s.ms;
  const u = bezierAt(ease, q);
  return {
    x: s.x * u + 0,
    y: s.y * u + 0,
    rx: s.rx * u + 0,
    rz: s.rz * u + 0,
    sx: 1 - s.sx * u,
    opacity: q < 1 ? 1 : 0,
  };
}

/**
 * A layer's horizontal place in a pan, `u` (eased, 0..1) of the way through:
 * the outgoing step leaves by one screen as the incoming one arrives from the
 * next, so the two sit side by side, `w` apart. `dir` is 1 forward, -1 back.
 */
export function panOffset(role: "in" | "out", dir: 1 | -1, u: number, w: number): number {
  "worklet";
  // `+ 0` turns a negative zero into a zero.
  return (role === "out" ? -dir * w * u : dir * w * (1 - u)) + 0;
}

/** The length of a move's clip, from its shapes. */
export function transitionMs(
  t: Transition,
  m: {
    throwMs: number;
    drawAt: number;
    drawTotal: number;
    undrawMs: number;
    panMs: number;
    nightMs: number;
  },
): number {
  switch (t) {
    case "deck":
      return Math.max(m.throwMs, m.drawAt + m.drawTotal);
    case "throw":
    case "unthrow":
      return m.throwMs;
    case "draw":
      return m.drawAt + m.drawTotal;
    case "undraw":
      return m.undrawMs;
    case "pan":
      return m.panMs;
    case "night-exit":
    case "night-return":
      return m.nightMs;
    case "cut":
      return 0;
  }
}
