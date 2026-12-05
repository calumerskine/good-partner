// The paywall's view model (13 §4.2, §5). Pure. Checked by model.check.mjs.
import { PACKAGE, programPackageId } from "./offer.ts";

/** What a buy control buys: a package in the current offering. */
export type BuyTarget = { kind: "annual" } | { kind: "monthly" } | { kind: "upgrade" } | { kind: "oneShot"; programId: number };

/** The package a target buys. */
export function packageIdOf(t: BuyTarget): string {
  switch (t.kind) {
    case "annual":
      return PACKAGE.annual;
    case "monthly":
      return PACKAGE.monthly;
    case "upgrade":
      return PACKAGE.upgrade;
    case "oneShot":
      return programPackageId(t.programId);
  }
}
