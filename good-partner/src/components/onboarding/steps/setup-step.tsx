import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { ThemedText } from "@/components/themed-text";
import { NumberStepper } from "@/components/ui/number-stepper";
import { Segmented } from "@/components/ui/segmented";
import { gaps } from "@/constants/copy-gaps/onboarding";
import { useCopy } from "@/hooks/use-copy";
import type { LivingSituation, RelationshipState } from "@/types/domain";
import { fill } from "@/utils/fill";
import { StepHead } from "../step-heading";
import type { StepProps } from "../wizard";

const LIVING: LivingSituation[] = ["cohabitants", "separated", "ldr"];
const STATES: RelationshipState[] = ["thriving", "drifting", "strained"];

/**
 * Step 2 (§4.4; stills `setup · …`): how they live, how it feels, and how long
 * they have been together, on one screen. The steppers are F5's: the typed
 * field, the number pad and its Done bar included. Their figures are muted
 * until the pair is above zero. Continue lives once all three are set.
 */
export function SetupStep({ s, ctx, dispatch }: StepProps) {
  const S = useCopy().onboarding.setup;
  const unset = s.years === 0 && s.months === 0;
  const labels = (unit: string) => ({
    fewer: fill(gaps.setup.fewerA11y, { unit }),
    more: fill(gaps.setup.moreA11y, { unit }),
    field: unit,
    done: gaps.setup.typingDone,
  });
  return (
    <ScreenShell>
      <StepHead title={S.title} sub={S.subtitle} />
      <Segmented
        label={S.livingLabel}
        options={LIVING.map((k) => ({ value: k, label: S.livingOptions[k] }))}
        value={s.living}
        onChange={(value) => dispatch({ type: "living", value })}
      />
      <Segmented
        label={S.stateLabel}
        options={STATES.map((k) => ({ value: k, label: S.stateOptions[k] }))}
        value={s.state}
        onChange={(value) => dispatch({ type: "relState", value })}
      />
      <View className="gap-[8px]">
        <ThemedText type="overline">{S.timeLabel}</ThemedText>
        <View className="flex-row gap-[8px]">
          <View className="flex-1">
            <NumberStepper
              value={s.years}
              min={0}
              max={ctx.maxYears}
              unit={S.yearsUnit}
              unset={unset}
              onChange={(value) => dispatch({ type: "together", field: "years", value })}
              labels={labels(S.yearsUnit)}
            />
          </View>
          <View className="flex-1">
            <NumberStepper
              value={s.months}
              min={0}
              max={11}
              unit={S.monthsUnit}
              unset={unset}
              onChange={(value) => dispatch({ type: "together", field: "months", value })}
              labels={labels(S.monthsUnit)}
            />
          </View>
        </View>
      </View>
    </ScreenShell>
  );
}
