---
name: v1-app-build-screens-me-notifications
description: Screen review of the v1 app build's Me tab and notification frames (64 to 95, light and dark) against the v1 revision lab, D §5 and the rounds, 5 December 2026. UI, UX and copy findings by grade, declared departures, and what is left for the device pass.
---

# Screen review: the Me tab and notifications (frames 64 to 95)

Worktree `feat/v1-app`, screenshots `docs/design/screenshots/`, lab stills rendered from
`docs/design/ledge/v1-revision-lab.html`. Frames 72, 94 and 95 are known-broken and were skipped (another
agent is fixing them). The app frames show only the first screen of the Me tab (the gallery does not scroll),
so the settings, the letter row and the account foot are reviewed in the code and against the lab's lower
half, not on an app frame, except where a scenario shows them.

Totals: **1 critical, 5 important, 8 minor.** All light frames except 72, 94 and 95 read; dark frames 64, 65, 67,
70, 74, 76, 79 read (those with findings among them).

## Verdict per frame

| Frame | Verdict |
| --- | --- |
| 64 me · a new account | 4 findings (I1, I5, M1, M2) |
| 65 me · mid program | 3 findings (I1, I5, M1) |
| 66 me · a second program | 3 findings (I1, I5, M1) |
| 67 sheet.your-letter | 3 findings (I2, I3 dark, M3) |
| 68 me · loading | ok (no lab still) |
| 69 me · error | ok (no lab still; the account foot stays reachable) |
| 70 sheet.morning-time | 1 finding (C1) |
| 71 me · morning time changed today | 2 findings (M7; I1, I5 as 65) |
| 72 sheet.evening-time | skipped (known-broken) |
| 73 me · notifications refused | 2 findings (M7; I1, I5 as 65) |
| 74 sheet.sign-out · email not confirmed | 2 findings (I4, M4) |
| 75 sheet.sign-out | 1 finding (M4) |
| 76 sheet.delete-account | 3 findings (I4, M4, M5) |
| 77 me · email hidden by Apple | ok apart from I1, I5 as 65 |
| 78 me · no scores | 2 findings (M6; I1 tile wrap) |
| 79 sheet.notification-time | 1 finding (C1) |
| 80 notification · morning | ok |
| 81 notification · remind me | ok |
| 82 notification · evening | ok |
| 83 notification · evening, held down | ok |
| 84 notification · the last line | ok |
| 85 notification · day 1 | ok |
| 86 notification · day 3 | ok |
| 87 notification · day 7 | ok |
| 88 notification · day 30 | ok |
| 89 notification · price notice | ok |
| 90 notifications · the plan · waiting | 1 finding (M8) |
| 91 notifications · the plan · active | 1 finding (M8) |
| 92 notifications · the plan · stageOneDoneFree | 1 finding (M8) |
| 93 notifications · the plan · subscriberMid | 1 finding (M8) |
| 94, 95 the plan · lapsed, finished | skipped (known-broken) |

Notifications 80 to 93, checked against `v1-revision-notifications.js` (`COPY`, `WHEN`, `WHO`, `OPENS`) and the
CMS lines in `v1-revision-lab-data.js`: every body is word for word (`Your next 5 minutes are ready.`, `Here's the
nudge you asked for.`, `Did you get to it?` with `Did it` / `Not today`, `Your program is still here.`, the four
`paywall.reminders` lines, `Early access pricing ends on 20 December.` with the date filled), and every time is
right for its fixture: morning 12-03 9:00 the day after the waiting fixture; the reminder at the picked 18:30; the
evening at 20:00 only when no reminder is set (91 has none, correctly); the last line on the fifteenth morning
(12-17 from 12-02, 12-27 from 12-12); day 1, 3, 7, 30 at 12-06, 12-08, 12-12 and 2027-01-04 after action 5 on
12-05; the price notice three mornings before 20 December. The mornings run five days, then every other day to
day 13. What a tap opens matches `notificationOpens` (today, paywall for day 1 and the price notice, return for
day 3, 7, 30). The payload carries a body only, so the system's app name stands as the title, as on the lab's lock
screen.

## Findings

### Critical

