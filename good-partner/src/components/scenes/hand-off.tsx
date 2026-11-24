import { useEffect } from "react";
import { useCarryBetween } from "@/components/stage/carry";
import { useStage } from "@/components/stage/stage";
import { Motion } from "@/constants/motion";

/**
 * Bridge → Today (`table-flow`): while the camera pans from the wizard to
 * Today, the day's card and the week track are carried across instead of
 * being drawn twice — the bridge's `CarrySlot`s (`scope="bridge"`) to Today's
 * (`scope="today"`). Today does not deal: day 1 was dealt on the bridge.
 *
 * Renders nothing; it sits inside the stage so it can reach the carry layer.
 * Under Reduce Motion the move is a cut and nothing flies.
 */
export function HandOff() {
  const stage = useStage();
  const carryBetween = useCarryBetween();
  const handing = stage.leaving === "wizard" && stage.region === "today";

  useEffect(() => {
    if (!handing) return;
    // A frame for Today to lay out its slots under the moving camera.
    const frame = requestAnimationFrame(() => {
      const C = Motion.table.carry;
      void carryBetween({ from: "bridge", to: "today", names: ["card"], ms: C.card.ms, lift: C.card.lift });
      void carryBetween({ from: "bridge", to: "today", names: ["track"], ms: C.track.ms, lift: C.track.lift });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per hand-off
  }, [handing]);

  return null;
}
