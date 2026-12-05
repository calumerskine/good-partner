import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { Region } from "@/components/stage/region";
import type { StageController, StageHud } from "@/components/stage/stage";

/**
 * S3a's onboarding scene: its HUD and the `wizard` region. Stub until S3a: a label (the dev door is the shell's
 * "Dev" chip, on both scenes).
 */
export function useOnboardingScene(o: { controller: StageController; onComplete(): void }): {
  hud: StageHud;
  regions: ReactNode;
} {
  void o;
  return {
    hud: {},
    regions: (
      <Region id="wizard">
        <StubLabel name="onboarding" />
      </Region>
    ),
  };
}
