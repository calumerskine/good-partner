---
name: v1-app-build-screens-paywall-ending
description: Screen review of the v1 app build's paywall, sealed letter, program end and next program (frames 96 to 119, light and dark) against the v1 revision lab, slice specs 13 and 14 and the copy. Read before fixing those screens or running their device pass.
---

# Screen review: paywall, letter, ending, next program (frames 96 to 119)

Frames: `docs/design/screenshots/96-…` to `119-…` and their `dark-` twins, against the lab stills
(`v1-revision-offer.js`, `v1-revision-ending.js`). Frames 106 to 109 have no lab still and were judged against
`v1-revision-offer.js` and spec 13 §4.2, §4.4, §4.5. Frame 120 skipped as instructed (known broken, being fixed
elsewhere); frames 116 to 119 show the same break, see C1. Dark read: 96, 97, 98, 100, 104, 106 to 109 (via the
light pass), 110, 112, 113, 115, 116. Paywall prices are the stand-in store's sample figures; blocked blocks
(quotes, monthly line on a real offering, refund wording, launch end date) are off by design and not reported.

## Verdict per frame

| Frame | Verdict |
| --- | --- |
| 96 paywall.soft | 2 findings (I1, M1) |
| 97 paywall.launch | 2 findings (I1, M1) |
| 98 paywall.standard | 2 findings (I1, M1) |
| 99 paywall.return | 2 findings (I1, M1) |
| 100 paywall.upgrade | 2 findings (I1, M1) |
| 101 paywall.standard · quotes and other options | 2 findings (I1, M1); quotes off by design |
| 102 paywall.upgrade · no credit package | 2 findings (I1, M1) |
| 103 paywall.upgrade · a lapsed subscriber | 2 findings (I1, M1) |
| 104 ending · one program bought | 2 findings (I1, M1) |
| 105 ending · a lapsed subscriber | 2 findings (I1, M1) |
| 106 paywall.soft · over Today | 2 findings (I1, M1) |
| 107 paywall.loading | 3 findings (I1, M1, M2) |
| 108 paywall.none | 1 finding (I1) |
| 109 paywall.other-options | 1 finding (I1, under the sheet) |
| 110 sealed-letter · empty | 1 finding (M1) |
| 111 sealed-letter · written | 2 findings (I2, M1) |
| 112 sealed-letter · sealed | 2 findings (M3, M5) |
| 113 program.moment | 1 finding (M6) |
| 114 letter · back at action 20 | 1 finding (M5) |
| 115 letter · opened | 3 findings (I3, I4, M4) |
| 116 next-program | 1 finding (C1) |
| 117 next-program · it feels better now | 1 finding (C1) |
| 118 sheet.other-programs · next | 1 finding (C1, under the sheet); the sheet itself ok |
| 119 next-program · still strained | 1 finding (C1) |
| 120 | not reviewed (instruction) |

## Critical

**C1. Next program: the close icon fills the screen and pushes the whole screen out of view** (116, 117, 118,
119, dark 116; 120 shows the same and is likely the same cause). Each frame shows only a 40 pt wide white capsule
running from under the status bar to the foot, with the X near its bottom, then Start this program and See other
programs. The overline ("After {program}"), the title "Your next program", "Your relationship now" with the three
state options, and the program card the lab draws are not on screen. Cause: `IconButton`
(`components/ui/icon-button.tsx`) renders a `Ledge` with `className="self-start"` and no `fit`; `Ledge`'s own rule
(`components/ui/ledge.tsx`, the comment on `fit` and "Layout rule") says a `self-start` piece without `fit` lets the
face's `flexGrow: 1` (`ledge.tsx` outer piece `flexGrow: fit ? 0 : 1`, and the face's) blow it up. In the head
column of `components/ending/next-program-region.tsx` (`head`, the `IconButton` above the title) it grows to take
the free height of the screen shell, so the title, control and card fall below it. Fix: pass `fit` from
`IconButton` to `Ledge` (it is always a fixed 40 pt disc, so nothing needs the grow), then re-capture 116 to 120. If
the content is still missing after that, look at `RiseHold` (`held = !landed && !screenReader`) in the gallery,
where `landed` needs `stage.region === "next"` and `stage.leaving === null`.

## Important

