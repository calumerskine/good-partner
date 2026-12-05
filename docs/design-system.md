---
name: design-system
description: The Ledge design system as the app builds it after the v1 revision (F5, 2026-12-05, with the review fixes of 12-06): pieces and slabs (`inert`, `fit`), colour tokens and their checks, the six text styles and object type, spacing and the gutter, pinned feet and Done's exception, one line per `components/ui` part and who draws it, where motion numbers live and Reduce Motion, dark theme. Read before writing or restyling any UI.
---

# Design system: Ledge

The lab is the visual truth: `docs/design/ledge/parts.js` and `ledge.css` (the "v1 revision"
sections). The app's parts live in `good-partner/src/components/ui/` and are shown, every part
in every state, in the dev gallery (`components/dev/primitives-gallery.tsx`, UI capture
`primitives.all`).

## The Ledge: pieces and slabs

Every pressable thing is a **piece**: a face standing on a slab (`Ledge`). Touch-down pushes
the face into the slab; release springs it back. **A slab means it presses.** Without
`onPress` a `Ledge` is a static piece: the same face lying flat, no slab.

- `family` (action, done, destructive, neutral, the six dimensions) × `tone` (solid, soft);
  `depth` sm 4, control 6, card 10; `selected` turns the frame and slab lavender.
- `dimmed` still presses (the press explains itself); `disabled` does not.
- `inert` is the one sanctioned break: a piece drawn on its slab that never presses. Only
  Today's header tiles use it, because the owner drew every tile as a piece (round 2 §1.2).
- A face is its own light surface and ends the navy context; `onNavy` keeps it.
- `NavyCard` is the one navy anchor a screen may have; `NavyScreen` is the night ground
  (Welcome and the program moment only).
- **A piece that aligns itself passes `fit`.** The face grows to fill the height on offer, so a
  `Ledge` given `self-start`, `self-center` or `self-end` (or the matching `alignSelf`) stretches
  into a capsule unless it passes `fit`, which drops the grow. `ui/ledge-fit.check.mjs` holds it;
  `IconButton` and the steppers' buttons pass it.

## Colour

`src/global.css` is the source of truth for anything drawn with a `className`; `src/theme/index.ts`
mirrors the hexes (`Colors`, `Families`) for Skia, SVG and icons. Edit both together. Checks:
`theme/tokens.check.mjs` (every mirror hex matches its `--color-*`, every light token has a dark
pair), `contrast.check.mjs` (the pairs the spec promises), `no-raw-palette.check.mjs` (no raw
Tailwind palette class anywhere). `corner` and `corner-ledge` are Today's corner piece (the
action face mixed into the canvas), with their dark pair. Lavender (`action`) is the doing colour, mint (`done`) is
completion and nothing else, `danger` is the one red. A dimension's colour stays out of the
daily flow.

## Type

One family, Gabarito, six static weights, each registered as its own font family. **Weight is
the family class, never a weight class**, and `components/themed-text.tsx` is the only file that
names one (`fonts.check.mjs` holds it). The scale, from design §6:

| Variant | Role | Size | Colour |
| --- | --- | --- | --- |
| `todayTitle` | The stage on Today, only there | 26/32 ExtraBold, -0.4 | content |
| `display` | Screen title, one per screen | 32/38 ExtraBold, -0.6 | content |
| `subhead` | Section title: stage, action, sheet title | 20/26 ExtraBold, -0.2 | content |
| `overline` | Eyebrow, sentence case | 14/20 Medium | **muted** |
| `body` | Body | 16/24 Regular | content |
| `meta` | "4 stages · 20 actions", captions, counts | 13/18 Medium | **muted** |
| `label` | Control: a name you read and act on | 16/22 Medium | content |
| `button` | Control: a button's label (large text on purpose) | 19/24 Bold | content |
| `ledgerNumber` | Control: a column of figures | 14/20 SemiBold, tabular | content |

`default` is `body`. Muted means `content-muted` on paper and `navy-muted` in a navy context; a
caller's colour class still wins. `heading`, `caption` and `numeral` are retired.