**C1. 70 `sheet.morning-time` and 79 `sheet.notification-time` (light and dark): the clock-stepper layout fault
of the known-broken 72.** The two stepper buttons stretch the full height of the screen as tall pink (dark:
darker) columns, the time floats between them, and there is no sheet, no title, no offers box, no framing line,
no main button and no Not now. The lab (`lab-79`) shows the ask sheet with "When should tomorrow's action
arrive?", the 40pt disc buttons, the offers box, the permission line and "Remind me at 9:00". 70 renders
`ClockSettingPanel` without a `Sheet` (`components/dev/scenarios/me.tsx:36`); 79 renders `AskSheet` inside the
kit `Sheet` (`components/dev/scenarios/notifications.tsx` `AskPreview`), so the fault is shared by both paths and
is most likely in `ClockStepper` / `StepperButton` (`components/ui/clock-stepper.tsx`,
`components/ui/stepper-button.tsx`) rather than the scenarios. Fix: whatever fixes 72 should fix both; recapture
70 and 79 with it. Reviewed in code meanwhile: `ask-sheet.tsx` has the lab's blocks in the lab's order, the words
are `today.notifications.askTitle`, `askOffers`, `permissionLine`, `askCta` filled with the time, `askNotNow`.

### Important

**I1. 64, 65, 66, 71, 73, 74 to 78 (light and dark): the stat tiles are three equal thirds, so "Actions done"
wraps to two lines and the focus token stacks over its name.** The lab's tiles are `.stats-r1`
(`grid-template-columns: auto auto 1fr`, labels `white-space: nowrap`): the first two size to their content
("Actions done" on one line) and the focus tile takes the rest, with the 24 token beside the name on one line
("Curiosity", "Expression"). The app puts `flex-1` on every tile (`components/ui/stat-tiles.tsx:29`) and stacks the
token over the name because "beside the token, a six-letter name has about 40pt in a third of the card"
(`components/me/identity-card.tsx:84`): the stacking follows from the equal thirds the lab does not have. The
tiles are about 12pt taller than the lab's as a result. Fix: let the first two tiles size to content
(`flex-none`, label `numberOfLines={1}`) and the focus tile `flex-1`, then put the token and name in a row
(`flex-row items-center gap-[6px]`), keeping `adjustsFontSizeToFit` on the name. `StatTiles` is F5's; Today's
or other users of it should be checked before changing its default.

**I2. 67 (light and dark): the letter's text does not sit on the paper's rules.** The rules fall every 34pt
(`LETTER.every`, `components/ui/paper-rules.ts`), but the text runs at about 23pt a line, so the second rule cuts
under "Because" and the third runs through "more of those days". In the lab the three lines sit on three rules.
`LetterPaper` gives the text `objectType.letter` (`text-[19px] leading-[34px]`, `components/themed-text.tsx:60`) on a
plain `Text` (`components/ui/letter-paper.tsx:55`), so the 34 leading is not reaching the native text. Fix: set
`lineHeight: 34` in a `style` on that `Text` (or find why the class's leading is dropped there), then recheck the
first rule against `paddingTop: 22`. The same part draws the letter at action 20 (S7), so that frame likely shares it.

**I3. dark-67: the letter paper stays a white card on the dark sheet.** The lab's dark still draws the note card
in the dark card colour with light text and a faint border. `LetterPaper` is light in both themes on purpose
(its comment: "the night ground is the same in both"), which suits the navy moment at action 20 but not the Me
tab's sheet, where it is the one bright block on a dark screen. Fix: give `LetterPaper` a `ground` prop (or let
`LetterSheet` pass one) so the Me sheet draws `bg-card dark:bg-card-dark`, `border-card-ledge
dark:border-card-ledge-dark` and themed ink, as the lab does.

**I4. 74, 76 (dark worst): the red quiet action is a full-size text Button in the destructive family's ink, not
the lab's quiet red link.** Lab: "Sign out" / "Delete my account" in `.r1links .danger`, 600 15/20, in `--danger`
(a clear red in light, a coral red in dark). App: `Button variant="text" intent="destructive"`
(`components/me/sign-out-sheet.tsx:58`, `delete-account-sheet.tsx`), 19/24 Bold in a dark maroon in light and a
pale pink, nearly white, in dark, so in dark the one control that cannot be undone no longer reads as red at all.
Fix: draw it as `<LinkRow><Link tone="danger">…</Link></LinkRow>` (15/20 SemiBold, `text-danger
dark:text-danger-dark`), and carry the pending state the Button gave (inert and half opacity while the mutation
runs, as the Cancel link in the confirmed sheet already does).