**I1. Every full-screen close icon is a tall capsule, not the lab's 40 pt disc** (96 to 109, both themes). Measured
on 96 at full size: 40 pt wide, about 60 pt tall with its slab, against the lab's round disc. Same cause as C1:
`FullScreenFrame`'s close row (`components/shell/full-screen-frame.tsx`, the `closable` row, `HUD_ROW` 64 pt) and
`OverLayer`'s (`components/paywall/over-layer.tsx`, the close row) let the unfitted `IconButton` grow to the row's
height. The sheet close icons (109, 118) are correct discs, since their row is horizontal. Fix: as C1 (`fit` in
`IconButton`). Visible on every paywall, so it is the first thing a buyer sees.

**I2. The letter's words sit across the ruled lines, not on them** (111; any writing on 110). At full size each
rule runs through the lower half of the letters ("Because when it is good between us," is crossed at about
x-height); in the lab each line of words sits on its rule. The rules come from `NotePaper`
(`components/ending/note-paper.tsx`, `LETTER.first` 12, `every` 34, the lab's own numbers) and the words from
`LetterField` (`components/ending/letter-field.tsx`, a multiline `TextInput` at 19/34 with `padding: 0` under a
22 pt top pad). iOS places a multiline `TextInput`'s text low in a tall line box, so the glyphs land about
6 to 8 pt lower than the CSS model the rules assume. Fix: measure on device and shift either the field (a negative
top margin on iOS, or `paddingTop` in the field's style) or the rules' `first` for the field only, until the
baseline sits 2 to 3 pt above each rule as in the lab.

**I3. The opened letter's text ignores its 34 pt line height** (115, dark 115). The words are set about 25 pt apart
while the rules are 34 apart, so lines two and three are crossed by rules and the card has two empty ruled lines
the lab does not show at this length. The text is a plain `Text` with `className={objectType.letter}`
(`text-[19px] leading-[34px]`, `components/ending/letter-return.tsx`, inside `<NotePaper onNight read>`); size and
family apply, the line height does not reach the native text. Fix: pass `lineHeight: NOTE_PAPER.line` (and
`fontSize: NOTE_PAPER.font`) in `style`, as `LetterField` already does, then check the baseline against the rules
as in I2.

**I4. The opened letter is laid out centred, not under its title** (115, dark 115). The lab's `letterOpenR1` stacks
the date and title, the note card directly under them (about 16 pt), and the lock line directly under the card.
The app puts the card in a `flex-1 justify-center` box (`letter-return.tsx`, the `View` around the note and the
envelope) and the lock line at the foot, leaving about 150 pt of empty night between the title and the card and
about 200 pt between the card and "Only you can see this." The privacy line reads as a footnote to the screen, not
to the letter. Fix: keep the envelope centred for the back state if the motion needs it, but at the opened rest
lay out title, card, lock line top to bottom with the lab's gaps (the card can still come out of the envelope's
place and settle up into the stack).

## Minor

**M1. No rule above the pinned foot** (96 to 107, 110, 111). The lab's `.r1phone .foot` has
`border-top: 2px solid var(--border)` (`docs/design/ledge/v1-revision-lab.css:72`; only `full bare`, the sealed
envelope, drops it). `FullScreenFrame`'s footer and `OverLayer`'s footer draw none, so scrolled content (100: the
plan card's bullets) is cut off at the button with no edge. Fix: a 2 pt `border-border dark:border-border-dark`
top on both footers when there is a footer and the screen is not on the night ground.

**M2. Loading shows the standard badge on a launch scenario** (107). "Most popular" is drawn while the offering is
unknown; when the launch offering lands it becomes "Early access pricing", a visible swap on the card's tab. Fix:
draw the badge as a skeleton pill (or hide it) while `status` is `loading`.

**M3. The sealed envelope sits about 90 pt above centre** (112, dark 112). Spec 14 §4.1 and the lab
(`letter(s)` with `mid: true`) centre it on the screen; the app leaves it where the folded card was
(`letter-write.tsx`, the absolute envelope layer over the card, `translateY: SEAL.fold.y`). Fix: after the seal
lands, move the envelope to the frame's vertical centre (or centre the sealed rest and let the seal clip travel
to it).

**M4. The letter's date carries the year** (115, dark 115): "You wrote this on 6 December 2026" against the lab's
"You wrote this on 6 December". `longDate` in `letter-return.tsx` asks `toLocaleDateString` for
`year: "numeric"`, as spec 14 §5.4 wrote it; the lab's `longDate` (`v1-revision-lab.js:37`) has day and month only,
and the lab as built wins. Fix: drop `year`, or keep it only when the year differs from today's.

**M5. The envelope's seal reads unpressed** (112, 114, both themes). The lab's seal is the pressed `selected` disc,
a light lavender face with a pale ring, sunk in; the app's is a mid-purple face with a dark indigo outline, sitting
proud. Spec 14 §5.2 check 6 wants `press: 1` on arrival. Judge on the device before changing: it may be the still,
not the rest.

**M6. The spider's axes run in another order than the lab's** (113, and the small graph on 99). The app goes
Presence, Expression, Initiative, Curiosity, Reliability, Resilience clockwise; the lab (and the project's own list)
goes Presence, Expression, Initiative, Resilience, Curiosity, Reliability. The order is the CMS config's
(`appConfigQuery`, `dimensions[]` in document order), so it is likely the same on every graph in the app. Fix in the
`config` document's dimension order, or order by a fixed id list in `useAppConfig`; check with the other areas'
graphs first.

## Declared departures seen

- No stage pips on the soft offer's chip (96, 106): spec 13 departures row 4.
- Plan card badge in `meta` on `action-ledge`, the figure in `stepperFigure` 36/40, bullets and the price line in
  `label`: spec 13 As built.
- Quotes off (101): no real quotes (blocked list, Valentin 2). "See other options" appears on the stand-in
  `withMonthly` offering and opens the sheet (109); the monthly line is the copy gap template with a sample price.
- No-offering form (108): Try again only for a store fault (`noneReason`), the Continue link always; restore kept in
  the legal row.
- Loading (107): caption as a skeleton bar, main button drawn disabled (spec 13 As built, "Loading").
- The moment's Spider sized to the free room, the bonus line omitted at rest unless it played (spec 14 departures).
  At rest in 113 the bonus "Resilience 74 → 79" shows, as the lab's.
- Fixture data (the upgrade chip's program and reason, the other-programs list in 118, the moment's scores) differs
  from the lab's samples: not findings.

## Checked and fine

- Copy on every frame matches the fallbacks and the lab word for word (headlines, subheads, chip lines, bullets,
  notes, captions, "Not now, keep going for free", the none panel, the letter's title, body, privacy, count,
  "Seal it", "Skip", "Opens at action 20", "Open your letter", the moment's title and stats line). No `{…}` left
  unfilled, no em dash, no hardcoded string in `components/paywall`, `components/ending` or `components/table`.
- Dark: the paywall keeps the navy plan card with its `navy-track` border, cards on `card-dark`, maths box on
  `accent-soft-dark`; the letter's paper on the night ground keeps its light values; no light surface left behind.
- Accessibility in code: headline focus after 250 ms; plan card one group; pips hidden; one-shot line a 44 pt
  button; legal row 32 pt with slop; held-off links announced disabled; envelope and sealed scene labelled buttons
  with the continue hint; the moment and next-program heading focus. Reduce Motion forms exist for the layer, the
  rises, the seal, the return and the opening.

## For the device pass

- The soft offer: the layer's rise and slide back, the 4 s wait, what holds it off (scroll, a press on the note, the
  Feedback sheet), the store sheet over it, VoiceOver landing on the headline.
- Purchase states on a Test Store key: annual, one-shot, upgrade, restore, Ask to Buy; the plan figure at large
  text sizes; a EUR storefront inside the CMS sentences.
- The letter: the note's lean straightening on focus, the keyboard over the card on a small phone, and I2's baseline
  shift measured on iOS and Android.
- The seal: the note folding in, the envelope landing, the press with its hit-stop and `thud`, the 400 ms guard, then
  where the envelope rests (M3).
- The program moment (113): the four seals landing with their ticks, the graph stepping, the bonus landing with
  `triumph`, confetti at 54 pieces on the lowest device, the night ground and light status bar held from the moment
  into the letter's return.
- The return and the opening (114, 115): the envelope's arrival at 1.3, the seal breaking, the flap, the note coming
  out and settling (with I4's layout), the Continue cross-fade at the `foot` cue, a tap skipping the clip.
- Next program, once C1 is fixed: the entry rise after the pan lands, the card's quick re-deal on a state change or a
  pick, the sheet over the region, a start landing (pan to Today), a stalled start and back after 10 s.
