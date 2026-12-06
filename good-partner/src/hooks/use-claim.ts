import { useMutation } from "@tanstack/react-query";
import { claimDifferentAddress, confirmClaim, resendConfirmation } from "@/utils/supabase/api/auth";
import { useOverrides, refuseInSandbox } from "./overrides";

/**
 * Me's claim sheet (ledger ruling 30): confirm the unconfirmed address with its six-digit code, send the code again,
 * or claim a different address. Each throws an `AuthFailure` whose `reason` picks the line the sheet shows. A
 * confirmed code changes the session's user, which the auth context passes on: nothing to invalidate here.
 */
export function useClaim() {
  const o = useOverrides();
  const confirm = useMutation<void, Error, string>({
    mutationFn: async (code) => {
      refuseInSandbox(o);
      await confirmClaim(code);
    },
  });
  const resend = useMutation<void, Error, void>({
    mutationFn: async () => {
      refuseInSandbox(o);
      await resendConfirmation();
    },
  });
  const change = useMutation<void, Error, string>({
    mutationFn: async (email) => {
      refuseInSandbox(o);
      await claimDifferentAddress(email);
    },
  });
  return { confirm, resend, change };
}
