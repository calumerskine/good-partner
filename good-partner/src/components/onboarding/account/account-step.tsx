import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import type { OnboardingResult } from "@/hooks/use-complete-onboarding";

/** S3b's account step (onboarding step 8). `onDone`: a settled user, enrolled. Stub until S3b. */
export function AccountStep(p: {
  result: OnboardingResult;
  onDone(): void;
  onSignIn(): void;
  registerBack?(h: (() => boolean) | null): void;
}): ReactNode {
  return <StubLabel name="account-step" buttons={[{ label: "Done", onPress: () => p.onDone() }]} />;
}
