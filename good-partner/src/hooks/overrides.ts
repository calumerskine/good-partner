import { createContext, use } from "react";
import type { WallMs } from "@/types/domain";
import type { Entitlements } from "@/utils/loop/types";
import type { Account } from "./account-of";
import type { StoreOffer } from "./use-store-offer";

/**
 * What a fixture fixes that no query holds: the clock, the entitlements, the
 * store offer, the account, and the programs with no usable sequence. Every F4
 * hook reads it first; null outside a fixture.
 */
export type Overrides = {
  now: WallMs;
  entitlements: Entitlements;
  storeOffer: StoreOffer;
  account: Account;
  /** Program ids with no entry in the fixture's sequences: they cannot start. */
  cannotStart: number[];
};

export const OverridesCtx = createContext<Overrides | null>(null);

export function useOverrides(): Overrides | null {
  return use(OverridesCtx);
}

/** Every write inside a fixture rejects with this, before any call. */
export class SandboxError extends Error {
  constructor() {
    super("sandbox: writes are disabled");
    this.name = "SandboxError";
  }
}

/** Throws `SandboxError` inside a fixture. */
export function refuseInSandbox(o: Overrides | null): void {
  if (o) throw new SandboxError();
}
