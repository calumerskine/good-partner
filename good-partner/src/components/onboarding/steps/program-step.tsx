import { View } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { OtherProgramsSheet } from "@/components/program/other-programs-sheet";
import { ProgramScreen } from "@/components/program/program-screen";
import { StateView } from "@/components/state-view";
import { useCopy } from "@/hooks/use-copy";
import type { DimensionId } from "@/types/domain";
import { derive, otherRows, reasonOf } from "../derive";
import type { StepProps } from "../wizard";

/**
 * Step 7 (§4.4; stills `program · …`, `sheet.other-programs`): S2's program
 * screen in its locked form, bare (it draws its own `ScreenShell` and pinned
 * foot; the HUD draws Back to Results above it), and S2's other-programs sheet
 * beside it. A pick redraws the screen in place and closes the sheet. Start,
 * see-others and a pick go through the HUD's step guard (`host.press`).
 */
export function ProgramStep({ s, dispatch, questions13, programs, dimensions, host }: StepProps) {
  const copy = useCopy();
  const P = copy.today.programScreen;
  const order = dimensions.map((d) => d.id);
  const nameOf = (id: DimensionId) => dimensions.find((d) => d.id === id)?.name ?? id;
  const d = derive({ questions13, programs, order, s });
  const program = d.program ? programs.find((p) => p.programId === d.program?.id) : undefined;

  if (!d.program || !program || !s.state) {
    return (
      <ScreenShell>
        <View className="flex-1 justify-center">
          <StateView kind="error" heading={copy.chrome.genericErrorState.heading} body={copy.chrome.genericErrorState.body} />
        </View>
      </ScreenShell>
    );
  }

  const reasonCopy = { scoreReason: P.scoreReason, otherReason: P.otherReason };
  const rows = otherRows({ d, programs, state: s.state, copy: reasonCopy, nameOf });
  return (
    <>
      <ProgramScreen
        form="locked"
        program={program}
        reason={reasonOf({ program: d.program, d, state: s.state, copy: reasonCopy, nameOf })}
        starting={false}
        showOthers={rows.length > 0}
        onStart={() => host.press(() => dispatch({ type: "next" }))}
        onSeeOthers={() => host.press(() => dispatch({ type: "openOthers" }))}
      />
      <OtherProgramsSheet
        open={s.sheet === "others"}
        onClose={() => dispatch({ type: "closeOthers" })}
        title={P.otherProgramsTitle}
        rows={rows}
        onPick={(programId) => host.press(() => dispatch({ type: "pick", programId }))}
      />
    </>
  );
}
