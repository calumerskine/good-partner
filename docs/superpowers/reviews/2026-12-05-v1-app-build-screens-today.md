---
name: v1 app build, screen review, Today and its sheets
description: Frames 01 to 26 (light) and their dark twins, read against the v1-revision lab stills, the slice-07 spec's As built, and the copy. Frame 19 skipped (known crash, fixed elsewhere). 2 critical, 4 important, 7 minor; dark 20 to 26 were captured in light and need a recapture.
---

# Screen review: Today and its sheets (frames 01 to 26)

Read on 2026-12-05 from `docs/design/screenshots/` (iPhone 17e, 1170 x 2532) against the lab stills
(`lab-NN-…png`), slice 07's spec and its "As built", and the copy fallbacks
(`good-partner/src/constants/copy/generated.ts`). Frame 19 was skipped by instruction. Frame 17 has
no lab still. Every light frame but 19 was read; dark 01, 02, 07, 13 and 18 were read; **dark 20 to 26
are light frames** (the ground at the bottom left is `#FEF5F7`, the light canvas, and the status bar
is dark ink), so their dark form could not be reviewed. They were captured after 19, the frame that
crashes; the capture most likely lost its dark scheme on the relaunch. Recapture them once 19 is fixed.

File paths below are under `good-partner/src/` unless they start with `docs/`.

## Verdict per frame

| Frame | Verdict |
| --- | --- |
| 01 today.waiting | 3 findings (I-1, I-2, m-1) |
| 02 today.active | 3 (I-1, I-2, m-1) |
| 03 today.active · reminder set | 3 (I-1, I-2, m-1) |
| 04 today.closed | 2 (I-1, I-2) |
| 05 today.carried-over | 4 (I-1, I-2, m-1, m-2) |
| 06 today.first-time | 3 (I-1, I-2, m-1) |
| 07 sheet.when | 2 (I-1, I-2) |
| 08 sheet.later-today | 2 (I-1, I-2) |
| 09 today.active · notifications refused | 3 (I-1, I-2, m-1) |
| 10 sheet.swap | 2 (I-1, I-2) |
| 11 today.waiting · after a swap | 3 (I-1, I-2, m-1) |
| 12 card.back · why this works | 6 (I-1, I-2, I-3, m-1, m-3, m-4) |
| 13 today.locked | 2 (I-1, I-2) |
| 14 today.waiting · action 6, after the letter | 3 (I-1, I-2, m-1) |
| 15 today.waiting · the second program | 3 (I-1, I-2, m-1) |
| 16 today.program-complete | 3 (I-1, I-2, m-5) |
| 17 today.pending | ok (no lab still) |
| 18 today.done | 3 (I-1, I-2, I-4) |
| 19 today.done · the stamp | skipped (known crash) |
| 20 sheet.feedback · feeling | 3 (C-1, I-1, I-2) |
| 21 sheet.feedback · reaction, with a note | 3 (C-1, I-1, I-2) |
| 22 today.done · with a note | 5 (C-2, I-1, I-2, I-4, m-6) |
| 23 today.done · stage end | 3 (C-2, I-1, I-2) |
| 24 today.one-more · dealt | 3 (I-1, I-2, m-1) |
| 25 today.done · two today | 3 (C-2, I-1, I-2) |
| 26 today.done · next is vulnerable | 3 (C-2, I-1, I-2) |
| dark 01, 02, 07, 13, 18 | I-1 and I-2 (dark corner too); otherwise right tokens, no light surface left |
| dark 20 to 26 | not reviewable: captured in light |

m-7 (link role on actions) applies to every frame with the quiet links and is not counted above.

## Critical

