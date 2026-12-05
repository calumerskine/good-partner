import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";

/** S3b's sign-in side screen. Draws no top row; `registerBack` lets S3a's Back step inside it. Stub until S3b. */
export function SignInFlow(p: {
  onSignedIn(): void;
  onBack(): void;
  registerBack?(h: (() => boolean) | null): void;
}): ReactNode {
  return <StubLabel name="sign-in" buttons={[{ label: "Back", onPress: () => p.onBack() }]} />;
}
