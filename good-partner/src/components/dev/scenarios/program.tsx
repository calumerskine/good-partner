import { useState } from "react";
import { DoneActionPanel } from "@/components/program/done-action-sheet";
import { OtherProgramsSheet } from "@/components/program/other-programs-sheet";
import { ProgramRegion } from "@/components/program/program-region";
import { ProgramScreen } from "@/components/program/program-screen";
import { toShape } from "@/hooks/loop/adapt";
import { useAppConfig } from "@/hooks/use-app-config";
import { useCopy } from "@/hooks/use-copy";
import { usePrograms } from "@/hooks/use-programs";
import type { DimensionId, RelationshipState, Scores } from "@/types/domain";
import { fill } from "@/utils/fill";
import {
  nextPrograms,
  programReason,
  rankPrograms,
} from "@/utils/loop/rank-programs";
import type { ProgramShape } from "@/utils/loop/types";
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
  return (
    <DoneActionPanel target={target} onClose={noop} startWriting={writing} />
  );
}

/** The locked form's scores (08 §8), as the lab's `derive(o)`: curiosity lowest, so program 5 is recommended. */
const SCORES: Scores = {
  presence: 61,
  expression: 57,
  initiative: 54,
  resilience: 63,
  curiosity: 38,
  reliability: 58,
};

/**
 * The locked form as onboarding hosts it: the recommended program (or `pick`) with its one reason, and the
 * other-programs sheet over the ranking minus the one on screen. A pick swaps the program and closes the sheet,
 * as the lab's `obPick`.
 */
function Locked({
  state,
  pick,
  sheet = false,
}: {
  state: RelationshipState;
  pick?: number;
  sheet?: boolean;
}) {
  const programs = usePrograms().data;
  const dimensions = useAppConfig().data?.dimensions;
  const ps = useCopy().today.programScreen;
  const [chosen, setChosen] = useState<number | null>(pick ?? null);
  const [open, setOpen] = useState(sheet);
  if (!programs || !dimensions) return null;
  const nameOf = (d: DimensionId) =>
    dimensions.find((x) => x.id === d)?.name ?? "";
  const ranked = rankPrograms({
    programs: programs.map(toShape),
    state,
    scores: SCORES,
  });
  const reasonOf = (p: ProgramShape) =>
    programReason({
      program: p,
      state,
      ranked,
      scores: SCORES,
      copy: ps,
      nameOf,
    });
  const id = chosen ?? ranked[0]?.id;
  const program = programs.find((p) => p.programId === id);
  if (!program) return null;
  const rows = ranked
    .filter((r) => r.id !== id)
    .flatMap((r) => {
      const p = programs.find((x) => x.programId === r.id);
      return p ? [{ program: p, reason: reasonOf(r) }] : [];
    });
  return (
    <>
      <ProgramScreen
        form="locked"
        program={program}
        reason={reasonOf(toShape(program))}
        showOthers={rows.length > 0}
        onStart={noop}
        onSeeOthers={() => setOpen(true)}
      />
      <OtherProgramsSheet
        open={open}
        onClose={() => setOpen(false)}
        title={ps.otherProgramsTitle}
        rows={rows}
        onPick={(next) => {
          setChosen(next);
          setOpen(false);
        }}
      />
    </>
  );
}

/**
 * The sheet as the next-program screen opens it (08 §8, the lab's `othersSheet`): thriving after program 1, the
 * ranking as rows, then the programs still waiting on a count of finished programs as locked rows.
 */
function LockedRows() {
  const programs = usePrograms().data;
  const dimensions = useAppConfig().data?.dimensions;
  const copy = useCopy();
  const [open, setOpen] = useState(true);
  if (!programs || !dimensions) return null;
  const ps = copy.today.programScreen;
  const next = copy.today.nextProgram;
  const nameOf = (d: DimensionId) =>
    dimensions.find((x) => x.id === d)?.name ?? "";
  const first = programs.find((p) => p.programId === 1);
  const { ranked, locked } = nextPrograms({
    programs: programs.map(toShape),
    state: "thriving",
    scores: SCORES,
    completedIds: [1],
    after: first?.nextPrograms ?? [],
  });
  const byId = (id: number) => programs.find((p) => p.programId === id);
  const rows = ranked.flatMap((r) => {
    const p = byId(r.id);
    return p
      ? [
          {
            program: p,
            reason: programReason({
              program: r,
              state: "thriving",
              ranked,
              scores: SCORES,
              copy: ps,
              nameOf,
            }),
          },
        ]
      : [];
  });
  const lockedRows = locked.flatMap(({ program: r, toGo }) => {
    const p = byId(r.id);
    const label =
      toGo === 1
        ? next.lockedLabelOne
        : fill(next.lockedLabelOther, { count: toGo });
    return p ? [{ program: p, label }] : [];
  });
  return (
    <OtherProgramsSheet
      open={open}
      onClose={() => setOpen(false)}
      title={ps.otherProgramsTitle}
      rows={rows}
      locked={lockedRows}
      onPick={noop}
    />
  );
}

export const scenarios: Scenario[] = [
  {
    id: "program · locked form",
    group: "locked",
    label: "The locked form: thriving, the recommended program",
    render: () => <Locked state="thriving" />,
  },
  {
    id: "program · strained",
    group: "locked",
    label: "The locked form: strained, program 2 with its own reason",
    render: () => <Locked state="strained" pick={2} />,
  },
  {
    id: "sheet.other-programs",
    group: "locked",
    label: "The other-programs sheet over the locked form: thriving",
    render: () => <Locked state="thriving" sheet />,
  },
  {
    id: "program · another one picked",
    group: "locked",
    label: "The locked form: thriving, program 4 picked from the sheet",
    render: () => <Locked state="thriving" pick={4} />,
  },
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
  {
    id: "sheet.other-programs · locked rows",
    group: "locked",
    label:
      "The other-programs sheet after program 1: the ranking, then the locked rows",
    render: () => <LockedRows />,
  },
];
