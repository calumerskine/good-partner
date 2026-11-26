import { supabase } from "@/utils/supabase/client";
import type { OnboardingNote } from "@/utils/onboarding/note";

/**
 * Not part of any profile shape, and never persisted: the app has no query
 * persister, and this key must not get one. The note is private. Keyed by user,
 * so a note cached for one account can never reach another account's finale.
 */
export const onboardingNoteQueryKey = (userId: string | undefined) =>
  ["onboarding-note", userId] as const;

/**
 * The player's sealed note, or null when they skipped it. `firstProgram` is
 * true when this is their first completed program (exactly one completed row).
 *
 * Throws on a Supabase error, without the note in the message: the error comes
 * from PostgREST and never echoes the row.
 */
export async function fetchOnboardingNote(userId: string): Promise<OnboardingNote | null> {
  const [profile, completed] = await Promise.all([
    supabase
      .from("profiles")
      .select("onboarding_note, onboarding_note_at, onboarding_note_opened_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("user_programs")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "completed"),
  ]);
  if (profile.error) throw profile.error;
  if (completed.error) throw completed.error;

  const row = profile.data;
  if (!row || row.onboarding_note === null || row.onboarding_note_at === null) return null;

  return {
    text: row.onboarding_note,
    sealedAt: row.onboarding_note_at,
    openedAt: row.onboarding_note_opened_at,
    firstProgram: completed.count === 1,
  };
}

/**
 * Stamp the note as opened. Only an unopened note is written, so a repeat keeps
 * the first time (and updating no rows is not an error). Never throws and logs
 * nothing: a failed write only means the note may be offered again later, so
 * callers fire and forget.
 */
export async function markNoteOpened(userId: string): Promise<void> {
  try {
    await supabase
      .from("profiles")
      .update({ onboarding_note_opened_at: new Date().toISOString() })
      .eq("id", userId)
      .is("onboarding_note_opened_at", null);
  } catch {
    // swallowed on purpose; see above
  }
}
