import { supabase } from "@/utils/supabase/client";
import { ensureGuestSession } from "./auth";

/** What `results-analysis` answers. */
export type AnalysisResponse = { text: string; fallback: boolean };

/**
 * Asks the edge function for the Results analysis, under the guest session it creates if none is held. Throws on
 * anything but `{ text, fallback }`, so the caller shows the fallback.
 */
export async function fetchAnalysis(body: Record<string, unknown>, signal: AbortSignal | undefined, timeoutMs: number): Promise<AnalysisResponse> {
  await ensureGuestSession();
  const { data, error } = await supabase.functions.invoke<unknown>("results-analysis", { body, signal, timeout: timeoutMs });
  if (error) throw error;
  if (data && typeof data === "object" && typeof (data as AnalysisResponse).text === "string" && typeof (data as AnalysisResponse).fallback === "boolean") {
    return { text: (data as AnalysisResponse).text, fallback: (data as AnalysisResponse).fallback };
  }
  throw new Error("results-analysis: unexpected response");
}
