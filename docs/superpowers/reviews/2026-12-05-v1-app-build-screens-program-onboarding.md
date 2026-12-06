---
name: v1 app build screens review, program / onboarding / account
description: Frames 27 to 63 (light and dark) of the v1 app build read against the v1-revision lab stills, the slice specs 08, 09 and 10, and the copy. 1 critical, 4 important, 10 minor, plus a capture fault that hides the dark program screen.
---

# Screens review: the program screen, onboarding, account and sign-in

5 December 2026, worktree `feat/v1-app`. Frames from `docs/design/screenshots/`, lab stills from the
lab-stills set. Skipped as instructed: 34, 35, 36 (known broken), 60, 61 (do not exist). Every other
light frame was read with its lab still (33, 37, 50, 62, 63 have none); dark frames read in full:
27 to 33, 37, 38, 40, 44, 48, 51, 53, 55, 57, 59; the rest of the dark set (39, 41 to 43, 45 to 47,
49, 50, 52, 54, 56, 58, 62, 63) was checked on a contact sheet against its light finding.

**One finding applies to every frame and is not repeated in the table: I1 (line heights).**

## Verdict per frame

| Frame | Verdict |
| --- | --- |
| 27 program · locked form | 1 (M1) |
| 28 program · strained | 1 (M1) |
| 29 sheet.other-programs | 2 (I3, M1) |
| 30 program · another one picked | 1 (M1) |
| 31 program.live | 2 (M2, M3) |
| 32 program.live · stages locked | 2 (M1, M3) |
| 33 program.live · mid stage 1 | 3 (M1, M2, M3) |
| 37 sheet.other-programs · locked rows | 1 (M4) |
| 38 welcome | 3 (M1, M5, M6) |
| 39 setup · nothing set | 3 (**C1**, M1, M3) |
| 40 setup · all three set | 3 (**C1**, M1, M3) |
| 41 setup · typing the years | 3 (**C1**, M1, M3) |
| 42 intro | 4 (M1, M3, M5, M7) |
| 43 question · no answer yet | 3 (M1, M3, M8) |
| 44 question · answered | 3 (M1, M3, M8) |
| 45 question 13 · the blind spot | 3 (M1, M3, M8) |
| 46 free-text · empty | 3 (M1, M3, M9) |
| 47 free-text · typed | 3 (I2, M1, M3) |
| 48 results · thriving | 2 (M1, M5) |
| 49 results · strained | 2 (M1, M5) |
| 50 results · drifting | 2 (M1, M5) |
| 51 results · analysis being written | 2 (M1, M5) |
| 52 results · fallback | 2 (M1, M5) |
| 53 program · locked form (onboarding) | 2 (M1, M3) |
| 54 program · strained (onboarding) | 2 (M1, M3) |
| 55 sheet.other-programs (onboarding) | 2 (M3, M4) |
| 56 program · another one picked (onboarding) | 2 (M1, M3) |
| 57 account | 1 (M1) |
| 58 account · not an email | 2 (M1, M10) |
| 59 sign-in | 1 (M1) |
| 62 account · saving failed | 2 (I4, M1) |
| 63 sign-in · no account | 2 (M1, M10) |
| dark 27 to 33 | not judgeable: captured in the light scheme (see "Capture fault") |
| dark 37, 38, 44, 48, 51, 53, 55, 57, 59 | as their light frames; nothing dark-specific |
| dark 39, 40, 41 | C1 as light |
| dark 47, 62 | I2, I4 as light |

## Capture fault (not graded, but it blocks the dark review)

**Every `dark-` frame from 20 to 36 is drawn in the light scheme** (pink canvas, dark status bar;
written 21:21 to 21:23). Dark 37 onward is dark. Mean luminance of the top band: dark 01 to 18 ≈ 27,
dark 20 to 36 ≈ 231 to 244, dark 37 ≈ 21. So the dark program screen (locked form, live form, the
sheet over the form) has not been seen at all. Recapture dark 20 to 36.

## Critical

