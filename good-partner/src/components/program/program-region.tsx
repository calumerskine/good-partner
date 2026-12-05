import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { useAppNav } from "@/components/shell/nav";

/** S2's `board` region: the live program screen. Stub until S2. */
export function ProgramRegion(): ReactNode {
  const nav = useAppNav();
  return <StubLabel name="program" buttons={[{ label: "Back to Today", onPress: () => nav.closeProgram() }]} />;
}