**C-1, 20 and 21 (and their dark twins): the Feedback sheet is not on screen.** Both frames show
the Done card alone on an empty ground: no sheet, no scrim, and (because `revealed` starts false
when the seed is `sheet: "feedback"`, `components/today/today-region.tsx:92-94`) no score strip, no
tomorrow line, no One more today. The lab has the sheet up over the dimmed Done screen: "How do you
feel now?" with Lighter / Clearer / Not sure yet, then Add a note · Skip (20); "How did they react?"
with They smiled selected and the note field holding "She read it twice, then sent back a photo of
her lunch." (21). The seed is set (`components/dev/scenarios/today.tsx:276-291`,
`render: today({ sheet: "feedback" })`); `useTodayFlow` starts with `sheet = seed.sheet`; the
sheet's `open` is `flow.sheet === "feedback" && completion !== null`
(`components/today/feedback-sheet.tsx:40`), and a completion exists (the Done card shows its
celebration line). So something between the seed and the `Sheet` drops it. I could not trace it from
the source, and it is not in the capture run's list of seven runtime defects (ledger, 22:30). The
other seeded sheets (07, 08, 10) do rise. Why critical: if the live path (`useBeat` → `onFeedback`
→ `flow.feedback.open`) fails the same way, every Did it ends on a Done screen stripped of
everything after the card, with nothing to close and the Feedback never asked. Fix: reproduce on
the simulator from the gallery and from a real Did it, fix, recapture 20 and 21.

**C-2, 22, 23, 25 and 26: the charts on Done stay undrawn.**
- 23 (stage end): the stage moment's card holds only the dashed start shape. No web, no axis
  names, no scores, no current shape. The lab draws the full 290 chart with its six labelled scores
  and the shape over the dashed ghost.
- 22, 25, 26: the score strip shows the dots but no shape, and the delta reads "61 →" (or
  "62 →") with no new score. The lab shows the shape and "39 → 40" in the success green.

This is not a capture caught mid-play. The light and dark captures of 22 and of 23 were taken almost
two hours apart, and their lower halves are identical to the pixel (`magick compare` AE 0). Frame 18
has the same step key (Resilience 61 → 62), and its strip is complete, in light and in dark. So the
play starts and is then left at its first frame, or never starts. Two places to check first, both in
`components/ui/spider.tsx`:
- the play effect (about lines 206-274) records `started.current.step/draw = key` before it
  animates, and `spiderPlan` returns `"none"` for a key already started
  (`components/ui/spider-geometry.ts:125`). If the unmount cleanup (about line 276, which cancels
  every value) runs and then the effect runs again on the same instance (React's development double
  effect run, or a remount that keeps the ref), the values stay at 0 for good;
- `ScoreDelta`'s own `play`/`delay` (`components/ui/score-delta.tsx`), which stalls at the same
  moment, so the cause may be shared above both (the `play={revealed}` they are given in
  `components/today/done-body.tsx`).

Why critical: the stage moment is the once-a-stage reward, and on a real device the user would see
an empty white card where the chart should be. Fix: find the stall and make every interrupted play
land at its end (never rest at the start). Then recapture 22, 23, 25 and 26.

## Important

**I-1, every frame with body text; measured on 01, 05, 06 and 12: line heights render at the
font's natural height, not the type ramp's.** In the card body in 01, lines are 57.5 px apart
(19.2 pt) in the app against 72 px (24 pt) in the lab. The glyphs are the same size (the same line
is 293 pt wide in both). The stage intro is the same (19.5 pt against 24 pt), and so is the card
title (24 pt against 26 pt). The code asks for `leading-[24px]` (`components/themed-text.tsx:37`,
body; `:34`, subhead 26), and `cn` keeps the class (checked with tailwind-merge: the type classes
survive the merge), so the line height is lost at the style layer (NativeWind 5 preview /
react-native-css), not in `ThemedText`.

Effects on Today:
- the action card is about 95 pt shorter than the lab's (in 01 its bottom edge is at about 590 pt
  against the lab's 687 pt);
- that leaves a blank band of about 90 pt between the card and the button, where the lab has
  about 34 pt;
- every paragraph reads cramped.

This is almost certainly app-wide. To confirm it, log the resolved style of one
`ThemedText type="body"`. Fix it at the style layer, or give the ramp an explicit `lineHeight` per
role in `typeClasses`. Recheck I-4 afterwards, because everything grows by about a fifth.

**I-2, every Today frame (01 to 16, 18 to 26), light and dark: the corner piece is the wrong
colour.**
- Light: the corner piece is periwinkle blue `#BBCFFF` on a `#98B0EB` ledge. The lab's is
  lavender `#D3CBF2` (sampled at the same point). The lab's `.r1corner`
  (`docs/design/ledge/ledge.css:582`) is `color-mix(indigo-face 38%, canvas)` on a ledge of
  `color-mix(indigo-face 72%, canvas)`.
