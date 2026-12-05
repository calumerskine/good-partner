import type { ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { useAppNav } from "@/components/shell/nav";

/** S7's `next` region: the next program, started with `useEnrol`, then `nav.goToday()`. Stub until S7. */
export function NextProgramRegion(): ReactNode {
  const nav = useAppNav();
  return <StubLabel name="next" buttons={[{ label: "Close", onPress: () => nav.goToday(), testID: "stub-next-close" }]} />;
}
