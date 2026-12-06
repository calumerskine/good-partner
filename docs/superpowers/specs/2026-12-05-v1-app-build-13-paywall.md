---
name: v1-app-build-13-paywall
description: Build spec for slice S6 Paywall (wave 3) of the v1 app build. One PaywallScreen in five variants over the store's offerings, the store hook, purchase and restore, the soft offer that rises over a dimmed Today after the CMS wait of stillness, the no-offering way through, and the RevenueCat dashboard objects as a runbook. Read with the architecture file `2026-12-05-v1-app-build-00-architecture.md`.
---

# v1 app build 13: Paywall (S6)

5 December 2026. Wave 3, cut from `feat/v1-app` after F4 merges. Worktree `.claude/worktrees/v1-paywall`,
branch `feat/v1-paywall`. Commit scope `paywall`. Paths are relative to `good-partner/src/` unless
they start with `good-partner/`, `docs/` or `studio-gp/`.

---

## 1. Goal and scope

When this slice is done:

- `PaywallScreen` (§6.6) draws the one paywall in its five variants (`soft`, `launch`, `standard`,
  `return`, `upgrade`) from a pure view model built on F2's `paywallBlocks`, the CMS copy
  (`Copy.paywall`) and the store's current offering. Every price on screen is the store's own
  localised `priceString`, put into a CMS token. Nothing in code or copy carries a figure.
