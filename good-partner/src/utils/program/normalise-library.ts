// Pure and client-free: `content.check.mjs` and `assign-swaps.check.mjs` load this in plain Node.
import type { LibraryAction } from "@/utils/sanity/types/library";

/** A library row as Sanity returns it: the tag arrays may be missing or null. */
export type RawLibraryRow = Omit<LibraryAction, "livingSituationTags" | "relationshipStateTags"> & {
  livingSituationTags?: LibraryAction["livingSituationTags"] | null;
  relationshipStateTags?: LibraryAction["relationshipStateTags"] | null;
};

/** An action with no living-situation or state tags is untargeted: `["all"]`, as the Action type says. */
export function normaliseLibrary(rows: RawLibraryRow[] | null | undefined): LibraryAction[] {
  return (rows ?? []).map((r) => ({
    ...r,
    livingSituationTags: r.livingSituationTags ?? ["all"],
    relationshipStateTags: r.relationshipStateTags ?? ["all"],
  }));
}
