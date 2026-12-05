// What a store call's result means to the paywall (13 §5). Pure. Checked by outcome.check.mjs.
import type { Entitlements } from "@/utils/loop/types";

/** The SDK's `PURCHASES_ERROR_CODE` values this file reads (react-native-purchases 10.9.0). */
const CODE = { cancelled: "1", owned: "6", pending: "20" } as const;

/**
 * A thrown purchase error, read by its code. `userCancelled` is deprecated in the SDK but read as a second signal.
 * `owned` (already purchased) is followed by a restore; anything unknown is `failed`.
 */
export function purchaseOutcome(e: unknown): "cancelled" | "pending" | "owned" | "failed" {
  if (!e || typeof e !== "object") return "failed";
  const { code, userCancelled } = e as { code?: unknown; userCancelled?: unknown };
  if (code === CODE.cancelled || userCancelled === true) return "cancelled";
  if (code === CODE.pending) return "pending";
  if (code === CODE.owned) return "owned";
  return "failed";
}

/** The access a customer holds, as keys: `premium` and each `program_<n>`. */
export function entitlementKeys(e: Pick<Entitlements, "premium" | "programs">): string[] {
  return [...(e.premium ? ["premium"] : []), ...e.programs.map((n) => `program_${n}`)];
}

/** True when `after` holds an access key `before` did not. Only `premium` and `program_<n>` count. */
export function gainedAccess(before: string[], after: string[]): boolean {
  const counts = (k: string) => k === "premium" || /^program_\d+$/.test(k);
  return after.some((k) => counts(k) && !before.includes(k));
}
