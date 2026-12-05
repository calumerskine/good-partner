import { AccountStep } from "@/components/onboarding/account/account-step";
import type { OnboardingResult } from "@/hooks/use-complete-onboarding";
import type { Scenario } from "../scenario";

const noop = () => {};
const RESULT: OnboardingResult = {
  scores: { presence: 42, expression: 38, initiative: 51, resilience: 60, curiosity: 55, reliability: 47 },
  blindspot: "expression",
  living: "cohabitants",
  state: "strained",
  togetherMonths: 76,
  freeText: null,
  programId: 2,
};

export const scenarios: Scenario[] = [
  {
    id: "account.stub",
    group: "account",
    label: "Account (stub): the account step",
    fixture: "first",
    region: "wizard",
    render: () => <AccountStep result={RESULT} onDone={noop} onSignIn={noop} />,
  },
];
