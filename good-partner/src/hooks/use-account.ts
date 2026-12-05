import { useAuth } from "@/contexts/auth-context";
import { accountOf, type Account } from "./account-of";
import { useOverrides } from "./overrides";

export type { Account } from "./account-of";

/** How the user is signed in; null with no session. A fixture's account inside one. */
export function useAccount(): Account | null {
  const { user } = useAuth();
  const o = useOverrides();
  return o ? o.account : accountOf(user);
}
