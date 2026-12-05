import { useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Spider } from "@/components/ui/spider";
import { gaps } from "@/constants/copy-gaps/onboarding";
import { useAnalysis } from "@/hooks/use-analysis";
import { useCopy } from "@/hooks/use-copy";
import { ScreenGutter } from "@/theme";
import type { DimensionId } from "@/types/domain";
import { fill } from "@/utils/fill";
import { AnalysisBlock } from "../analysis-block";
import { analysisInput, analysisKey, derive } from "../derive";
import { ONB } from "../motion";
import { StepHead } from "../step-heading";
import type { StepProps } from "../wizard";

/**
 * Step 6 (§4.4, §4.5; stills `results · …`): the six scores drawn on the graph
 * with the one Start here, then the analysis. No program is named here. The
 * slot asks `useAnalysis` every render (it sends nothing for a cached text),
 * and stores what comes back once, under the input's key, so a return to
 * Results or a resume shows the same words without asking again; answers
 * changed since give another key. The graph draws when the step arrived
 * forward (once per scores per session: F5's `Spider`).
 */
export function ResultsStep({ s, dispatch, questions13, programs, dimensions, handsFree, preview }: StepProps) {
  const copy = useCopy().onboarding.results;
  const win = useWindowDimensions();
  const [arrivedForward] = useState(() => s.dir === "forward");
  const order = dimensions.map((d) => d.id);
  const nameOf = (id: DimensionId) => dimensions.find((d) => d.id === id)?.name ?? id;
  const d = derive({ questions13, programs, order, s });
  const input = analysisInput({ questions13, programs, s, d, copy, nameOf });
  const key = analysisKey(input);
  const cached = s.analysis !== null && s.analysis.key === key ? s.analysis.text : null;
  const live = useAnalysis(preview ? null : input, preview ? null : cached);
  const shown = preview ? (preview.analysis ?? { status: "loading" as const, text: "" }) : live;

  const done = live.status !== "loading" && live.text.length > 0;
  const stored = s.analysis?.key === key && s.analysis.text === live.text;
  const asked = !preview && input !== null;
  useEffect(() => {
    if (!asked || !done || stored) return;
    dispatch({ type: "analysis", key, text: live.text });
  }, [asked, done, stored, dispatch, key, live.text]);

  const size = Math.min(ONB.graph, win.width - 2 * ScreenGutter);
  const scores = d.scores;
  const graphLabel = scores
    ? fill(gaps.results.graphA11y, {
        scores: order.map((id) => fill(gaps.results.graphScore, { name: nameOf(id), score: scores[id] })).join(", "),
        startHere: copy.startHere,
        dimension: d.start ? nameOf(d.start) : "",
      })
    : "";

  return (
    <ScreenShell>
      <StepHead title={copy.title} />
      {scores ? (
        <View className="items-center pb-[6px] pt-[30px]">
          <Spider
            dimensions={dimensions.map((x) => ({ id: x.id, name: x.name }))}
            scores={scores}
            size={size}
            labels
            printed
            mark={d.start}
            markLabel={copy.startHere}
            draw={arrivedForward}
            active
            accessibilityLabel={graphLabel}
          />
        </View>
      ) : null}
      <AnalysisBlock
        status={shown.status}
        text={shown.text}
        loadingLabel={gaps.results.analysisLoadingA11y}
        announce={handsFree}
      />
    </ScreenShell>
  );
}