**C1. 39, 40, 41 and their dark twins: the Together-for steppers are broken; the user cannot see or
set how long they have been together.** Each `NumberStepper` card runs from under "Together for"
down behind the foot (~250 pt tall instead of the lab's ~84 pt); its minus and plus are stretched
into pills the height of the card; the figure ("0", "2", "9", "12") and the unit ("years",
"months") are not drawn anywhere. The lab: two 84 pt cards side by side, 40 pt round minus and plus,
the figure in `stepperFigure` with the unit under it, muted "0" when unset (39), the focused card
ringed while typing (41). Path: `onboarding/steps/setup-step.tsx:46-71` → `ui/number-stepper.tsx:52-100`
→ `ui/stepper-button.tsx:75-90` (face `h-[40px] w-[40px]`, `self-center`, yet drawn full height) and
`ui/typed-field.tsx:69-136`. Not found by reading: the stepper's own classes ask for the right sizes,
so the layout goes wrong at run time. One candidate: setup passes `labels.done`, so the iOS Done
bar's `InputAccessoryView` is rendered as a child of the field's `Pressable`
(`typed-field.tsx:120-135`); the clock steppers on other screens do the same, so check their frames
too. Fix: get the stepper to lay out as its classes say, then check 39 to 41 again.

## Important

**I1. Every frame: text runs at the font's natural line height, not the role's.** `body` is asked for
at 16/24 (`components/themed-text.tsx:37`) and draws at ~19.7 pt line to line. Measured at full size
on 27: the reason card's two lines are 59 px apart (19.7 pt) against the lab's 72 px (24 pt); the
stage intent 57 px against 72 px; `meta` (13/18) 45 px against 53 px. The same on the analysis card
(48 to 52), two-line options (45: ~19 pt against 22), the account body (57). Every paragraph is
visibly tighter than the lab, and every screen ends shorter than the lab's. The `leading-[…]` class
is not reaching the native style (`cn` keeps it: the type string puts `text-[16px]` before
`leading-[24px]`, so twMerge's font-size/leading conflict is not the cause). Fix: find why NativeWind
5 preview drops arbitrary `leading-*` on `Text` and `TextInput` (or set `lineHeight` in a style from
the scale), then recheck one frame per role. Probably the same on frames outside this area.

**I2. 47 (and dark): the typed answer is out of register with the paper.** In the `LinedField`, the
second line ("it was when we first met.") sits ~20 pt under the first and crosses the rule; the
rules are 33 pt apart. The lab sets each line on its rule (`objectType.linedInput` 17/33). 46's
placeholder also sits ~5 pt high. Same cause as I1, on `ui/lined-field.tsx`'s `TextInput`; here it
breaks the paper outright, and every other lined field (notes, the letter) shares it.

**I3. 29: the frame shows the plain locked form with no sheet.** The scenario mounts the sheet open
(`dev/scenarios/program.tsx:203`, `sheet` → `useState(true)` at line 74); 37 (the same `Sheet`, no
`ProgramScreen` beside it) and 55 (the onboarding host) both show their sheet. Either the capture
missed it or the sheet closed itself on mount: `components/sheet.tsx:82-84` calls `onClose` when
`open && !here`, which would do exactly this if the region check fails beside a `ProgramScreen`.
Recapture first; if it repeats, the "See other programs" press on the program screen is suspect too.

**I4. 62 (and dark): after a failed save, the whole sign-up form still looks live.** Apple, Google,
the email field, Continue with email and "Already have an account? Sign in" are drawn at full
strength under the notice "You're signed in, but your answers didn't save. Try again." and its Try
again button. They are inert (`account/account-form.tsx:41,65` `pointerEvents="none"`;
`account/account-step.tsx:226`) but nothing says so: no dimming, no
`accessibilityState={{ disabled: true }}`, so a sighted user taps dead buttons and a screen-reader
user hears five live controls for an account they already have. Spec 10 §4.3: "Nothing else on the
form is live (the user is already signed in)". The same holds while any request is out (`linking`,
`reading`, `enrolling`). Fix: in `enrolFailed` hide the form's controls (keep head, notice and Try
again), or dim them to the disabled opacity and mark them disabled; while a request is out, mark the
non-spinning controls disabled.

## Minor

**M1. No rule above the pinned foot (27 to 33, 38 to 59, 62, 63).** The lab draws a 2 pt
`--border` rule and 10 pt of padding above every foot (`v1-revision-lab.css:72`, `.r1phone .foot`).
`ScreenShell`'s footer (`onboarding/screen-shell.tsx:134-140`) draws neither, so the scroll is cut
mid-tile with no edge (most visible on 53, 54, 56, where stage 2's tiles are sliced by the free
block). On the locked form the foot's gaps are also 12 pt (spec 08 §4.3) against the lab's 4 pt, and
See other programs sits ~34 pt below Start's centre against ~25 pt. Fix: add
`border-t-2 border-border dark:border-border-dark pt-[10px]` to the footer view.

