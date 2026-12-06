---
name: v1-app-build-code-review-17-fix-waves
description: Code review of the four fix waves that closed the v1 rebuild on feat/v1-app (runtime fixes, fix A, fix B, the line-height pass; 40 commits, 81 files) against the four screen reviews, the kit contract (spec 05) and the slice specs. Read before a fix round on stat-tiles.tsx, the Me sheets' danger links, letter-write.tsx's envelope measurement, full-screen-frame.tsx's footer rule, or the global.css leading-* rule.
---

# Code review 17: the fix waves

Package: `scratchpad/final/fix-waves.diff` (commits `74f5665` to `3b411b3`). Read: the whole diff, the four screen
reviews (`2026-12-05-v1-app-build-screens-*.md`), the four builders' reports (runtime fixes, fix A, fix B, line
heights), `CLAUDE.md`, and the tree around each hunk where the context was not enough (`Ledge`'s `fit`,
`ScreenShell`, `FullScreenFrame`, `LinkRow`, `ThemedText`, the other `FieldError`, the paywall `PlanCard`'s badge,
`import-revision.ts`'s planner, react-native-css's `line-height.js`/`units.js`). I did not run the app or any check.

## Verdicts

**Spec compliance: passes with two fixes.** The fixes do what their findings asked. The line-height root cause is
fixed in one place, and the fix is sound: both sides of `calc(Npx / 1em)` read the same `__rn-css-em`/`__rn-css-rem`
fallback, so the px value comes out unchanged whatever font size is resolved. The check guards it at every role and
every `leading-*` in `src`. The studio reorder is idempotent, keeps `_key`s, is reported honestly in the dry run, and
is covered by the canonical `same()` diff, so it is patched only when the order differs. J3 checks the right thing.
Two binding rules break. The Me stat row loses its content under large text (I1). The two danger links say nothing
about their state while their request runs (I2).

**Quality: good.** The new checks are pure, each was seen failing first, and each guards a real class of runtime
fault (`native-style-mapping`, `worklet-defaults`, `ledge-fit`, `line-height`). The measured-layout code in the
ending reads its values on layout and in handlers, never during render. What is left is small: an unused prop, an
unread model field, a sibling the error-row fix did not reach, and a footer rule that outlives its footer.

Counts: Critical 0, Important 2, Minor 7. Cannot verify from the diff: 10.

## Critical

None.

## Important

### I1. The Me stat row overflows and squeezes out the focus tile at large text sizes

`good-partner/src/components/ui/stat-tiles.tsx:35` and `:49` (fix B, `6340cdd`, Me review I1).

**What is wrong.** The first two tiles are now `flex-none`, so each is as wide as its content. Each label is now
`numberOfLines={1}`, so its content width is the label's whole width on one line. The `meta` role has no
`maxFontSizeMultiplier` (`themed-text.tsx`; only the figures cap at 1.2), so the labels grow with Dynamic Type
without limit. Nothing lets the first two tiles shrink. The third tile is `min-w-0 flex-1`, so it gets whatever width
is left, down to zero. Before the fix every tile was `flex-1` and a long label wrapped.

**Failing scenario.** On a 390 pt phone at an accessibility text size (AX3 or above), "Actions done" in `meta` is
about 200 to 250 pt on one line. The navy card's inner width is about 310 pt. Tile 1 alone fills it. Tile 2 ("This
week") runs past the card's edge. The focus tile (token and name) gets 0 pt and disappears. A long localised or
CMS-edited label does the same at the default size.

**Fix.** Keep the lab's sizing, but cap it. Give the tile labels the figures' `maxFontSizeMultiplier={1.2}` (the row
is a fixed-size navy object, as the figures are). Also let the auto tiles shrink (`shrink min-w-0` instead of
`flex-none`) so that an overlong label truncates instead of pushing its neighbours out. Alternatively, past a measured
width, fall back to the old equal `flex-1` tiles with wrapping labels. Add a case to `stat-tiles-layout.check.mjs` if
the fallback becomes a rule.

### I2. The danger links in the sign-out and delete sheets announce no state while their request runs

`good-partner/src/components/me/delete-account-sheet.tsx:66`, `good-partner/src/components/me/sign-out-sheet.tsx:60`
(fix B, `44d5361`, Me review I4).

