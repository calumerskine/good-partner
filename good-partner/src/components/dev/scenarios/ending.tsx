import { NextProgramRegion } from "@/components/ending/next-program-region";
import type { Scenario } from "../scenario";

export const scenarios: Scenario[] = [
  {
    id: "ending.stub",
    group: "ending",
    label: "Ending (stub): what comes next",
    fixture: "finished",
    region: "next",
    render: () => <NextProgramRegion />,
  },
];
