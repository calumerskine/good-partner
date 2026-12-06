/**
 * The sealed letter as pure maths (14 §5.2): the seal (the lab's `.sealscene.fx-seal`, handover "Slice 3 as
 * built", 2.6 s), the envelope landing when it comes back at action 20, and the user opening it (`.fx-open`).
 * Every value is a function of a clip's clock `t` (ms), so a skip can jump to the end and nothing in it is a
 * timer. Worklet-safe (the scenes' animated styles call these every frame) and covered by `note-pose.check.mjs`.
 * Values, curves and springs come in as arguments (`SEAL`, `BACK`, `OPEN` in `components/ending/motion.ts`,
 * literals in the check), so this file imports only `deal-pose.ts`.
 *
 * Each pose is at its start for `t < 0` and at rest for any `t` past its end. Numbers are `+ 0`-normalised: no
 * `-0`.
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

/**
 * The seal, `t` from the press of Seal it: the chrome fades over `chrome.ms`; the note card folds into the
 * envelope (to `fold.scale`, `fold.y` down, turning from `fold.fromRz`, the note's lean, to `fold.toRz`; gone from
 * `fadeAt`); the envelope lands shut from `envelope.at` (from `y`, `fromRz`, `from` scale, faded in over `fade`) to
 * rest at `restRz` on `spring.bounce`, at rest from `envelope.at + envelope.ms`; the seal disc comes down from `disc.y`; at `press.at` it is pressed in
 * (`hitStop`, the envelope dips `press.dip` px and releases on `spring.settle`); the label rises from `label.at`;
 * at `go` the scene goes on.
 */
export type SealShape = {
  chrome: { ms: number };
  fold: { ms: number; scale: number; y: number; fromRz: number; toRz: number; fadeAt: number };
  envelope: { at: number; ms: number; fade: number; y: number; fromRz: number; from: number; restRz: number };
  disc: { at: number; ms: number; y: number; fade: number };
  press: { at: number; ms: number; dip: number };
  label: { at: number; ms: number };
  go: number;
  /** The freeze at contact (`Motion.camera.hitStop`). */
  hitStop: number;
  spring: { bounce: SpringCfg; settle: SpringCfg };
  ease: Ease;
};

/** The envelope coming back sealed: it lands from `at` (from `y`, `restRz + rz`, `from` scale, faded in over `fade`) on `spring`, at rest from `at + ms`. */
export type ArriveShape = {
  at: number;
  ms: number;
  fade: number;
  y: number;
  rz: number;
  from: number;
  restRz: number;
  spring: SpringCfg;
  ease: Ease;
};

/**
 * The opening, `t` from the press: the seal disc breaks (lifts `disc.lift` and fades) from `disc.at`; the flap
 * opens from `flap.at`; the envelope drops away from `envelope.at` (`drop` px down, turning to `rz`, shrinking to
 * `to`, fading); the note comes out from `note.at` (from `y` px down, `from` scale, `fromRz`, to rest at `rz`, the
 * lean) on `spring.bounce`, whole by 30% of its leg and at rest from `note.at + note.ms`. `head`: the date and title rise; `foot`: Continue; `end`: at rest.
 */
export type OpenShape = {
  restRz: number;
  disc: { at: number; ms: number; lift: number };
  flap: { at: number; ms: number };
  envelope: { at: number; ms: number; drop: number; rz: number; to: number };
  note: { at: number; ms: number; y: number; from: number; fromRz: number; rz: number };
  head: number;
  foot: number;
  end: number;
  ease: Ease;
};

/** 0 before `at`, 1 from `at + ms`, linear between. */
const seg = (t: number, at: number, ms: number) => {
  "worklet";
  if (t <= at) return 0;
  return ms <= 0 || t >= at + ms ? 1 : (t - at) / ms;
};

/** `a` at u = 0 to exactly `b` at u = 1; the `+ 0` turns a negative zero into a zero. */
const lerp = (a: number, b: number, u: number) => {
  "worklet";
  if (u === 1) return b + 0;
  return a + (b - a) * u + 0;
};

/** A spring's progress from `at`, exactly 1 from `rest` (a spring never quite arrives). */
const sprung = (c: SpringCfg, t: number, at: number, rest: number) => {
  "worklet";
  if (t >= rest) return 1;
  return t <= at ? 0 : springAt(c, t - at);
};

