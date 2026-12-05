import { useState } from "react";
import { DoneActionPanel } from "@/components/program/done-action-sheet";
import { ProgramRegion } from "@/components/program/program-region";
import { useFixture } from "../fixture-provider";
import type { Fixture } from "../fixtures";
import type { Scenario } from "../scenario";

const noop = () => {};

/** The lab's note on the done-action still (`sheet.done-action`). */
const LAB_NOTE = "He noticed the tea before I said anything.";
/** The slot every done-action scenario opens: the last of stage 1. */
const SLOT = 5;

/** The fixture's first run with slot 5's note set. */
const withNote = (f: Fixture): Fixture => ({
  ...f,
  completions: f.completions.map((c) =>
    c.runId === f.runs[0]?.id && c.slot === SLOT ? { ...c, note: LAB_NOTE } : c,
  ),
});

/** The done-action sheet on slot 5 of the fixture's first run, held open. */
function DoneAction({ writing = false }: { writing?: boolean }) {
  const runId = useFixture()?.runs[0]?.id ?? "";
  const [target] = useState(() => ({ runId, slot: SLOT }));
  return <DoneActionPanel target={target} onClose={noop} startWriting={writing} />;
}

export const scenarios: Scenario[] = [
  {
    id: "program.live",
    group: "live",
    label: "The live form: a subscriber at action 12",
    fixture: "subscriberMid",
    region: "board",
    render: () => <ProgramRegion />,
  },
  {
    id: "program.live · stages locked",
    group: "live",
    label: "The live form: free, stage 1 done today, 2 to 4 locked",
    fixture: "stageOneDoneFree",
    region: "board",
    render: () => <ProgramRegion />,
  },
  {
    id: "program.live · mid stage 1",
    group: "live",
    label: "The live form: free, action 2 open",
    fixture: "active",
    region: "board",
    render: () => <ProgramRegion />,
  },
  {
    id: "sheet.done-action",
    group: "live",
    label: "The done-action sheet: action 5, with the lab's note",
    fixture: "subscriberMid",
    edit: withNote,
    region: "board",
    render: () => (
      <>
        <ProgramRegion />
        <DoneAction />
      </>
    ),
  },
  {
    id: "sheet.done-action · no note",
    group: "live",
    label: "The done-action sheet: action 5, no note yet",
    fixture: "subscriberMid",
    region: "board",
    render: () => <DoneAction />,
  },
  {
    id: "sheet.done-action · writing",
    group: "live",
    label: "The done-action sheet, writing the note",
    fixture: "subscriberMid",
    edit: withNote,
    region: "board",
    render: () => <DoneAction writing />,
  },
];