**What is wrong.** The destructive action moved from `<Button loading={pending}>` to a `Link tone="danger"` inside a
`View pointerEvents="none"` faded to 0.5. The old button showed a spinner and announced itself busy. The link does
neither. A screen reader still reads "Delete my account, button" as an enabled control, and a double-tap does
nothing, with no feedback. A sighted user sees only a faded word for as long as the deletion takes, with no sign of
progress. This breaks the binding rule that every control carries its accessibility state. `Link` gained a `disabled`
prop in the same wave (fix A, `a365741`), which sets `accessibilityState.disabled` and the 0.5 dim itself, but these
sheets do not use it.

**Failing scenario.** VoiceOver is on. In the Me tab, the user opens Delete my account and double-taps the red link.
The sheet locks and the request runs for several seconds. Focus stays on the link, which is still announced as an
enabled button. A second double-tap is silently swallowed. The same happens in the unconfirmed-email sign-out sheet.

**Fix.** Pass `disabled={pending}` to the `Link` and drop the wrapper `View` (do the same for the quiet Cancel link at
`sign-out-sheet.tsx:73`, which already used the wrapper pattern). If the spec wants progress shown, as the button
showed it, add a busy state: `accessibilityState={{ disabled, busy }}` on `Link`, plus a small spinner or an
`accessibilityLiveRegion` line.

## Minor

### M1. The pinned footer's rule stays when the letter is sealed

`good-partner/src/components/shell/full-screen-frame.tsx:114` (line heights, `cac61c3`) with
`good-partner/src/components/ending/letter-write.tsx` (`foot`).

`FullScreenFrame` draws the 2 pt rule on its own footer container. `LetterWriteContent` fades only the footer's
contents (`chromeStyle` on the inner `Animated.View`). The container and its rule stay. In the sealing and sealed
states the screen is the lab's `full bare` `mid`, which has no foot. What you see instead is a lone hairline across
the screen above an empty band, under the envelope that `be5c755` centres on the screen. Fix: let `FullScreenFrame`
take a `footerHidden`/`bare` flag (or an animated opacity for the rule) that `LetterWriteContent` sets when
`phase !== "writing"`. Check other `FullScreenFrame` users whose foot fades for the same thing.

### M2. `Link`'s `external` prop has no caller

`good-partner/src/components/ui/link.tsx:21`. The line-height report says terms and privacy use it, but they are
drawn by the paywall's `LegalRow`, which has its own `Pressable` and its own `external` flag. No `<Link external>`
exists in `src`. Either remove the prop, or record in spec 05's `Link` row that it is there for the first URL link.
As it stands it is an unused API with a comment describing a use that does not exist.

### M3. `stats.week` is computed but no longer read

`good-partner/src/components/me/me-model.ts:54`, `:137`, `:144`; `good-partner/src/components/me/identity-card.tsx`.
`IdentityCard` now draws `weekParts` only. `week` survives in `MeModel`, in `IdentityCardProps` and in the check, but
no UI reads it. Drop it, or use it as the tile's `accessibilityLabel`. The tile currently reads its nested text runs;
a single "3 of 5, This week" label would be steadier across screen readers than three spans.

### M4. The error-row fix reached the account fields but not the setup fields

`good-partner/src/components/onboarding/inputs/field.tsx:117` (sibling of `onboarding/account/field.tsx`'s
`FieldError`, `7ba8eee`). The account form's error row is now the lab's `.fielderr`: a plain danger `meta` line with
no glyph, 12 under the field (8 under the code). The setup step's number input still uses the other `FieldError`,
which has the warning glyph and sits 4 under. If the lab's setup error is the same `.fielderr`, which is likely
because it is one class, the two now disagree on screen. Confirm against the lab, then share one `FieldError`, or
fix the sibling to match.

### M5. The quiet Skip link in the onboarding HUD footer takes the footer's whole width

`good-partner/src/components/onboarding/onboarding-hud.tsx:72` (`ebdfc3b`). Everywhere else a quiet link sits in a
`LinkRow` (`flex-row justify-center`), so it is as wide as its word plus its slop. Here it is a direct child of a
column `View`, so the `Pressable` stretches across the footer and is 40 tall. A tap anywhere in that band, including
beside the word, skips the free text. Wrap it in `LinkRow`, as the account form and the program foot do.

### M6. The ending now imports its date format from the Me slice

`good-partner/src/components/ending/letter-return.tsx:4` (`46a2aec`). `longDate` moved from a local helper to
`@/components/me/me-model`. That makes the ending depend on the Me tab's model module. It also changes the locale
from the device's to a fixed `en-GB`, which matches Me and is the lab's form. Fix: move `longDate` to a shared
formatter (`@/utils/loop/time` or `@/utils/content/format`) used by both. That keeps the two dates the same without
one slice reaching into another.