- Dark: the app has `#242241` on `#3D3A60`; the lab has `#3D3C69` on `#6A65AF`. The app's piece
  is darker and loses its lavender ledge.

The app uses `bg-action-soft` / `bg-action-soft-ledge` (`components/table/deck.tsx`, the two inner
Views; `global.css:98-99, 104-105`). "As built" difference 2 says these are the lab's colours, but
they are not. In light, the blue sits beside the lavender "I'm on it" button and the lavender
current tile, and reads as a second accent. The component's own doc comment calls it "a lavender
piece". Fix: add corner tokens with the lab's mixed values, light and dark. `action-soft` is used
elsewhere (the effort meter, the card back), so leave it alone.

**I-3, 12: the card's back face is drawn soft.** Its text is anti-aliased like a scaled bitmap.
Compare "Continuing to function…" with the crisp front-face text in 01. At rest, the flipped card
still carries `perspective` plus `rotateY(180deg)` on the flipping container, and again on the back
face (`components/today/action-card.tsx:165-180`), so the face being read sits in a 3D-transformed
layer. Fix: once the flip settles, give the container and the back face an identity transform (the
two 180° turns cancel) and keep only the opacity swap. Put the turn back only while it is turning.

**I-4, 18 and 22: what comes after Done's blocks is below the fold.**
- In 18, the frame ends with One more today's ledge at about 787 pt, and "Add a note" is under it,
  off screen.
- In 22, the note card is the last thing visible. Tomorrow's line, One more today and everything
  after them are below the fold.

The lab shows them at rest: Add a note under the button in 18; tomorrow's line and One more today
in 22. The tail (`components/today/done-body.tsx`, the `tail` block, `mt-auto`) follows the content,
as 07 §4.10 item 6 says ("on a longer one it follows the line"). But the page is not visibly
scrollable, and the gallery has no tab bar; with the tab bar, the button itself would sit partly
under it. Fix: pin the tail as Done's footer, as the card body pins its controls, or tighten the
blocks above. Check again after I-1.

## Minor

**m-1, 01 to 03, 05, 06, 09, 11, 12, 14, 15, 24 (every body with pinned controls): the footer has
no hairline.** The lab's `.r1phone .foot` has `border-top: 2px solid var(--border)` and 10 pt of top
padding (`docs/design/ledge/v1-revision-lab.css:72`). The app's footer View
(`components/onboarding/screen-shell.tsx:134-140`) has neither, so the card and the controls float
on one ground. Fix: `border-t-[2px] border-border dark:border-border-dark pt-[10px]` on that View,
or on Today's alone if onboarding must stay bare.

**m-2, 05: the carried-over line is styled differently.** "Still here when you're ready." is
centred, muted and regular 16 in the app. The lab has it left-aligned, in the content colour, at
600 15/22 (`.r1phone .aboveline`, `v1-revision-lab.css:77`). Source:
`components/today/card-body.tsx`, the `carried` `ThemedText` (`type="body"`,
`text-center text-content-muted`). Fix: left-aligned,
`font-gabarito-semi-bold text-[15px] leading-[22px]`, content colour.

**m-3, 12: the sources line is cut short.** It reads "Gottman & Silver (1999) +1". The lab shows the
first citation whole: "Gottman & Silver (1999) on maintaining positive interactions during conflict
+1" (`docs/design/ledge/parts.js:310`, `a.src.split(";")[0]`). The app cuts each citation at its
year (`components/today/source-forms.ts`, `sourceShortForms`, ported from master) and holds the line
to one row (`action-card.tsx`, `numberOfLines={1}`). Either draw the first citation whole and let
it wrap, as the lab does, or declare the short form.

**m-4, 12: "Back to the action" is in the wrong colour.** The app draws it in the accent indigo
(`text-accent`, icon `accent`). The lab draws it in the content colour, dark ink, with the same
icon (`action-card.tsx`, the last row of the back face). Fix: `text-content dark:text-content-dark`,
and the content colour for the icon.

