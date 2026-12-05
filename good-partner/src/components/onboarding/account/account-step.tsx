import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, type TextInput } from "react-native";
import Animated, { FadeIn, SlideInRight } from "react-native-reanimated";
import { ScreenShell } from "@/components/onboarding/screen-shell";
import { useCompleteOnboarding, type OnboardingResult } from "@/hooks/use-complete-onboarding";
import { useCopy } from "@/hooks/use-copy";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { haptics } from "@/utils/haptics";
import { emailOk } from "@/utils/loop/account";
import { claimEmail, linkApple, linkGoogle, sendSignInEmail, verifyEmailCode } from "@/utils/supabase/api/auth";
import { AuthFailure, authFailureOf, normalizeEmail, sessionKind } from "@/utils/supabase/api/auth-rules";
import { fetchProfile } from "@/utils/supabase/api/profile";
import { fetchRuns } from "@/utils/supabase/api/runs";
import { clearPendingAuth } from "@/utils/supabase/api/pending-auth";
import { supabase } from "@/utils/supabase/client";
import { AccountForm } from "./account-form";
import { CodeScreen } from "./code-screen";
import { failureLine } from "./field";
import { useLinkEvent } from "./link-events";
import { busy, type Effect, type Event, type Existing, type Via } from "./machine";
import { SWAP_MS } from "./motion";
import { useAccountMachine } from "./use-account-machine";

/** What the settled user already has (10 §4.2 `readUser`). */
async function readExisting(): Promise<Existing> {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("account: no user");
  const [profile, runs] = await Promise.all([fetchProfile(data.user.id), fetchRuns(data.user.id)]);
  return { onboarded: !!profile?.onboardingCompletedAt, anyRun: runs.some((r) => r.status !== "abandoned") };
}

/**
 * Onboarding step 8 (10 §4.3): link first, enrol second. Apple and Google link onto the guest, an email is claimed on
 * it; an identity or address that already has an account signs in to it and its program wins. Only once the user is
 * settled does it enrol them (F4's `useCompleteOnboarding`, which writes only what is missing), then `onDone()` once.
 * Draws its own `ScreenShell` and footer and no top row: S3a's Back asks `registerBack` first.
 */
