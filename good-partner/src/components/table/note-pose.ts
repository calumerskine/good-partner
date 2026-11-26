/**
 * The sealed note as pure maths: the seal (§6.5 of
 * `docs/superpowers/specs/2026-11-25-onboarding-rounds-and-note-design.md`),
 * the envelope's exchange with the corner deck (§6.6), its arrival on the last
 * day and the player opening it (§6.7). Every value is a function of the
 * moment's clock `t` (ms), so a skip can jump to the end and nothing in it is
 * a timer. Worklet-safe — the layers' animated styles call these every frame —
 * and covered by `note-pose.check.mjs`. Values, curves and the one spring come
 * in as arguments (`Motion.note` in the app, literals in the check), so this
 * file imports only `deal-pose.ts`.
 *
 * Each pose is at its start for `t < 0` and at rest for any `t` past its end.
 * Numbers are `+ 0`-normalised: no `-0`.
 */
import { bezierAt, springAt, type Bezier, type SpringCfg } from "./deal-pose.ts";

export type Ease = { in: Bezier; out: Bezier; inOut: Bezier };

/** The envelope, applied about its centre. `flap`: -1 open, 1 shut. `disc.press`: 0 up, 1 down. */
export type EnvelopePose = {
  opacity: number;
  x: number;
  y: number;
  rz: number;
  scale: number;
  flap: number;
  disc: { opacity: number; y: number; press: number };
  label: number;
};

export type SealShape = {
  end: number;
  titleAt: number;
  heading: { ms: number; x: number };
  fold: { ms: number; scale: number; textMs: number; fadeAt: number; fromRz: number };
  envelope: { at: number; ms: number };
  flap: { at: number; ms: number; dip: number; dipAt: number; dipMs: number };
  disc: { at: number; ms: number };
  press: { at: number; ms: number; dip: number };
  turn: { ms: number; rz: number };
  label: { at: number; ms: number };
  /** The envelope's release after the disc's contact (`spring.settle`). */
  spring: SpringCfg;
  ease: Ease;
};

export type ExchangeShape = { ms: number; lift: number; fromRz: number; rz: number; labelMs: number; ease: Ease };

export type ArriveShape = { ms: number; dx: number; dy: number; rz: number; ease: Ease };

export type OpenShape = {
  end: number;
  press: { ms: number };
  disc: { at: number; ms: number; lift: number };
  flap: { at: number; ms: number };
  note: { at: number; ms: number; y: number; from: number; rz: number };
  envelope: { at: number; ms: number; drop: number };
  ease: Ease;
};

/** 0 before `at`, 1 from `at + ms`, linear between. */
const seg = (t: number, at: number, ms: number) => {
  "worklet";
  if (t <= at) return 0;
  return ms <= 0 || t >= at + ms ? 1 : (t - at) / ms;
};

/** `a` at u = 0 to `b` at u = 1; the `+ 0` turns a negative zero into a zero. */
const lerp = (a: number, b: number, u: number) => {
  "worklet";
  return a + (b - a) * u + 0;
};

/**
 * The question heading's exit leg (§6.5, 0 to `heading.ms`): it fades and
 * drifts `heading.x` on `ease-in`. The seal plays it on its own clock; the
 * note's off-card pieces (heading, counter, "Sealed") play it on the move's
 * when the step is thrown or undrawn, so they leave with the card.
 */
export function headingLeave(
  t: number,
  s: { heading: SealShape["heading"]; ease: Ease },
): { opacity: number; x: number } {
  "worklet";
  const u = seg(t, 0, s.heading.ms);
  return { opacity: lerp(1, 0, u), x: lerp(0, s.heading.x, bezierAt(s.ease.in, u)) };
}

