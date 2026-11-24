import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useStage } from "@/components/stage/stage";
import { useLatestProgram } from "@/hooks/use-user-progress";
import { isTodaysActionDone } from "@/utils/program/done-today";

/**
 * A string that changes when the calendar day does, or when "done today" does.
 * Today derives its day from the clock, and the clock does not tell React it
 * moved: so the key is re-evaluated when the app comes back to the foreground
 * and when the Today region is brought on stage (spec §8 #13), and anything
 * that depends on the day depends on this.
 *
 * Must be used inside a `<Stage>` — focus is the stage's region.
 */
export function useDayKey(): string {
  const { data: progress } = useLatestProgram();
  const focused = useStage().region === "today";
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setNow(new Date());
    });
    return () => sub.remove();
  }, []);

  // Coming on stage is a resume of its own: the app may have sat on another
  // region across midnight. Render-phase, keyed on the change of `focused`.
  const [wasFocused, setWasFocused] = useState(focused);
  if (wasFocused !== focused) {
    setWasFocused(focused);
    if (focused) setNow(new Date());
  }

  const done = isTodaysActionDone(progress?.lastCompletedAt ?? null, now);
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}:${done ? "done" : "open"}`;
}
