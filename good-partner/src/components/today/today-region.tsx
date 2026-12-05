import { useEffect, type ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";

/** S1's `today` region. Stub until S1: its name, and the arrival spent at once. */
export function TodayRegion({ fresh, onArrived }: { fresh: boolean; onArrived(): void }): ReactNode {
  useEffect(() => {
    if (fresh) onArrived();
  }, [fresh, onArrived]);
  return <StubLabel name="today" />;
}
