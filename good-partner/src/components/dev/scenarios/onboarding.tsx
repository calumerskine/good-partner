import type { ReactNode } from "react";
import { analysisInput, derive } from "@/components/onboarding/derive";
import { fresh, type FlowState } from "@/components/onboarding/flow";
import { filled, type PersonaKey } from "@/components/onboarding/personas";
import { useOnboardingScene, type OnboardingPreview } from "@/components/scenes/onboarding-scene";
import { Stage, useStageController } from "@/components/stage/stage";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { useOnboardingContent } from "@/hooks/use-onboarding-content";
import { usePrograms } from "@/hooks/use-programs";
import type { DimensionId } from "@/types/domain";
import { onboardingSteps } from "@/utils/loop/onboarding-steps";
import type { OnboardingStep } from "@/utils/loop/types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import type { Scenario } from "../scenario";

/**
 * Stand-ins for what the model writes, one per person (round 2 §2.2; the lab's
 * `ANALYSIS`). Fixture text for the stills, not UI copy: the app's own words
 * come from `useAnalysis`.
 */
const STAND_INS: Record<PersonaKey, string> = {
  thriving:
    "You follow through, and it shows: what you say and what you do line up. Where your answers get quieter is the asking. You know their routines better than what is on their mind lately.",
  drifting:
    "You are still curious about them, and that is worth a lot. What has gone quiet is saying things out loud: the thanks, the compliment, the small I love you. It is felt, just not heard.",
  strained:
    "Things are hard right now, and your answers say you have kept showing up anyway: you still do what you said you would. What gets harder is staying steady once a conversation turns tense.",
};

/** What a still's flow is built from: the CMS's cards, where a step sits in the list, the three people. */
type Build = {
  q13: OnboardingQuestion[];
  at(kind: OnboardingStep["kind"], n?: number): number;
  person(k: PersonaKey, upTo?: number): Partial<FlowState>;
  /** The fallback line this flow's own result builds. */
  fallback(s: FlowState): string;
};

type Analysis = OnboardingPreview["analysis"];

/**
 * One onboarding still: S3a's own scene on its own stage, on the wizard, with
 * the flow fixed (`preview`: no SQLite, no network). The content is the
 * gallery's sandbox, so the flow is built from the CMS's real cards.
 */
function OnboardingStill({ make, analysis }: { make(b: Build): FlowState; analysis?(b: Build, s: FlowState): Analysis }) {
  const content = useOnboardingContent();
  const programs = usePrograms();
  const config = useAppConfig();
  const results = useCopy().onboarding.results;
  if (!content.data || !programs.data || !config.data) return null;
  const questions = content.data.questions;
  const q13 = questions.filter((q) => !q.isOpenText);
  const steps = onboardingSteps(questions);
  const dims = config.data.dimensions;
  const list = programs.data;
  const nameOf = (id: DimensionId) => dims.find((d) => d.id === id)?.name ?? id;
  const b: Build = {
    q13,
    at: (kind, n = 0) => steps.findIndex((st) => st.kind === kind && (st.kind !== "question" || st.index === n)),
    person: (k, upTo) => filled(k, q13, upTo),
    fallback: (s) => {
      const d = derive({ questions13: q13, programs: list, order: dims.map((x) => x.id), s });
      return analysisInput({ questions13: q13, programs: list, s, d, copy: results, nameOf })?.fallback ?? "";
    },
  };
  const flow = make(b);
  return <StillStage preview={{ flow, analysis: analysis?.(b, flow) }} />;
}

function StillStage({ preview }: { preview: OnboardingPreview }) {
  const controller = useStageController("wizard");
  const scene = useOnboardingScene({ controller, onComplete: () => undefined, preview });
  return (
    <Stage controller={controller} {...scene.hud}>
      {scene.regions}
    </Stage>
  );
}

const still = (
  group: string,
  id: string,
  make: (b: Build) => FlowState,
  analysis?: (b: Build, s: FlowState) => Analysis,
): Scenario => ({
  id,
  group,
  label: id,
  bare: true,
  render: (): ReactNode => <OnboardingStill make={make} analysis={analysis} />,
});

const at = (b: Build, kind: OnboardingStep["kind"], o: Partial<FlowState> = {}): FlowState => ({
  ...fresh(),
  i: b.at(kind),
  ...o,
});
/** Arrived on Results going forward, so the graph draws. */
const results = (b: Build, k: PersonaKey): FlowState => at(b, "results", { ...b.person(k), dir: "forward" });
const written = (k: PersonaKey) => (): Analysis => ({ status: "ready", text: STAND_INS[k] });

// The program step's ids carry `onboarding · `: the same states as the program screen's own (program.tsx), and an
// id names one scenario (START, NAME, the gallery's key).
export const scenarios: Scenario[] = [
  still("start", "welcome", () => fresh()),
  still("start", "setup · nothing set", (b) => at(b, "setup")),
  still("start", "setup · all three set", (b) => at(b, "setup", b.person("drifting"))),
  // The number pad and its Done bar are the device's.
  still("start", "setup · typing the years", (b) => at(b, "setup", { ...b.person("drifting"), years: 12, months: 0 })),
  still("start", "intro", (b) => at(b, "intro", { ...b.person("drifting"), dim: "presence" })),
  still("quiz", "question · no answer yet", (b) => at(b, "question", { ...b.person("thriving", 0), text: "", i: b.at("question", 0) })),
  still("quiz", "question · answered", (b) => at(b, "question", { ...b.person("thriving", 4), text: "", i: b.at("question", 3) })),
  still("quiz", "question 13 · the blind spot", (b) => at(b, "question", { ...b.person("thriving"), text: "", i: b.at("question", 12) })),
  still("quiz", "free-text · empty", (b) => at(b, "text", { ...b.person("thriving"), text: "" })),
  still("quiz", "free-text · typed", (b) => at(b, "text", b.person("thriving"))),
  still("results", "results · thriving", (b) => results(b, "thriving"), written("thriving")),
  still("results", "results · strained", (b) => results(b, "strained"), written("strained")),
  still("results", "results · drifting", (b) => results(b, "drifting"), written("drifting")),
  still("results", "results · analysis being written", (b) => results(b, "drifting"), () => ({ status: "loading", text: "" })),
  still("results", "results · fallback", (b) => results(b, "drifting"), (b, s) => ({ status: "fallback", text: b.fallback(s) })),
  still("program", "onboarding · program · locked form", (b) => at(b, "program", b.person("thriving"))),
  still("program", "onboarding · program · strained", (b) => at(b, "program", b.person("strained"))),
  still("program", "onboarding · sheet.other-programs", (b) => at(b, "program", { ...b.person("thriving"), sheet: "others" })),
  still("program", "onboarding · program · another one picked", (b) => at(b, "program", { ...b.person("thriving"), programId: 4 })),
];
