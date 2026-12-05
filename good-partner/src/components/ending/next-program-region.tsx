import { useState, type ReactNode } from "react";
import { StubLabel } from "@/components/dev/stub";
import { ThemedText } from "@/components/themed-text";
import { useAppNav } from "@/components/shell/nav";
import { useEnrol } from "@/hooks/use-enrol";
import { useNextOffer } from "@/hooks/use-next-offer";

/**
 * S7's `next` region: the next program, started with `useEnrol`, then `nav.goToday()`. Stub until S7: a close and
 * a button that starts the recommended program.
 */
export function NextProgramRegion(): ReactNode {
  const nav = useAppNav();
  const enrol = useEnrol();
  const offer = useNextOffer();
  const [failed, setFailed] = useState(false);
  const recommended = offer.recommended;
  const start = async () => {
    if (!recommended) return;
    setFailed(false);
    try {
      await enrol({ programId: recommended.program.programId });
      nav.goToday();
    } catch {
      setFailed(true);
    }
  };
  return (
    <StubLabel
      name="next"
      buttons={[
        { label: "Close", onPress: () => nav.goToday(), testID: "stub-next-close" },
        ...(recommended
          ? [{ label: `Start ${recommended.program.name}`, onPress: () => void start(), testID: "stub-next-start" }]
          : []),
      ]}
    >
      <ThemedText type="body">{`offer: ${offer.status}`}</ThemedText>
      {failed ? <ThemedText type="body">start failed</ThemedText> : null}
    </StubLabel>
  );
}
