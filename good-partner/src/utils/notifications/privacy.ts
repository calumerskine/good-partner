// What a notification may never say (D §10.1, 12 §5.5): a lock screen is read by whoever holds the phone. Pure;
// checked by privacy.check.mjs. The generic words "program" and "stage" are allowed on purpose: the owner's own
// lines use them ("Stage 2 is ready", "Your program is still here"). Only names are refused.

/** Words that would say who the user is working on. */
export const PARTNER_WORDS: readonly string[] = ["partner", "wife", "husband", "girlfriend", "boyfriend", "spouse"];

/** The placeholders a notification line may carry. */
const ALLOWED = new Set(["time", "date"]);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** `word` as a whole word, case ignored: not inside a longer word. */
const wholeWord = (word: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}(?![\\p{L}\\p{N}])`, "iu");

/** Each problem with a line: a placeholder other than `{time}` or `{date}`, a partner word, or any of `names`
 *  (program names, stage themes, action titles), matched whole-word. Empty for a clean line. */
export function privacyProblems(line: string, names: string[]): string[] {
  const out: string[] = [];
  for (const m of line.matchAll(/\{(\w+)\}/g)) if (!ALLOWED.has(m[1])) out.push(`placeholder {${m[1]}}`);
  for (const w of PARTNER_WORDS) if (wholeWord(w).test(line)) out.push(`partner word "${w}"`);
  for (const n of names) if (n.trim() && wholeWord(n.trim()).test(line)) out.push(`name "${n.trim()}"`);
  return out;
}
