import { StubLabel } from "@/components/dev/stub";
import type { Scenario } from "../scenario";

export const scenarios: Scenario[] = [
  {
    id: "onboarding.stub",
    group: "onboarding",
    label: "Onboarding (stub): the wizard",
    fixture: "first",
    region: "wizard",
    render: () => <StubLabel name="onboarding" />,
  },
];