- A block that waits on an owner decision renders only when its content exists: quotes (CMS list
  non-empty), "See other options" (the offering has a monthly package), the upgrade maths box (the
  user holds the finished program's one-shot and the offering has an `upgrade` package).
- Buying (the annual package, a program's one-shot package, the upgrade package, the monthly
  package), restoring, cancelling, a pending payment and an error each have a defined state. A
  purchase, or a restore that adds access, refreshes customer info and calls `onPurchased`; the
  shell then shows the letter once and resumes (S6 does neither).
- With no offering (no RevenueCat key, the fetch failed, no current offering, or no annual package)
  the screen still opens, sells nothing, says so, and lets the user close it and keep using the app.
- `SoftOfferHost` raises the soft offer once, after `paywallPage.variants.soft.waitSeconds` (4 s when
  unset) of stillness on action 1's Done card, through `nav.openPaywall('soft')`. The soft offer is
  drawn as a layer that rises over a dimmed Today and slides back down onto it.
- `hooks/use-store.ts` is the app's one reader of offerings and the one place that buys or restores.
- The RevenueCat project holds the entitlements, products (Test Store), offerings and packages this
  build sells, created by the builder with the RevenueCat MCP tools (§9 runbook).

Out of scope, and who owns it:

| Not here | Owner |
| --- | --- |
| Which variant a showing is, stamping `soft_offer_seen_at` and `paywall_first_seen_at`, raising and closing the full screen, what follows a purchase (letter, resume, One more today) | F4 (`nav.openPaywall`, `nav.closePaywall`, `nav.purchased`) |
| `Purchases.configure`, `logIn`, the customer info query, `useEntitlements`, `everPurchased`, the `subscription_status` mirror | F4 (`utils/revenuecat.ts`, `hooks/`) |
| The access rules, `paywallVariant`, `paywallBlocks`, `softOfferDue`, `softOfferWindow`, `softOfferWait` | F2 (`utils/loop/paywall.ts`) |
| The sealed letter | S7 |
| The locked card, "Continue my program", One more today at action 5 | S1, S2 (they call `nav.openPaywall('gate')`) |
| The purchase reminders and what a tap on one opens | S5 |
| Real store products, prices, the monthly price, the upgrade credit, refund and commitment wording, quotes, `launchEnds`, the headline experiment | Owner (§9.4) |

---

## 2. Sources

Precedence (architecture §2): the owner's `feedback.txt` (FB 17, 23, 26) and his rounds; then the
lab as built; then D and M; then `docs/product/specs/paywall-and-pricing.md` for wording as held in
the CMS (`revision`).

| Source | What it settles |
| --- | --- |
| D §11.1 to §11.4, §11.6 | Access, products, the five variants, blocks that wait, when it shows, the headline test |
| M §2.4 (`paywallPage`), §3.1 (`soft_offer_seen_at`, `paywall_first_seen_at`), §4.7 | Copy shape, the two stamps, access |
| Round 3 §5 and its "As built" | The soft offer waits for stillness, restarts on any touch, rises over a dimmed Today, counts as shown when it rises |
| Round 4 §4 | The wait is 4 s and is CMS content, `variants.soft.waitSeconds`, 1 to 30 |
| `paywall-and-pricing.md` | Anatomy (seven blocks), copy rules (no strikethrough, no countdown, monthly hidden), the "to verify" list |
| `docs/design/ledge/v1-revision-offer.js`: `paywall(s, d)`, `nextProgram` | The layout of every variant, block by block, and which line each slot takes |
| `docs/design/ledge/v1-revision-lab.js`: `openPaywall`, `softDue`, `softReady`, `softLater`, `softLayer`, `HANDS.closeOffer`, `HANDS.buy`, `HANDS.otherOptions`, `resume`, `sheetFor` (`otherOptions`), the `paywall` and `waiting` stills | Behaviour, the soft layer, the stills this slice reproduces |
| `docs/design/ledge/v1-revision-loop.js`: `paywallVariant`, `paywallBlocks`, `softOfferDue`, `SOFT_OFFER_WAIT`, `softOfferWait`, `softOfferWindow` | The rules (ported by F2) |
| `docs/design/ledge/parts.js` "v1 revision parts: the paywall": `closeTopR1`, `offerHeadR1`, `programChipR1`, `baselineR1`, `mathsBoxR1`, `planCardR1`, `oneShotR1`, `quoteR1`, `buyCaptionR1`, `legalRowR1` | The parts' anatomy |
| `docs/design/ledge/ledge.css` lines 809 to 843 (`.fx-screen`, `.r1dim`, `.r1over`, `.offerhead`, `.progchip`, `.baseline`, `.mathsbox`, `.plancard`, `.planlist`, `.oneshot`, `.quote`, `.buycap`, `.legalrow`) | Sizes, radii, colours, dark |
| `docs/design/ledge/feel/effects-catalog.md`: `sheet-open`, `sheet-dismiss`, `overlay-fade`, haptics `press`, `success`, `warn`, the `disabled` row | Motion and haptics by name |

Where `paywall-and-pricing.md` and the CMS differ in wording, the CMS wins; no line is retyped.

---

## 3. What exists

D0 deletes all of these; read them with `git show master:good-partner/src/<path>`.

| `master:` path | Kept | Cut |
| --- | --- | --- |
| `components/paywall/paywall-screen.tsx` | The handlers' shape: cancelled is silent and counted apart; nothing to sell is a way out, never a trap; the CTA is disabled while plans load; restore only when RevenueCat is configured; terms and privacy links only when a URL exists; the `paywall_viewed` event fires once both fetches settle | The RevenueCat-hosted paywall branch (`RevenueCatUI.Paywall`, `useRevenueCatPaywall`); the selectable package rows; the trial timeline; `NavyCard` feature list with tick dots; showing the store's own error message (the app shows its own line); `source: week_one / gate` |
| `components/paywall/paywall-timeline.tsx` | Nothing | All |
| `utils/paywall/merge-packages.ts` and check | The rule that the store decides what exists and copy for an absent package shows nothing | The CMS package list and its merge |
| `utils/paywall/access.ts` and check | Nothing (access is F2's) | All |
| `hooks/use-subscription.ts` | `useOffering`'s "disabled when there is no key"; `usePurchase` and `useRestorePurchases` as mutations that invalidate customer info | `useIsPremium`, `ENTITLEMENT_ID`, the sync call (F4's) |
| `utils/supabase/api/subscription.ts` | Nothing | All (the mirror is F4's) |

Kit used as it is: `components/sheet.tsx` (`Sheet`), `components/stage/stage.tsx`
(`useModalOverlay`), `components/ui/{button,link,icon,icon-button,skeleton,spinner,navy}.tsx`,
`constants/motion.ts` (`spring.glide`, `duration.sheetOut`, `duration.base`), `utils/haptics.ts`,
`hooks/use-reduce-motion.ts`. From F5: `ThemedText` (`display`, `subhead`, `body`, `meta`, `label`,
`button`), `Spider`, `Notice`, `SheetHeader`. From F4: `FullScreenFrame`, `useAppNav`, `useStillness`,
`useLoop`, `useEntitlements`, `customerInfoQueryKey`, `useNextOffer`, `isRevenueCatConfigured` (from
`utils/revenuecat.ts`), `track`. From F3: `useCopy`, `useAppConfig`.

The installed SDK is `react-native-purchases` 10.9.0 (checked in `node_modules`). What this slice
uses from it, and only this:

| Call or field | Use |
| --- | --- |
| `Purchases.getOfferings(): Promise<PurchasesOfferings>` | `.current` (the switch between launch and standard pricing) and `.all.standard` (for `{standardAnnual}`) |
| `PurchasesOffering.identifier`, `.metadata: { [key: string]: unknown }`, `.availablePackages`, `.annual`, `.monthly` | Reading the offering. Metadata values are `unknown` and are type-checked before use |
| `PurchasesPackage.identifier`, `.product.identifier`, `.product.priceString` | Finding a package; the price string is the only price the app ever shows |
| `Purchases.purchasePackage(pkg): Promise<MakePurchaseResult>` (`{ productIdentifier, customerInfo, transaction }`) | Every purchase, subscription and non-consumable alike, through its package. `purchaseStoreProduct` and `getProducts` are not used |
| `Purchases.restorePurchases(): Promise<CustomerInfo>` | Restore, and the follow-up to `PRODUCT_ALREADY_PURCHASED_ERROR` |
| `CustomerInfo.entitlements.active` | Whether a restore added access |
| `PurchasesError.code` against `Purchases.PURCHASES_ERROR_CODE` (`PURCHASE_CANCELLED_ERROR` "1", `PRODUCT_ALREADY_PURCHASED_ERROR` "6", `PAYMENT_PENDING_ERROR` "20", `NETWORK_ERROR` "10", `STORE_PROBLEM_ERROR` "2", `OPERATION_ALREADY_IN_PROGRESS_ERROR` "15"); `userCancelled` is deprecated but read as a second signal | Purchase outcome |
| `CustomerInfo.allPurchasedProductIdentifiers` | Not read here: `everPurchased` is F4's |

---

## 4. What is built

### 4.1 The store: `hooks/use-store.ts`

One react-query over `Purchases.getOfferings()`, key `offeringsQueryKey = ['revenuecat', 'offerings']`,
`enabled: isRevenueCatConfigured`, `staleTime` 5 minutes, `retry: 1`. The query function maps the SDK
objects to a plain snapshot at once, so the rest of the slice (and the gallery) never touches SDK
types:

```ts
// utils/paywall/offer.ts
export type StorePackage = { id: string; productId: string; priceString: string }
export type OfferingShape = { identifier: string; metadata: Record<string, unknown>; packages: StorePackage[] }
export type StoreSnapshot = { current: OfferingShape | null; standard: OfferingShape | null }
```

The SDK `PurchasesPackage` objects are kept beside the snapshot in a module map keyed by
`${offering.identifier}/${package.identifier}` (filled by the query function), because a purchase
must be made with the SDK's own package, never one rebuilt from fields.

```ts
// hooks/use-store.ts
export const offeringsQueryKey: readonly unknown[]
export type StoreOffer = {
  status: 'loading' | 'ready' | 'none'   // none: no key, the fetch failed, no current offering, or no annual package
  launch: boolean                        // false when status is not 'ready'
  launchEnds: DayKey | null              // the current offering's metadata, a valid YYYY-MM-DD, else null
  headline: string | null                // the current offering's metadata, trimmed, non-empty, else null
  offeringId: string | null }
export function useStoreOffer(): StoreOffer          // the cross-slice reader (amendment A1)
export type Store = StoreOffer & {
  snapshot: StoreSnapshot | null
  has: { annual: boolean; monthly: boolean; upgrade: boolean }
  packageFor(kind: BuyTarget): StorePackage | null   // BuyTarget in utils/paywall/model.ts
  refetch(): void }
export function useStore(): Store
export type PurchaseOutcome = { kind: 'bought' | 'cancelled' | 'pending' | 'failed' }
export function usePurchase(): UseMutationResult<PurchaseOutcome, never, BuyTarget>
export type RestoreOutcome = { kind: 'restored' | 'nothing' | 'failed' }
export function useRestore(): UseMutationResult<RestoreOutcome, never, void>
/** The gallery's door: a snapshot that useStore reads before the query. Dev only. */
export function StoreOverride(p: { value: StoreSnapshot | null; status?: StoreOffer['status']; children: ReactNode }): ReactNode
```

Rules:

- `status`: `'none'` when `isRevenueCatConfigured` is false, the query errored, `current` is null, or
  `current` has no `$rc_annual` package (`readOffering`, §5). `'loading'` while the query is
  pending. Otherwise `'ready'`.
- **Launch pricing** is read from the current offering (D §11.2: whichever is current decides screen
  1 or 2): `metadata.pricing === 'launch'`, or, when `metadata.pricing` is absent, `identifier ===
  'launch'`. The `pricing` key exists so an experiment's copy of an offering (another identifier)
  keeps its pricing (§9).
- `standard` in the snapshot is `offerings.all.standard ?? null`. It is read only for the
  `{standardAnnual}` token.
- **Purchase** (`usePurchase`): resolves the SDK package for the target in the current offering and
  calls `purchasePackage`. Errors never reject the mutation; they map through `purchaseOutcome`
  (§5): cancelled, pending, failed, or `owned`. `owned` runs `restorePurchases()` and returns
  `bought` when it added access, else `failed`. After every settle except `cancelled` it awaits
  `queryClient.invalidateQueries({ queryKey: customerInfoQueryKey })` before returning, so
  `useEntitlements` reflects the purchase before the screen calls `onPurchased`. A target with no
  SDK package (the gallery's fake store) returns `failed` without calling the SDK.
- **Restore** (`useRestore`): `restorePurchases()`; `restored` when `gainedAccess(before, after)` (§5)
  with `before` taken from `useEntitlements()` at the press, `nothing` when it added nothing, `failed`
  on an error. Invalidates customer info as above.
- `usePurchase` and `useRestore` share one in-flight flag: while either runs, the other is a no-op.

### 4.2 `PaywallScreen`

```ts
export function PaywallScreen(p: { variant: PaywallVariant; presentation: 'full' | 'over'
  onClose(): void; onPurchased(): void }): ReactNode
```

Inputs, all read inside the screen: `useStore()`, `useLoop()` (`run`, `scores`, `program`,
`position`), `useEntitlements()`, `useNextOffer()` (upgrade only), `useCopy().paywall`,
`useAppConfig()` (dimension names for the spider), `paywallGaps` (§4.6). All of these go into one
pure call, `paywallModel` (§5), and the component draws the model. No branching on variant happens
in JSX beyond what the model says.

**The frame.** `presentation: 'full'`: the screen draws itself inside `FullScreenFrame` with
`onClose` (the close icon, top left, label `Copy.chrome.close`) and the foot (below) as `footer`; the
frame and host own the rise (architecture §8.5); the screen adds no entrance of its own.
`presentation: 'over'`: the screen draws `OverLayer` (§4.4) and no frame. Every variant has the
close icon; none has a hard gate.

**Body, top to bottom** (the lab's `paywall(s, d)`; gaps from `ledge.css`):

| # | Block | Shown when | Content (model field, then copy path) | Part |
| --- | --- | --- | --- | --- |
| 1 | Header | Always | `headline`: the offering's `headline` metadata on `launch` and `standard` when set, else `variants.<v>.headline`; `subhead`: `variants.<v>.subhead` (none on soft), accent colour; `line`: `variants.return.line` with `{n}` | `OfferHead`: `display`, `subhead` in `text-accent dark:text-accent-dark`, `body` muted |
| 2 | About | soft, launch, standard: chip. return: baseline. upgrade: chip only when `useNextOffer().recommended` exists | Chip: program name (`label`) and one line, `body.programChip` with `{n}` (launch, standard), `body.programChipSoft` (soft), the recommendation's reason (upgrade); four stage pips on launch and standard only. Baseline: `Spider` 84 pt, no labels, the user's current scores; eyebrow the program name, `variants.return.baselineTitle`, `baselineBody` | `ProgramChip`, `Baseline` |
| 3 | Maths box | `blocks.mathsBox` (upgrade, holds the finished program's one-shot, offering has `upgrade`) | `variants.upgrade.mathsBox`, tokens `{oneShot}` (the finished program's package) and `{upgradePrice}` | `MathsBox`: `bg-accent-soft`, accent text, radius 16 |
| 4 | Plan card | Always, price slots skeleton while loading; omitted when `status` is `none` | Tab badge: credit form `body.popularBadge`; else the active pricing variant's `badge` (`variants.launch.badge` while launch), else `body.popularBadge`. Price: credit form `variants.upgrade.price`, else `body.annualPrice`; the token value drawn as the figure (`ledgerNumber`-sized, 36/40, white), the rest `stage-muted`. Note: credit form `variants.upgrade.priceNote`, else the active pricing variant's `priceNote` (launch or standard, never the shown variant's). Bullets: `body.bullets`, with the first replaced by `variants.upgrade.firstBullet` on upgrade (both forms) | `PlanCard`: navy (`bg-navy`), radius 22, the badge as a pill at top left overlapping the edge (`bg-accent` indigo ledge, white `label`), a 2 pt `navy-track` rule above the list, check icons `navy-muted`; dark: a 2 pt `navy-track` inner border |
| 5 | One-shot line | Not upgrade: when the current program's `program_<id>` package exists. Upgrade: when a recommendation exists and its `program_<id>` package exists | `body.oneShot` (`{oneShot}` = the run's program package) and `body.oneShotNote` under it; upgrade: `variants.upgrade.oneShot` (`{oneShot}` = the recommended program's package), no note | `OneShotLine`: an underlined text button, centred, never a card |
| 6 | Quotes | `blocks.quotes` (`body.quotes` non-empty) | Each quote and attribution | `QuoteCard`: `bg-card`, radius 20 |
| 7 | Other options | `blocks.otherOptions` (offering has `$rc_monthly`, not upgrade) | `body.otherOptions`, opens `OtherOptionsSheet` | `Link` row |
| 8 | Legal row | Always | `legal.restore` (only when `isRevenueCatConfigured`), `legal.terms`, `legal.privacy` (each only when its URL exists, amendment A4) | `LegalRow`: `meta`, centred, wrapping, 32 pt targets |

**No offering** (`status: 'none'`): blocks 1 and 2 as above; blocks 3 to 7 are not drawn; in their
place a `Notice`-weight panel with `paywallGaps.unavailableTitle` (`label`) and
`paywallGaps.unavailableBody` (`meta`); the legal row keeps terms and privacy. The foot's main button
reads `Copy.chrome.retry` and calls `store.refetch()` (disabled while refetching); under it, a `Link`
with `Copy.chrome.close` calls the close path. That is the way through: nothing outside action 6
waits on the paywall (D §11.1), so closing returns the user to a working app. With no key at all
(`isRevenueCatConfigured` false) the Retry button is not drawn, only the close link.

**Loading** (`status: 'loading'`): blocks 1, 2, 4 (badge and bullets from copy, the price and the
note as `Skeleton` bars of their line heights), 8. The one-shot line and other options wait. The main
button is drawn `disabled` (the effects catalog's `disabled` row) with its label; the caption is a
skeleton bar.

**The foot**, pinned (FullScreenFrame `footer`, or the layer's foot), top to bottom:

1. A `Notice` slot (F5 part, rises in place) for the last purchase or restore message (§4.3).
2. The main button (`Button`, primary, `haptic="press"`): credit form `variants.upgrade.cta` with
   `{upgradePrice}`, buying the `upgrade` package; otherwise `body.cta`, buying `$rc_annual`.
   `loading` while a purchase of this target runs.
3. The caption (`meta`, centred): the filled `body.annualPrice` (not in the credit form) and each
   `body.reassurance` line, joined by the separator the CMS field's description names (a constant
   in `utils/paywall/model.ts`). Empty parts dropped.
4. Soft only: a `Link` with `variants.soft.dismiss`, which closes.

Scroll: the body scrolls; the foot stays. A purchase in flight disables every buy control, restore,
other options, the dismiss link and the close icon, and blocks Android's back.

**Accessibility.** The headline is `accessibilityRole="header"` and takes screen reader focus when the
screen opens (`AccessibilityInfo.setAccessibilityFocus` on its node after mount). The plan card is one
group whose label reads badge, filled price, note, then the bullets. The one-shot line is
`accessibilityRole="button"` with its filled text as label. The four stage pips are one image hidden from
the screen reader (`importantForAccessibility="no-hide-descendants"`): the chip's own line already
says the stage. The
spider's `accessibilityLabel` is `variants.return.baselineTitle`. The `Notice` is a polite live
region. Legal links are `accessibilityRole="link"`. Every target is at least 44 pt tall except the
legal row (32 pt, as the lab), which keeps a 44 pt hit slop.

**Dark.** Paper ground `bg-canvas dark:bg-canvas-dark`; chip, baseline and quotes
`bg-card dark:bg-card-dark`; maths box `bg-accent-soft dark:bg-accent-soft-dark` with
`text-accent dark:text-accent-dark`; the plan card stays navy in both and gains its `navy-track`
border in dark; the one-shot underline is `border-strong` in both themes.

### 4.3 Purchase, restore and their states

| Press | While it runs | Outcome | Then |
| --- | --- | --- | --- |
| Main button | Button `loading`, everything else disabled | `bought` | haptic `success`; `track('purchase_completed')`; `onPurchased()` |
| | | `cancelled` | Back to idle, no message; `track('purchase_failed', { reason: 'cancelled' })` |
| | | `pending` (Ask to Buy, deferred) | `Notice` `paywallGaps.pending`; idle; the purchase lands later through F4's customer info listener and access opens on its own |
| | | `failed` | haptic `warn`; `Notice` `paywallGaps.purchaseFailed`; idle |
| One-shot line | The line shows `Spinner` beside it, everything else disabled | as above | as above |
| Restore | The restore label dims, everything else disabled | `restored` | `onPurchased()` (the shell treats a restore that changed access as a purchase, §6.6) |
| | | `nothing` | `Notice` `paywallGaps.restoreNothing` |
| | | `failed` | `Notice` `paywallGaps.restoreFailed` |
| Close icon, soft dismiss, Android back | Not available while anything runs | | `track('paywall_dismissed')`; full: `onClose()`; over: the layer slides down, then `onClose()` |

A new press clears the `Notice`. The screen never shows the store's own error text.

Analytics, through F4's `track` (event names from F4's list; any missing is added to
`utils/analytics/index.ts` as a listed foreign edit): `paywall_viewed { variant, presentation,
offering, status }` once, when `status` leaves `loading`; `purchase_started { variant, target }`;
`purchase_completed`, `purchase_failed { reason }`, `restore_completed { restored }`,
`paywall_dismissed { variant }`.

### 4.4 The soft offer

**`SoftOfferHost`** (rendered once on the home scene by F4; draws nothing itself):

```ts
const loop = useLoop(); const e = useEntitlements(); const nav = useAppNav()
const copy = useCopy(); const store = useStoreOffer(); const active = useAppActive()
const armed = softOfferArmed({ view: loop.view, ready: loop.status === 'ready',
  seenAt: loop.profile?.softOfferSeenAt ?? null, entitlements: e,
  region: nav.region, full: nav.full, appActive: active, store: store.status })
const still = useStillness(softOfferWait(copy.paywall.variants.soft.waitSeconds), armed)
// an effect: when still && armed and it has not fired this mount, fire once: nav.openPaywall('soft')
```

`softOfferArmed` (§5) is F2's `softOfferWindow({ view })` and `softOfferDue({ slot, shown,
entitlements })`, plus: the loop is ready, the camera is on `today`, no full screen is up, the app is
in the foreground, and the store is `ready` (no offer that has nothing to sell). The shell stamps
`soft_offer_seen_at` inside `openPaywall('soft')`, which disarms the host for good. Leaving Today, a
full screen, a sheet (amendment A2) or the background each disarm it; coming back re-arms it and the
wait starts again from zero. One more today, the next morning and a purchase close the window
through `view`. `useAppActive` is a small local hook over `AppState` (`components/paywall/use-app-active.ts`).

**`OverLayer`** (`components/paywall/over-layer.tsx`), used by `PaywallScreen` when
`presentation === 'over'`:

- A scrim over the whole screen, `rgb(20 20 20 / 0.42)` (the `Sheet` scrim's value, read from the
  same token if `Sheet` exposes one, else in `paywall/motion.ts`), not pressable (the offer is
  closed only by its close icon, its dismiss link or Android's back).
- A panel from `insets.top + 8` to the bottom edge, `bg-canvas dark:bg-canvas-dark`, top corners
  radius 28, holding the same body and foot as the full form, the close icon in its top row.
- Enter: `sheet-open` (the panel rises from below its own height on `Motion.spring.glide`, the scrim
  fades in over `Motion.duration.base`, `ease-out`), haptic none. Exit: `sheet-dismiss` (the panel
  leaves over `Motion.duration.sheetOut`, `ease-in`, the scrim with it), then `onClose()`. A purchase
  does not play the exit: `onPurchased()` is called at once and the shell replaces the layer.
- Reduce Motion: the panel and scrim fade in and out over 100 ms with no slide (the `Sheet`'s own
  Reduce Motion form).
- Modal: `useModalOverlay(true)` while mounted, `accessibilityViewIsModal` on the panel, so Today
  leaves the screen reader. Today underneath keeps its scroll position (it is not unmounted).

Two cues each way: no cue table and no timeline function (architecture §8.6). Numbers that are not
`Motion` tokens live in `components/paywall/motion.ts`.

### 4.5 Other options sheet

`OtherOptionsSheet({ open, onClose })`, a `Sheet` rendered by `PaywallScreen` (inside the layer on
soft). Only reachable when the offering has `$rc_monthly`. `SheetHeader` with `body.otherOptions`;
one row: `paywallGaps.monthlyPrice` with `{monthly}` filled, in `label`; a `Button` with `body.cta`
buying the monthly package through the same purchase path and states (the `Notice` sits in the
sheet). A purchase closes the sheet and calls `onPurchased()`. The monthly price and this screen's
contents are an open owner question (paywall doc, question 2); this is the default and nothing ships
it until a monthly package exists.

### 4.6 Copy

Every line is `Copy.paywall.*` (F3, §6.4: `body`, `variants`, `legal`) or `Copy.chrome.*`. Lines the
CMS lacks go in `constants/copy-gaps/paywall.ts` as `export const paywallGaps = { ... } as const`,
each with a one-line comment saying where it shows, written to D §5 and with no em dash:

| Key | Shows | Wording source |
| --- | --- | --- |
| `loading` | Screen reader label of the price skeleton | The initial value of `paywallPage.loadingPlansLabel` |
| `unavailableTitle`, `unavailableBody` | The no-offering panel | The initial values of `paywallPage.noOfferingState` (`heading`, `body`) on `master`'s `constants/copy.ts` |
| `purchaseFailed` | Purchase failed | The initial value of `paywallPage.purchaseErrorMessage` |
| `restoreNothing` | Restore found nothing | The initial value of `paywallPage.restoreErrorMessage` |
| `restoreFailed` | Restore errored | New: one plain sentence, try again later |
| `pending` | Payment awaits approval | New: one plain sentence, the purchase will open the program once approved |
| `monthlyPrice` | The other options row | New: carries `{monthly}` and the per-month unit, like `body.annualPrice` |

No line names a figure (the hard-price check, §5, covers this file). The hand-back lists every key for
wave 4's content pass.

---

## 5. Rules and checks

Each module is pure, in `utils/paywall/`, with a `.check.mjs` beside it run by `npm run check`. They
import `@/…` only as `import type`, siblings and `../loop/*.ts` by relative path with `.ts`.

### `offer.ts`

```ts
export const PACKAGE = { annual: '$rc_annual', monthly: '$rc_monthly', upgrade: 'upgrade' } as const
export const programPackageId = (programId: number): string   // "program_3"
export function readOffering(s: StoreSnapshot | null): { status: 'ready' | 'none'; launch: boolean
  launchEnds: DayKey | null; headline: string | null; offeringId: string | null
  has: { annual: boolean; monthly: boolean; upgrade: boolean } }
export function launchEndsOf(metadata: Record<string, unknown>): DayKey | null
export function headlineOf(metadata: Record<string, unknown>): string | null
export function isLaunch(o: OfferingShape): boolean
```

Cases: null snapshot is `none`, launch false; current without `$rc_annual` is `none`; `identifier
'launch'` with no `pricing` is launch; `'standard'` is not; `'default'` is not; `pricing: 'launch'`
on `launch_b` is launch; `pricing: 'standard'` on `launch` is not; `launchEnds` `"2026-12-20"` kept,
`"2026-02-30"`, `"20/12/2026"`, `20261220`, `null`, missing all null; `headline` `"  "`, `42`,
missing all null, `" Stage 2 "` trimmed; `has.monthly` and `has.upgrade` follow the package ids.

### `prices.ts`

```ts
export type PriceToken = 'annual' | 'standardAnnual' | 'oneShot' | 'upgradePrice' | 'monthly'
export type Prices = Partial<Record<PriceToken, string>>
export function pricesFor(i: { snapshot: StoreSnapshot | null; oneShotProgram: number | null }): Prices
export function fillPrice(tpl: string, prices: Prices, vars?: Record<string, string | number>): string | null
export function figureParts(tpl: string, prices: Prices): { text: string; figure: boolean }[] | null
export function hasHardPrice(text: string): boolean
```

- `pricesFor`: `annual` is the current offering's `$rc_annual` `priceString`; `standardAnnual` is
  `snapshot.standard`'s `$rc_annual`, else the current one's when the current offering is not launch
  pricing; `oneShot` is `program_<oneShotProgram>` in the current offering; `upgradePrice` the
  `upgrade` package; `monthly` the `$rc_monthly` package. A missing package leaves its key absent.
- `fillPrice` replaces `{token}` from `prices` and `{name}` from `vars`; it returns `null` when any
  `{…}` is left unfilled. A null line is not drawn, and a slot with no line hides its block (a
  price is never guessed).
- `figureParts` splits a template around its price tokens so the plan card can draw the figure
  large; null on an unfilled token.
- `hasHardPrice` is true when a currency sign (`$ € £ ¥ ₹ ₩`, `US$`, `CHF`) is followed, with optional
  space, by a digit, or a digit by one of them (`34,99 €`).

Cases: a template with every token filled; one token missing gives null; `{n}` from vars; a token
that is both a var and a price takes the price; `figureParts` on `"{annual} / year"`; `"€34,99"`,
`"34,99 €"`, `"$35"`, `"US$ 4"` are hard prices; `"{annual} / year"`, `"Stage 2 of 4"`, `"5
actions"` are not. **The file scan:** one test reads every file under `src/constants/` and
`src/components/paywall/` as text and fails on any `hasHardPrice` hit (the architecture's "no digit
follows a currency sign in copy or fallbacks"). `utils/paywall/fake-store.ts` is the one place prices
are written, as a stand-in store, and is outside the scan by path.

### `model.ts`

```ts
export type BuyTarget = { kind: 'annual' } | { kind: 'monthly' } | { kind: 'upgrade' } | { kind: 'oneShot'; programId: number }
export type PaywallModel = {
  status: 'loading' | 'ready' | 'none'
  head: { headline: string; subhead: string | null; line: string | null }
  about: { kind: 'chip'; name: string; line: string; stage: number | null }
    | { kind: 'baseline'; eyebrow: string; title: string; body: string } | null
  mathsBox: string | null
  plan: { badge: string; price: { text: string; figure: boolean }[] | null; note: string | null; bullets: string[] } | null
  oneShot: { label: string; note: string | null; target: BuyTarget } | null
  quotes: { quote: string; attribution: string }[]
  otherOptions: boolean
  main: { label: string; target: BuyTarget } | null      // null when status is 'none'
  caption: string | null
  dismiss: string | null }
export function lockedStage(done: number): 2 | 3 | 4    // clamp(ceil((done + 1) / 5), 2, 4)
export function paywallModel(i: { variant: PaywallVariant; copy: Copy['paywall']
  offer: ReturnType<typeof readOffering> & { status: 'loading' | 'ready' | 'none' }; prices: Prices
  programId: number | null; programName: string | null; done: number
  holdsOneShot: boolean; next: { programId: number; name: string; reason: string } | null }): PaywallModel
```

It calls F2's `paywallBlocks({ variant, launch, offering: { monthly, upgrade }, quotes, holdsOneShot })`
and takes every visibility from it, then fills the slots per §4.2's table. Cases (one per row):

- soft: headline `variants.soft.headline`, no subhead, chip line `programChipSoft`, **no pips**,
  dismiss set, main `annual`.
- launch with metadata headline: headline from metadata; standard without: from copy; return and
  upgrade ignore the metadata headline.
- launch: badge `variants.launch.badge`, note `variants.launch.priceNote` with `{standardAnnual}`;
  without `standardAnnual` the note is null and the card still shows.
- standard: badge `body.popularBadge`, note `variants.standard.priceNote`.
- return at done 5: line has `n` 2, about is the baseline; at done 12: `n` 3; plan badge and note
  follow launch or standard (the active price, D §11.3).
- upgrade, credit (holds one-shot, `upgrade` package): maths box filled, plan price from
  `variants.upgrade.price`, note `variants.upgrade.priceNote`, first bullet replaced, main
  `upgrade` with `variants.upgrade.cta`, caption has no annual price.
- upgrade, no credit package: no maths box, the annual card under the upgrade headline, first bullet
  still replaced, main `annual` with `body.cta`.
- upgrade, a lapsed subscriber (holds nothing): as no credit.
- upgrade with no `next`: no chip, no one-shot line.
- one-shot line absent when its program package is absent; on upgrade it targets `next.programId`.
- quotes on with a non-empty list; other options on with monthly, never on upgrade.
- `status: 'none'`: plan, one-shot, quotes, other options, main and caption all null or off; head
  and about kept.
- `status: 'loading'`: plan with `price: null`, `note: null`; one-shot null; main set.
- No field of any case contains `{` (every token filled or the slot null).

### `outcome.ts`

```ts
export function purchaseOutcome(e: unknown): 'cancelled' | 'pending' | 'owned' | 'failed'
export function entitlementKeys(e: Pick<Entitlements, 'premium' | 'programs'>): string[]   // ['premium', 'program_3']
export function gainedAccess(before: string[], after: string[]): boolean
```

Cases: code `'1'` or `userCancelled: true` is cancelled; `'20'` pending; `'6'` owned; `'10'`, `'2'`,
an `Error`, `undefined` failed; `gainedAccess` true for a new `premium` or a new `program_N`, false for
the same set, false for an unrelated key, false for a lost key.

### `soft-offer.ts`

```ts
export function softOfferArmed(i: { view: TodayView; ready: boolean; seenAt: Instant | null
  entitlements: Entitlements; region: RegionId; full: FullScreen | null; appActive: boolean
  store: 'loading' | 'ready' | 'none' }): boolean
```

`RegionId` and `FullScreen` are imported as types. Cases: action 1's Done, free, unseen, on `today`,
nothing over it, active, store ready is armed; each of these flipped alone disarms it: `view` done at
slot 2, `view` a card at slot 1, `final` true, `seenAt` set, entitlements loading, premium, holds a
program, region `profile`, a full screen up, app in background, store `none`, store `loading`, loop
not ready. The wait: `softOfferWait` from F2 is used as is (its cases are F2's).

---

## 6. Contracts

**Consumes** (architecture §6): F2 `paywallBlocks`, `softOfferDue`, `softOfferWindow`, `softOfferWait`,
types `PaywallVariant`, `Entitlements`, `TodayView`; F3 `useCopy` (`paywall`, `chrome`), `useAppConfig`,
`Copy`; F5 `ThemedText`, `Spider`, `Notice`, `SheetHeader`; F4 `useAppNav` (`openPaywall`, `region`,
`full`), `FullScreenFrame`, `useStillness`, `useLoop`, `useEntitlements`, `customerInfoQueryKey`,
`useNextOffer`, `isRevenueCatConfigured`, `track`, fixtures.

**Provides:** `PaywallScreen` and `SoftOfferHost` with the §6.6 signatures, unchanged. Tightened:

- `PaywallScreen` calls `onClose` only on a user's close (icon, soft dismiss, Android back, the
  no-offering close link), after its own exit motion when `presentation` is `'over'`. It calls
  `onPurchased` once per purchase or restore that added access, after customer info is refreshed. It
  never calls both.
- `SoftOfferHost` renders `null` and calls only `nav.openPaywall('soft')`, at most once per mount.
- `useStoreOffer()` from `hooks/use-store.ts` (amendment A1).

---

## 7. Files

| File | Job |
| --- | --- |
| `hooks/use-store.ts` | Rewrites F4's stub (A1). Offerings query, `useStoreOffer`, `useStore`, `usePurchase`, `useRestore`, `StoreOverride` |
| `utils/paywall/offer.ts`, `offer.check.mjs` | The offering read: status, launch, `launchEnds`, headline, package ids |
| `utils/paywall/prices.ts`, `prices.check.mjs` | Price tokens from the store, filling, the figure split, the hard-price rule and the file scan |
| `utils/paywall/model.ts`, `model.check.mjs` | `paywallModel`, `lockedStage`, `BuyTarget`, the caption separator |
| `utils/paywall/outcome.ts`, `outcome.check.mjs` | Purchase error mapping, entitlement keys, `gainedAccess` |
| `utils/paywall/soft-offer.ts`, `soft-offer.check.mjs` | `softOfferArmed` |
| `utils/paywall/fake-store.ts` | Named fake snapshots for the gallery: `launchOnly`, `standardOnly`, `withMonthly`, `withUpgrade`, `none` (doc figures as stand-in price strings) |
| `components/paywall/paywall-screen.tsx` | Rewrites the stub: data in, `paywallModel`, frame or layer, foot, states |
| `components/paywall/paywall-body.tsx` | Draws a `PaywallModel` body (blocks 1 to 8) |
| `components/paywall/parts.tsx` | `OfferHead`, `ProgramChip`, `Baseline`, `MathsBox`, `PlanCard`, `OneShotLine`, `QuoteCard`, `BuyCaption`, `LegalRow` (paywall-only parts; not F5's) |
| `components/paywall/over-layer.tsx` | The soft offer's scrim, panel and motion |
| `components/paywall/other-options-sheet.tsx` | The monthly sheet |
| `components/paywall/use-paywall-actions.ts` | Buy, restore, close; the in-flight flag, the `Notice` message, haptics, analytics |
| `components/paywall/use-app-active.ts` | `AppState` is `active` |
| `components/paywall/soft-offer-host.tsx` | Rewrites the stub |
| `components/paywall/motion.ts` | The layer's top gap and scrim alpha, if not tokens |
| `components/dev/scenarios/paywall.tsx` | The gallery scenarios (§8) |
| `constants/copy-gaps/paywall.ts` | `paywallGaps` (§4.6) |

Foreign edits, only if needed, each listed in the hand-back: `utils/analytics/index.ts` (missing event
names); F4's `components/shell/use-stillness.ts` (A2) if F4 did not build it.

Outside the repo: the RevenueCat objects of §9.

---

## 8. Gallery scenarios

In `components/dev/scenarios/paywall.tsx`, each rendering `PaywallScreen` with `onClose` and
`onPurchased` as no-ops, inside `StoreOverride` with a fake snapshot and over the named F4 fixture
(fixture entitlements overridden where the row says). Ids are the lab stills'.

| Id | Variant, presentation | Fixture | Store |
| --- | --- | --- | --- |
| `paywall.soft` | soft, full (a still shows the screen) | `done` (action 1 done, free) | `launchOnly` |
| `paywall.launch` | launch, full | `stageOneDoneFree` | `launchOnly` |
| `paywall.standard` | standard, full | `stageOneDoneFree` | `standardOnly` |
| `paywall.return` | return, full | `locked` (paywall first seen 3 days before) | `launchOnly` |
| `paywall.upgrade` | upgrade, full | `finished`, entitlements `programs: [run.programId]` | `withUpgrade` |
| `paywall.standard · quotes and other options` | standard, full, copy override with two stand-in quotes marked as stand-ins | `stageOneDoneFree` | `withMonthly` |
| `paywall.upgrade · no credit package` | upgrade, full | `finished`, one-shot held | `standardOnly` |
| `paywall.upgrade · a lapsed subscriber` | upgrade, full | `lapsed` at 20 | `standardOnly` |
| `paywall.soft · over Today` | soft, over (rest state) | `done` | `launchOnly` |
| `paywall.loading` | launch, full | `stageOneDoneFree` | status `loading` |
| `paywall.none` | launch, full | `stageOneDoneFree` | `none` |
| `paywall.other-options` | standard, the sheet open | `stageOneDoneFree` | `withMonthly` |

The waiting blocks each appear on and off: quotes (`standard` vs `standard · quotes…`), monthly (same
pair), upgrade credit (`upgrade` vs `upgrade · no credit package`). If a fixture name differs in F4's
`fixtures.ts`, use the one whose `today()` state matches and say so in "As built". The purchase,
pending and error states are not scenarios (they need the store); they are device pass items.

---

## 9. The RevenueCat runbook

Project `projf019a934`. Performed by the builder with the RevenueCat MCP tools, and logged in the
ledger before it starts. Read the `revenuecat:revenuecat-store-state` skill before setting Test
Store prices.

### 9.1 What exists (read on 2026-12-05; re-read first, it may have moved)

| Object | State |
| --- | --- |
| Apps | `app012174e452` Good Partner (iOS, `com.goodpartner.app`, no App Store Connect key); `app2c6d071c7a` Good Partner (Android, no service account); `app79039dc970` Test Store |
| Entitlements | `premium` (active, display "The Good Partner Pro") with Test Store `yearly`, `monthly` and Android `premium:yearly`, `premium:monthly`; "The Good Partner Pro" (archived, empty) |
| Products | Test Store `yearly` (P1Y), `monthly` (P1M); Android `premium:yearly`, `premium:monthly`. **No iOS products** |
| Offerings | `default` (current) with `$rc_monthly` and `$rc_annual`, and the published RevenueCat paywall "Basic Paywall" (`pwedb3efd8a4514ba7`) attached |
| Experiments | None |

Step 0: `list-apps`, `list-entitlements`, `list-products`, `list-offerings` (expand packages and
products), `list-paywalls`, `list-experiments`. If anything below already exists, reuse it and do not
create a second.

### 9.2 Must not be changed or archived

`default` and its two packages and its paywall (`master`'s builds read the current offering and may
present that paywall); the `premium` entitlement's identifier and its four existing product
attachments; the products `yearly`, `monthly`, `premium:yearly`, `premium:monthly`; the archived
entitlement; the apps and their keys. **Do not change which offering is current** in this slice: wave
4 makes `launch` current at integration, logged in the ledger (until then the app reads `default`, as
standard pricing, and the gallery uses fakes). Create no RevenueCat paywall and attach none: the app
draws its own.

### 9.3 Create

| # | Object | Tool | Detail |
| --- | --- | --- | --- |
| 1 | Entitlements `program_1` to `program_8` | `create-entitlement` | `lookup_key` `program_N`, display "Program N" |
| 2 | Test Store products | `create-product` on `app79039dc970` | `gp_annual_launch` and `gp_annual_standard`: `subscription`, duration `P1Y`, titles "Annual (launch)", "Annual"; `gp_program_1` to `gp_program_8`: `non_consumable`, title "Program N". No monthly product (the monthly price is not set) |
| 3 | Test Store prices | Store-state plan tools | USD: launch 34.99, standard 49.99, each program 14.99 (the doc's figures; Test Store only) |
| 4 | Attach | `attach-products-to-entitlement` | `gp_annual_launch`, `gp_annual_standard` to `premium`; `gp_program_N` to `program_N` |
| 5 | Offering `launch` | `create-offering` | Display "Launch pricing", metadata `{ "pricing": "launch" }`. No `launchEnds` (the end of launch pricing is undecided) and no `headline` |
| 6 | Offering `standard` | `create-offering` | Display "Standard pricing", metadata `{ "pricing": "standard" }` |
| 7 | Packages in each | `create-packages`, then `attach-products-to-package` (eligibility all) | `$rc_annual` (position 1): `gp_annual_launch` in `launch`, `gp_annual_standard` in `standard`; `program_1` to `program_8` (positions 2 to 9), display "Program N", each `gp_program_N` in both offerings. **No `$rc_monthly` and no `upgrade` package**: their blocks stay off until the owner decides |
| 8 | Verify | `list-offerings` expanded, `get-offering-prices` | Both offerings hold nine packages each with one Test Store product; the entitlements hold the right products |

The `upgrade` package's identifier is reserved as `upgrade` (custom), holding a product that charges
the credited price once the owner chooses how (paywall doc, "to verify"). The headline test (D §11.6)
is a later experiment between `launch` and a duplicate offering carrying `pricing: "launch"` and its
own `headline`; not set up here.

### 9.4 Only the owner can do

- Create the real products in App Store Connect and Play Console (the subscription group with annual
  launch, annual standard and monthly; eight non-consumables), with prices and localised tiers, using
  the provisional ids (architecture §12 row 13), then hand the ids over to be attached to the same
  packages and entitlements. The iOS app has no App Store Connect key in RevenueCat, so this cannot be
  pushed from here.
- Upload the App Store Connect API key and in-app purchase key, and the Play service account, to
  RevenueCat.
- Decide: the monthly price (then `$rc_monthly` is added and "See other options" appears), the end of
  launch pricing (then `launchEnds` is set on `launch`), the upgrade credit (then the `upgrade`
  package), the refund and commitment phrases (CMS `body.reassurance`), real quotes (CMS
  `body.quotes`), the terms and privacy URLs, whether the launch price is kept at renewal.
- Switch `launch` to `standard` as current when launch pricing ends.

---

## 10. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` green from `good-partner/`, and a
commit (`feat(paywall): …`).

1. **The store against the SDK.** `utils/paywall/offer.ts` and its check; `hooks/use-store.ts` with
   the query, the package map, `useStoreOffer`, `useStore`, `StoreOverride`, `usePurchase`,
   `useRestore` (with `outcome.ts` and its check). Typecheck proves the SDK calls and fields of §3
   exist as used. True after: the hooks compile against 10.9.0; the checks pass.
2. **RevenueCat objects** (§9). Step 0, then the table, then verify. True after: `list-offerings`
   shows `launch` and `standard` as specified and `default` untouched. Proof: the tool output pasted
   in "As built".
3. **Prices.** `prices.ts` and its check, including the file scan. True after: the scan passes over
   the tree as it stands.
4. **The model.** `model.ts` and its check, every case of §5. True after: the check passes.
5. **The soft rule.** `soft-offer.ts` and its check.
6. **Parts.** `components/paywall/parts.tsx` from the lab's parts and `ledge.css`; `paywall-body.tsx`.
7. **The screen, full form.** `paywall-screen.tsx`, `use-paywall-actions.ts`,
   `other-options-sheet.tsx`, `copy-gaps/paywall.ts`. Loading, none, notices, analytics.
8. **The soft offer.** `over-layer.tsx`, `motion.ts`, `use-app-active.ts`, `soft-offer-host.tsx`.
   Confirm F4's `useStillness` behaves as A2; if not, the foreign edit, listed.
9. **Scenarios.** `fake-store.ts`, `scenarios/paywall.tsx`, every row of §8.
10. **Close.** The acceptance list (§11) run in order; "As built" filled; the hand-back lists copy
    gaps, foreign edits, amendments used, and §9.4.

---

## 11. Acceptance

From `good-partner/`:

- `npm run typecheck`, `npm run lint`, `npm run check`: zero errors, zero warnings.
- `git diff --name-only feat/v1-app...HEAD` lists only §7's files (and listed foreign edits).
- `rtk proxy grep -rnE '[$€£¥][[:space:]]?[0-9]' src/constants src/components/paywall` prints nothing
  (the same rule `prices.check.mjs` holds).
- `rtk proxy grep -rn "purchaseStoreProduct\|getProducts\|RevenueCatUI" src` prints nothing.
- `rtk proxy grep -rln "react-native-purchases" src` lists only `hooks/use-store.ts`, F4's files and
  type-only imports.
- The gallery file has one scenario per §8 row, ids exact.
- `paywallModel`'s check holds every case of §5, including the five variants, quotes on and off,
  monthly on and off, upgrade credit on and off, and the no-offering form.
- `softOfferArmed`'s check holds every disarming case; the host's wait is
  `softOfferWait(copy.paywall.variants.soft.waitSeconds)`, 4000 ms when unset.
- In `PaywallScreen`, `status: 'none'` draws a close way through and no buy control.
- RevenueCat: §9.3 row 8 verified; `default` unchanged; current offering unchanged.

---

## 12. Left for the device pass

A Test Store and then a sandbox purchase of the annual and of a one-shot; restore on a second device;
Ask to Buy (pending) landing later; a lapsed subscriber meeting Upgrade; the store sheet over the soft
layer; the soft offer's rise and slide back, and that 4 s of stillness feels right on the Done card;
that a scroll, a press on the note and the Feedback sheet each hold it off; VoiceOver landing on the
headline and leaving Today out under the layer; the plan card's figure at large text sizes;
`priceString` in another storefront (EUR) inside the CMS sentences.

---

## 13. Risks and defaults

| # | Point | Default built |
| --- | --- | --- |
| 1 | Launch is read from the current offering; an experiment's copy has another identifier | `metadata.pricing` first, the identifier `launch` second |
| 2 | One-shots: a package per program or `getProducts` | A custom package `program_<id>` in each offering; absent package hides the line |
| 3 | `headline` metadata scope | Launch and standard only; soft, return and upgrade keep the CMS headline |
| 4 | The lab draws stage pips on the soft chip, which would mark stage 1 done after one action | No pips on soft; pips on launch and standard only |
| 5 | A store error's text | Never shown; the app's own line in a `Notice` |
| 6 | `PRODUCT_ALREADY_PURCHASED_ERROR` | Restore, then treat as bought if it added access |
| 7 | A purchase that succeeds but grants no entitlement (misconfigured product) | Treated as bought (the store took the money); `useEntitlements` decides access; logged by `purchase_completed` |
| 8 | No offering | Sells nothing, Retry plus a close; the app stays usable; the soft offer does not rise |
| 9 | With no RevenueCat key | `status: 'none'`, restore hidden, no Retry; the soft offer never rises |
| 10 | Terms and privacy URLs are not in `Copy` | Hidden until A4 lands; must exist before App Review (owner) |
| 11 | The soft layer's top | Starts 8 pt under the safe area, so a strip of dimmed Today shows above its rounded corners (the lab's layer covers the whole phone) |
| 12 | Reduce Motion for the soft layer | The `Sheet`'s form: a 100 ms fade, no slide |
| 13 | The monthly sheet's contents | One row with the price and the main button; never reachable until a monthly package exists |
| 14 | `subscription_status` mirror | F4's listener writes it; this slice writes nothing to Supabase |
| 15 | The current offering stays `default` until wave 4 | The app reads it as standard pricing with the old Test Store annual; nothing in the gallery depends on it |
| 16 | `useStillness` may count a sheet as still | Amendment A2; S6's foreign edit if F4 did not build it |

---

## Contract amendments requested

**A1. `hooks/use-store.ts` is a stub F4 creates, and it carries the cross-slice reader.** Add to
architecture §6.6, under S6:

```ts
// S6  hooks/use-store.ts
export type StoreOffer = { status: 'loading' | 'ready' | 'none'; launch: boolean
  launchEnds: DayKey | null; headline: string | null; offeringId: string | null }
export function useStoreOffer(): StoreOffer   // stub: { status: 'none', launch: false, launchEnds: null, headline: null, offeringId: null }
```

Why: `nav.openPaywall` (F4) needs `launch` for `paywallVariant`, and S5's planner needs `launch` and
`launchEnds` for the price notice (`notificationPlan`'s `lock`). Both come from the store's current
offering, which this slice reads; without a named contract each would read RevenueCat itself. Marked
in §4.1.

**A2. `useStillness(ms, armed)` is not still while a sheet is up, and restarts on arming.** Tighten
§6.6: "false while any `Sheet` (a stage modal overlay, `useModalOverlay`) is mounted; the count starts
again from zero each time `armed` turns true and when the last sheet closes." F4 reads the stage's
modal count (one exported reader in `components/stage/stage.tsx`, a minimal foreign edit to frozen
kit). Why: on action 1 the Feedback sheet sits on the Done card; a user reading it for 4 s untouched
would otherwise have the offer rise over it. Marked in §4.4 and risk 16.

**A3. The host draws `presentation: 'over'` bare.** Tighten §6.6 `FullScreen`: "for `presentation:
'over'` the host renders `PaywallScreen` with no ground, no frame and no entrance of its own, above
the stage with Today mounted beneath; `PaywallScreen` draws the scrim, the panel and the motion, and
calls `onClose` after its exit." Why: round 3 §5, the soft offer rises over a dimmed Today and slides
back onto it, which only the screen can draw if the host does not cover Today. Marked in §4.2, §4.4.

**A4. `Copy.paywall.legal` gains `termsUrl` and `privacyUrl`** (strings; empty means hidden), from the
existing `paywallPage.termsUrl` and `privacyUrl`, which then have a reader and stay in the schema
(F3). Why: store review requires working links to the terms and the privacy policy on a subscription
screen, and `legal` holds only the three labels. Marked in §4.2 block 8 and risk 10.

---

## As built

5 December 2026, on `feat/v1-paywall`. Tasks 1 and 3 to 10 are built and green; task 2 (the RevenueCat
dashboard) was not performed, by instruction: it moves to integration once the owner confirms, and the exact
objects are listed below. No Metro, simulator or Maestro was run. `npm run check`: 662 pass (601 before).

### What was built

Every file of §7 except the stub `hooks/use-store.ts` row (there was no stub: S6 created it, Rulings §11).

| File | Now true |
| --- | --- |
| `hooks/use-store.ts` | `useStore`, `Store`, `usePurchase`, `PurchaseOutcome`, `useRestore`, `RestoreOutcome`, `StoreOverride`, and nothing else. It calls `useQuery(storeOfferingsQuery)` (F4's query, the SDK's own object) and `useStoreOffer()`; it declares no key and no fetcher. The SDK package to buy is found in the same cached data at the press; there is no module map |
| `utils/paywall/offer.ts` | `PACKAGE`, `programPackageId`, `snapshotOf` (the SDK's offerings to the plain `StoreSnapshot`), `readOffering`, `launchEndsOf`, `headlineOf`, `isLaunch`. Status, launch, `launchEnds` and headline call F4's `storeOfferOf`, so the rule exists once |
| `utils/paywall/prices.ts` | `pricesFor`, `fillPrice`, `figureParts`, `hasHardPrice`; its check scans `src/constants` and `src/components/paywall` for a written price |
| `utils/paywall/model.ts` | `BuyTarget`, `packageIdOf`, `CAPTION_SEPARATOR` (`' · '`, review note 9), `lockedStage`, `paywallModel` |
| `utils/paywall/outcome.ts`, `soft-offer.ts` | As §5 |
| `utils/paywall/fake-store.ts` | `FAKE_STORE.{launchOnly, standardOnly, withMonthly, withUpgrade, none}`: each offering carries `$rc_annual` and `program_1` to `program_8`; `withMonthly` adds `$rc_monthly`, `withUpgrade` adds `upgrade` |
| `components/paywall/*` | `PaywallScreen` (full in its own `FullScreenFrame`, over in `OverLayer`), `PaywallBody`, the nine parts, `OtherOptionsSheet`, `usePaywallActions`, `useAppActive`, `SoftOfferHost`, `motion.ts` |
| `components/dev/scenarios/paywall.tsx` | Fourteen scenarios: §8's twelve rows (ids exact) plus `ending · one program bought` and `ending · a lapsed subscriber` (group `endings`, Rulings §0.3). Groups: the five variants, the over-Today, loading, none and other-options states in `paywall`; the three waiting stills in `waiting` |
| `constants/copy-gaps/paywall.ts` | `gaps`: `restoreFailed`, `pending`, `monthlyPrice` |

Acceptance, run in order: typecheck, lint, check green; the diff lists only §7's files (no foreign edit); the
hard-price grep over `src/constants` and `src/components/paywall` prints nothing; `purchaseStoreProduct` and
`getProducts` appear nowhere. Two greps list a file that is not S6's: `RevenueCatUI` and `react-native-purchases`
both hit `components/me/me-screen.tsx` (S4's Customer Center, `react-native-purchases-ui`), which the paywall
does not use; the paywall's own importers are `hooks/use-store.ts` and F4's `utils/revenuecat.ts` only.

### Where it differs from the spec, and why

| Point | As built | Why |
| --- | --- | --- |
| The offerings query | F4's `storeOfferingsQuery`; `useStore` maps its data with `snapshotOf` + `readOffering` at render | Rulings §4.2, §11 |
| `useStore` head fields | `useStoreOffer()`'s, unless a `StoreOverride` is above (then `readOffering` of the override's snapshot, its `status` if given). When the offer says `ready` but the snapshot has no annual package, it reads `none` | A fixture's offer is `ready` while the sandbox's offerings are null: the screen cannot sell without packages, so it shows the way through. In the app both come from one cache and agree |
| `Store` | Adds `refetching` | The no-offering Retry is disabled while refetching (§4.2) |
| A second call while one runs | `usePurchase` resolves `cancelled`, `useRestore` `failed`, touching nothing. The screen never presses while busy | The outcome types are fixed; neither is reachable from the screen |
| Inside a fixture | Purchase and restore resolve `failed` without calling the SDK | A dev build with a key would otherwise buy from the gallery |
| `before` for restore and "already purchased" | The store's own cached customer info, not `useEntitlements()` | A dev override or open access would make a real restore look like no gain |
| `paywallModel` inputs | `pricesFinished` and `pricesNext` (review should-fix 2); `offer: ModelOffer` (`status`, `launch`, `headline`, `has`), which `Store` satisfies | The spec's `ReturnType<typeof readOffering> & { status: … }` narrows `status` to `ready \| none` |
| Loading | The model's caption and quotes are off while loading; the foot draws the caption as a skeleton bar | §4.2 "Loading" draws blocks 1, 2, 4, 8 and a skeleton caption |
| The plan card's badge | `bg-action-ledge` with `text-action-on`, a 3 pt canvas ring; type `meta` | The lab's badge is the indigo ledge; `accent-dark` is pale lavender, so white on it fails in dark. No 13 pt bold exists in the scale and weight classes are forbidden |
| The plan card's figure | `objectType.stepperFigure` (ExtraBold, tabular) sized 36/40, tracking -1 | No 36 pt object type; `themed-text.tsx` is frozen. The lab draws it 900 |
| Bullets, the price line | `label` (16/22 Medium), muted price text `navy-muted` | Nearest roles; the lab's are 15/22 and 16/24 |
| The close icon in `full` while a store call runs | Drawn as usual; a press (and Android's back) does nothing | `FullScreenFrame` (the shell's) owns the icon and takes no `disabled`; left as it is. The soft layer's icon and every link this slice draws (dismiss, the no-offering close, "See other options") are drawn and announced disabled |
| The headline's focus | Sent `PAYWALL.focusAfterMs` (250 ms) after mount | The frame is the screen's child, so its focus on the close button runs first, in the same commit; the delay keeps the headline's focus from being lost to the host's rise and iOS's own screen-change focus. Device pass |
| `OverLayer` modal count | Not counted by the layer itself | The host already calls `useModalOverlay(up)` for the `over` layer; a second count changes nothing |
| The scrim | The `scrim` token (`bg-scrim`), as `Sheet`'s | §4.4 asks for the `Sheet`'s value |
| Analytics | `purchase_started`, `purchase_completed`, `purchase_failed { variant, target, reason }` with `reason` `cancelled`, `pending` or `failed`; `restore_completed { variant, restored, outcome }`. `paywall_viewed` and `paywall_dismissed` are the nav's only (fix round 1), though §4.3 lists them here | One owner per event: the nav's carry the trigger |
| `PaywallStill` | An extra, dev-only export of `paywall-screen.tsx`: the gallery's way to open the other options sheet in a still | The screen's signature is fixed |
| Scenarios' fixtures | `paywall.soft` and its over-Today: `done` patched `{ done: 1, today: 1 }` (the lab's still; the `done` fixture is action 2). `paywall.return`: `locked` with `paywallSeenDaysAgo: 3`. Upgrades: `finished` with `programs: [2]` (the fixture's program) or the lapsed `{ premium: false, programs: [], everPurchased: true }` | Rulings §0.3; checked by hand that the patched `done` puts `today()` on action 1's Done |
| Over Today | Renders S1's `TodayRegion` (a contract file) with the layer over it | §8 "over Today" |

### Foreign edits

None. F4's `useStillness` already does amendment A2 (`useModalOpen`, restart on unblock), so no stage edit.

### Copy gaps (`constants/copy-gaps/paywall.ts`, for wave 4's content pass)

| Key | Proposed CMS path | Words |
| --- | --- | --- |
| `restoreFailed` | `paywallPage.store.restoreFailed` | Couldn't restore right now. Try again later. |
| `pending` | `paywallPage.store.pending` | Your purchase is waiting for approval. Your program opens as soon as it's approved. |
| `monthlyPrice` | `paywallPage.body.monthlyPrice` | `{monthly} / month` |

Every other line is `Copy.paywall` or `Copy.chrome` as Rulings §0.1 names them.

### The RevenueCat objects to create (integration, after the owner confirms)

Project `projf019a934`. Re-read first (`list-apps`, `list-entitlements`, `list-products`, `list-offerings` with
packages and products, `list-paywalls`, `list-experiments`); reuse anything that already exists. In this order:

1. **Entitlements** `program_1` to `program_8`: lookup key `program_N`, display name "Program N".
2. **Test Store products** on the Test Store app `app79039dc970`: `gp_annual_launch` (subscription, `P1Y`,
   "Annual (launch)"), `gp_annual_standard` (subscription, `P1Y`, "Annual"), `gp_program_1` to `gp_program_8`
   (non-consumable, "Program N"). No monthly product.
3. **Test Store prices**, USD (read the `revenuecat:revenuecat-store-state` skill first): launch 34.99,
   standard 49.99, each program 14.99.
4. **Attach to entitlements**: `gp_annual_launch` and `gp_annual_standard` to `premium`; `gp_program_N` to
   `program_N`.
5. **Offering `launch`**: display "Launch pricing", metadata `{ "pricing": "launch" }`. No `launchEnds`, no
   `headline`.
6. **Offering `standard`**: display "Standard pricing", metadata `{ "pricing": "standard" }`.
7. **Packages**, in each offering, then attach products (eligibility all): `$rc_annual` at position 1
   (`gp_annual_launch` in `launch`, `gp_annual_standard` in `standard`); `program_1` to `program_8` at positions
   2 to 9, display "Program N", each holding `gp_program_N`. No `$rc_monthly`, no `upgrade`.
8. **Verify**: `list-offerings` expanded and `get-offering-prices`: nine packages per offering, one Test Store
   product each; the entitlements hold the right products.

Untouched: `default`, its two packages and its paywall `pwedb3efd8a4514ba7`; `premium`'s identifier and its four
attachments; the products `yearly`, `monthly`, `premium:yearly`, `premium:monthly`; the archived entitlement; the
apps and keys. The current offering stays `default`. Create no RevenueCat paywall.

Later, each on an owner's decision: a `$rc_monthly` package (then "See other options" appears); a custom
`upgrade` package (the credited price; then the maths box and the credit form); `launchEnds` (`YYYY-MM-DD`) and
`headline` metadata on `launch`; making `launch` current, which wave 4 does only once no `master` build is with
testers, logged in the ledger (review should-fix 5: until then a build reading `default` sees standard pricing
and an unpriced-but-present "See other options", because `default` carries `$rc_monthly`; that is expected).

### The store products the owner must create

In App Store Connect and Play Console, with the provisional ids (architecture §12 row 13): one subscription group
with `gp_annual_launch`, `gp_annual_standard`, `gp_monthly`; eight non-consumables `gp_program_1` to
`gp_program_8`; prices and localised tiers. Then upload the App Store Connect API key and in-app purchase key and
the Play service account to RevenueCat, and hand the ids over to be attached to the same packages and
entitlements. Also the owner's: the monthly price, the end of launch pricing, the upgrade credit, the refund and
commitment phrases (`body.reassurance`), real quotes (`body.quotes`), whether the launch price is kept at renewal,
and the real terms and privacy URLs (both currently point at the site's home page).

### For the device pass and the hand-back

- **The SDK key** (review should-fix 3): the dev `.env.local` holds a real iOS key and the iOS app has no
  products, so the screen reads `none` until the dev build's `.env.local` carries the Test Store app's public key
  (`list-app-public-api-keys` on `app79039dc970`, prefix `test_`) as `EXPO_PUBLIC_REVENUECAT_IOS_KEY`. Publishable;
  never on the production EAS environment.
- **A deferred purchase** (Ask to Buy) that lands with no paywall up opens no letter in this build (Rulings §4.5,
  row 51). Suggested: F4's customer-info listener calls `nav.purchased()` when access changes outside a running
  purchase. Unsettled; the owner decides.
- Everything of §12: a Test Store and then a sandbox purchase of the annual and of a one-shot; restore on a second
  device; Ask to Buy landing later; a lapsed subscriber meeting Upgrade; the store sheet over the soft layer; the
  soft offer's rise and slide back and whether 4 s feels right; that a scroll, a press on the note and the Feedback
  sheet each hold it off; VoiceOver landing on the headline (the 250 ms delay) and leaving Today out under the
  layer; the plan card's figure at large text sizes; `priceString` in another storefront (EUR) inside the CMS
  sentences. Also: the badge's ring and offset on the card's top edge, and Android's back during a purchase.

### Fix round 1 (code review 13)

| # | Finding | Fix |
| --- | --- | --- |
| 1 | The screen could sell one product while showing another, or sell with no price shown | `paywallModel` takes the credit form only when `variants.upgrade.price` shows `{upgradePrice}` and `variants.upgrade.cta` fills non-empty; else the whole annual form. When the annual form cannot be drawn whole (its figure or `body.cta`), the showing reads `none`: no plan, no main, no one-shot, no monthly, the way through. `otherOptions` is now `{ title, price, cta } \| null`, present only when the monthly line shows its price; the model takes `monthlyPrice` (the gap's template). A one-shot line needs its `{oneShot}` on screen. Seven model cases, each failing on the old model |
| 2 | `paywall_viewed` and `paywall_dismissed` counted twice | Both removed from the screen; the nav owns them. `close` runs at most once, so back during the soft layer's exit adds nothing |
| 3 | The upgrade's one-shot could offer a program already held | The model takes `held` (`entitlements.programs`); no one-shot line for a held program, on any variant. Model case |
| 4 | Held-off controls drawn as live | `GatedLink` in `parts.tsx`: half strength, no press, announced as a disabled link. The full form's close icon is the shell's frame and is left as it is |
| 5 | A second call could clear the busy state | Traced: not reachable from the screen today, as the reviewer says. The running call is now held in a ref set before the first await, checked first, and cleared only by the call that set it |
| 6 | Purchase and restore ignored `StoreOverride` | Both resolve `failed` under an override as under a fixture |
| 7 | `useStoreOffer` reads `none` after a failed refetch with good data cached | Not S6's: sent to the shell's builder |
| 8 | The written-price check missed ISO codes | `hasHardPrice` also knows ISO codes and `R$`-style signs on either side of a figure (cases "35 USD", "R$ 20", "USD35", "A$5"; not "P1Y", "3 USDA"). A template that carries a written price is never filled, so such a CMS line hides its slot at run time. Checking the copy held in Sanity itself belongs to the content check (`check:content`) and moves to integration |

`npm run check`: 671 pass.

### Wave 4 (parked N1)

- **A `none` says why** (re-review N1): `PaywallModel.noneReason` is `store` when the store has nothing (no offering,
  or no annual price in it) and `copy` when a healthy offering's copy cannot be drawn (no price token in
  `body.annualPrice`, an empty `body.cta`); null unless `none`. The screen shows the same way-through form (the
  `noOffering` lines and the close link) in both, and its Retry only for `store`. No new line. One case of 9 asserts,
  seen failing first. N2 (a price typed into raw CMS text) stays with `check:content`.

### Screen review fixes (review `2026-12-05-v1-app-build-screens-paywall-ending.md`)

| Finding | As built now |
| --- | --- |
| M2, "Most popular" while loading | `paywallModel` gives the plan no badge (`""`) until the offering is ready, so a launch offering's "Early access pricing" never replaces a standard badge on the card's tab (`model.check.mjs`, the loading case, seen failing first). The card keeps its 12 pt top room, so nothing moves when the badge lands |

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **N2 is held:** `check:content` rule B6 fails on a written price in any `paywallPage` string, so a price
  typed into CMS text is caught (wave 4).
- **The full-screen paywalls' close** was a 60 pt pill until `IconButton` passed `fit` (spec 05).
- **Copy:** `constants/copy-gaps/paywall.ts` is empty since wave 4's content pass; its lines are CMS fields
  (spec 04).
- **M6 / J3:** the dimensions' order is fixed in content by the studio import (ledger ruling 27); the app
  shows the old order until the `revision` dataset is written.

### Last fix round (the final review; 2026-12-06)

| Finding | As built now |
| --- | --- |
| M1, access open on an unread store (ledger ruling 31, narrowing M §4.7) | One pure decision, `storeAccess` (`hooks/store-rules.ts`, five cases): no key, `open`; the store's answer, `store`; before it, `loading`; the store unreadable, `open` only when a customer was ever read on this device (the device flag `gp:device:customer-cached`, set on every customer read and never cleared), else `unread`. `unread` holds nothing: stage 1 and the free slots are untouched, a locked stage's Locked card opens the paywall, which shows the store-trouble panel (`store.noOfferingTitle`, `noOfferingBody`) whatever the offering, with Retry reading the customer and the offering again; the soft offer does not arm. The profile mirror writes nothing for it. A build with no key keeps everything open, and says so once at start in development (`console.warn` from `configureRevenueCat`). Opening the paywall in that state still stamps `paywall_first_seen_at`, as any showing does |
| M4, a failed `logIn` at launch | `purchaserReady` is not held (that would leave access `loading`, and a paying user offline stuck). Instead a purchase or a restore first checks the SDK's app user id against the session's (`purchaserNeedsLogIn`, checked) and logs in again when they differ (`ensurePurchaser`); if that fails the press is `failed`, and if the log-in brings access the screen did not know of, the press ends as bought (restored) without buying again |
| The capture's frame 96, the soft offer's chip without pips | The soft offer's chip draws the four pips as launch and standard do, fed by the run (`lockedStage(done)`, the lab's own `stage` for every form): after action 1, stage 1 done and stage 2 current, as the lab's `programChipR1` draws frame 96. Replaces §4.2 row 2's "four stage pips on launch and standard only". The pips stay hidden from the screen reader (no copy for a "Stage N of 4" label) |
| The capture's "body scrolls under a pinned button" (frames 97 to 101, 104) | Not changed: the lab's paywall puts its button in `foot` on every form, and a live lab phone (`.r1phone.live`, 844 tall) scrolls `.body` under that pinned `.foot` exactly as the app does; the stills only look like one scrolling page because a still phone grows to its content's height. `planCardR1`'s own comment says the button "is pinned in the foot" |
