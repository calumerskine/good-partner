import type { ReactNode } from "react";
import type { FlowState } from "@/components/onboarding/flow";
import { fresh } from "@/components/onboarding/flow";
import { filled, type PersonaKey } from "@/components/onboarding/personas";
import { useOnboardingScene, type OnboardingPreview } from "@/components/scenes/onboarding-scene";
import { Stage, useStageController } from "@/components/stage/stage";
import { useOnboardingContent } from "@/hooks/use-onboarding-content";
import { onboardingSteps } from "@/utils/loop/onboarding-steps";
import type { OnboardingStep } from "@/utils/loop/types";
import type { OnboardingQuestion } from "@/utils/sanity/types/onboarding";
import type { Scenario } from "../scenario";

/** What a still's flow is built from: the CMS's cards, and where a step sits in the list. */
type Build = {
  q13: OnboardingQuestion[];
  at(kind: OnboardingStep["kind"], n?: number): number;
  person(k: PersonaKey, upTo?: number): Partial<FlowState>;
};

/**
 * One onboarding still: S3a's own scene on its own stage, on the wizard, with
 * the flow fixed (`preview`: no SQLite, no network). The content is the
 * gallery's sandbox, so the flow is built from the CMS's real cards.
 */
function OnboardingStill({ make, analysis }: { make(b: Build): FlowState; analysis?: OnboardingPreview["analysis"] }) {
  const content = useOnboardingContent();
  if (!content.data) return null;
  const questions = content.data.questions;
  const q13 = questions.filter((q) => !q.isOpenText);
  const steps = onboardingSteps(questions);
  const b: Build = {
    q13,
    at: (kind, n = 0) => steps.findIndex((st) => st.kind === kind && (st.kind !== "question" || st.index === n)),
    person: (k, upTo) => filled(k, q13, upTo),
  };
  return <StillStage preview={{ flow: make(b), analysis }} />;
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
  analysis?: OnboardingPreview["analysis"],
): Scenario => ({
  id,
  group,
  label: id,
  bare: true,
  render: (): ReactNode => <OnboardingStill make={make} analysis={analysis} />,
});

const at = (b: Build, kind: OnboardingStep["kind"], o: Partial<FlowState> = {}): FlowState => ({ ...fresh(), i: b.at(kind), ...o });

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
];
