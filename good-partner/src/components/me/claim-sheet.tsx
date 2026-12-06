import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { failureLine, CodeField, EmailField, FailureNotice } from "@/components/onboarding/account/field";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui/button";
import { Link, LinkRow } from "@/components/ui/link";
import { Notice } from "@/components/ui/notice";
import { SheetHeader } from "@/components/ui/sheet-header";
import type { Copy } from "@/constants/copy";
import { useClaim } from "@/hooks/use-claim";
import { useCopy } from "@/hooks/use-copy";
import { fill } from "@/utils/fill";
import { haptics } from "@/utils/haptics";
import { emailOk } from "@/utils/loop/account";
import { adoptConfirmedClaim } from "@/utils/supabase/api/auth";
import { AuthFailure, normalizeEmail, type AuthFailureReason } from "@/utils/supabase/api/auth-rules";

/** Room on the right of the sheet's header for the `Sheet`'s pinned close button. */
const CLEAR_OF_CLOSE = "pr-[52px]";

export type ClaimStep = "code" | "address";

const reasonOf = (e: unknown): AuthFailureReason => (e instanceof AuthFailure ? e.reason : "unknown");

/** A failure's line: the claim's own `taken`, else the account step's lines (10 §4.7). */
function lineOf(reason: AuthFailureReason, copy: Copy): string {
  if (reason === "confirmedSignIn") return copy.me.identity.confirmedSignIn;
  return reason === "taken" ? copy.me.identity.addressTaken : failureLine(reason, copy.onboarding);
}

/**
 * Confirm the unconfirmed address (ledger ruling 30): the six-digit code from the claim mail, typed here, on the device
 * that claimed, is the only thing that confirms it. The code step can send a new code or switch to another address;
 * the address step claims it and comes back to the code. The parts are the account step's (`CodeField`,
 * `EmailField`, `FailureNotice`, `failureLine`), so a wrong code, no network and too many mails read as they do there.
 * A confirmed code changes the session's user, which hides the confirm row; `onConfirmed` says so in its place.
 */
export function ClaimSheet({
  open,
  start,
  email,
  onClose,
  onConfirmed,
}: {
  open: boolean;
  /** The step the sheet opens on. */
  start: ClaimStep;
  /** The address claimed and not yet confirmed. */
  email: string;
  onClose(): void;
  onConfirmed(): void;
}): ReactNode {
  const copy = useCopy();
  const id = copy.me.identity;
  const { confirm, resend, change } = useClaim();
  const [step, setStep] = useState<ClaimStep>(start);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<AuthFailureReason | null>(null);
  const [notice, setNotice] = useState<AuthFailureReason | null>(null);
  const [resent, setResent] = useState(false);
  const [address, setAddress] = useState("");
  const [addressErr, setAddressErr] = useState<"invalid" | "taken" | null>(null);
  const [claimed, setClaimed] = useState<string | null>(null);
  // A claim confirmed while its answer was lost (review 18 M3): opening the sheet adopts it, and Me then shows the
  // address confirmed instead of asking for a code already spent. Nothing to adopt in the gallery.
  useEffect(() => {
    if (open) void adoptConfirmedClaim(true);
  }, [open]);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setStep(start);
      setCode("");
      setCodeErr(null);
      setNotice(null);
      setResent(false);
      setAddress("");
      setAddressErr(null);
      setClaimed(null);
    }
  }
  const pending = confirm.isPending || resend.isPending || change.isPending;
  const target = claimed ?? email;
  const six = /^\d{6}$/.test(code);

  const toStep = (next: ClaimStep) => {
    setStep(next);
    setNotice(null);
    setResent(false);
    setCodeErr(null);
    setAddressErr(null);
  };

  const verify = async () => {
    if (pending || !six) return;
    setCodeErr(null);
    setNotice(null);
    try {
      await confirm.mutateAsync(code);
      haptics.success();
      onConfirmed();
      onClose();
    } catch (e) {
      haptics.warn();
      const reason = reasonOf(e);
      if (reason === "badCode") setCodeErr(reason);
      else setNotice(reason);
    }
  };

  const sendAgain = async () => {
    if (pending) return;
    setNotice(null);
    setResent(false);
    setCode("");
    setCodeErr(null);
    try {
      await resend.mutateAsync();
      setResent(true);
    } catch (e) {
      haptics.warn();
      setNotice(reasonOf(e));
    }
  };

  const claim = async () => {
    if (pending) return;
    setNotice(null);
    if (!emailOk(address)) {
      haptics.warn();
      setAddressErr("invalid");
      return;
    }
    const next = normalizeEmail(address);
    try {
      await change.mutateAsync(next);
      setClaimed(next);
      toStep("code");
      setCode("");
      setResent(true);
    } catch (e) {
      haptics.warn();
      const reason = reasonOf(e);
      if (reason === "taken") setAddressErr("taken");
      else setNotice(reason);
    }
  };

  const title = step === "code" ? id.codeTitle : id.addressTitle;
  return (
    <Sheet open={open} onClose={onClose} accessibilityLabel={title} locked={pending} field>
      <View className={CLEAR_OF_CLOSE}>
        <SheetHeader title={title} sub={step === "code" ? fill(id.codeBody, { email: target }) : id.addressBody} />
      </View>
      <FailureNotice message={notice ? lineOf(notice, copy) : null} />
      {step === "code" ? (
        <>
          {resent ? <Notice text={copy.onboarding.signIn.resent} /> : null}
          <CodeField
            value={code}
            onChange={(digits) => {
              setCode(digits);
              setCodeErr(null);
            }}
            label={copy.onboarding.signIn.codeLabel}
            placeholder={copy.onboarding.signIn.codePlaceholder}
            error={codeErr ? lineOf(codeErr, copy) : null}
            editable={!pending}
          />
          <View className="gap-[8px]">
            <Button onPress={() => void verify()} disabled={!six || (pending && !confirm.isPending)} loading={confirm.isPending}>
              {id.codeCta}
            </Button>
            <LinkRow>
              <Link tone="quiet" busy={resend.isPending} disabled={pending && !resend.isPending} onPress={() => void sendAgain()}>
                {id.codeResend}
              </Link>
              <Link tone="quiet" disabled={pending} onPress={() => toStep("address")}>
                {id.confirmOther}
              </Link>
            </LinkRow>
          </View>
        </>
      ) : (
        <>
          <EmailField
            value={address}
            onChange={(text) => {
              setAddress(text);
              setAddressErr(null);
            }}
            onSubmit={() => void claim()}
            placeholder={copy.onboarding.account.emailPlaceholder}
            error={addressErr === "invalid" ? copy.onboarding.account.emailError : addressErr === "taken" ? id.addressTaken : null}
            editable={!pending}
          />
          <Button onPress={() => void claim()} loading={change.isPending}>
            {id.addressCta}
          </Button>
        </>
      )}
    </Sheet>
  );
}
