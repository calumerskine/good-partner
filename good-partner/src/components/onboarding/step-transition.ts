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

/**
 * What the wizard knows of a step: its type and, for a split step, its part. A round's
 * card also knows which round it is in and which card of it it is.
 */
export type StepShape = { type: string; part?: string; round?: { index: number; card: number } };

export type Direction = "forward" | "back" | "jump";

export type Transition =
  | "cut"
  | "deck"
  | "throw"
  | "unthrow"
  | "draw"
  | "undraw"
  | "turn"
  | "unturn"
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
  | "turn-out"
  | "turn-in"
  | "unturn-out"
  | "unturn-in"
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
  // Card 1 to card 2 of one round (and back) is the turn: nothing flies, nothing is dealt.
  if (a && b && from.round && to.round && from.round.index === to.round.index) {
    return dir === "back" ? "unturn" : "turn";
  }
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
    // A turn only ever happens forward and an unturn only back, so `dir` adds nothing.
    case "turn":
      return { out: "turn-out", in: "turn-in" };
    case "unturn":
      return { out: "unturn-out", in: "unturn-in" };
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

export type TurnShape = {
  /** Card 1 leaving (`turn-out`), card 2 coming forward (`turn-in`). */
  outMs: number;
  inMs: number;
  /** Card 2 returning to its peek (`unturn-out`), card 1 coming back (`unturn-in`). */
  backOutMs: number;
  backInMs: number;
  /** Where card 1 slides to when it leaves: left, down, tipped. */
  x: number;
  y: number;
  rz: number;
  /** Card 2's pose on the table behind card 1. */
  peek: { x: number; y: number; rz: number };
};

export type TurnPose = { x: number; y: number; rz: number; opacity: number };

/**
 * One card's pose at `t` ms of the turn between a round's two cards (§6.2, §6.4).
 * `turn-out` slides card 1 away on an ease-in and fades it; `turn-in` brings card 2
 * from its peek to flat on an ease-out; `unturn-out` sends card 2 back to its peek on
 * an ease-in-out; `unturn-in` brings card 1 back from the left on an ease-out.
 */
export function turnPose(
  move: "turn-out" | "turn-in" | "unturn-out" | "unturn-in",
  t: number,
  s: TurnShape,
  ease: { in: Bezier; out: Bezier; inOut: Bezier },
): TurnPose {
  "worklet";
  const ms =
    move === "turn-out"
      ? s.outMs
      : move === "turn-in"
        ? s.inMs
        : move === "unturn-out"
          ? s.backOutMs
          : s.backInMs;
  const q = t <= 0 ? 0 : t >= ms ? 1 : t / ms;
  const curve = move === "turn-out" ? ease.in : move === "unturn-out" ? ease.inOut : ease.out;
  const u = bezierAt(curve, q);
  // `from` and `to` are the pose at u = 0 and u = 1; `+ 0` turns a negative zero into a zero.
  let from: { x: number; y: number; rz: number };
  let to: { x: number; y: number; rz: number };
  let opacity = 1;
  if (move === "turn-out") {
    from = { x: 0, y: 0, rz: 0 };
    to = { x: s.x, y: s.y, rz: s.rz };
    opacity = 1 - u;
  } else if (move === "turn-in") {
    from = s.peek;
    to = { x: 0, y: 0, rz: 0 };
  } else if (move === "unturn-out") {
    from = { x: 0, y: 0, rz: 0 };
    to = s.peek;
  } else {
    from = { x: s.x, y: s.y, rz: s.rz };
    to = { x: 0, y: 0, rz: 0 };
    opacity = u;
  }
  return {
    x: from.x + (to.x - from.x) * u + 0,
    y: from.y + (to.y - from.y) * u + 0,
    rz: from.rz + (to.rz - from.rz) * u + 0,
    opacity: opacity + 0,
  };
}

/**
 * Whether a touch on the incoming card's option, `t` ms into `transition`, also selects
 * it (§6 input rule). A touch always snaps the move; only past halfway does it also pick.
 * `live` is how far into a turn and into a draw a card has to be.
 */
export function takesPick(
  transition: Transition,
  t: number,
  live: { turn: number; draw: number },
): boolean {
  switch (transition) {
    case "turn":
    case "unturn":
      return t >= live.turn;
    case "deck":
    case "draw":
    case "unthrow":
      return t >= live.draw;
    default:
      return true;
  }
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
    turnMs: number;
    unturnMs: number;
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
    case "turn":
      return m.turnMs;
    case "unturn":
      return m.unturnMs;
    case "pan":
      return m.panMs;
    case "night-exit":
    case "night-return":
      return m.nightMs;
    case "cut":
      return 0;
  }
}
