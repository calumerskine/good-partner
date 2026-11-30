/**
 * The sealed note: the pure rules around it. No imports, so the `.check.mjs`
 * can load it under plain Node.
 *
 * Privacy: the note is a private sentence about someone's relationship. Nothing
 * here logs it, and no error message may carry it.
 */

/** Where the note step records when the note was sealed, beside `openText` in the answers blob. */
export const NOTE_AT_KEY = "openTextAt";

/** The most characters a stored note may have (the `profiles_onboarding_note_length` check). */
const NOTE_MAX = 160;

/** What the note step's footer offers: skip an empty field, seal a written one, move on once sealed. */
export function noteFooter(text: string, sealed: boolean): "skip" | "seal" | "next" {
  if (text.trim().length === 0) return "skip";
  return sealed ? "next" : "seal";
}

/** Characters left, shown only from `from` characters on. Null while the counter stays hidden. */
export function noteCounter(text: string, max: number, from: number): number | null {
  return text.length >= from ? max - text.length : null;
}

/**
 * The two profile columns for the answers blob. A note is stored only when it
 * has words and a seal time; a skipped or blank note, or one never sealed, is
 * nulls (and `noteWrite` turns those into no write at all).
 */
export function noteFields(answers: Record<string, unknown>): {
  onboarding_note: string | null;
  onboarding_note_at: string | null;
} {
  // Cut to the column's cap here: an over-long note (an old uncapped open-text
  // answer resumed from SQLite) would otherwise fail the check constraint and
  // abort the whole profile update, losing scores and enrolment with it. Cut on
  // code points, like Postgres `char_length`, so an emoji is never split.
  const text =
    typeof answers.openText === "string"
      ? Array.from(answers.openText.trim()).slice(0, NOTE_MAX).join("")
      : "";
  const at = answers[NOTE_AT_KEY];
  if (text.length === 0 || typeof at !== "string" || at.length === 0) {
    return { onboarding_note: null, onboarding_note_at: null };
  }
  return { onboarding_note: text, onboarding_note_at: at };
}

/**
 * What the profile update writes for the note. A skipped note writes nothing,
 * so a retake that skips it never clears the note sealed the first time.
 */
export function noteWrite(
  fields: ReturnType<typeof noteFields>,
): Partial<ReturnType<typeof noteFields>> {
  return fields.onboarding_note === null ? {} : fields;
}

/**
 * Whether a move trades the sealed envelope into the corner deck (§6.6): it is
 * a forward move from the note to the scores, and the answers hold a note that
 * will be kept (`noteFields`: words and a seal time). Read from the answers
 * the move starts with, where leaving the last question has already merged
 * `openText` (`calculateScores`). A skipped or blank note has no envelope.
 */
export function noteExchanges(
  move: { forward: boolean; fromNote: boolean; toScores: boolean },
  answers: Record<string, unknown>,
): boolean {
  if (!move.forward || !move.fromNote || !move.toScores) return false;
  return noteFields(answers).onboarding_note !== null;
}

export type OnboardingNote = {
  text: string;
  sealedAt: string;
  openedAt: string | null;
  firstProgram: boolean;
};

/**
 * The note the finale may show: only an unopened note, on the player's first
 * completed program. `undefined` (the query has not resolved) shows nothing
 * this time rather than holding the finale.
 */
export function noteForFinale(note: OnboardingNote | null | undefined): OnboardingNote | null {
  if (!note || !note.firstProgram || note.openedAt !== null) return null;
  return note;
}
