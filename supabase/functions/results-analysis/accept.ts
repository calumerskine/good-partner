// The function's copy of F2's `analysisAccepts` (good-partner/src/utils/loop/analysis.ts). Pure, no imports.
// good-partner/src/utils/supabase/api/analysis.check.mjs proves the two agree: change both or neither.

/** Two or three sentences, under 60 words, no em dash, no digit, no program name and not the word "program". */
export function accepts(text: string | null | undefined, programNames: string[] = []): boolean {
  const t = String(text ?? "").trim(), low = t.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length, sentences = (t.match(/[.!?]+(?=\s|$)/g) ?? []).length;
  const namesIt = /\bprogram/.test(low) || programNames.some((n) => n && low.includes(String(n).toLowerCase()));
  return !!t && words < 60 && sentences >= 2 && sentences <= 3 && !/[—\d]/.test(t) && !namesIt;
}
