// The results analysis (data model M §3.9). The edge function (S3b) carries a copy of analysisAccepts that must
// agree with this one: change both or neither.
import type { RelationshipState } from "@/types/domain";
import type { AnalysisCopy } from "./types.ts";

/** What is accepted from the model: two or three sentences, under 60 words, no em dash, no digit, and nothing about
 *  the program: none of the program names, and not the word itself. Results is about the person and their answers;
 *  the program and its reason are the next screen's (feedback round 2, §2). Anything else is replaced by the
 *  fallback, so the rules hold whatever the model writes. */
export function analysisAccepts(text: string | null | undefined, programNames: string[] = []): boolean {
  const t = String(text ?? "").trim(), low = t.toLowerCase();
  const words = t.split(/\s+/).filter(Boolean).length, sentences = (t.match(/[.!?]+(?=\s|$)/g) ?? []).length;
  const namesIt = /\bprogram/.test(low) || programNames.some((n) => n && low.includes(String(n).toLowerCase()));
  return !!t && words < 60 && sentences >= 2 && sentences <= 3 && !/[—\d]/.test(t) && !namesIt;
}

/** The fixed text when generation fails or is slow. It never names the program either. A strained user's opens by
 *  saying things are hard (FB 3), and claims nothing about a score. */
export function analysisFallback({ state, copy, top, dimension }: { state: RelationshipState; copy: AnalysisCopy; top: string; dimension: string }): string {
  const tpl = state === "strained" ? copy.analysisFallbackInDifficulty : copy.analysisFallback;
  const vars: Record<string, string> = { top, dimension };
  return tpl.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] != null ? vars[k] : m));
}
