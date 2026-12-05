import type { Ref } from "react";
import { Platform, View, type TextInput } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { AppleButton } from "@/components/ui/apple-button";
import { Button } from "@/components/ui/button";
import { GoogleButton } from "@/components/ui/google-button";
import { Link, LinkRow } from "@/components/ui/link";
import { useCopy } from "@/hooks/use-copy";
import { EmailField, FailureNotice, Head, OrLine } from "./field";
import { KeyboardFooter, useKeyboardShown } from "./keyboard-footer";
import type { Via } from "./machine";

export type AccountFormProps = {
  email: string;
  onEmail(text: string): void;
  /** The line under the field, or null. */
  emailError: string | null;
  /** A failed request's line, above the buttons, or null. */
  notice: string | null;
  /** The control whose request is out: only it spins. */
  pending: Via | null;
  /** A request is out (or the user is already signed in): every control is inert. */
  inert: boolean;
  onApple(): void;
  onGoogle(): void;
  onSubmitEmail(): void;
  onSignIn(): void;
  /** Saving failed after sign-in: the retry under the notice. */
  onRetry?: (() => void) | null;
  emailRef?: Ref<TextInput>;
};

/** The account step (the lab's last `screen(o)` return): Apple, Google, or an email. No top row: S3a draws Back. */
export function AccountForm(p: AccountFormProps) {
  const copy = useCopy();
  const a = copy.onboarding.account;
  const keyboardShown = useKeyboardShown();
  const footer = (
    <KeyboardFooter>
      <View pointerEvents={p.inert ? "none" : "auto"} className="gap-[12px]">
        <Button onPress={p.onSubmitEmail} loading={p.pending === "email"}>
          {a.emailCta}
        </Button>
        <LinkRow>
          <Link tone="quiet" onPress={p.onSignIn}>
            {a.signInLink}
          </Link>
        </LinkRow>
      </View>
    </KeyboardFooter>
  );
  return (
    <ScreenShell footer={footer} footerRidesKeyboard keepEndInView={keyboardShown}>
      <Rise index={0}>
        <Head title={a.title} body={a.body} />
      </Rise>
      <FailureNotice message={p.notice} />
      {p.onRetry ? (
        <Button variant="text" onPress={p.onRetry}>
          {copy.chrome.retryCta}
        </Button>
      ) : null}
      <Rise index={1}>
        <View pointerEvents={p.inert ? "none" : "auto"} className="gap-[12px]">
          {Platform.OS === "ios" ? <AppleButton type="continue" onPress={p.onApple} loading={p.pending === "apple"} /> : null}
          <GoogleButton label={a.googleCta} onPress={p.onGoogle} loading={p.pending === "google"} />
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