/** The note card as it folds, the chrome as it goes, and the envelope that takes the card's place. */
export function sealPose(
  t: number,
  s: SealShape,
): {
  chrome: number;
  card: { scale: number; opacity: number; text: number; rz: number; y: number };
  heading: { opacity: number; x: number };
  envelope: EnvelopePose;
  titleAt: number;
} {
  "worklet";
  const e = s.ease;
  const T = t > s.go ? s.go : t;
  const fold = bezierAt(e.in, seg(T, 0, s.fold.ms));
  const chrome = 1 - seg(T, 0, s.chrome.ms) + 0;
  // The landing's spring is at rest from `envelope.at + envelope.ms` (the residual there is under a pixel), so `ms`
  // tunes it.
  const land = sprung(s.spring.bounce, T, s.envelope.at, s.envelope.at + s.envelope.ms);
  const release = sprung(s.spring.settle, T, s.press.at, s.go);
  const dip = T < s.press.at ? 0 : s.press.dip * (1 - release);
  return {
    chrome,
    card: {
      scale: lerp(1, s.fold.scale, fold),
      opacity: 1 - seg(T, s.fold.fadeAt, s.fold.ms - s.fold.fadeAt) + 0,
      text: 1,
      rz: lerp(s.fold.fromRz, s.fold.toRz, fold),
      y: lerp(0, s.fold.y, fold),
    },
    heading: { opacity: chrome, x: 0 },
    envelope: {
      opacity: bezierAt(e.out, seg(T, s.envelope.at, s.envelope.fade)) + 0,
      x: 0,
      y: lerp(s.envelope.y, 0, land) + dip + 0,
      rz: lerp(s.envelope.fromRz, s.envelope.restRz, land),
      scale: lerp(s.envelope.from, 1, land),
      flap: 1,
      disc: {
        opacity: seg(T, s.disc.at, s.disc.fade) + 0,
        y: lerp(s.disc.y, 0, bezierAt(e.in, seg(T, s.disc.at, s.disc.ms))),
        press: bezierAt(e.in, seg(T, s.press.at, s.press.ms)) + 0,
      },
      label: bezierAt(e.out, seg(T, s.label.at, s.label.ms)) + 0,
    },
    titleAt: s.label.at,
  };
}

/** The seal's clip: `seal` at contact (the one peak, `thud`), `go` at the end, and the freeze at contact. */
export function sealCues(s: SealShape): { cues: { at: number; id: string }[]; freezes: { at: number; ms: number }[] } {
  return {
    cues: [
      { at: s.press.at, id: "seal" },
      { at: s.go, id: "go" },
    ],
    freezes: [{ at: s.press.at, ms: s.hitStop }],
  };
}

/** The sealed envelope landing when it comes back at action 20: shut, its seal pressed in, its label showing. */
export function arrivePose(t: number, s: ArriveShape): EnvelopePose {
  "worklet";
  const rest = s.at + s.ms;
  const land = sprung(s.spring, t, s.at, rest);
  return {
    opacity: bezierAt(s.ease.out, seg(t, s.at, s.fade)) + 0,
    x: 0,
    y: lerp(s.y, 0, land),
    rz: lerp(s.restRz + s.rz, s.restRz, land),
    scale: lerp(s.from, 1, land),
    flap: 1,
    disc: { opacity: 1, y: 0, press: 1 },
    label: 1,
  };
}

/** The user opening the letter, `t` from the press: the seal breaks, the flap opens, the envelope drops away, the note comes out. */
export function openPose(
  t: number,
  s: OpenShape,
  bounce: SpringCfg,
): { envelope: EnvelopePose; note: { y: number; scale: number; rz: number; opacity: number } } {
  "worklet";
  const e = s.ease;
  const T = t > s.end ? s.end : t;
  const brk = seg(T, s.disc.at, s.disc.ms);
  const away = bezierAt(e.in, seg(T, s.envelope.at, s.envelope.ms));
  // At rest from `note.at + note.ms`, so `ms` tunes the landing (and the fade-in is its first 30%).
  const out = sprung(bounce, T, s.note.at, s.note.at + s.note.ms);
  return {
    envelope: {
      opacity: 1 - away + 0,
      x: 0,
      y: lerp(0, s.envelope.drop, away),
      rz: lerp(s.restRz, s.envelope.rz, away),
      scale: lerp(1, s.envelope.to, away),
      flap: lerp(1, -1, bezierAt(e.inOut, seg(T, s.flap.at, s.flap.ms))),
      disc: { opacity: 1 - brk + 0, y: lerp(0, -s.disc.lift, bezierAt(e.out, brk)), press: 1 },
      label: 1,
    },
    note: {
      y: lerp(s.note.y, 0, out),
      scale: lerp(s.note.from, 1, out),
      rz: lerp(s.note.fromRz, s.note.rz, out),
      opacity: seg(T, s.note.at, s.note.ms * 0.3) + 0,
    },
  };
}

/** The opening's clip: the note coming out, the head rising, Continue taking the foot. In time order. */
export function openCues(s: OpenShape): { at: number; id: string }[] {
  return [
    { at: s.note.at, id: "note" },
    { at: s.head, id: "head" },
    { at: s.foot, id: "foot" },
  ];
}
