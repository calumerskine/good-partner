import { useMutation, useQueryClient } from "@tanstack/react-query";
import { completedActionsQueryKey, reflectionCountsQueryKey } from "@/utils/supabase/api/completions";
import { clearLineDraft } from "@/utils/local/line-draft";
import { saveNote } from "@/utils/supabase/api/notes";
import type { CompletedAction } from "@/utils/supabase/types/completions";

type SaveNoteVariables = {
  programId: number;
  dayNumber: number;
  note: string | null;
  /** Whose local draft to clear once the write lands. */
  draftUserId?: string;
};

/**
 * Saves or deletes a kept day's line. On success the day's row in the cache is
 * patched at once, so "Your line" and the diary's glyph are right before the
 * refetch lands, and the completions are invalidated to agree with the server.
 * A failure leaves the cache alone.
 */
export function useSaveNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ programId, dayNumber, note }: SaveNoteVariables) =>
      saveNote({ programId, dayNumber, note }),
    onSuccess: (_data, { programId, dayNumber, note, draftUserId }) => {
      // Where the write lands, so it holds even if the caller has let go of the
      // mutation: the draft is gone as soon as the line is saved.
      if (draftUserId) clearLineDraft(draftUserId, programId, dayNumber);
      const key = completedActionsQueryKey(programId);
      queryClient.setQueryData<CompletedAction[]>(key, (rows) =>
        rows?.map((row) =>
          row.dayNumber === dayNumber ? { ...row, note } : row,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: key });
      // Profile counts the lines written.
      void queryClient.invalidateQueries({ queryKey: reflectionCountsQueryKey });
    },
  });
}
