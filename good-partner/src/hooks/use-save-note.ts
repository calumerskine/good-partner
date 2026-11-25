import { useMutation, useQueryClient } from "@tanstack/react-query";
import { completedActionsQueryKey } from "@/utils/supabase/api/completions";
import { saveNote } from "@/utils/supabase/api/notes";
import type { CompletedAction } from "@/utils/supabase/types/completions";

/**
 * Saves or deletes a kept day's line. On success the day's row in the cache is
 * patched at once, so "Your line" and the diary's glyph are right before the
 * refetch lands, and the completions are invalidated to agree with the server.
 * A failure leaves the cache alone.
 */
export function useSaveNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveNote,
    onSuccess: (_data, { programId, dayNumber, note }) => {
      const key = completedActionsQueryKey(programId);
      queryClient.setQueryData<CompletedAction[]>(key, (rows) =>
        rows?.map((row) =>
          row.dayNumber === dayNumber ? { ...row, note } : row,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}
