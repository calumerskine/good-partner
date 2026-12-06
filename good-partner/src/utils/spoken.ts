/** Parts of one spoken label, joined as sentences: a full stop between them unless a part already ends one. Empty
 *  parts are left out. */
export function spokenJoin(parts: readonly string[]): string {
  return parts
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p, i, all) => (i < all.length - 1 && !/[.!?…]$/.test(p) ? `${p}.` : p))
    .join(" ");
}