**Object type.** Text that belongs to an object (a chart's figures, a stepper's number, the
lined field, the letter, tile numbers, segments, quiet links, a setting's value) uses a key of
`objectType`, exported beside the scale, on a `ThemedText` through `className` or on a
`TextInput`. No file under `components/ui` names a `font-gabarito` class, except the kept
figures in `dimension-token.tsx`, `pill.tsx` and `stat-tiles.tsx`. The review fixes added
`aboveLine` (the line above a card), `metaFact` (a fact in an action's meta) and `rowLink` (a link
inside a quiet row).

**A `TextInput`'s alignment goes in `style`.** NativeWind's preview maps `textAlign` classes on a
`TextInput` (and `bg-*` on an `ImageBackground`) through a broken path that throws at render; write
`style={{ textAlign: "center" }}` instead. `theme/native-style-mapping.check.mjs` holds it.

## Spacing, gutter, feet

Vertical gaps sit on the 8 px grid (`Spacing`); every screen gets the 20 px gutter from `Screen`
(`ScreenGutter`). A screen's main action goes in `Screen`'s `footer`, pinned below the scroll and
clear of the home indicator. **One exception:** Today's Done state pins nothing; its buttons
follow the score in the scrolling page and one line for tomorrow closes it (round 3).

## The parts (`components/ui`)

| Part | What it is | Drawn by |
| --- | --- | --- |
| `Spider` (`spider-geometry.ts`) | The one chart: draw, step and count-up, ghost, Start here, gains | Results (S3a), Today (S1), Me (S4), return baseline (S6), program moment (S7) |
| `StageTiles` (`stage-tile-look.ts`) | One stage's five tiles; the just-done tile lands; `pulse` sends one ring off a tile | Today (S1), program screen (S2) |
| `StageRow` | A stage: title, bars, intent, tiles; locked, `preview`, `divider` | S2 |
| `ClockStepper`, `NumberStepper`, `TypedField` | Step or type a time or a number (F2's rules) | S1, S4, S5; setup (S3a) |
| `Segmented` | Three choices side by side, one picked | Setup (S3a) |
| `Notice` | A line that answers in place; no toast | S1, S4 |
| `LinedField` (`paper-rules.ts`) | Lined paper to write on, page or sheet | S3a, S1 |
| `LetterPaper` (`ground`) | The letter, opened; `night` (default) is light in both themes, `sheet` takes the theme's card for Me's letter sheet | S7, S4 |
| `ScoreDelta` (`score-delta-look.ts`) | Was, arrow, now; success or mint | S1, S7 |
| `SheetHeader` | A sheet's title and line; the close control is the sheet's, kept although the lab's sheets have none (ledger ruling 28) | every sheet |
| `PickRow`, `ChoiceRow`, `MetaRow` | Pick an option; open something; an action's meta and bars | S1, S2, S4, S5 |
| `Link` (`accent`, `quiet`, `danger`; `disabled`, `underline`), `LinkRow` | Text links; the quiet links under a card | all |
| `TextAction` (`accent`, `quiet`) | A text control that acts in place, announced as a button, can be disabled | S2, its done sheet, the next program |
| `EffortBars`, `EffortMeter` | Intensity as three bars (v1: 5 wide, 7/10/13) | S1, S2, S7 |
| `Ledge`, `Button`, `IconButton`, `Card`, `NavyCard`, `Pill`, `Section` | The kept kit | all |
| `Icon` | Phosphor, one module per glyph; v1 adds `minus`, `plus`, `swap`, `arrow` | all |
| `Envelope` (`scheme`), `AppleButton` (`type`, `disabled`, `disabledLabel`), `GoogleButton` | Kept | S7; S3b |
| `InlineNotice`, `Skeleton`, `Spinner`, `MarkArt`, `DimensionToken`, `DimensionTile` | Kept | various |
| `StatTiles` (`stat-tiles-layout.ts`) | Kept; the tiles before the last size to their content, the last takes the rest | S4 |

Parts take their values and words as props: no part imports data, copy or a data hook. The
only loop imports allowed under `components/ui` are F2's `types`, `clock`, `setup`, `time`.

## Motion

Shared tokens are in `constants/motion.ts` (frozen); F5's own numbers are in
`components/ui/motion.ts` (`PartsMotion`); a feature slice keeps its own in its `motion.ts`. A
timeline with more than two cues is a pure function with a check (`spiderCues`). **A worklet's
default parameter is a literal:** a default that reads a module constant is not captured by the
worklet and is undefined on the UI thread (the Did it burst crashed this way);
`components/worklet-defaults.check.mjs` holds it. Once-a-day
moments get weight and a landing (the spider's draw and step, the tile landing, the score
popping in, on `spring.pop`); anything repeated stays quick (stepper ticks, segmented, row
presses). Every animated part snaps to its end on a touch-down and has a Reduce Motion form
that lands on the final state. The spider and the tiles play once per session or per value; a chart
whose draw or step has already played (by itself or another chart) arrives at its end state
(`spiderPlan`). Overshoot comes from springs only: the spider's shape lands on
`PartsMotion.spider.land` (damping ratio 0.65, about 7% over), the spring that stands in for the
lab's `spDraw` bezier.

## Dark theme

Every class carries its `dark:` pair. Skia and SVG colours come from `Colors[scheme]` and
`Families[family][scheme]`. The night ground is the same in both themes, so what lies on it is
too: the spider's `night` colours, `LetterPaper`'s paper and `Envelope scheme="light"`.
