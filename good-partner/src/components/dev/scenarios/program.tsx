import { ProgramRegion } from "@/components/program/program-region";
import type { Scenario } from "../scenario";

export const scenarios: Scenario[] = [
  {
    id: "program.stub",
    group: "program",
    label: "Program (stub): a subscriber at card 12",
    fixture: "subscriberMid",
    region: "board",
    render: () => <ProgramRegion />,
  },
];