**I5. 64, 65, 66, 71, 73, 77 (and every spider in the app): the six axes run in another order than the lab's.**
Lab, clockwise from the top: Presence, Expression, Initiative, Resilience, Curiosity, Reliability (`DIMS` in
`docs/design/ledge/tokens.js:147`, which `scoredDims` follows). App: Presence, Expression, Initiative, Curiosity,
Reliability, Resilience, the CMS `appConfig.dimensions` order, kept by `toAppConfig` (build spec 04). The ghost and
gains are right for each axis; it is the shape that differs from the lab's and from the order the project names
the dimensions in. The CMS order also sets the tie-break for Strongest and Where to grow. Fix: reorder
`appConfig.dimensions` in the Studio to the lab's order (content only), or have the Spider and `meModel` take the
lab's fixed order. Raised here because it shows on every Me frame; the Results and Today spiders are in other
reviewers' areas and will show the same.

### Minor

**M1. 64, 65, 66 and the rest of the full tab: "0 of 5" is all 26 Black.** The lab sets the number at 26 Black
and " of 5" at 15 Bold (`.stats-r1 .statval`). App: one `Text` at 26 Black (`identity-card.tsx:71`). Fix: split
`statThisWeekValue` around `{n}` and draw the rest at 15/28 Bold, as the lab's `fmt` with `<b>` does.

**M2. 64 (light and dark): the confirm row's link is not underlined.** Lab `.quietrow .link`: 600 14/20,
underlined, offset 3. App: `Link` tone `accent` draws the `overline` type (Medium 14/20) in accent with no
underline off navy (`components/ui/link.tsx:53`). Fix: an underlined, SemiBold form for this row (a prop on
`Link`, or a class from `ConfirmRow`).

**M3. 67: the letter sheet's head is the paper's, not the lab's sheet header.** Lab: the sheet title "What keeps
you going?" in the sheet's subhead size, then "You wrote this on 6 December" as its sub. App: the date as a muted
eyebrow above the title in `display` size (about 34pt), from `LetterPaper` (`letter-paper.tsx:29-32`), because the
spec chose to let the paper carry them (build 11 §4.4). The lab wins over the spec's text. Fix: in `LetterSheet`,
use `SheetHeader title={sealed.title} sub={date}` and a `LetterPaper` form without its own head.

**M4. 74, 75, 76 (and the letter sheet): the kit `Sheet`'s close button is drawn where the lab's sheets have
none**, and it pushes the header in by 52pt (`CLEAR_OF_CLOSE`), so 74's sub ends with "gone." alone on a third
line where the lab sets it on two. The button is the kit's for every sheet (`components/sheet.tsx:205`), so this is
a decision for the whole app rather than this tab; if it stays, let the sub run full width under the button and
clear only the title.

**M5. 76 (and 74, 75): the sheet sub's lines are tighter than the lab's.** About 20pt a line against the lab's
about 24pt for the same body size; three lines in the delete sheet take about 12pt less height. From
`SheetHeader`'s `body` type (`components/ui/sheet-header.tsx:15`). Fix if the lab's sheet sub is the body at its
looser leading: match it in `SheetHeader`. Small; check against `ledge.css` `.r1sheet` before changing.

**M6. 78: the scenario's permission is `undetermined`, the lab's still has notifications allowed.** So the app
frame shows "Turn on notifications" and a muted, inert offers row, where the lab shows the switch live and no
line under it. Fixture state, but the still then tests a different combination. Also, the inert switch's off
track is iOS's grey where the lab's is the warm border tone (`trackColor` sets only `true`,
`components/me/setting-row.tsx:57`). Fix: set `permission: "granted"` in the `me · no scores` scenario; add
`false: Colors[scheme].border` to `trackColor`.

**M7. 71, 73: the frame does not show the state its scenario exists for.** Both captures are identical to 65's
top of tab; "From tomorrow morning" and 7:30 (71) and "Notifications are turned off for this app." with Open
settings (73) are below the fold. Read in code, both are right (`me-model.ts` morning sub, `settings-section.tsx`
lines 36 to 53). Fix: have these two scenarios open scrolled to the settings (or capture a second, scrolled
frame), so the gallery shows what it is for.

**M8. 90 to 93: the plan preview's first card sits under the status bar** (the clock covers the first card's date
line). Dev-only, but it makes the first row hard to read. `PlanPreview`'s `ScrollView` has no top inset
(`components/dev/scenarios/notifications.tsx`). Fix: `contentInsetAdjustmentBehavior="automatic"` or a top padding
from the safe area.

