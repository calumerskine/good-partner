import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Wizard } from "@/components/onboarding/wizard";
import { Region } from "@/components/stage/region";
import type { StageHud } from "@/components/stage/stage";
import type { AppDimension } from "@/utils/sanity/types/app-config";

type OnboardingSceneProps = {
  dimensions: AppDimension[];
  session: Session | null;
  onComplete: () => void;
};

/**
 * The onboarding table: the wizard's region, one screen left of Today on the
 * app's one stage, so the bridge → Today hand-off is a camera move (spec §9).
 *
 * The HUD is empty for now: the wizard still draws its own back button,
 * progress bar and Continue inside the region. Task 13 moves them here
 * (`useStepHud` → this scene's HUD → the stage).
 */
export function useOnboardingScene({
  dimensions,
  session,
  onComplete,
}: OnboardingSceneProps): { hud: StageHud; regions: ReactNode } {
  return {
    hud: {},
    regions: (
      <Region id="wizard">
        <Wizard dimensions={dimensions} session={session} onComplete={onComplete} />
      </Region>
    ),
  };
}
