---
name: v1-app-build-code-review-13-paywall
description: Code review of slice S6 Paywall as merged into feat/v1-app (cfa397a). Read against amendments §0, §4.2 and §11, the features-b spec review's 13 section, spec 13 and its "As built", and Arch §3, §4.1 and §8.
---

# v1 app build: code review, S6 Paywall

Spec compliance: pass
Quality: changes needed

Merge `cfa397a` (commits `9b1d5a8..f378221`), read against amendments §0.1 to §0.3, §4.2 and §11, the
features-b review's "13 Paywall (S6)" and "Across these specs", spec 13 with its "As built", Arch §3,
§4.1 and §8, the shell as built (`nav.tsx`, `full-screen-host.tsx`, `full-screen-frame.tsx`,
`use-stillness.ts`, `use-store-offer.ts`, `use-entitlements.ts`, `utils/revenuecat.ts`) and the lab's
`ledge.css` paywall block. I ran the five `utils/paywall/*.check.mjs` files with `node --test`: all pass.

**Compliance.** `hooks/use-store.ts` exports exactly the seven names of §11 and calls
`useQuery(storeOfferingsQuery)`; there is no second key, fetcher or module map, and the SDK package is
found in the same cache at the press. `PaywallScreen` and `SoftOfferHost` keep their §6.6 signatures.
`full` draws its own `FullScreenFrame`; `over` draws scrim, panel and both motions, and the host mounts
it bare. `SoftOfferHost` adds `!useModalOpen()`, waits `softOfferWait(waitSeconds)`, fires once per mount
and stamps nothing. Copy is `Copy.paywall` / `Copy.chrome` by §0.1's names, and `gaps` holds only
`restoreFailed`, `pending` and `monthlyPrice`. The spec review's must-fix 1, should-fix 2 (`pricesFinished`
and `pricesNext`, with a case where they differ) and notes 7 to 9 are applied. Every §8 scenario id is
present, plus the two `ending · …` stills (§0.3). The merge changes only §7's paths. `react-native-purchases`
is imported by `use-store.ts` and F4's `revenuecat.ts` only. The hard-price grep prints nothing.

**Money paths traced.** A cancel is silent and logged. A pending (deferred) payment shows `gaps.pending`.
A failure shows `store.purchaseError` with `warn`. "Already purchased" restores, and counts as bought
only if that added access. After every settle except cancel, the code writes the returned customer
info and awaits a customer-info invalidate before the screen hears the outcome, so `useEntitlements`
already shows the purchase when `onPurchased` runs. Close, the soft dismiss and Android back are
refused while a call runs (the frame's, the layer's and the locked sheet's handlers all go through
`actions.close` or `locked`). With no offering, the screen has Retry (only with a key) and the
`noOfferingCta` close link, and no buy control. Restore stays offered when a key exists. I found no
path that charges and leaves the user locked while the products are configured right (spec risk 7 is
the accepted case), and none that unlocks without a store answer.

