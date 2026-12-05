/**
 * Which of Profile's stat tiles fills the row. The lab's `.stats-r1` is `grid-template-columns: auto auto 1fr`: the
 * tiles before the last size to their content ("Actions done" on one line), the last takes the rest (the focus
 * token beside its name).
 */
export function statTileFills(index: number, count: number): boolean {
  return index === count - 1;
}
