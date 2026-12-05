// The beat of Did it as data (07 §5.2): its cues on the clock from the press, in each form. Pure; checked by
// beat.check.mjs.

export type BeatForm = "full" | "short" | "reduced";
export type BeatCueId =
  | "lift"
  | "slam"
  | "hold"
  | "dip"
  | "check"
  | "ring"
  | "burst"
  | "tile"
  | "line"
  | "title"
  | "settled"
  | "feedback";
export type BeatHaptic = "thud" | "success" | "tap" | null;
export type BeatCue = {
  id: BeatCueId;
  at: number;
  ms: number;
  haptic: BeatHaptic;
};

const cue = (
  id: BeatCueId,
  at: number,
  ms: number,
  haptic: BeatHaptic = null,
): BeatCue => ({ id, at, ms, haptic });

/** Where the slam lands with the write in by 90 ms: everything from here on waits for the gate. */
export const CONTACT = 110;

const FULL: BeatCue[] = [
  cue("lift", 0, 90),
  cue("slam", 110, 0, "thud"),
  cue("hold", 110, 70),
  cue("dip", 110, 240),
  cue("check", 180, 360),
  cue("ring", 260, 420),
  cue("burst", 260, 840, "success"),
  cue("tile", 340, 420, "tap"),
  cue("line", 560, 300),
  cue("title", 620, 260),
  cue("settled", 1200, 0),
  cue("feedback", 1200, 300),
];

const SHORT: BeatCue[] = [
  cue("lift", 0, 90),
  cue("slam", 110, 0, "thud"),
  cue("hold", 110, 70),
  cue("dip", 110, 240),
  cue("check", 180, 360),
  cue("tile", 240, 420, "tap"),
  cue("line", 300, 300),
  cue("title", 360, 260),
  cue("settled", 600, 0),
  cue("feedback", 600, 300),
];

/** Reduce Motion or a screen reader: the card is mint at the gate, and the Feedback follows 400 ms later. */
const REDUCED: BeatCue[] = [
  cue("slam", 0, 0, "success"),
  cue("settled", 0, 0),
  cue("feedback", 400, 300),
];

/** The cues of a form, ordered by `at`. */
export function beatCues(form: BeatForm): BeatCue[] {
  const table = form === "full" ? FULL : form === "short" ? SHORT : REDUCED;
  return table.map((c) => ({ ...c }));
}

/** When the Feedback rises: from the press in full and short, after the gate in reduced. */
export function feedbackAt(form: BeatForm): number {
  return form === "full" ? 1200 : form === "short" ? 600 : 400;
}

/** The slam, for a write that landed at `writtenAt` ms after the press: never before 110. */
export function contactAt(writtenAt: number): number {
  return Math.max(CONTACT, writtenAt + 20);
}

/** Every cue from the slam on, moved by how late the contact is. */
export function shiftFromContact(cues: BeatCue[], contact: number): BeatCue[] {
  const by = contact - CONTACT;
  return cues.map((c) =>
    c.at >= CONTACT ? { ...c, at: c.at + by } : { ...c },
  );
}

/** A tap at `t`: every cue ends now, and the haptics not yet fired are dropped. */
export function skipTo(
  cues: BeatCue[],
  t: number,
): { fire: BeatCue[]; drop: BeatCue[] } {
  return {
    fire: cues.map((c) => ({ ...c })),
    drop: cues.filter((c) => c.haptic !== null && c.at > t),
  };
}
