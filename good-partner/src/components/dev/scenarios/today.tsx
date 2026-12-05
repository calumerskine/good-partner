import { TodayRegion } from "@/components/today/today-region";
import type { Scenario } from "../scenario";

const noop = () => {};

export const scenarios: Scenario[] = [
  {
    id: "today.stub",
    group: "today",
    label: "Today (stub): card 2, waiting",
    fixture: "waiting",
    region: "today",
    render: () => <TodayRegion fresh={false} onArrived={noop} />,
  },
];