**m-5, 16: the chart's axes run in a different order.** Clockwise from the top, the lab has
Presence, Expression, Initiative, Resilience, Curiosity, Reliability (the order of D and of
CLAUDE.md). The app has Resilience at the top left, where the lab has Reliability. `RestContent`
passes `config.data.dimensions` to `Spider` in the CMS's order (`components/today/rest-body.tsx`),
and `Spider` draws them in the order it is given. The score strip and the stage moment
(`done-body.tsx`) do the same. Fix: order the dimensions by the canonical list before any chart
draws them (one helper), or fix the order in the CMS's app config.

**m-6, 22: the note card's "Edit" is styled differently.** It is a quiet link (muted, 600 15) in
the app; the lab's is the accent link (`.link`, accent, 400 14/20, `ledge.css:74`). The quiet
link's 40 pt minimum height also adds about 12 pt between "Your note" and the note. Source:
`done-body.tsx`, the note card's `Link tone="quiet"`. Fix: `tone="accent"` (or a small accent
form), and let the row size to the text with a hit slop.

**m-7, every frame with Not today, Swap, Remind me, I did it after all, Add a note, Skip: action
links are announced as links.** These are actions, but VoiceOver reads them as "link":
`components/ui/link.tsx:36` sets `accessibilityRole="link"` for every tone. Fix: `button` for the
quiet and danger tones, which perform actions; keep `link` for navigation. In the same vein, the
swap reasons (`ui/pill.tsx`) are `button` with `selected`; a single choice reads better as `radio`.

## Copy

Every visible line on frames 01 to 18 and 22 to 26 matches the fallbacks word for word:
- the stage line, "You're on it" and "Reminder at 18:30";
- "Back tomorrow. It'll be here in the morning." and "I did it after all";
- "Still here when you're ready.", the When sheet, Later today, "Swap this one (2 left)",
  "Swap this one?" and the three reasons;
- "1 swap left in this program." and "Notifications are off, so no reminder later. Your action
  stays here.";
- "Why this works · Resilience", "Continue my program", "20 of 20. You showed up the whole way." and
  "20 actions in 20 days";
- "Choose your next program", "Done for today", "Stage 1, done. 5 actions in.",
  "Next · tomorrow at 9:00", "One more today" and "Add a note";
- the celebration lines, each from its right pool: "That took courage." on the vulnerable one,
  "You turned toward them today." on a reaction.

There are no placeholders left, no em dashes, and no hardcoded strings in `components/today/`
(every string goes through `useCopy()`). The copy of 20 and 21 could not be checked (C-1).

## Declared departures seen

- **The corner piece's tokens** ("As built" 2): declared as the lab's, but the values differ. See I-2.
- **The sources line's template** `{source}` plus `sourcesMore` ("As built", Copy gaps): declared,
  but the short form is not. See m-3.
- **The sheets' close icon** (07, 08, 10): not in the lab's still. It is the shared `Sheet`'s, as
  slice 05 and 07 §4.5 specify. Not graded.
- **The swap reasons drawn as pieces on a 4 pt slab** (10), where the lab's `.pill` is a flat
  outline: `ui/pill.tsx` does this on purpose ("a small piece on a 4px slab", D §6). Not graded.
- **The tail following the content** (07 §4.10 item 6): declared. Judged on the result in I-4.

## For the device pass

- The deal on arrival, One more today and the swap's exit to the corner piece. The ring pulse
  on the current tile ("As built", wave 4), and whether a touch at about 100 ms snaps it.
- The flip: its timing, and that the back face is crisp at rest once I-3 is fixed.
- The beat of Did it, the stamp and the burst (19 is being fixed), the navy wash, and the Feedback
  rising 400 ms after the gate under Reduce Motion.
- The score step and the stage moment's draw once C-2 is fixed: that they play once, after the
  Feedback, and rest whole on a later visit.
- Done with the tab bar present: whether One more today and Add a note are reachable without
  hunting (I-4).
- The sheets' rise, drag-to-close and scrim; the Custom page's stepper and number pad (no frame of
  the Custom page in this set).
- The haptics on Did it, the swap reasons and One more today's contact.