### M7. Two of the new guards have known blind spots worth one line each

- `good-partner/src/components/worklet-defaults.check.mjs`: `topLevelDefault` skips any `=` inside brackets, so a
  destructured default (`function f({ ms = Motion.duration.fast }: O) { "worklet"; … }`) is not reported. That is
  the same runtime fault as the one this guard was written for. Extend it to object and array patterns, or say in its
  doc comment that it does not catch them.
- `good-partner/src/components/ui/ledge-fit.check.mjs` sees only a `self-*` class written on the `<Ledge>` tag. It
  misses a self-alignment passed through a forwarded `className` prop or set in `style={{ alignSelf }}`.
  `native-style-mapping.check.mjs` states its equivalent limit ("the class strings must sit inside the element's
  tag"). This one should too.

## Cannot verify from the diff

1. **The card flip at rest** (`today/action-card.tsx`, `flip-turn.ts`). The fix assumes the read face goes flat with
   `rotateY: 0deg`. The transform still includes `{ perspective }`, which on iOS sets `m34`, and Core Animation may
   still render the layer on its 3D path. Check frame 12 for crisp text. Also check a real flip as the spring settles
   around 1: the switch between `{card: 180.x, back: 180}` and `{0, 0}` should show no jump. If text is still soft,
   drop `perspective` from the transform when settled as well.
2. **The sealed envelope's rest on Android** (`letter-write.tsx:94`, `:101`). `shift` mixes
   `useWindowDimensions().height` with `measureInWindow`. Under Android edge-to-edge (SDK 56) the window height and
   the measure's origin may disagree by the status bar or navigation bar, which would put the envelope off-centre by
   half of it. Check on an Android device with gesture and three-button navigation. A safer basis is the frame root's
   own `measureInWindow` (or `onLayout`), not the screen.
3. **Sealing with the keyboard up or the card scrolled.** `aim()` measures at the press, while the keyboard is still
   up, and again on the body's `onLayout` as it goes down. `cardStyle` reads `travel` every frame, so the second
   measurement changes the fold's target mid-fold. If the scroll view's offset is clamped after the body grows, the
   card can jump, or land off the envelope. Watch: write a long letter, scroll to the end, press Seal with the
   keyboard up. If it jumps, freeze `travel` after the last measurement before `t` passes a small value, or move it
   there with `withTiming`.
4. **The opened note's rise** (`letter-return.tsx`). The travel scaling multiplies the bounce spring's overshoot by
   `travel / OPEN.note.y`, roughly 4 to 5 times on a tall phone. Judge whether the note overshoots its rest in the
   stack visibly (the fix B report flags it too).
5. **Single-line text inputs with real line heights** (email, code, setup number input). Before `6b7cc2d` their
   `leading-[24px]` and similar were dropped. Now they apply. On iOS, `lineHeight` on a single-line `TextInput` is
   known to push the text and placeholder off vertical centre. Check frames 57 to 63 and the setup years field, with
   text and with the placeholder.
6. **Android line heights in general.** This is the first time any `leading-*` has reached Android. Check text
   centring in fixed-height pieces (buttons, pills, stage tiles, stat figures). Also check the lined and letter fields,
   where `INPUT_DROP` is 0 because it was never measured on Android.
7. **Roles tighter than the font's natural 1.2em** (for example 26/28 and 22/26 Black figures, the week tile's
   26-in-28 nested run). Check that glyph tops and descenders are not clipped on either platform, now that the
   tighter height is real.
8. **`INPUT_DROP` under Dynamic Type** (`lined-field.tsx`, `letter-field.tsx`). The drop is calibrated at 1x (6.3
   and 6). Leading scales with the text, so at larger sizes the words sit off the rules again. The rules are fixed at
   33 and 34 anyway, so decide whether these fields should cap `maxFontSizeMultiplier`, or whether misregistration at
   large sizes is acceptable.
9. **The Me letter sheet in dark** (`letter-sheet.tsx`, `LetterPaper ground="sheet"`). Check the themed card, rules
   and ink against the lab's dark frame 67. Also check that the sheet header's question and date wrap clear of the
   close button.
10. **The Today card back with a long first citation** (`source-forms.ts`, `action-card.tsx`). The sources line now
    wraps, so the back can be several lines taller than the front. Check that the card's height change at the
    half-flip (`showBack`) does not jump the footer, and that the back still fits above the fold on a 375 pt phone.
