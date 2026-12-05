import type { Scenario } from "./scenario";
import { scenarios as account } from "./scenarios/account";
import { scenarios as ending } from "./scenarios/ending";
import { scenarios as me } from "./scenarios/me";
import { scenarios as notifications } from "./scenarios/notifications";
import { scenarios as onboarding } from "./scenarios/onboarding";
import { scenarios as paywall } from "./scenarios/paywall";
import { scenarios as program } from "./scenarios/program";
import { scenarios as today } from "./scenarios/today";

/** Every slice's scenarios, in the order the gallery lists them. Each list belongs to its slice. */
export const SCENARIOS: Scenario[] = [
  ...today,
  ...program,
  ...onboarding,
  ...account,
  ...me,
  ...notifications,
  ...paywall,
  ...ending,
];
