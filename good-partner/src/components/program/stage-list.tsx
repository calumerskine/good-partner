import { View } from "react-native";
import { StageRow } from "@/components/ui/stage-row";
import { useCopy } from "@/hooks/use-copy";
import { stageTitle } from "@/utils/content/format";
import { fill } from "@/utils/fill";
import type { TileState } from "@/utils/loop/types";
import type { Program } from "@/utils/sanity/types/program";
import type { StageRowModel } from "./program-rows";

export type StageListProps = {
  rows: StageRowModel[];
  stages: Program["stages"];
  /** `live`: the bars spoken, no word, a locked row dims its intent. `locked`: the onboarding preview, each
   *  row with its effort word, a locked row dims only its tiles. */
  form: "live" | "locked";
  /** Actions in the program, for the spoken tile lines. */
  total: number;
  onPressDone?: (n: number) => void;
};

/**
 * The program's four stages (the lab's `.stagerow` stack): 20 apart, the 2 pt rule above every row after the
 * first, drawn by the row itself (`divider`).
 */
export function StageList({
  rows,
  stages,
  form,
  total,
  onPressDone,
}: StageListProps) {
  const copy = useCopy();
  const tileLabel = (n: number, state: TileState) =>
    fill(
      state === "done"
        ? copy.today.position.tileDone
        : state === "current"
          ? copy.today.position.tileCurrent
          : copy.today.position.tileLater,
      { n, total },
    );
  return (
    <View className="gap-[20px]">
      {rows.map((r, i) => {
        const stage = stages[r.stage - 1];
        const word = copy.chrome.effortLabels[stage.intensity];
        return (
          <StageRow
            key={r.stage}
            title={stageTitle(copy, r.stage, stage.theme)}
            intent={stage.intent}
            intensity={stage.intensity}
            intensityWord={form === "locked" ? word : undefined}
            intensityLabel={form === "live" ? word : undefined}
            preview={form === "locked"}
            divider={i > 0}
            tiles={r.tiles}
            locked={r.locked}
            lockLabel={copy.today.programScreen.stageLocked}
            onPressDone={onPressDone}
            tileLabel={tileLabel}
          />
        );
      })}
    </View>
  );
}
