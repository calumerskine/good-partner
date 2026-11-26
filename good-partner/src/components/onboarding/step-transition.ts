/**
 * The onboarding table's moves (`table-flow` in
 * `docs/design/ledge/effects-table.js`), as pure maths: which move plays
 * between two steps, what each of the two steps on screen does in it, and the
 * throw's and the pan's poses. Worklet-safe — the layers' animated styles call
 * these every frame — and covered by `step-transition.check.mjs`. Values come
 * in as arguments (`Motion` in the app, literals in the check).
 *
 * There is no deck before program selection (`onboarding-arrivals-lab.html`):
 * a question card rises into place from below as the one before lifts away
 * (Rise), and back, the live card sinks as the one before comes back down.
 * Inside a round, card 1 is tucked behind card 2. Reading steps sit side by
 * side on the table and the view pans between them; welcome is the night, and
 * leaving it turns the lights up. A jump (resume, sign-in, "Finish the quiz")
 * is a cut. The deck's moves (`deck`, `draw`, `throw` and their backs) stay
 * for the check-in, which deals from a deck of its own.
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
  | "rise"
  | "sink"
  | "rise-in"
  | "sink-out"
  | "lift-out"
  | "unlift-in"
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
  | "rise"
  | "lift"
  | "sink"
  | "unlift"
  | "pan"
  | "night-out"
  | "night-leave"
  | "night-in";

/** A question card: a quiz step that is not its preamble. */
function isCard(s: StepShape): boolean {
  return s.type === "quizStep" && s.part !== "preamble";
}

/** The results' scores: "a card like any other", the quiz's last. */
function isScores(s: StepShape): boolean {
  return s.type === "resultsStep" && s.part === "scores";
}

export function transitionFor(from: StepShape, to: StepShape, dir: Direction): Transition {
  if (dir === "jump") return "cut";
  if (from.type === "welcomeStep") return "night-exit";
  if (to.type === "welcomeStep") return "night-return";
  const a = isCard(from);
  const b = isCard(to);
  // Card 1 to card 2 of one round (and back) is the tuck: nothing arrives, the hand turns.
  if (isCard(from) && isCard(to) && from.round && to.round && from.round.index === to.round.index) {
    return dir === "back" ? "unturn" : "turn";
  }
  // Card to card (a round's end, the note), and the last card to the scores
  // and back: the scores are a card like any other.
  if ((a || isScores(from)) && (b || isScores(to)) && (a || b)) return dir === "back" ? "sink" : "rise";
  // Onto a card from a screen that is not one (the preamble), and back off it.
  if (b) return dir === "back" ? "unlift-in" : "rise-in";
  if (a) return dir === "back" ? "sink-out" : "lift-out";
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
    // Rise has its direction in its name: `rise` and `sink` are each other's back.
    case "rise":
      return { out: "lift", in: "rise" };
    case "sink":
      return { out: "sink", in: "unlift" };
    case "rise-in":
      return { out: "fade", in: "rise" };
    case "sink-out":
      return { out: "sink", in: "rest" };
    case "lift-out":
      return { out: "lift", in: "rest" };
    case "unlift-in":
      return { out: "fade", in: "unlift" };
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

export type RiseShape = {
  rise: { at: number; ms: number; y: number; rz: number; fadeBy: number; ease: Bezier };
  lift: { ms: number; y: number; scale: number };
  sink: { ms: number; y: number };
  unlift: { ms: number; y: number };
};

export type RisePose = { y: number; rz: number; scale: number; opacity: number };

const seg = (t: number, at: number, ms: number) => {
  "worklet";
  return t <= at ? 0 : t >= at + ms ? 1 : (t - at) / ms;
};

/**
 * A card's pose at `t` ms of Rise (`RISE` in `motion-rounds.ts`). `rise`: up
 * from below, turned a little, on the rise's own curve (no overshoot), opaque
 * by `fadeBy` of the way. `lift`: the outgoing card rises and shrinks a touch
 * as it fades, on an ease-in. Back: `sink`, the live card drops as it fades;
 * `unlift`, the card before comes back down into place, fading in.
 */
export function risePose(
  move: "rise" | "lift" | "sink" | "unlift",
  t: number,
  s: RiseShape,
  ease: { in: Bezier; out: Bezier },
): RisePose {
  "worklet";
  if (move === "rise") {
    const q = seg(t, s.rise.at, s.rise.ms);
    const u = bezierAt(s.rise.ease, q);
    return {
      y: s.rise.y * (1 - u) + 0,
      rz: s.rise.rz * (1 - u) + 0,
      scale: 1,
      opacity: Math.min(1, q / s.rise.fadeBy) + 0,
    };
  }
  if (move === "lift") {
    const u = bezierAt(ease.in, seg(t, 0, s.lift.ms));
    return { y: s.lift.y * u + 0, rz: 0, scale: 1 - (1 - s.lift.scale) * u, opacity: 1 - u + 0 };
  }
  if (move === "sink") {
    const u = bezierAt(ease.in, seg(t, 0, s.sink.ms));
    return { y: s.sink.y * u + 0, rz: 0, scale: 1, opacity: 1 - u + 0 };
  }
  const u = bezierAt(ease.out, seg(t, 0, s.unlift.ms));
  return { y: s.unlift.y * (1 - u) + 0, rz: 0, scale: 1, opacity: u + 0 };
}

export type TurnShape = {
  /** Card 2 coming forward from its peek (`turn-in`). */
  inMs: number;
  /** Card 2 going back to its peek (`unturn-out`). */
  backOutMs: number;
  /** Where card 1 is tucked to: down, right, turned and a touch smaller. */
  tuck: { x: number; y: number; rz: number; scale: number };
  /** Card 1 dips to the tuck (`down`), cross-fades behind (`swap`); the
   *  blank card behind settles into the peek (`settle`). */
  down: number;
  swap: number;
  settle: number;
  /** Card 1's face fades out between these two times. */
  face: readonly [number, number];
  /** The untuck: the peek dips back to the tuck, cross-fades on top, rises. */
  back: { down: number; swap: number; up: number };
  /** The card behind's pose, in the front card's frame. */
  peek: { x: number; y: number; rz: number };
};

export type TurnPose = { x: number; y: number; rz: number; scale: number; opacity: number; face: number };

type Ease3 = { in: Bezier; out: Bezier; inOut: Bezier };

const mix = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u + 0;
};

