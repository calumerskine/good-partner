import type { Ref } from "react";
import { Platform, View, type TextInput } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { AppleButton } from "@/components/ui/apple-button";
import { Button } from "@/components/ui/button";
import { GoogleButton } from "@/components/ui/google-button";
import { useCopy } from "@/hooks/use-copy";
import { EmailField, FailureNotice, Head, OrLine } from "./field";
import { KeyboardFooter, useKeyboardShown } from "./keyboard-footer";
import type { Via } from "./machine";

export type SignInStartProps = {
  email: string;
  onEmail(text: string): void;
  /** The line under the field (not an email; no account for it), or null. */
  emailError: string | null;
  notice: string | null;
  pending: Via | null;
  inert: boolean;
  onApple(): void;
  onGoogle(): void;
  onSubmitEmail(): void;
  emailRef?: Ref<TextInput>;
};

/** "Already have an account?" (the lab's `side === "signin"`): Apple, Google, or a sign-in mail. No top row. */
export function SignInStart(p: SignInStartProps) {
  const copy = useCopy();
  const s = copy.onboarding.signIn;
  const a = copy.onboarding.account;
  const keyboardShown = useKeyboardShown();
  const footer = (
    <KeyboardFooter>
      <View pointerEvents={p.inert ? "none" : "auto"}>
        <Button onPress={p.onSubmitEmail} loading={p.pending === "email"}>
          {s.emailCta}
        </Button>
      </View>
    </KeyboardFooter>
  );
  return (
    <ScreenShell footer={footer} footerRidesKeyboard keepEndInView={keyboardShown}>
      <Rise index={0}>
        <Head title={s.title} />
      </Rise>
      <FailureNotice message={p.notice} />
      <Rise index={1}>
        <View pointerEvents={p.inert ? "none" : "auto"} className="gap-[12px]">
          {Platform.OS === "ios" ? <AppleButton type="signIn" onPress={p.onApple} loading={p.pending === "apple"} /> : null}
          <GoogleButton label={s.googleCta} onPress={p.onGoogle} loading={p.pending === "google"} />
          <OrLine label={a.divider} />
          <EmailField
            inputRef={p.emailRef}
            value={p.email}
            onChange={p.onEmail}
            onSubmit={p.onSubmitEmail}
            placeholder={a.emailPlaceholder}
            error={p.emailError}
            editable={!p.inert}
          />
        </View>
      </Rise>
    </ScreenShell>
  );
}