| # | Severity | File and line | What is wrong | Failing scenario | The fix |
| --- | --- | --- | --- | --- | --- |
| 1 | important | `utils/paywall/model.ts` 91, 119 to 130, 147 to 153; `components/paywall/paywall-screen.tsx` 189 with `other-options-sheet.tsx` 39 to 47 | The model can describe one product and sell another, or sell with no price on screen. (a) In the credit form (`credit` true), when `variants.upgrade.cta` cannot be filled, `main` falls back to `{ kind: 'annual' }` with `body.cta`. The plan card still draws `variants.upgrade.price` (the upgrade figure), the maths box still sells the credit, and the caption leaves out the annual price (`credit ? null : …`). An empty `upgrade.cta` gives a button with an empty label, because `fillPrice('')` is `''`, not null. (b) When the store is `ready` but the plan price template cannot be filled, `plan.price` is null. `PlanCard` then shows its loading skeleton for good, the caption drops the annual price, and the main button stays enabled. (c) The monthly sheet hides its price row when `priceLine` is null, but its buy button stays. `noBrace` and the per-case checks do not catch these: each slot is null or has a fallback, so no field contains `{`. | A Studio editor changes `variants.upgrade.cta` to "Upgrade for {price} today" (a token typo). A one-shot holder finishing a program then sees "{upgradePrice} today" on the card and a maths box about the credit. They press "Continue my program" and are offered the full annual at the standard price. Only the store's own sheet shows that price. In (b), a typo in `body.annualPrice` leaves a paywall that sells the annual with no price anywhere on screen (App Store guideline 3.1.2). | In `paywallModel`, take the credit form only when `upgrade.price` and `upgrade.cta` both fill. Otherwise build the whole no-credit form: annual card, annual caption, `body.cta`. When `ready` but the annual figure cannot be filled, set `main` and `plan` to null (sell nothing, as with `none`) rather than show a skeleton beside an enabled buy. Run `text()` on the filled CTA. In `OtherOptionsSheet`, drop or disable the buy when `priceLine` is null. Add model cases: an unfillable `upgrade.cta`, an unfillable `annualPrice`, and an empty `upgrade.cta`. |
| 2 | important | `components/paywall/paywall-screen.tsx` 84 to 95, `use-paywall-actions.ts` 69 against `components/shell/nav.tsx` 294 and 481 | Every showing is counted twice. `nav.openPaywall` already tracks `paywall_viewed { trigger, variant }`, and `nav.closePaywall` tracks `paywall_dismissed { trigger, variant }`. The screen tracks both again (`paywall_viewed { variant, presentation, offering, status }` and `paywall_dismissed { variant }`). In `over`, an Android back press during the 300 ms exit runs `actions.close` again and adds a third `paywall_dismissed`, since only the busy and purchased guards stop it. | Every open sends two `paywall_viewed`, and every close two or three `paywall_dismissed`. A single `purchase_completed` is then measured against twice the views, so the conversion rate reads half its true value. That is the number the headline test (D §11.6) and the launch-pricing decision would use. | Keep one owner per event. Drop the screen's `paywall_dismissed`: the nav's carries the trigger. Either drop the screen's `paywall_viewed`, or rename it to something like `paywall_store_settled` (a listed edit to `utils/analytics/index.ts`) if the store status at view matters. In `usePaywallActions.close`, also return early once the screen is leaving. Spec 13 §4.3 and 06 both asked for these events; say in the hand-back which one wins. |
| 3 | minor | `utils/paywall/model.ts` 134 to 136; `paywall-screen.tsx` 68 to 69 | The upgrade one-shot line offers `program_<next.programId>` without checking that the user already holds it. `useNextOffer` does not filter by ownership. | A user bought program 5's one-shot earlier, then finishes program 2 with its own one-shot. Upgrade recommends program 5 and offers "Or continue one program at a time: …". The press gets "already purchased", the restore gains nothing, and the user is told the purchase failed, for a program they own. | Pass the held programs (or `holdsNext`) into the model and drop the line when the recommendation is already held. Add a model case. |
| 4 | minor | `paywall-screen.tsx` 169 to 179, 219; `paywall-body.tsx` 69 to 75 | While a store call runs, the full form's close icon, the soft dismiss link, the no-offering close link and "See other options" refuse presses but are drawn and announced as live. §4.2 says each is disabled. `Link` has no `disabled` prop, and the frame's `IconButton` takes none from the screen. | A VoiceOver user double-taps Close during a purchase. It is announced as a button, nothing happens and nothing is said. | Wrap each `Link` in a view with `opacity-50` and `accessibilityState={{ disabled: true }}` while `busy !== null`, or hide the links while busy. For the frame's icon, ask F4 for an optional `closeDisabled` on `FullScreenFrame` (one prop, passed to `IconButton.disabled`); until then keep the refusal. |
| 5 | minor | `hooks/use-store.ts` 79, 132, 151; `use-paywall-actions.ts` 35 to 40, 57 to 61 | The module-level `inFlight` guard returns `cancelled` (purchase) or `failed` (restore). The screen treats that as the real outcome. It clears `busy` while the first call is still running, which re-enables close and Android back, and a restore shows "Couldn't restore right now". The screen's own guard reads `busy` from state. Today a `Pressable` press is a discrete event and React commits before the next one, so I could not reach this from the screen (a suspicion of a latent race, not a traced failure). | Two paywall instances exist for a moment (a replacing screen mid-rise), or a later press path batches. A second press gets `cancelled`, `busy` goes to null, and the user closes the paywall. The first purchase then lands and calls `onPurchased` after `onClose`, which breaks "never both". | Keep `busy` in a ref as well (`busyRef.current`), set synchronously in `buy` and `restore` and checked first. With that, the `inFlight` fallback can never reach the screen's state. |
| 6 | minor | `hooks/use-store.ts` 127 to 134 | `usePurchase` and `useRestore` refuse only inside a fixture (`useOverrides()`). They ignore `StoreOverride`. Under an override with no fixture, the screen shows the fake store's prices, but a press buys the real cached package. Every scenario today names a fixture, so this cannot be reached yet. | A later dev scenario that uses `StoreOverride` without a fixture, on a dev build with a real Test Store key, buys a real Test Store product at a price the screen did not show. | Read `OverrideCtx` in both hooks and resolve `failed` when an override is above them, the same as the sandbox rule. |
| 7 | minor | `hooks/use-store-offer.ts` 29 (F4's) as read by `use-store.ts` 52 to 57 | `useStoreOffer` returns `none` whenever `q.isError`, even when the cache still holds a good offering. In v5 a failed background refetch sets `status: 'error'` and keeps `data`. The nav's `readStoreOffer` prefers data, so the two disagree. | An open paywall more than 5 minutes after the last fetch refetches on mount. A network blip fails the retry. The buy controls disappear for the no-offering panel while the cached offering is fine, and the nav picked the variant as `ready`. | F4's rule (amendments §4.2 says "a failed fetch"). Suggest F4 return `storeOfferOf(q.data)` when `q.data !== undefined`, as `readStoreOffer` already does. No S6 change if F4 takes it. |
| 8 | minor | `utils/paywall/prices.check.mjs` 75 to 89 | The written-price scan covers `src/constants` and `src/components/paywall` only. Copy arrives from Sanity at runtime and is never checked, and the regex misses codes after or before the figure ("35 USD", "R$ 20"). | An editor writes "Only 34.99 USD a year" into `body.annualPrice`. The check stays green and the app shows the figure in every storefront. | In the model, treat a CMS template that `hasHardPrice` flags, checked before filling, as unfillable (the slot is hidden). Widen the regex to three-letter ISO codes on either side of a number, with a check case. |

### On the points the builder raised

- **`useStore` reads `none` when the offer is `ready` but the cache has no annual; `StoreOverride` always wins.** Sound. In the app both come from one cache through the same `storeOfferOf`, so they agree. The guard only matters in a fixture. The override is dev only, but see finding 6.
- **Restore and "already purchased" compare against the store's cached customer info.** Sound, and better than `useEntitlements()`, which can be `open` or a dev override. `before` is read before the call, so the SDK listener cannot move it mid-call. One edge: with the customer-info cache empty, every held key counts as gained. A paywall is not shown while entitlements are loading, so I left this out of the findings.
- **A second store call resolves `cancelled` or `failed`.** See finding 5. Harmless at the hook. The screen should not believe it.
- **The full form's close icon is not drawn disabled.** Finding 4.
- **The headline takes focus 250 ms after mount.** Acceptable. The stated reason is wrong: a child's effects run before its parent's, so the frame's focus effect runs before the screen's, not after. Some delay is still needed for the rise and for iOS's own screen-change focus. It is a device-pass item.
- **Badge colours, `meta` badge text, the resized figure.** Acceptable. Navy is the same value in both themes, and `action-ledge` with `action-on` is the lab's indigo ledge with white. `meta` against the lab's 13/18 bold, and ExtraBold against 900, are within the type scale's limits.
- **The dev-only `PaywallStill` export.** Acceptable. It is a context provider that changes only the sheet's starting state and ships inert.
- **Scenario fixtures.** Sound. `finished` is program 2 (`fixtures.ts` 118), so `programs: [2]` is the one-shot of the run in hand. The lapsed shape matches Rulings §11.

## Could not verify from reading

- Any purchase, restore, pending or "already purchased" path against the SDK. Nothing has run. This includes whether `PAYMENT_PENDING_ERROR` is code `"20"` on both platforms in 10.9.0 as thrown, and whether `purchasePackage`'s `customerInfo` already holds the new entitlement.
- A purchase that the store charges but whose receipt post fails. The user is told it failed, and the lock lifts later through the listener with no `onPurchased`. This joins the deferred-purchase letter gap the hand-back already states.
- A purchase made before `purchaserReady` (anonymous RevenueCat user), then `logIn`: whether the entitlement follows the account.
- VoiceOver landing on the headline after the frame's own focus. Today leaving the screen reader under the soft layer on Android (the host's `useModalOverlay`), and TalkBack staying inside the panel.
- The soft layer's spring rise and 300 ms slide, its Reduce Motion fade, and whether the scrim blocks touches on Today on both platforms.
- The store's own sheet over the soft layer, and Android back while the Play sheet is up.
- The plan card's 36 pt figure and the badge's ring at large text sizes. A EUR `priceString` inside the CMS sentences.
- Whether 4 s of stillness on the Done card feels right, and whether a scroll, a press on the note or the Feedback sheet each hold it off.