**M2. 31, 33: the current tile.** The app draws the face with a dark `action-ledge` edge, a 3 pt
canvas gap and a 3 pt `action-face` ring outside the tile, lifted 4 pt. The lab still (31, slot 8,
full size) draws the face flat on the row's baseline with a ~3 pt soft lavender edge and no gap
ring. Spec 05 asked for the ring wrapper (`ledge.css:290`); the still shows the r1 override, and the
lab as built wins. `ui/stage-tile-look.ts:55-56`.

**M3. The back icon stands on a slab** (31 to 33, 39 to 47, 53 to 56): a white disc on a 4 pt pink
edge; the lab's `.iconbtn` is a flat white (dark: card) disc. Shared `ui/icon-button.tsx`.

**M4. Sheets carry a pinned close (X)** (37, 55): the lab's `sheetR1` (`parts.js:346`) has the
grabber, the title and the content, no close; `components/sheet.tsx` takes its anatomy from the
older `keptSheet`. Shared; affects every sheet.

**M5. Dimension order** (38's ring, 42's picker, 48 to 52's spider): the app goes presence,
expression, initiative, curiosity, reliability, resilience; the lab's `DIMS` (`tokens.js:147`) and
CLAUDE.md go presence, expression, initiative, resilience, curiosity, reliability. All three draw the
config's order, so the `appConfig.dimensions` order the gallery loads (and maybe the CMS's) differs
from the lab's. Fix in the content, not the code.

**M6. 38: Welcome sits ~77 pt lower than the lab** (ring top at ~147 pt against ~70 pt; title
~493 pt against ~440 pt), leaving ~135 pt above Get started against the lab's ~200 pt; the hexagon's
lines are fainter than the lab's.

**M7. 42: the two facts** ("4-6 minutes", "No wrong answers") are `meta` 13/18 muted
(`steps/intro-step.tsx:27,31`); the lab's `.metax` is 14/18 Medium in the content colour
(`ledge.css:232`).

**M8. 43 to 45: option labels** are `body` 16 Regular, SemiBold when picked
(`onboarding/inputs/option-row.tsx:44-49`); the lab's `pick` is `.t-label` 16/22 Medium in both
states (`v1-revision-lab.js:215`).

**M9. 46: Skip** is the accent `Link` (`onboarding/onboarding-hud.tsx:68-70`); the lab's is the
quiet link (`.r1links`: muted, 15/20 SemiBold), as See other programs and the account's sign-in link
already are. Fix: `tone="quiet"`.

**M10. 58, 63: the error line under the email field** carries an alert icon and sits ~8 pt under the
field; the lab's is a plain danger line ~20 pt under it (`account/field.tsx`, the email error row).

## Declared departures seen

- Apple's button is the native one (57 to 63): pure black in light, pure white in dark, Apple's own
  type, against the lab's navy / tinted white in Gabarito (`ui/apple-button.tsx:14-18`; spec 10
  "Apple draws its own label").
- The spider's outline in dark is `action-face` lavender against the still's deeper indigo (spec 05,
  the dark stroke rule).
- Live rows speak an effort word without drawing one; the locked form's scroll-to-top by remount
  (spec 08 As built).

## Not findings

- No tab bar on the live form (31 to 33): the gallery draws none on any frame.
- 27 to 30 and 57 to 63 have no top row with Back: the gallery renders them bare; in the app the
  onboarding HUD draws it (53 to 56 show it, as the lab).
- Copy: every visible line on these frames matches the lab and the fallbacks word for word (program
  screen, free block, setup, intro, questions, results, account, sign-in, the three error lines and
  the save-failed notice); no `{…}` left; no em dash in the onboarding, account or program copy gaps.

## For the device pass

- C1 again on a device once fixed: the number pad and its Done bar over the setup screen (41).
- The other-programs sheet's rise in the program context (29) and in onboarding; the swap fade on a
  pick (30, 56).
- Welcome's ring landing and glow; the quiz's one-tap advance (350 ms) and the card swap.
- The account step's keyboard footer, the code screen's autofill, and VoiceOver on I4's form.
