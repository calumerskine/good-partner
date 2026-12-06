import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { LinedField } from "@/components/ui/lined-field";
import { useCopy } from "@/hooks/use-copy";
import { StepHead } from "../step-heading";
import type { StepProps } from "../wizard";

/**
 * Step 5 (§4.4; stills `free-text · …`): what a better relationship would look
 * like, on lined paper. No envelope, no counter. The HUD's footer rides the
 * keyboard (its `lifts`), so the body leaves its own keyboard insets off and
 * keeps its end in view while the keyboard is up. Continue lives once
 * something is typed; Skip shows only while nothing is.
 */
export function FreeTextStep({ s, dispatch }: StepProps) {
  const T = useCopy().onboarding.freeText;
  const typing = useKeyboardUp();
  return (
    <ScreenShell keepEndInView={typing} footerRidesKeyboard>
      <StepHead title={T.title} sub={T.subtext} />
      <LinedField
        value={s.text}
        onChange={(value) => dispatch({ type: "text", value })}
        placeholder={T.placeholder}
        limit={T.limit}
        accessibilityLabel={T.title}
      />
    </ScreenShell>
  );
}

/** Whether the keyboard is up: on this step only the lined field raises it. */
function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setUp(true));
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return up;
}
