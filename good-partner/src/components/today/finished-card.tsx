import { DoneShape, type DoneBeat } from "./done-card";

/**
 * Today resting on a finished program (`finishedCardR1`, 07 §4.12): the Done card's shape for the whole program, the
 * program's name, the last action's line, and how many actions in how many days. At slot 20 the beat plays on it.
 */
export function FinishedCard({
  program,
  line,
  stats,
  beat,
}: {
  program: string;
  line: string;
  stats: string;
  beat?: DoneBeat | null;
}) {
  return <DoneShape top={program} line={line} foot={stats} beat={beat} />;
}
