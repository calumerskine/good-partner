// Where the ruled lines fall on lined paper: the free text, the sheet's note and the letter. Pure, so
// `paper-rules.check.mjs` holds it in plain Node.

/** The rules' thickness, in points. */
export const RULE = 2;

/** The top of each rule in a box `height` tall: the first at `first`, then every `every`, as many as fit whole. */
export function ruleOffsets(height: number, first: number, every: number): number[] {
  const out: number[] = [];
  if (every <= 0) return out;
  for (let y = first; y + RULE <= height; y += every) out.push(y);
  return out;
}

/** The lined field's rules (`.linedfield`, `.notefield`): a 33 line, its rule on the last 2, from the top inside the border. */
export const LINED = { first: 31, every: 33 } as const;
/** The letter's rules (`.notecard`): a 34 line, the pattern set 14 down, so the first whole rule is at 12. */
export const LETTER = { first: 12, every: 34 } as const;