## Declared departures seen

- The time rows and the letter row are F5's `ChoiceRow` with `valueTone="strong"`, not a `SettingRow` (build 11 As
  built, drift table). On screen they match the lab's `.setrow` (only visible on the lab side; see M7).
- The error state's words are `chrome.genericErrorState` and `chrome.retryCta` (Rulings §0.1): 69 shows "Something
  went wrong", "Please try again.", "Try again", with Manage, Sign out and Delete account under it. Fine.
- The empty state is a local `EmptyScores`, so the identity heading keeps the arrival focus (fix round 1): 78
  matches the lab's look.
- The clock-sheet scenarios render `ClockSettingPanel` with `permission="granted"`, as S5's permission was a stub
  (As built). Relevant to C1: the panel is drawn outside a `Sheet` in 70.
- The notification stills are dev cards from the real pipeline, and "the plan" is six scenarios, one per fixture
  (build 12 As built). Their labels ("opens today", the type names) are dev-only and not graded as copy.
- `Spider` takes `gainLabel` (F5's name) for the "+n" beside a gain: 65 and 66 show "+4", "+7", "+19" in success
  green, no gain at zero, the ghost and "Where you started" only once a score has moved (64 has none). Fine.

## For the device pass

- The Spider's draw on the first arrival only, and its fit at 330 in the card on a small phone.
- The confirm row: "Send the link again" now that S3b has landed, the cross-fade to "Sent to …", the mail arriving.
- Turn on notifications (the system prompt) and Open settings and back, the tab updating on return.
- The clock sheets once C1 is fixed: stepping, holding, typing a time on the number pad with the Done bar, the
  sheet rising with the keyboard on a small iPhone and under Android's `adjustResize`.
- Manage subscription opening the Customer Center; sign out and delete landing on Welcome with nothing left.
- The switch row's TalkBack reading; the stat tiles reading "value, label" once.
- Every notification delivered at its minute on both platforms, the evening held down with Did it and Not today,
  a cold-start tap on each type, the banner while the app is open (Android too), the old build's reminders cleared.

## Working notes (batch by batch)

### Batch 1: 64 to 70

- 64, 65, 66 (and dark 64, 65): identity card, confirm row, graph match the lab's order and tokens. Differences
  below: the stat tiles' widths and the "of 5" type, the spider's axis order, the confirm link's underline.
- 67: the letter sheet. The letter text does not sit on the ruled lines; the header is the paper's own (date
  eyebrow over a display title) where the lab has a sheet title with the date as its sub.
- 68 (loading), 69 (error): no lab still. Skeleton reads as the card plus a block; the error state keeps Manage,
  Sign out and Delete account reachable, as the spec asks. Copy is `chrome.genericErrorState` and
  `chrome.retryCta`, as declared.
- 70: the same layout fault as the known-broken 72 (the clock stepper's two buttons stretch the full height of the
  screen, no sheet, no title, no Save). 79 has it too.

### Batch 2: 71, 73 to 79

- 71, 73: the app frame is the top of the tab, identical to 65; the state each scenario exists for (the morning
  row reading "From tomorrow morning" at 7:30; "Notifications are turned off for this app." with Open settings)
  is below the fold and not in the frame. Checked in `settings-section.tsx` and `me-model.ts` instead: both match
  the lab's lower half.
- 74, 75, 76 (and dark 74, 76): the sheets' order, copy and main buttons match. The kit's close button is drawn
  where the lab has none; the red quiet action is a text Button, larger and darker than the lab's 15pt link.
- 77: "Signed in with Apple" as the heading: matches.
- 78: matches the lab's layout; the scenario's permission is `undetermined` where the lab's still is allowed.
- 79 (and dark): the clock-stepper layout fault, as 70 and 72. Reviewed the ask sheet's code against the lab
  instead: title, stepper, offers box, framing line, named button and Not now are all there, in the lab's order.

### Batch 3: 80 to 93

- 80 to 89: each card's body, time and destination checked against the lab's `COPY`, `WHEN` and `OPENS` and the
  fixture's clock (see the paragraph above the findings). No copy, timing or state fault.
- 90 to 93: the wanted list per fixture is right (mornings five days then every other to day 13, the last line on
  the fifteenth morning, no evening when a reminder is set, only the purchase sequence when locked after stage 1).
  The list starts under the status bar (M8).
