import { MeRegion } from "@/components/me/me-region";
import type { Scenario } from "../scenario";

export const scenarios: Scenario[] = [
  {
    id: "me.stub",
    group: "me",
    label: "Me (stub): a subscriber at card 12",
    fixture: "subscriberMid",
    region: "profile",
    render: () => <MeRegion />,
  },
];
