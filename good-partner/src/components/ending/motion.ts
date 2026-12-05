import type { MomentShape } from "@/components/table/program-pose";

/**
 * The ending's motion numbers (14 §5.3). Springs and curves are `Motion`'s, by reference, never copied; the
 * shared kit's tokens stay in `constants/motion.ts`.
 */

/** Catalogue rule 15: a touch inside this many ms of a scene's start is the finger that started it. */
export const GUARD = 400;

/**
 * The program moment (the lab's beat table, section `end`, and `.fx-moment`): ticks from 200 ms, 110 apart,
 * each landing 160 later with its `tick`; the graph at 680; the old score alone at 1150; the bonus at 1500
 * (`triumph`), confetti from it over 2400 with up to 560 of scatter; the title at 1950. `confetti.count` is the
 * lab's 54; 27 is the culling floor (feel-profile), this one constant away.
 */
export const MOMENT: MomentShape = {
  ticks: { at: 200, apart: 110, land: 160, from: 0.4, fade: 80 },
  names: { at: 240, apart: 110, ms: 260, rise: 12 },
  graph: { at: 680, from: 0.82, fade: 200 },
  bonusLine: { at: 1150, ms: 300, rise: 12 },
  bonus: { at: 1500 },
  title: { at: 1950, ms: 360, rise: 12 },
  confetti: { count: 54, spread: 560, ms: 2400, from: -60, fall: 1.04, spin: 540, fadeIn: 0.08, fadeOut: 0.8 },
  settled: 2310,
  end: 4460,
  guard: GUARD,
};
