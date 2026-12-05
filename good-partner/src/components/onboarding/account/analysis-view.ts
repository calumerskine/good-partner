// What Results shows for the analysis (10 §4.8, §5.3): pure, checked by analysis-view.check.mjs.
import type { AnalysisInput } from "@/hooks/use-analysis";

export type View = { status: "loading" | "ready" | "fallback"; text: string };

function stable(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === "object") {
    const o: Record<string, unknown> = {};
    for (const k of Object.keys(v as Record<string, unknown>).sort()) o[k] = stable((v as Record<string, unknown>)[k]);
    return o;
  }
  return v;
}

/** One string per input: JSON with sorted keys, `timeoutMs` left out (it changes nothing the model reads). */
export function analysisKey(input: AnalysisInput): string {
  const { timeoutMs: _ignored, ...rest } = input;
  void _ignored;
  return JSON.stringify(stable(rest));
}

/**
 * In order: no input is loading; a cached text shows as it was (a cached fallback reads `fallback`, review B, 10
 * row 9); a settled view stays; the model's accepted text is ready; anything else that finished, failed or ran out
 * of time is the fallback; else loading.
 */
export function analysisView(i: {
  input: AnalysisInput | null;
  cached: string | null | undefined;
  settled: View | undefined;
  data: { text: string; fallback: boolean } | undefined;
  error: boolean;
  timedOut: boolean;
  accepts: (text: string, names: string[]) => boolean;
}): View {
  const { input } = i;
  if (!input) return { status: "loading", text: "" };
  const fallback: View = { status: "fallback", text: input.fallback };
  if (i.cached) {
    if (i.cached === input.fallback) return fallback;
    return i.accepts(i.cached, input.programNames) ? { status: "ready", text: i.cached } : fallback;
  }
  if (i.settled) return i.settled;
  if (i.data && !i.data.fallback && i.accepts(i.data.text, input.programNames)) return { status: "ready", text: i.data.text };
  if (i.data || i.error || i.timedOut) return fallback;
  return { status: "loading", text: "" };
}
