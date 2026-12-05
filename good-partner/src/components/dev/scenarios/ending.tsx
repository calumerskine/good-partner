import { LetterReturnContent } from "@/components/ending/letter-return";
import { LetterWriteContent } from "@/components/ending/letter-write";
import { NextProgramContent } from "@/components/ending/next-program-region";
import { ProgramMomentContent } from "@/components/ending/program-moment";
import type { Entitlements } from "@/utils/loop/types";
import { FIXTURE_LETTER, type Fixture } from "../fixtures";
import type { FixtureName, FixtureSpec, Scenario } from "../scenario";

// The `letter`, `ending` and `endings` groups of the lab (14 §8). The three Today stills and the two upgrade stills
// are S1's and S6's (Rulings §0.3); these files together hold one scenario per still.

const noop = () => {};

/** The lab's `LETTER`: the fixtures hold it (the sealed stills read it from the profile); it fills the written field. */
const LETTER = FIXTURE_LETTER;
/** The finished fixture's run: the first and only one it enrols. */
const RUN_ID = "fixture-run-1";

const PREMIUM: Entitlements = { loading: false, premium: true, programs: [], everPurchased: true };
const at = (name: FixtureName, patch: Partial<FixtureSpec>) => ({ name, patch });

/** Right after the first purchase, at action 6: the letter never asked. */
const AFTER_PURCHASE = at("stageOneDoneFree", { entitlements: PREMIUM, letter: "none" });
/** Action 20 with a sealed letter: the moment still to acknowledge. */
const AT_TWENTY = at("finished", { letter: "sealed", momentSeen: false });
/** The same, the moment acknowledged: the letter comes back next. */
const LETTER_BACK = at("finished", { letter: "sealed", momentSeen: true });
/** Program 1 finished, thriving. */
const FIRST_THRIVING = at("finished", { programId: 1, state: "thriving" });

/**
 * A completed run of program 2 before the fixture's own (the lab's `second` with program 2 in history). It goes
 * first, so the fixture's run stays the one in hand; it has no completions, since only its program counts here.
 */
const withProgramTwoDone = (f: Fixture): Fixture => {
  const run = f.runs[0];
  if (!run) return f;
  const earlier = { ...run, id: "fixture-run-0", programId: 2, status: "completed" as const, completedAt: run.enrolledAt };
  return { ...f, runs: [earlier, ...f.runs] };
};

export const scenarios: Scenario[] = [
  // ── letter ──
  {
    id: "sealed-letter · empty",
    group: "letter",
    label: "The letter, nothing written",
    fixture: AFTER_PURCHASE,
    bare: true,
    render: () => <LetterWriteContent onDone={noop} />,
  },
  {
    id: "sealed-letter · written",
    group: "letter",
    label: "The letter, written",
    fixture: AFTER_PURCHASE,
    bare: true,
    render: () => <LetterWriteContent onDone={noop} initialText={LETTER} />,
  },
  {
    id: "sealed-letter · sealed",
    group: "letter",
    label: "The letter, sealed",
    fixture: AFTER_PURCHASE,
    bare: true,
    render: () => <LetterWriteContent onDone={noop} initialText={LETTER} initialPhase="sealed" />,
  },

  // ── ending ──
  {
    id: "program.moment",
    group: "ending",
    label: "Action 20: the program moment (rest)",
    fixture: AT_TWENTY,
    bare: true,
    render: () => <ProgramMomentContent runId={RUN_ID} onContinue={noop} initialAtRest />,
  },
  {
    id: "letter · back at action 20",
    group: "ending",
    label: "The letter comes back sealed",
    fixture: LETTER_BACK,
    bare: true,
    render: () => <LetterReturnContent onContinue={noop} />,
  },
  {
    id: "letter · opened",
    group: "ending",
    label: "The letter, opened",
    fixture: LETTER_BACK,
    bare: true,
    render: () => <LetterReturnContent onContinue={noop} initialPhase="open" />,
  },
  {
    id: "next-program",
    group: "ending",
    label: "The next program, thriving",
    fixture: FIRST_THRIVING,
    region: "next",
    render: () => <NextProgramContent />,
  },
  {
    id: "next-program · it feels better now",
    group: "ending",
    label: "Strained before, drifting now",
    fixture: "finished",
    region: "next",
    render: () => <NextProgramContent initialState="drifting" />,
  },
  {
    id: "sheet.other-programs · next",
    group: "ending",
    label: "The other programs, from the next-program screen",
    fixture: FIRST_THRIVING,
    region: "next",
    render: () => <NextProgramContent initialSheet />,
  },

  // ── endings ──
  {
    id: "next-program · still strained",
    group: "endings",
    label: "Still strained",
    fixture: "finished",
    region: "next",
    render: () => <NextProgramContent />,
  },
  {
    id: "next-program · nothing left that fits",
    group: "endings",
    label: "Nothing left that fits",
    fixture: at("finished", { programId: 7, state: "strained" }),
    edit: withProgramTwoDone,
    region: "next",
    render: () => <NextProgramContent />,
  },
];
