import { PaywallScreen } from "@/components/paywall/paywall-screen";
import type { Scenario } from "../scenario";

const noop = () => {};

export const scenarios: Scenario[] = [
  {
    id: "paywall.stub",
    group: "paywall",
    label: "Paywall (stub): the gate at card 6",
    fixture: "locked",
    bare: true,
    render: () => <PaywallScreen variant="standard" presentation="full" onClose={noop} onPurchased={noop} />,
  },
];