/**
 * One card's pose at `t` ms of the tuck between a round's two cards (the
 * arrivals lab, §The tuck). `turn-out`: card 1 dips to the tuck pose on an
 * ease-in, its face fading, then fades whole as the blank card behind card 2
 * takes over (`peekPose`). `turn-in`: card 2 comes forward from its peek on
 * an ease-out. Back: `unturn-out` sends card 2 back to its peek on an
 * ease-in-out; `unturn-in` is card 1 coming out from behind — hidden while
 * the peek dips, fading in blank at the tuck pose, then rising to flat on an
 * ease-out with its face returning.
 */
export function turnPose(
  move: "turn-out" | "turn-in" | "unturn-out" | "unturn-in",
  t: number,
  s: TurnShape,
  ease: Ease3,
): TurnPose {
  "worklet";
  const T = s.tuck;
  if (move === "turn-out") {
    const u = bezierAt(ease.in, seg(t, 0, s.down));
    return {
      x: mix(0, T.x, u),
      y: mix(0, T.y, u),
      rz: mix(0, T.rz, u),
      scale: mix(1, T.scale, u),
      opacity: 1 - seg(t, s.down, s.swap) + 0,
      face: 1 - seg(t, s.face[0], s.face[1] - s.face[0]) + 0,
    };
  }
  if (move === "turn-in" || move === "unturn-out") {
    const forward = move === "turn-in";
    const u = forward
      ? bezierAt(ease.out, seg(t, 0, s.inMs))
      : bezierAt(ease.inOut, seg(t, 0, s.backOutMs));
    const k = forward ? 1 - u : u;
    return { x: s.peek.x * k + 0, y: s.peek.y * k + 0, rz: s.peek.rz * k + 0, scale: 1, opacity: 1, face: 1 };
  }
  const B = s.back;
  const up = bezierAt(ease.out, seg(t, B.down + B.swap, B.up));
  return {
    x: mix(T.x, 0, up),
    y: mix(T.y, 0, up),
    rz: mix(T.rz, 0, up),
    scale: mix(T.scale, 1, up),
    opacity: seg(t, B.down, B.swap) + 0,
    face: seg(t, B.down + B.swap, B.up) + 0,
  };
}

/**
 * The blank card behind card 2 (card 1, tucked), in card 2's own frame, while
 * card 2 moves; null when it simply sits at the peek. Forward (`turn-in`): it
 * is hidden until card 1 reaches the tuck pose, fades in over the swap and
 * settles from the tuck pose into the peek. Back (`unturn-out`): it dips from
 * the peek to the tuck pose and fades as card 1 takes over on top. Its place
 * on the table less card 2's own, which is what a child of card 2 is drawn
 * at (the turn is a couple of degrees, so the rotation is not undone).
 */
export function peekPose(
  move: string,
  t: number,
  s: TurnShape,
  ease: Ease3,
): { x: number; y: number; rz: number; scale: number; opacity: number } | null {
  "worklet";
  if (move !== "turn-in" && move !== "unturn-out") return null;
  const card = turnPose(move, t, s, ease);
  const T = s.tuck;
  const P = s.peek;
  let u: number;
  let opacity: number;
  if (move === "turn-in") {
    // tuck → peek
    u = 1 - bezierAt(ease.out, seg(t, s.down, s.settle));
    opacity = seg(t, s.down, s.swap);
  } else {
    // peek → tuck
    u = bezierAt(ease.in, seg(t, 0, s.back.down));
    opacity = 1 - seg(t, s.back.down, s.back.swap);
  }
  return {
    x: mix(P.x, T.x, u) - card.x + 0,
    y: mix(P.y, T.y, u) - card.y + 0,
    rz: mix(P.rz, T.rz, u) - card.rz + 0,
    scale: mix(1, T.scale, u),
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
  live: { turn: number; draw: number; rise: number },
): boolean {
  switch (transition) {
    case "turn":
    case "unturn":
    case "sink":
    case "unlift-in":
      return t >= live.turn;
    case "rise":
    case "rise-in":
      return t >= live.rise;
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
    /** Rise's pieces: the rise ends `rise.at + rise.ms` in. */
    riseMs: number;
    liftMs: number;
    sinkMs: number;
    unliftMs: number;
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
    case "rise":
      return Math.max(m.liftMs, m.riseMs);
    case "sink":
      return Math.max(m.sinkMs, m.unliftMs);
    case "rise-in":
      return m.riseMs;
    case "sink-out":
      return m.sinkMs;
    case "lift-out":
      return m.liftMs;
    case "unlift-in":
      return m.unliftMs;
    case "pan":
      return m.panMs;
    case "night-exit":
    case "night-return":
      return m.nightMs;
    case "cut":
      return 0;
  }
}
