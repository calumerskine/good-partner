/** How one of Profile's stat tiles takes its width: a flex style for the tile. */
export type StatTileWidth = {
  flexGrow: 0 | 1;
  flexShrink: 0 | 1;
  flexBasis: "auto" | `${number}%`;
  minWidth: 0 | undefined;
};

/**
 * The share of the row the filling tile starts from and never gives up: about what the lab leaves it at the default
 * size, so the focus token and its name never go to zero width (review 17 I1).
 */
const FILL_FLOOR = "30%";

/**
 * Which of Profile's stat tiles fills the row, and how each gives way. The lab's `.stats-r1` is
 * `grid-template-columns: auto auto 1fr`: the tiles before the last size to their content ("Actions done" on one
 * line), the last takes the rest (the focus token beside its name). At large text sizes, or with a long label, the
 * content-sized tiles shrink below their content and their labels truncate; the last keeps its floor and grows into
 * whatever is left above it.
 */
export function statTileWidth(index: number, count: number): StatTileWidth {
  return index === count - 1
    ? { flexGrow: 1, flexShrink: 0, flexBasis: FILL_FLOOR, minWidth: undefined }
    : { flexGrow: 0, flexShrink: 1, flexBasis: "auto", minWidth: 0 };
}
