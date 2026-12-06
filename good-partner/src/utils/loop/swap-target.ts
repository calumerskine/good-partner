// Swaps (design §8.4).

/** The slot's backup, or its alternate when an earlier swap already put the backup in the sequence. */
export function swapTarget(entry: { backup: string; alternate: string }, sequenceIds: string[]): string | null {
  if (!sequenceIds.includes(entry.backup)) return entry.backup;
  return sequenceIds.includes(entry.alternate) ? null : entry.alternate;
}