## Re-review of fix round 1 (f378221..244527f)

Read: `git diff f378221 244527f` (code in `model.ts`, `prices.ts`, `use-paywall-actions.ts`, `use-store.ts`, `paywall-screen.tsx`,
`paywall-body.tsx`, `other-options-sheet.tsx`, `parts.tsx`, `motion.ts`, the two check files, spec 13's "As built"), against the
nav's `openPaywall` / `closePaywall` / `purchased` (`nav.tsx` 280 to 295, 477 to 495), `full-screen-host.tsx` 128 to 140 and the
binding ruling. I ran `node --test` on `model.check.mjs` and `prices.check.mjs`: 38 pass, 0 fail.

### Findings

| # | State | Evidence |
| --- | --- | --- |
| 1 | Fixed | `model.ts` 111 to 119: `credit` needs `offer.status === "ready"`, the `upgrade` pricing block, a filled `{upgradePrice}` figure (`pricedFigure` requires the token to be named and in the store) and a non-empty filled CTA. Otherwise the whole annual form. `sellable` false gives `status` `none` with `plan`, `main`, `oneShot`, `quotes` and `otherOptions` all empty, so (b) no longer leaves a skeleton beside an enabled buy. An empty `upgrade.cta` is null through `text()`. The sheet's `priceLine` is now a required string and `otherOptions` is `{ title, price, cta } \| null`, built only from a filled `{monthly}` line. A one-shot line needs its own `{oneShot}` named and filled. Cases for each (unfillable and empty `upgrade.cta`, no upgrade figure, bad `annualPrice`, empty `cta`, monthly line, one-shot without a token) pass. |
| 2 | Fixed | No `track(` remains in `paywall-screen.tsx` or `use-paywall-actions.ts` for either event; the nav's `openPaywall` (294) sends `paywall_viewed` once per open and `closePaywall` (481) sends `paywall_dismissed` once and only while a paywall is the live full screen. `close` now also stops on `left.current`, so a second back press during the 300 ms exit adds nothing, and `onLeft` reaches the nav once. |
| 3 | Fixed | `model.ts` 160 to 165: both one-shot lines check `held`. Case with `held: [2, 5]` and `[2]` passes. The screen passes `entitlements.programs`. |
| 4 | Partly | Every link this slice draws (dismiss, no-offering close, "See other options") goes through `GatedLink`: half strength, no press, announced disabled. The full form's close icon is still drawn live while a call runs (the press is refused). The spec records it as F4's frame, which takes no `disabled`; that is what the review suggested. Remaining: the one ask to F4 (`closeDisabled` on `FullScreenFrame`). |
| 5 | Fixed | `running` ref set before the first `await`, checked first, cleared only by the call that set it (`release`). A second press in the same instance never reaches the module `inFlight`. Instance-to-instance overlap still resolves `cancelled`/`failed` at the hook, but the screen holds one call per instance and `left` stops a second instance's owner being closed under a running call. |
| 6 | Fixed | Both mutations compute `sandbox = useOverrides() !== null \|\| use(OverrideCtx) !== null` and resolve `failed` without the SDK. `StoreOverride` is used only by `dev/scenarios/paywall.tsx`. |
| 7 | Out of scope | F4's `useStoreOffer`. (`284f57c` is the shell's round; I did not review it. Note `use-store-offer.ts` 27 still reads `failed: q.isError` in this tree.) |
| 8 | Fixed | `hasHardPrice` knows 40 ISO codes and `R$`/`A$`-style signs on either side of a figure; `fillPrice` and `figureParts` return null for a template that carries one, so the slot is hidden at run time. Cases ("35 USD", "R$ 20", "USD35", "A$5" flagged; "P1Y", "3 USDA" not) pass. Residual in N2. |

