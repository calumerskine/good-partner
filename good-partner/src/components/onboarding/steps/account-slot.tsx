import { useEffect } from "react";
import { View } from "react-native";
import { AccountStep } from "@/components/onboarding/account/account-step";
import { SignInFlow } from "@/components/onboarding/account/sign-in-flow";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { StateView } from "@/components/state-view";
import { useCopy } from "@/hooks/use-copy";
import { buildResult, derive } from "../derive";
import type { StepProps } from "../wizard";

/**
 * Step 8's host (§4.4 item 8, Rulings §7): S3b's account step, bare (it draws
 * its own `ScreenShell` and foot; the HUD draws Back above it), with the result
 * the answers come to. `onDone` is a settled, enrolled user: the saved flow is
 * cleared, then the scene's `onComplete()`. Its inner Back (the code screen) is
 * asked first by the HUD's.
 */
export function AccountSlot({ s, dispatch, questions13, programs, dimensions, host }: StepProps) {
  const chrome = useCopy().chrome;
  const { registerBack, finish } = host;
  useEffect(() => () => registerBack(null), [registerBack]);
  const d = derive({ questions13, programs, order: dimensions.map((x) => x.id), s });
  const result = buildResult({ d, s });
  if (!result) {
    return (
      <ScreenShell>
        <View className="flex-1 justify-center">
          <StateView kind="error" heading={chrome.genericErrorState.heading} body={chrome.genericErrorState.body} />
        </View>
      </ScreenShell>
    );
  }
  return (
    <AccountStep
      result={result}
      onDone={finish}
      onSignIn={() => dispatch({ type: "signIn" })}
      registerBack={registerBack}
    />
  );
}

/**
 * The sign-in side screen's host (Rulings §7, §8): S3b's `SignInFlow`, bare,
 * under the HUD's Back. Signed in, it clears nothing and leaves nothing: with
 * every answer in, the flow goes to the account step (which enters or enrols);
 * otherwise to Setup. An account that has a run is taken home by the shell.
 */
export function SignInSlot({ dispatch, host }: StepProps) {
  const { registerBack } = host;
  useEffect(() => () => registerBack(null), [registerBack]);
  return (
    <SignInFlow
      onSignedIn={() => dispatch({ type: "signedIn" })}
      onBack={() => dispatch({ type: "back" })}
      registerBack={registerBack}
    />
  );
}
