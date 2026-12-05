import { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, BackHandler, type TextInput } from "react-native";
import Animated, { FadeIn, SlideInRight } from "react-native-reanimated";
import { useCopy } from "@/hooks/use-copy";
import { useReduceMotion } from "@/hooks/use-reduce-motion";
import { haptics } from "@/utils/haptics";
import { emailOk } from "@/utils/loop/account";
import { sendSignInEmail, signInWithApple, signInWithGoogle, verifyEmailCode } from "@/utils/supabase/api/auth";
import { authFailureOf, normalizeEmail } from "@/utils/supabase/api/auth-rules";
import { clearPendingAuth } from "@/utils/supabase/api/pending-auth";
import { CodeScreen } from "./code-screen";
import { failureLine } from "./field";
import { useLinkEvent } from "./link-events";
import { busy, type Effect, type Event, type Via } from "./machine";
import { SWAP_MS } from "./motion";
import { SignInStart } from "./sign-in-start";
import { useAccountMachine } from "./use-account-machine";

/**
 * "Already have an account?" (10 §4.5): Apple, Google, or an emailed sign-in link that also carries a six-digit code.
 * Signing in discards a guest held on the device. It never enrols: `onSignedIn()` fires once, after the session is
 * set, and the flow that mounted it decides what follows. Draws no top row (Rulings §8): the host's Back asks
 * `registerBack` first, whose handler steps from the code screen back to the start with the address kept. `onBack`
 * is called only for a host with no Back of its own (the gallery), by Android's back on the start screen.
 */
export function SignInFlow(p: {
  onSignedIn(): void;
  onBack(): void;
  registerBack?(h: (() => boolean) | null): void;
}): ReactNode {
  const { onSignedIn, onBack, registerBack } = p;
  const copy = useCopy();
  const reduceMotion = useReduceMotion();
  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [code, setCode] = useState("");
  const [via, setVia] = useState<Via | null>(null);
  const emailRef = useRef<TextInput>(null);
  const signedIn = useRef(false);

  const run = (effect: Effect, dispatch: (e: Event) => void) => {
    const fail = (e: unknown, during: Parameters<typeof authFailureOf>[1]) => {
      haptics.warn();
      dispatch({ type: "failed", reason: authFailureOf(e, during).reason });
    };
    switch (effect.kind) {
      case "auth": {
        if (effect.via === "email") {
          sendSignInEmail(effect.email ?? "").then(() => dispatch({ type: "outcome", kind: "needsCode" }), (e: unknown) => fail(e, "send"));
          return;
        }
        const call = effect.via === "apple" ? signInWithApple() : signInWithGoogle();
        call.then((o) => dispatch({ type: "outcome", kind: o.kind }), (e: unknown) => fail(e, "link"));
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
        // Settled: the session is set, by mail, Apple or Google. What follows is the mounting flow's, and a pending
        // sign-in serves nothing now (re-review N3).
        clearPendingAuth();
        if (signedIn.current) return;
        signedIn.current = true;
        haptics.success();
        onSignedIn();
        return;
      case "forget":
        clearPendingAuth();
        return;
      default:
        return;
    }
  };
  const { state, ref, dispatch } = useAccountMachine(run);

  // Back inside the flow: the code screen goes back to the start, the address kept.
  const back = (): boolean => {
    const s = ref.current;
    if (s.at === "form") return false;
    if (s.at === "code") dispatch({ type: "back" });
    return true;
  };
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  });
  useEffect(() => {
    if (!registerBack) return;
    registerBack(() => backRef.current());
    return () => registerBack(null);
  }, [registerBack]);
  // A host with no Back of its own (the gallery): Android's back steps inside, then leaves through `onBack`.
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  });
  useEffect(() => {
    if (registerBack) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (backRef.current()) return true;
      onBackRef.current();
      return true;
    });
    return () => sub.remove();
  }, [registerBack]);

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
      setCode("");
      dispatch({ type: "submit", via: "email", email: normalizeEmail(typed) });
      return;
    }
    setVia(v);
    dispatch({ type: "submit", via: v });
  };

  const codeError = copy.onboarding.signIn.codeError;
  const entering = reduceMotion ? FadeIn.duration(SWAP_MS) : SlideInRight.duration(SWAP_MS);

  if (state.at === "code" || state.at === "verifying") {
    const reason = state.at === "code" ? state.error : null;
    return (
      <Animated.View key="code" entering={entering} className="flex-1">
        <CodeScreen
          email={state.email}
          existing={false}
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

  const notice = state.at === "form" ? state.notice : null;
  const working = busy(state);
  return (
    <Animated.View key="start" entering={entering} className="flex-1">
      <SignInStart
        email={email}
        onEmail={(t) => {
          setEmail(t);
          setEmailInvalid(false);
          dispatch({ type: "edit" });
        }}
        emailError={emailInvalid ? copy.onboarding.account.emailError : notice === "noAccount" ? failureLine(notice, copy.onboarding) : null}
        notice={notice && notice !== "noAccount" ? failureLine(notice, copy.onboarding) : null}
        pending={working ? via : null}
        inert={working || state.at === "done"}
        onApple={() => submit("apple")}
        onGoogle={() => submit("google")}
        onSubmitEmail={() => submit("email")}
        emailRef={emailRef}
      />
    </Animated.View>
  );
}