Count: 6 fixed, 1 partly, 0 not fixed (7 out of scope).

### Money paths, as the diff leaves them

- **Buy control without its price and label.** A main button exists only when `credit` (price figure and CTA both fill) or the annual form is whole (figure from `{annual}` and a non-empty `body.cta`). While `loading` it is drawn but disabled and has no price yet; it cannot charge. The monthly sheet and each one-shot line exist only with their price on screen. The one remaining raw label is `body.cta` itself (N2). I found no way to enable a buy with a skeleton or an absent price.
- **Charge and leave locked.** Unchanged and intact: after `buy` returns `bought` the customer info is already written and invalidated, `finish` runs once. The new `left` flag cannot strand a purchase, because `close` is refused while `running.current` is set and a buy is refused once `left` is set, so a leave and a store call never overlap.
- **Unlock without the store's answer.** Nothing in the diff touches the unlock path; sandbox now also covers `StoreOverride`.
- **`paywall_viewed` / `paywall_dismissed`.** One of each per open and per user close. A showing that ends in a purchase or restore sends `paywall_viewed` and no `paywall_dismissed` (the nav's `purchased()` does not call `closePaywall`). That matches "dismissed" meaning a user close; the pair is not balanced, so a funnel must read `purchase_completed` as the other exit.
- **Exports and shapes.** `useStore`'s seven exports are untouched; `PaywallScreen`, `SoftOfferHost` and `paywallModel`'s input gain `held` and `monthlyPrice`, and `PaywallModel.otherOptions` changes from `boolean` to an object or null. Both are slice-internal (the screen and body are the only consumers; the contract amendments name neither). `PaywallBody`'s `lines.otherOptions` was dropped, internal. No change against §11 or §6.6.

### New defects

No critical or important defects.

| # | Severity | File:line | What and the failing scenario |
| --- | --- | --- | --- |
| N1 | minor | `paywall-screen.tsx` 150 to 158 with `model.ts` 117 | A showing made `none` by the model (a copy fault: `body.annualPrice` typo, empty `body.cta`) shows the store-trouble panel and a Retry that calls `store.refetch()`. The offering is fine, so Retry cannot change anything. Scenario: an editor saves `annualPrice: "{anual} / year"`; every user sees "no offering" with a Retry that spins and returns to the same screen. The close link still works, so nobody is trapped. Fix: when `store.status === "ready"` and the model is `none`, hide Retry (and ideally use a copy-fault line), or say in the hand-back that this is accepted. |
| N2 | minor | `model.ts` 115, 180; `prices.ts` 77 to 86 | The hard-price screen covers only text that goes through `fillPrice` or `figureParts`. `body.cta` (`annualCta`, also the monthly sheet's button), `body.reassurance` (caption), `bullets`, badge and `oneShotNote` are taken raw. Scenario: an editor writes `cta: "Continue for 34.99 USD a year"`. The main button shows a figure that is not the storefront's price, `prices.check.mjs` stays green (it scans `src`, not Sanity), and the button is what the user presses. The as-built row says the Sanity side moves to `check:content`; until that exists the run-time guard has this gap. Fix: run `hasHardPrice` on `annualCta`, `creditCta` and the caption parts in the model (treat a hit as null, so the form is not sold), or add the check to `check:content` and name it in the spec. |

### Outside this round

- `paywall_dismissed` is not sent for a showing that ends in a purchase or restore, and `paywall_viewed` is not paired when `openPaywall` replaces an open paywall with another (`setFull` overwrites). Both are nav behaviour, untouched by the diff.
- `paywall-screen.tsx` 150 to 164: in the soft variant with `none`, the foot draws both the no-offering close link and the soft dismiss link, two close links. Pre-existing, not in the diff.
- `use-store-offer.ts` 27 (F4's) still maps `q.isError` to `none` while `readStoreOffer` prefers cached data, as in finding 7. Check it against the shell's round 3 if that round was meant to cover it.

### Verdicts

- **Spec compliance: pass.** The ruling holds: no buy control without its price and label, and the nav alone owns the two paywall events; the screen owns purchase and restore events. The one standing gap (the frame's close icon) is the recorded F4 limitation, not a rule breach.
- **Quality: approved.** N1 and N2 are minor and can ride with the next round or be accepted; neither charges a wrong amount or traps a user.
