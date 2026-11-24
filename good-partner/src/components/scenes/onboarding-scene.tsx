import type { Session } from "@supabase/supabase-js";
import { Wizard } from "@/components/onboarding/wizard";
import { Region } from "@/components/stage/region";
import { Stage, type StageController } from "@/components/stage/stage";
import type { AppDimension } from "@/utils/sanity/types/app-config";

type OnboardingSceneProps = {
  controller: StageController;
  dimensions: AppDimension[];
  session: Session | null;
  onComplete: () => void;
};

/**
 * The onboarding table: the wizard's region, left of Today. The wizard still
 * draws its own back button, progress bar and Continue inside the region; Task
 * 13 moves them into this scene's HUD (`useStepHud`).
 */
export function OnboardingScene({
  controller,
  dimensions,
  session,
  onComplete,
}: OnboardingSceneProps) {
  return (
    <Stage controller={controller}>
      <Region id="wizard">
        <Wizard dimensions={dimensions} session={session} onComplete={onComplete} />
      </Region>
    </Stage>
  );
}
