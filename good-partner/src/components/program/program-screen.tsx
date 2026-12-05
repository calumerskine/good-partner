import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import type { Program } from "@/utils/sanity/types/program";

export type ProgramScreenProps =
  | { form: "live" }
  | {
      form: "locked";
      program: Program;
      reason: string;
      starting?: boolean;
      /** Default true: the "other programs" link. */
      showOthers?: boolean;
      onStart(): void;
      onSeeOthers(): void;
    };

/** S2's program screen, live (on `board`) or locked (onboarding step 7). Draws its own pinned foot. Stub until S2. */
export function ProgramScreen(p: ProgramScreenProps): ReactNode {
  if (p.form === "locked") {
    return <StubLabel name="program-screen" buttons={[{ label: "Start", onPress: () => p.onStart() }]} />;
  }
  return <StubLabel name="program-screen" />;
}