export function AccountStep(p: {
  result: OnboardingResult;
  onDone(): void;
  onSignIn(): void;
  registerBack?(h: (() => boolean) | null): void;
}): ReactNode {
  const { result, onDone, onSignIn, registerBack } = p;
  const copy = useCopy();
  const complete = useCompleteOnboarding();
  const reduceMotion = useReduceMotion();
  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [code, setCode] = useState("");
  const [via, setVia] = useState<Via | null>(null);
  const [checked, setChecked] = useState(false);
  const [fromArrival, setFromArrival] = useState(false);
  const emailRef = useRef<TextInput>(null);
  const entered = useRef(false);

  const run = (effect: Effect, dispatch: (e: Event) => void) => {
    const fail = (e: unknown, during: Parameters<typeof authFailureOf>[1]) => {
      haptics.warn();
      dispatch({ type: "failed", reason: authFailureOf(e, during).reason });
    };
    switch (effect.kind) {
      case "auth": {
        const call = effect.via === "apple" ? linkApple() : effect.via === "google" ? linkGoogle() : claimEmail(effect.email ?? "");
        call.then(
          (o) => dispatch({ type: "outcome", kind: o.kind }),
          (e: unknown) => {
            // The session stopped being a guest under the claim (a link settled it): read that account (finding 5).
            if (e instanceof AuthFailure && e.code === "not_a_guest") dispatch({ type: "outcome", kind: "signedInExisting" });
            else fail(e, effect.via === "email" ? "claim" : "link");
          },
        );
        return;
      }
      case "verify":
        verifyEmailCode(effect.email, effect.code).then((o) => dispatch({ type: "outcome", kind: o.kind }), (e: unknown) => fail(e, "code"));
        return;
      case "resend":
        sendSignInEmail(effect.email).then(
          () => dispatch({ type: "resent" }),
          (e: unknown) => {
            haptics.warn();
            dispatch({ type: "resendFailed", reason: authFailureOf(e, "send").reason });
          },
        );
        return;
      case "readUser":
        readExisting().then(
          (existing) => dispatch({ type: "read", existing }),
          () => {
            haptics.warn();
            dispatch({ type: "readFailed" });
          },
        );
        return;
      case "enrol":
        complete(result).then(
          () => dispatch({ type: "enrolled" }),
          () => {
            haptics.warn();
            dispatch({ type: "enrolFailed" });
          },
        );
        return;
      case "enter":
        // Signed in and through: a pending sign-in or claim serves nothing now (re-review N3).
        clearPendingAuth();
        if (entered.current) return;
        entered.current = true;
        haptics.success();
        onDone();
        return;
      case "leave":
      case "forget":
        clearPendingAuth();
        return;
    }
  };
  const { state, ref, dispatch } = useAccountMachine(run);

  // The pass-through: a user who signed in from "Sign in", or came back mid-step from a cold start, is read at once.
  useEffect(() => {
    let live = true;
    supabase.auth.getSession().then(
      ({ data }) => {
        if (!live) return;
        const kind = sessionKind(data.session?.user ?? null);
        setFromArrival(kind === "settled");
        setChecked(true);
        dispatch({ type: "arrived", session: kind });
      },
      () => {
        if (live) setChecked(true);
      },
    );
    return () => {
      live = false;
    };
  }, [dispatch]);

  // S3a's Back (the icon and Android) asks here first: inside the code screen it goes back to the form.
  useEffect(() => {
    if (!registerBack) return;
    registerBack(() => {
      const s = ref.current;
      if (s.at === "form") return false;
      if (s.at === "code") dispatch({ type: "back" });
      return true;
    });
    return () => registerBack(null);
  }, [registerBack, ref, dispatch]);

  useLinkEvent((e) => {
    if (e.kind === "signedIn") dispatch({ type: "signedInElsewhere", checked: true });
    else if (e.kind === "notOurs") dispatch({ type: "signedInElsewhere", checked: false });
    else dispatch({ type: "linkFailed", reason: e.reason });
  });

  const submit = (v: Via) => {
    if (busy(ref.current)) return;
    if (v === "email") {
      const typed = email.trim();
      if (!emailOk(typed)) {
        setEmailInvalid(true);
        haptics.warn();
        AccessibilityInfo.announceForAccessibility(copy.onboarding.account.emailError);
        emailRef.current?.focus();
        return;
      }
      setVia("email");
      dispatch({ type: "submit", via: "email", email: normalizeEmail(typed) });
      return;
    }
    setVia(v);
    dispatch({ type: "submit", via: v });
  };

  const codeError = copy.onboarding.signIn.codeError;
  const entering = reduceMotion ? FadeIn.duration(SWAP_MS) : SlideInRight.duration(SWAP_MS);

  if (!checked || ((state.at === "reading" || state.at === "enrolling" || state.at === "done") && fromArrival)) {
    return <ScreenShell>{null}</ScreenShell>;
  }

  if (state.at === "code" || state.at === "verifying") {
    const reason = state.at === "code" ? state.error : null;
    return (
      <Animated.View key="code" entering={entering} className="flex-1">
        <CodeScreen
          email={state.email}
          existing
          code={code}
          onCode={(d) => {
            setCode(d);
            dispatch({ type: "edit" });
          }}
          error={reason === "badCode" ? codeError : null}
          notice={reason && reason !== "badCode" ? failureLine(reason, copy.onboarding) : null}
          resent={state.at === "code" && state.resent}
          verifying={state.at === "verifying"}
          onVerify={() => dispatch({ type: "verify", code })}
          onResend={() => {
            setCode("");
            dispatch({ type: "resend" });
          }}
        />
      </Animated.View>
    );
  }

  const notice = state.at === "form" ? state.notice : state.at === "enrolFailed" ? "saveFailed" : null;
  const working = busy(state);
  return (
    <Animated.View key="form" entering={state.at === "form" && notice === null ? entering : undefined} className="flex-1">
      <AccountForm
        email={email}
        onEmail={(t) => {
          setEmail(t);
          setEmailInvalid(false);
          dispatch({ type: "edit" });
        }}
        emailError={emailInvalid ? copy.onboarding.account.emailError : notice === "noAccount" ? failureLine(notice, copy.onboarding) : null}
        notice={notice && notice !== "noAccount" ? failureLine(notice, copy.onboarding) : null}
        pending={working || state.at === "done" ? via : null}
        inert={working || state.at === "enrolFailed" || state.at === "done"}
        onApple={() => submit("apple")}
        onGoogle={() => submit("google")}
        onSubmitEmail={() => submit("email")}
        onSignIn={() => {
          if (!busy(ref.current)) onSignIn();
        }}
        onRetry={state.at === "enrolFailed" ? () => dispatch({ type: "retry" }) : null}
        emailRef={emailRef}
      />
    </Animated.View>
  );
}
