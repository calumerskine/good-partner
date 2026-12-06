import { AccountForm, type AccountFormProps } from "@/components/onboarding/account/account-form";
import { CodeScreen } from "@/components/onboarding/account/code-screen";
import { failureLine } from "@/components/onboarding/account/field";
import { SignInStart } from "@/components/onboarding/account/sign-in-start";
import { HudTop } from "@/components/onboarding/onboarding-hud";
import { useCopy } from "@/hooks/use-copy";
import type { Scenario } from "../scenario";

// The account stills (lab `gallery().account`, 10 §8). They come before any run, so each renders a presentational
// screen with fixed props; the copy is the CMS's. Each has the onboarding HUD's Back above it, as the scene draws it
// on the account step and the sign-in side (`hudFor`: `top: { back: true, left: 0 }`) and the lab's `top()` does.

const noop = () => {};
const EMAIL = "sam@example.com";

const FORM: AccountFormProps = {
  email: "",
  onEmail: noop,
  emailError: null,
  notice: null,
  pending: null,
  inert: false,
  onApple: noop,
  onGoogle: noop,
  onSubmitEmail: noop,
  onSignIn: noop,
};

function NotAnEmail() {
  const error = useCopy().onboarding.account.emailError;
  return <AccountForm {...FORM} email="sam@" emailError={error} />;
}

function SavingFailed() {
  const onboarding = useCopy().onboarding;
  return <AccountForm {...FORM} email={EMAIL} inert notice={failureLine("saveFailed", onboarding)} onRetry={noop} />;
}

function NoAccount() {
  const onboarding = useCopy().onboarding;
  return (
    <SignInStart
      email={EMAIL}
      onEmail={noop}
      emailError={failureLine("noAccount", onboarding)}
      notice={null}
      pending={null}
      inert={false}
      onApple={noop}
      onGoogle={noop}
      onSubmitEmail={noop}
    />
  );
}

const code = (existing: boolean, value: string) => (
  <CodeScreen
    email={EMAIL}
    existing={existing}
    code={value}
    onCode={noop}
    error={null}
    notice={null}
    resent={false}
    verifying={false}
    onVerify={noop}
    onResend={noop}
  />
);

/** The HUD's top row the onboarding scene draws over every account screen: Back, no count. */
function Back() {
  const backLabel = useCopy().chrome.backCta;
  return <HudTop back backLabel={backLabel} onBack={noop} count={null} />;
}

const stills: Scenario[] = [
  { id: "account", group: "account", label: "The account step: Apple, Google, or an email", render: () => <AccountForm {...FORM} /> },
  { id: "account · not an email", group: "account", label: "The account step: “sam@” refused", render: () => <NotAnEmail /> },
  {
    id: "sign-in",
    group: "account",
    label: "Already have an account: sign in",
    render: () => (
      <SignInStart
        email=""
        onEmail={noop}
        emailError={null}
        notice={null}
        pending={null}
        inert={false}
        onApple={noop}
        onGoogle={noop}
        onSubmitEmail={noop}
      />
    ),
  },
  { id: "sign-in · the code", group: "account", label: "Sign in: the code screen, four digits typed", render: () => code(false, "4071") },
  { id: "account · the email is taken", group: "account", label: "The account step: the address has an account", render: () => code(true, "") },
  { id: "account · saving failed", group: "account", label: "Signed in, the answers did not save: retry", render: () => <SavingFailed /> },
  { id: "sign-in · no account", group: "account", label: "Sign in: no account for that email", render: () => <NoAccount /> },
];

export const scenarios: Scenario[] = stills.map((s) => ({ ...s, hudTop: () => <Back /> }));
