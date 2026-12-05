import { View } from "react-native";
import { Rise } from "@/components/animation";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { gaps } from "@/constants/copy-gaps/account";
import { useCopy } from "@/hooks/use-copy";
import { CodeField, FailureNotice, Head } from "./field";
import { KeyboardFooter, useKeyboardShown } from "./keyboard-footer";

export type CodeScreenProps = {
  email: string;
  /** The address already has an account (from the account step); else a sign-in. */
  existing: boolean;
  code: string;
  onCode(digits: string): void;
  /** The line under the field (a wrong code), or null. */
  error: string | null;
  /** A failed request's line above the field (no network, too many mails, an expired link), or null. */
  notice: string | null;
  /** The mail went again. */
  resent: boolean;
  verifying: boolean;
  onVerify(): void;
  onResend(): void;
};

/** The waiting screen (the lab's `side === "code"`): open the link, or type the six digits. No top row. */
export function CodeScreen(p: CodeScreenProps) {
  const s = useCopy().onboarding.signIn;
  const six = /^\d{6}$/.test(p.code);
  const keyboardShown = useKeyboardShown();
  // The number pad has no return key: Continue rides above it (code review 10, finding 3). Nothing submits on the
  // sixth digit.
  const footer = (
    <KeyboardFooter>
      <View pointerEvents={p.verifying ? "none" : "auto"} className="gap-[12px]">
        <Button onPress={p.onVerify} disabled={!six} loading={p.verifying}>
          {s.codeCta}
        </Button>
        <LinkRow>
          <Link tone="quiet" onPress={p.onResend}>
            {s.resend}
          </Link>
        </LinkRow>
      </View>
    </KeyboardFooter>
  );
  return (
    <ScreenShell footer={footer} footerRidesKeyboard keepEndInView={keyboardShown}>
      <Rise index={0}>
        <Head title={s.codeTitle} body={p.existing ? s.codeExisting : s.codeBody} email={p.email} />
      </Rise>
      <FailureNotice message={p.notice} />
      {p.resent ? <Notice text={gaps.signIn.resent} /> : null}
      <Rise index={1}>
        <CodeField
          value={p.code}
          onChange={p.onCode}
          label={gaps.signIn.codeLabel}
          placeholder={gaps.signIn.codePlaceholder}
          error={p.error}
          editable={!p.verifying}
        />
      </Rise>
    </ScreenShell>
  );
}
