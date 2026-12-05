import { StubLabel } from "@/components/dev/stub";
import type { Scenario } from "../scenario";

export const scenarios: Scenario[] = [
  {
    id: "notifications.stub",
    group: "notifications",
    label: "Notifications (stub): the ask",
    fixture: "first",
    region: "today",
    render: () => <StubLabel name="notifications" />,
  },
];