/** The note card as it folds, the heading as it leaves, and the envelope that takes the card's place. */
export function sealPose(
  t: number,
  s: SealShape,
): {
  card: { scale: number; opacity: number; text: number; rz: number };
  heading: { opacity: number; x: number };
  envelope: EnvelopePose;
  titleAt: number;
} {
  "worklet";
  const e = s.ease;
  const T = t > s.end ? s.end : t;
  const fold = bezierAt(e.in, seg(T, 0, s.fold.ms));
  const contact = s.press.at + s.press.ms;

  // The two dips: 2 as the flap shuts, then 3 on the disc's contact, released on the spring.
  const q = seg(T, s.flap.dipAt, s.flap.dipMs);
  const flapDip = q <= 0 || q >= 1 ? 0 : s.flap.dip * Math.sin(Math.PI * q);
  const pressDip = T < contact || T >= s.end ? 0 : s.press.dip * (1 - springAt(s.spring, T - contact));

  return {
    card: {
      scale: lerp(1, s.fold.scale, fold),
      opacity: lerp(1, 0, seg(T, s.fold.fadeAt, s.fold.ms - s.fold.fadeAt)),
      text: lerp(1, 0, seg(T, 0, s.fold.textMs)),
      rz: lerp(s.fold.fromRz, 0, fold),
    },
    heading: headingLeave(T, s),
    envelope: {
      opacity: seg(T, s.envelope.at, s.envelope.ms) + 0,
      x: 0,
      y: flapDip + pressDip + 0,
      rz: lerp(0, s.turn.rz, bezierAt(e.out, seg(T, contact, s.turn.ms))),
      scale: 1,
      flap: lerp(-1, 1, bezierAt(e.inOut, seg(T, s.flap.at, s.flap.ms))),
      disc: {
        opacity: seg(T, s.disc.at, s.disc.ms) + 0,
        y: 0,
        press: bezierAt(e.in, seg(T, s.press.at, s.press.ms)) + 0,
      },
      label: seg(T, s.label.at, s.label.ms) + 0,
    },
    titleAt: s.titleAt,
  };
}

/**
 * The sealed envelope parking in the table's top-right corner (the park,
 * `onboarding-arrivals-lab.html`): from its resting pose to `to` (the corner's
 * offset from where the envelope sits) on an ease-out, `lift` px above the
 * straight line at the middle, turning onto its side, keeping its size and
 * staying solid; its label gone by `labelMs`. It ends as `parkedPose`.
 */
export function exchangePose(t: number, s: ExchangeShape, to: { dx: number; dy: number }): EnvelopePose {
  "worklet";
  const q = seg(t, 0, s.ms);
  const u = bezierAt(s.ease.out, q);
  // Exactly 0 at both ends (`Math.sin(Math.PI)` is not).
  const air = q <= 0 || q >= 1 ? 0 : Math.sin(Math.PI * q);
  return {
    opacity: 1,
    x: lerp(0, to.dx, u),
    y: lerp(0, to.dy, u) - s.lift * air + 0,
    rz: lerp(s.fromRz, s.rz, u),
    scale: 1,
    flap: 1,
    disc: { opacity: 1, y: 0, press: 1 },
    label: 1 - seg(t, 0, s.labelMs) + 0,
  };
}

/** The sealed envelope waiting in the corner for the deck (`CornerEnvelope`): `exchangePose`'s end, in place. */
export function parkedPose(s: ExchangeShape): EnvelopePose {
  "worklet";
  return { ...exchangePose(s.ms, s, { dx: 0, dy: 0 }) };
}

/** The sealed envelope sliding out from behind the book (§6.7): seal disc up, flap shut, label shown. */
export function arrivePose(t: number, s: ArriveShape): EnvelopePose {
  "worklet";
  const u = bezierAt(s.ease.out, seg(t, 0, s.ms));
  return {
    opacity: u + 0,
    x: lerp(-s.dx, 0, u),
    y: lerp(-s.dy, 0, u),
    rz: lerp(s.rz, 0, u),
    scale: 1,
    flap: 1,
    disc: { opacity: 1, y: 0, press: 0 },
    label: 1,
  };
}

/**
 * The player opening the note (§6.7), `t` from the press: the disc presses,
 * breaks and goes; the flap opens; the note slides out and grows while the
 * envelope fades and drops under it.
 */
export function openPose(
  t: number,
  s: OpenShape,
): { envelope: EnvelopePose; note: { y: number; scale: number; rz: number; opacity: number } } {
  "worklet";
  const e = s.ease;
  const T = t > s.end ? s.end : t;
  const lift = bezierAt(e.out, seg(T, s.disc.at, s.disc.ms));
  const note = bezierAt(e.out, seg(T, s.note.at, s.note.ms));
  const away = bezierAt(e.in, seg(T, s.envelope.at, s.envelope.ms));
  return {
    envelope: {
      opacity: lerp(1, 0, away),
      x: 0,
      y: lerp(0, s.envelope.drop, away),
      rz: 0,
      scale: 1,
      flap: lerp(1, -1, bezierAt(e.inOut, seg(T, s.flap.at, s.flap.ms))),
      disc: {
        opacity: lerp(1, 0, seg(T, s.disc.at, s.disc.ms)),
        y: lerp(0, -s.disc.lift, lift),
        press: bezierAt(e.in, seg(T, 0, s.press.ms)) + 0,
      },
      label: 1,
    },
    note: {
      y: lerp(s.note.y, 0, note),
      scale: lerp(s.note.from, 1, note),
      rz: lerp(0, s.note.rz, note),
      opacity: note + 0,
    },
  };
}
