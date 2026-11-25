import { Deck, PROGRAM_SLOT } from "./deck";

/**
 * The chosen program's deck at the table edge, between "Choose this program"
 * and the bridge (the account, the trial): the program card was shelved into
 * it (`toBridge`), and the bridge deals day 1 from the same stack. A full
 * stack, uncounted; nothing until a program is chosen.
 */
export function ProgramDeck({ answers }: { answers: Record<string, unknown> }) {
  if (!answers.selectedProgram) return null;
  return <Deck count={4} slot={PROGRAM_SLOT} />;
}
