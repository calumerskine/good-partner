---
name: v1-app-build-05-parts
description: Build spec for slice F5 Parts (wave 1) of the v1 app build (2026-12-05). The six text styles as exact ThemedText classes and where every retired `heading` and `caption` goes; every shared UI part of architecture §6.5 (the spider, stage tiles and rows, the two steppers and their typed field, segmented, notice, lined field, letter paper, score delta, sheet header) with props, states, geometry, lab source, tokens, dark, accessibility and Reduce Motion; the icons added; the primitives gallery; the rewritten design-system docs. Read before building or reviewing F5, or before a feature slice draws one of these parts.
---

# v1 app build, slice F5: Parts

5 December 2026. Wave 1, parallel with F1, F2 and F3, cut from `feat/v1-app` after D0 merges.
Branch `feat/v1-parts`, worktree `.claude/worktrees/v1-parts`. Commit scope `parts`.

Paths are relative to `good-partner/src/` unless they start with `good-partner/` or `docs/`.
"Arch" is `2026-12-05-v1-app-build-00-architecture.md`, "D" the design, "R2" feedback round 2.

---

## 1. Goal and scope

When F5 is done:

- `ThemedText` has the v1 scale: six content roles (`todayTitle`, `display`, `subhead`, `overline`,
  `body`, `meta`) and three control styles (`label`, `button`, `ledgerNumber`), plus `default`.
  `heading`, `caption` and `numeral` are gone and nothing in the tree uses them.
- Every part in Arch §6.5 exists in `components/ui/`, takes its values and words as props, and is
  shown in the primitives gallery in each of its states, light and dark.
- `Icon` draws every glyph the v1 lab draws.
- `docs/design-system.md` and `docs/design/typography.md` describe the app as it now is.
- Typecheck, lint and `npm run check` are at zero.

Out of scope, and whose it is:

| Not F5's | Owner |
| --- | --- |
| Any screen, sheet body, hook, query, copy line or fixture | Feature slices, F4, F3 |
| `Sheet` itself, `constants/motion.ts`, `components/animation.tsx`, `utils/theme/**`, `utils/haptics.ts` | Frozen kit (foreign-edit rule only) |
| The typing rules as `utils/loop/clock.ts` and `setup.ts` | F2 (F5 keeps a same-named copy until wave 4, §6.3) |
| Today's corner piece, the action card, the Done card, the burst, the locked card, the next line, the program pill | S1 (one slice draws them) |
| The reason card, program rows, locked rows, the free block | S2 |
| Plan card, program chip, quotes, maths box | S6 |
| Envelope scenes, stage seals, program moment layout | S7 (it uses `ScoreDelta`, `Spider`, `LetterPaper` and the kept `Envelope`) |

---

## 2. Sources

Precedence (Arch §2): the owner's rounds, then the lab as built, then D and M, then Arch.

| What | Where |
| --- | --- |
| Text styles | D §6; R2 §1.3; `ledge.css` lines "v1 revision" (`body[data-type="r1"] .t-*`, `.t-meta`, `.t-today`) |
| Parts | `docs/design/ledge/parts.js`, the four "v1 revision parts" sections (lines 255 to 539) |
| Styles | `docs/design/ledge/ledge.css`, from "v1 revision (2026-12-01)" (line 558) to the end, plus the base rules it builds on: `.wt`, `.tile-piece`, `.tile-flat` (175 to 186), `.effort` (221 to 224), `.option`, `.marker` (57 to 64), `.iconbtn` (293), `.notecard` (531), `.field` (65) |
| Typing a number | R2 §6; `v1-revision-loop.js` lines 431 to 472 (`stepClock`, `typedNumber`, `typeTogether`, `parseClock`, `typedClock`, `typedLater`); the lab's hold-to-run (`v1-revision-lab.js` 809 to 813) |
| Where each part is drawn | `v1-revision-lab.js` (`head`, `todayBody`, `sheetFor`, `programBody`), `v1-revision-onboarding.js` (`screen`), `v1-revision-me.js` (`graph`), `v1-revision-offer.js` (the return baseline), `v1-revision-ending.js` (`moment`, `next`, `othersSheet`) |
| Motion | `docs/design/ledge/feel/effects-catalog.md` (`spider-draw`, `select-mark`, `inline-notice`, `spring-pop`, `scale-pop-from`); Arch §8 |

---

## 3. What exists

### 3.1 Ported from `master` (deleted by D0)

| `git show master:good-partner/src/…` | Kept | Cut |
| --- | --- | --- |
| `components/onboarding/spider-graph.tsx` | Skia canvas with RN label overlays; `buildSpiderPath`, `buildRingPath`, `buildSpokePath`; the four-phase draw on `Motion.spider`; the session-once draw (`playedFor`); `useSnapOnTouch` and the tap-to-snap; dark stroke rule (`action.face` in dark, `action.ledge` in light) | `AppDimension` import (the part takes `{ id, name }`); `startDelay`, `replay`, `replayDelay`, `baseline` (replaced by `delay`, `ghost`); the 11px uppercase label class; `maxWidth 300` |
| `components/ui/tile.tsx` | The ring wrapper (3px gap, 3px ring, pulled out of layout by negative margins), `Described` | `RingPulse`, the `next` socket, the board size, the navy forms, `TileState` from `utils/program` |
| `components/ui/score-rows.tsx` (lines 150 to 160) | The `count-up` technique: an `Animated.TextInput` whose `text` is set from a shared value through `useAnimatedProps` | Everything else |

### 3.2 Kept and used as they are (F5 owns, minimal edits listed in §7)

`ledge.tsx` (gains `inert`, `onPressOut`), `icon.tsx` (gains glyphs), `icon-button.tsx`, `button.tsx`,
`card.tsx`, `navy.tsx` (`useOnNavy`, `NavyCard`, `OnNavyProvider`), `dimension-token.tsx`,
`effort-meter.tsx` (bars retuned), `select-mark.tsx` (`SelectMarker`, `useMarkerPop`),
`inline-notice.tsx`, `link.tsx` (gains `tone`), `skeleton.tsx`, `spinner.tsx`, `pill.tsx`,
`section.tsx`, `mark-art.tsx`, `envelope.tsx`, `stat-tiles.tsx`, `apple-button.tsx`,
`google-button.tsx`.

Frozen kit used by import only: `components/sheet.tsx`, `components/animation.tsx`
(`useSnapOnTouch`, `nudgeIn`, `fadeAway`), `constants/motion.ts` (`Motion.spider`,
`Motion.spring.pop`, `Motion.scale.popFrom`, `Motion.duration`, `Motion.easing`), `utils/haptics.ts`,
`utils/theme/dimension-style.ts` (`resolveDimension`), `utils/theme/family.ts` (`FAMILY`),
`hooks/use-color-scheme.ts`, `hooks/use-reduce-motion.ts`, `theme/index.ts` (`Colors`,
`Families`).

Types: `types/domain.ts` (D0) only. F5 must not import `utils/loop`, `utils/sanity`,
`utils/supabase`, `constants/copy*` or any data hook: none of them is final while F5 builds.

---

## 4. What is built

### 4.1 Text styles (`components/themed-text.tsx`)

`typeClasses` after F5. Every value is a complete literal so `fonts.check.mjs` can parse it. Weight
is the family, never a weight class.

| Variant | Role | Classes | Default colour |
| --- | --- | --- | --- |
| `todayTitle` | Today title: the stage on Today only | `text-[26px] leading-[32px] font-gabarito-extra-bold tracking-[-0.4px]` | content |
| `display` | Screen title, one per screen | `text-[32px] leading-[38px] font-gabarito-extra-bold tracking-[-0.6px]` | content |
| `subhead` | Section title: stage theme, action title, sheet title, "Done for today" | `text-[20px] leading-[26px] font-gabarito-extra-bold tracking-[-0.2px]` | content |
| `overline` | Eyebrow | `text-[14px] leading-[20px] font-gabarito-medium` | **muted** |
| `body` | Body | `text-[16px] leading-[24px] font-gabarito` | content |
| `meta` | Meta: "4 stages · 20 actions", tile captions, counts | `text-[13px] leading-[18px] font-gabarito-medium` | **muted** |
| `label` | Control: a name you read and act on | `text-[16px] leading-[22px] font-gabarito-medium` (unchanged) | content |
| `button` | Control: button label | `text-[19px] leading-[24px] font-gabarito-bold` (unchanged) | content |
| `ledgerNumber` | Control: a column of figures | `text-[14px] leading-[20px] font-gabarito-semi-bold tabular-nums` (unchanged) | content |
| `default` | Bare `<ThemedText>` | as `body` | content |

**Muted by default.** `overline` and `meta` take `text-content-muted dark:text-content-muted-dark`
on paper and `text-navy-muted dark:text-navy-muted-dark` inside a navy context. Order in `cn`:
base colour, then the muted colour, then the variant, then the caller's `className`, so a caller's
colour still wins (`twMerge` keeps the last of a group).

**Object type.** Text that belongs to an object (a chart figure, a stepper's number, a lined
field, the letter) is not on the content scale but still names its family only in this file. Add
`export const objectType = { … } as const` beside `typeClasses`, flat keys, complete literals:

| Key | Classes | Used by |
| --- | --- | --- |
| `stepperFigure` | `text-[32px] leading-[38px] font-gabarito-extra-bold tracking-[-0.6px] tabular-nums` | `TypedField` in both steppers |
| `linedInput` | `text-[17px] leading-[33px] font-gabarito` | `LinedField` |
| `letter` | `text-[19px] leading-[34px] font-gabarito-medium` | `LetterPaper` |
| `chartName` | `text-[12px] leading-[16px] font-gabarito-medium` | `Spider` names |
| `chartScore` | `text-[15px] leading-[18px] font-gabarito-extra-bold tabular-nums` | `Spider` printed scores |
| `chartGain` | `text-[13px] leading-[18px] font-gabarito-bold tabular-nums` | `Spider` gains |
| `chartFlag` | `text-[12px] leading-[16px] font-gabarito-bold` | `Spider` Start here flag |
| `tileNumber` | `text-[20px] leading-[24px] font-gabarito-black` | `StageTiles` program, current |
| `tileNumberFlat` | `text-[18px] leading-[22px] font-gabarito-extra-bold` | `StageTiles` program, later |
| `tileNumberLg` | `text-[22px] leading-[26px] font-gabarito-black` | `StageTiles` today, current |
| `tileNumberLgLater` | `text-[22px] leading-[26px] font-gabarito-extra-bold` | `StageTiles` today, later |
| `deltaWas` | `text-[22px] leading-[26px] font-gabarito-semi-bold tabular-nums` | `ScoreDelta` success |
| `deltaNow` | `text-[22px] leading-[26px] font-gabarito-extra-bold tabular-nums` | `ScoreDelta` success |
| `deltaWasNight` | `text-[24px] leading-[28px] font-gabarito-semi-bold tabular-nums` | `ScoreDelta` mint |
| `deltaNowNight` | `text-[24px] leading-[28px] font-gabarito-extra-bold tabular-nums` | `ScoreDelta` mint |
| `segment` | `text-[15px] leading-[19px] font-gabarito-semi-bold` | `Segmented` |
| `link` | `text-[15px] leading-[20px] font-gabarito-semi-bold` | `Link tone="quiet"` and `"danger"` |
| `settingValue` | `text-[17px] leading-[22px] font-gabarito-extra-bold tabular-nums` | `ChoiceRow valueTone="strong"` (amendment 1) |
| `aboveLine` | `text-[15px] leading-[22px] font-gabarito-semi-bold` | Today's carried-over line (`.aboveline`; screen review today m-2) |
| `metaFact` | `text-[14px] leading-[18px] font-gabarito-medium` | The intro's two facts with their icons (`.metax`; screen review program/onboarding M7) |

`objectType` values go on a `ThemedText` through `className` (with `type="default"`) or on a
`TextInput`. No file F5 creates names a `font-gabarito*` class.

**Where every retired use goes.** After D0 these are the only hits (`rtk proxy grep -rn -E
'type="(heading|caption|numeral)"' src`); if D0 left a different list, the same rule applies to
each hit: `heading` becomes `subhead`, `caption` becomes `meta`, `numeral` is deleted with its user.

| File | Owner | Was | Becomes |
| --- | --- | --- | --- |
| `components/state-view.tsx` | Frozen (foreign edit) | heading (the one title); caption (the notice) | `subhead` with `accessibilityRole="header"` kept; `meta` |
| `components/onboarding/inputs/field.tsx` | S3a (foreign edit) | caption (the error) | `meta`, colour class kept (`text-danger dark:text-danger-dark`) |
| `components/ui/link.tsx` | F5 | caption | `overline` (14/20 Medium), colour class kept: the 14 px stray becomes `overline` (D §6) |
| `components/ui/inline-notice.tsx` | F5 | inline `text-[14px] … font-gabarito-medium` | `type="overline"`, colour class kept |
| `components/ui/effort-meter.tsx` | F5 | inline `text-[13px] … font-gabarito-semi-bold` word | `type="meta"`, navy colour kept |
| `components/ui/stat-tiles.tsx` | F5 | inline 13 px label | `type="meta"`, navy colour kept |
| `components/dev/ui-capture.tsx` (7), `components/dev/spike/{camera-probe,carry-probe,hit-stop-probe,spike-index,spike-shell}.tsx` (9) | F4 (foreign edits) | heading, caption | `subhead`, `meta` |
| `components/dev/primitives-gallery.tsx` | F5 | 16 uses | rewritten (§4.13) |

Left alone, said in the hand-back: `tab-bar.tsx` (F4, 12 px tab labels: a control style the
design does not name), `onboarding/inputs/{option-row,field}.tsx` and `table/deck.tsx` (family
classes on their own controls; their owners rebuild them).

### 4.2 Icons (`components/ui/icon.tsx`)

Add to `UiIconName` and the switch, Phosphor Bold, one module per icon as now:

| Name | Phosphor | Drawn by |
| --- | --- | --- |
| `minus` | `Minus` | both steppers |
| `plus` | `Plus` | both steppers |
| `swap` | `ArrowsLeftRight` | Today's swap link (S1, if it shows a glyph) |
| `arrow` | `ArrowRight` | `ScoreDelta` (replaces the lab's "→" so no glyph string lives in a component) |
| `note` | **changes** from `Note` to `NotePencil`, as `ICONS_PH.note` was redefined | the note links |

The comment above `UiIconName` is updated to name the four v1 additions.

### 4.3 `Ledge` additions (`components/ui/ledge.tsx`)

- `inert?: boolean`: draws the slab and outline of a pressable piece, takes no press, no travel, no
  haptic, no role. The one sanctioned break of "a slab means it presses": Today's header, where the
  owner drew every tile as a piece (R2 §1.2). Ignored when `onPress` is given.
- `onPressOut?: () => void`: passed to the `Pressable`, for the stepper's hold.

Every existing prop and default is unchanged.

### 4.4 Effort bars (`components/ui/effort-meter.tsx`)

`EffortBars` takes the lab's v1 geometry (`.ebars`): bars 5 wide, 7, 10 and 13 high, gap 2,
radius 2, container 13 high. Tones and colours unchanged (lit `content`, unlit `border-strong`; on
navy lit `navy-ink`, unlit `navy-track`). Add `export type EffortLevel = Intensity` (from
`types/domain.ts`) in place of the local union. `EffortMeter` keeps its API.

### 4.5 `Spider` (`components/ui/spider.tsx`)

The one chart: Results, Today's Done card and stage moment, the Me tab, the paywall's return
baseline, the program moment. Lab: `spiderR1` (parts.js 365), `.spider-r1` rules (ledge.css 681 to
689, 789, 865, 883 to 888).

**Props:** Arch §6.5 `SpiderProps`, tightened (all additions optional):

```ts
export type SpiderProps = {
  dimensions: { id: DimensionId; name: string }[]   // drawn in this order, clockwise from the top
  scores: Scores
  size?: number              // 300. Callers: Results, Me, moment 330; stage moment 290; Done strip 92; return baseline 84
  labels?: boolean           // true. Names at the points; false is the small chart (no names, scores, flag)
  printed?: boolean          // false. Each score under its name (needs labels)
  gains?: Partial<Scores>    // drawn beside a printed score, only where > 0
  gainLabel?: (n: number) => string   // added: formats a gain ("+6" from Copy); with no gainLabel, gains are not drawn
  ghost?: Scores | null; ghostLabel?: string
  mark?: DimensionId | null; markLabel?: string
  step?: { dimension: DimensionId; from: number; to: number } | null
  draw?: boolean; active?: boolean   // active defaults to true
  delay?: number             // added: ms after `active` turns true before the draw or the step starts (0)
  night?: boolean            // added: night-ground colours; defaults to useOnNavy()
  accessibilityLabel: string
}
export function forgetSpiderPlays(): void   // dev only: lets the gallery replay
```

`scores` holds the values the chart rests on. With `step`, `scores[step.dimension]` is ignored for
drawing: the point rests at `step.from` until the step plays, then at `step.to`.

**Geometry** (pure, in `spider-geometry.ts`, §5.1). `w` is the measured width of the square box
(the box is `size` wide at most, `aspectRatio: 1`, `alignSelf: center`, overflow visible), `c = w/2`.

| Thing | Value |
| --- | --- |
| Web radius `R` | `w × 0.30` with labels, `w × 0.42` without |
| Point `i` at radius `r` | angle `-π/2 + i·π/3`; `(c + r cos a, c + r sin a)`; score `s` sits at `r = R·s/100` |
| Rings | two hexagons at `R` and `R/2`, stroke 2 (1.5 without labels), `border` colour, round join |
| Spokes | centre to each point at `R`, same stroke |
| Ghost | polygon on `ghost`, no fill, stroke 2, dash `[4, 5]`, round join, `content-muted` |
| Shape | polygon on the scores: fill `action-face` at 0.3; stroke 3 (2 without labels), round join, `action-ledge` in light and `action-face` in dark |
| Vertex | circle radius 6 (4 without labels) in the dimension's face (`Families[resolveDimension(id).family]`), rimmed 2 in `card` |
| Moved vertex (step) | face `done-face`; a ring of the same radius, stroke 3 `done-ledge`, expands to 3.4× and fades |
| Name | centred on the point at `R + 34` (printed) or `R + 26`, raised 8 when printed; 96-wide box, one line, `chartName`, `content-muted` |
| Printed score | centred at the name's anchor + 9, `chartScore`, `content`; the gain follows it 5 to the right in `chartGain`, `success`; score and gain centred as one row |
| Mark ring | circle radius `dot + 5` at the marked vertex, stroke 3 `action-face`, no fill |
| Mark flag | a pill 22 high, radius 11, `action-ledge`, centred on the point at `R + 34`, moved 31 up for points 0, 1 and 5 and 33 down for 2, 3 and 4; star icon 14 white (`Icon name="star"`), gap 3, `markLabel` in `chartFlag` white; padding 8 left, 10 right. Laid out as a 200-wide absolute box centred on x, so its width is its content |
| Ghost legend | under the box, centred: a 22-wide dashed rule (2, dash `[4, 5]`, `content-muted`, drawn with `react-native-svg`) then `ghostLabel` in `meta`, gap 8. Only when `ghost` and `ghostLabel` |

**Night** (`night`, or inside a navy context): web `navy-track`; ghost `navy-muted`; names
`navy-muted`; printed scores `navy-ink`; shape stroke `action-face`; vertex rim `navy-ink`; gain
`done-face`. The night ground is the same in both themes, so so are these.

**Dark theme on paper:** the tokens' dark values; the stroke rule above. Nothing else changes.

**Motion.** Numbers in `components/ui/motion.ts` (`PartsMotion.spider`). T is `active` turning
true plus `delay`.

The draw (`draw`, catalogue `spider-draw`, timings from the frozen `Motion.spider`):

| At | What |
| --- | --- |
| T + 0 | Rings fade in and spokes trim out over `axes` 250, `ease.out` |
| T + 150 | Names and printed scores (with gains) fade in and rise `distance.nudge` in turn, point by point, over `labels` 300 |
| T + 200 | The shape grows from the centre to the scores over `line` 600, `ease.out`; vertices ride with it |
| T + 600 | The fill fades in over `fill` 250 |
| T + 820 | Mark ring and flag rise 12 and fade in over 320 (`.sp-mark` in the lab), `ease.out` |

The ghost is at rest from the first frame. Without `draw` the chart is born whole.

The step (`step`, the lab's `.fx-step` and `.fx-moment` forms, one timeline):

| At | What |
| --- | --- |
| T + 0 | The moved point travels from `from` to `to` over 500, `ease.out`; the shape follows it; a printed score counts up from `from` to `to` in whole numbers over the same 500 (`count-up`) |
| T + 220 | The moved vertex turns `done-face` and pops from `scale.popFrom` 0.4 on `spring.pop` |
| T + 260 | Its ring leaves: scale 1 to 3.4, opacity 0.9 to 0, over 600, `ease.out` |

S1 passes `delay` 300 (its cue, R3 §3), S7 passes its moment's cue (the lab's 1500 less 300 is
1200). The spider fires no haptic.

**Once.** A draw plays once per session per scores signature (`id:score` joined); a step plays
once per session per `dimension:from:to`. A module-level `Set`, as `playedFor` was; a remount or a
second visit shows the end state. `forgetSpiderPlays()` clears it (the gallery's Replay).

**Skip.** A touch-down on the chart, or any touch inside an `ArrivalScope` (`useSnapOnTouch`),
snaps every value to its end.

**Reduce Motion.** Snap: the finished chart, the point at `to`, the vertex green, no ring, no
count.

**Accessibility.** One element, `accessibilityRole="image"`, with the caller's
`accessibilityLabel` (the caller composes the six names and scores, and Start here, from copy).
Everything inside is hidden. The ghost legend is a separate text element and is read.

**Port notes.** Keep Skia for the web, the shapes and the vertices, driven by shared values (paths
from `useDerivedValue`, as now). Names, scores, gains, the flag and the legend are RN views over
the canvas. The step's lerp runs in the worklet path builder: the moved dimension's value is
`from + (to - from)·p`.

### 4.6 `StageTiles` (`components/ui/stage-tiles.tsx`)

Lab: `stageTilesR1` (parts.js 275); `.wt`, `.tile-piece`, `.tile-flat` (175 to 186, 290 to 292);
`.wt.lg` (584 to 592, 654 to 657).

```ts
export type TileState = 'done' | 'current' | 'later'   // local copy of F2's union, see §9
export type StageTilesProps = { tiles: { n: number; state: TileState }[]
  variant: 'today' | 'program'
  locked?: boolean
  justDone?: number | null
  justDelay?: number            // added: ms the just-done tile holds its current look before it lands (0)
  onPressDone?: (n: number) => void
  label: (n: number, state: TileState) => string }
```

Layout: one row of five equal columns, gap 10, aligned to the bottom. `locked`: the row at 0.55
opacity.

| Variant, state | Draws | Press |
| --- | --- | --- |
| today, done | `Ledge family="done" tone="solid" depth="control" radius="card"`, face 54 high, `check` 24 in `done-on` | `onPressDone(n)` when given, haptic `tap`; else `inert` |
| today, current | `Ledge family="action" tone="solid" depth="control" radius="card" inert`, face 54, `n` in `tileNumberLg` `action-on`; inside the ring wrapper (3 gap in `canvas`, 3 ring in `action-face`, radius 16 + 6) | none |
| today, later | `Ledge family="neutral" tone="soft" depth="control" radius="card" inert`, face `bg-canvas-subtle dark:bg-canvas-subtle-dark`, `n` in `tileNumberLgLater` muted | none |
| program, done | `Ledge family="done" tone="solid" depth="sm" radius="tile"`, face 56, `check` 24 | `onPressDone(n)` when given; else static |
| program, current | static action piece (no slab), face 56, `n` in `tileNumber` `action-on`, margin-bottom 4, in the ring wrapper (radius 14 + 6) | none |
| program, later | flat view, 56 high, margin-bottom 4, radius 14, `bg-track dark:bg-track-dark`, `n` in `tileNumberFlat` muted | none |

**Just done.** When `justDone` becomes `n` (or is `n` on mount) and tile `n` is `done`: for
`justDelay` ms it keeps its current look (ring and all); then it turns mint and pops from
`scale.popFrom` on `spring.pop`; 140 ms later its check drops in (scale 0 to 1 on `spring.pop`).
Once per value of `justDone`. Reduce Motion: it is simply done. S1 drives `justDelay` from its
beat (340 full, 240 short, R3 §3).

**Accessibility.** Each tile is one element labelled `label(n, state)`. A pressable done tile has
role `button`; every other tile role `image`. The current tile's label carries "today's" from copy
(R2 §1.2); the part adds nothing.

**Dark.** Tokens' dark values; the ring gap is `canvas-dark`.

### 4.7 `StageRow` (`components/ui/stage-row.tsx`)

Lab: `stageRowR1` (parts.js 394), `.stagerow` (ledge.css 728 to 732, 793).

```ts
export type StageRowProps = { title: string; intent: string; intensity: Intensity
  intensityWord?: string; intensityLabel?: string   // added: spoken intensity when no word is shown
  tiles: StageTilesProps['tiles']; locked?: boolean; lockLabel?: string
  preview?: boolean   // added: the onboarding locked form; a locked row keeps its intent readable
  divider?: boolean   // added: a 2 px `border` rule above and 20 padding, for every row after the first
  onPressDone?: (n: number) => void; tileLabel: StageTilesProps['label'] }
```

Column, gap 10. Row 1, space-between: the title in `subhead` (a `lock` icon 18 muted before it,
margin-right 6, when `locked`); on the right `EffortBars` (paper tone) and, when given,
`intensityWord` in `meta`, gap 6. Row 2: `intent` in `body` muted. Row 3: `StageTiles
variant="program"` with `locked`. Locked: tiles and intent at 0.55; with `preview` the intent stays
at 1. The title is a header (`accessibilityRole="header"`), its label `lockLabel` + title when
locked. The bars group is one element labelled `intensityWord ?? intensityLabel`, hidden when both
are absent.

### 4.8 The typed field and the two steppers

**`TypedField`** (`components/ui/typed-field.tsx`): the number in a stepper, tapped and typed (R2 §6).

```ts
export type TypedFieldProps = { value: string            // what it reads at rest ("9:00", "3")
  allow: 'digits' | 'clock'                               // digits: 0-9; clock: 0-9 and ":"
  maxLength: number                                       // 2 for a number, 5 for a clock
  width: number                                           // 52 for a number, 108 for a clock
  onCommit(typed: string): void                           // on Done, return, blur
  onDraft?(typed: string): void                           // every keystroke, filtered
  onFocusChange?(focused: boolean): void
  accessibilityLabel: string; doneLabel?: string }
```

A `TextInput`, `keyboardType="number-pad"`, `selectTextOnFocus`, `objectType.stepperFigure`,
centred, transparent at rest (it reads as the number it replaced), radius 12, padding 2 by 6. On
focus: a 2 px `action-face` ring. Characters outside `allow` are dropped as typed. While focused it
holds its own text; on blur it calls `onCommit(text)` and goes back to showing `value`. iOS: an
`InputAccessoryView` (its `nativeID` from `useId`) with one right-aligned text button, `doneLabel`,
that blurs; with no `doneLabel` there is no bar and a tap outside commits. Android:
`returnKeyType="done"`, `onSubmitEditing` blurs. The screen keeping the row above the keyboard is
the screen's job (S3a's `KeyboardLift`, the `Sheet`'s `field`).

**`ClockStepper`** (`components/ui/clock-stepper.tsx`). Lab: `timeStepR1`, `.tstep`,
`.clockinput`.

```ts
export type ClockStepperProps = { value: Clock; onChange(next: Clock): void
  step?: number; avoid?: Clock | null; accept?: (t: Clock) => boolean
  onDraft?(t: Clock | null): void                          // added: the parsed time as typed, for "Remind me at 7:30"
  labels: { earlier: string; later: string; field: string; done?: string } }  // done: added
```

Row, centred, gap 22, padding 6 vertical: step button (`minus`), `TypedField` (`clock`, max 5,
width 108, value `clock(value)`), step button (`plus`).

- A step is `stepClock(value, ∓step, avoid)`. If `accept` refuses the result, nothing changes and
  that button is drawn disabled (computed each render). No hold-to-run (the lab has none on
  clocks).
- A commit is `typedClock(typed, value, avoid)`, then `accept`; a refused or unchanged time calls
  nothing and the field shows the old time. Otherwise `onChange(next)`.
- `onDraft(parseClock(typed))` on every keystroke, and `onDraft(null)` on blur.
- `accept` is how a sheet states its limits: Later today's custom time maps a `Clock` to the next
  time the clock reads it and refuses one past the end (S1, with F2's `typedLater` rule); the
  evening sheet passes the morning as `avoid`.

**`NumberStepper`** (`components/ui/number-stepper.tsx`). Lab: `numStepR1`, `.numstep`.

```ts
export type NumberStepperProps = { value: number; min: number; max: number; unit: string
  onChange(next: number): void
  unset?: boolean                                          // added: muted figures until the pair means something
  labels: { fewer: string; more: string; field: string; done?: string } }  // done: added
```

A card: row, space-between, gap 4, padding 10, radius 20, `bg-card`, 2 px `card-ledge` border
(`action-face` while its field is focused). Left the `minus` button, right the `plus` button,
centre a column: `TypedField` (`digits`, max 2, width 52, value `String(value)`, muted when
`unset`) over `unit` in `meta`.

- Minus steps to `value - 1`, plus to `value + 1`, each disabled at its bound (0.35 opacity, no
  press). Held: after 350 ms it steps again every 70 ms until released or at the bound (the lab's
  hold). The release that ends a hold does not add a step. Haptic `tap` on the first step only.
- A commit is `max(min, typedNumber(typed, value, max))`, then `onChange` if it differs.

**Step buttons** (private to the two steppers, `stepper-button.tsx`): a 40 disc on a 4 slab,
`Ledge family="neutral" tone="solid" depth="sm" radius="pill"`, face `bg-canvas-subtle
dark:bg-canvas-subtle-dark`, icon 22 `neutral.on`. The lab draws flat discs; the app's `.iconbtn`
is already a piece (`IconButton`), so these match it. Labels from `labels`; `disabled` announced.

**Accessibility.** Buttons labelled from `labels`; the field labelled `labels.field`; its value
is the text. Reduce Motion: nothing moves in either.

### 4.9 `Segmented` (`components/ui/segmented.tsx`)

Lab: `segR1` (parts.js 415), `.seg3`, `.segopt` (ledge.css 758 to 763), `.option.selected`.

`SegmentedProps<T>` as Arch §6.5. Column, gap 8: `label` in `overline`; a row of equal columns,
gap 8, one per option (two to four; the callers have three). Each option:
`Ledge tone="soft" family="neutral" selected={value === o.value}`, face min-height 64, padding 10
by 6, label centred in `objectType.segment` (selected: `FAMILY.action.inkText`). Selected adds a
16 disc top-right (inset 6) in `action-face` holding `check` 11 in `action-on`, popping on
`useMarkerPop`. Press: `onChange(o.value)`, haptic `select`, none when already selected. The row is
`accessibilityRole="radiogroup"` labelled `label`; each option `radio`, `checked`. Reduce Motion:
the tick is simply there.

### 4.10 `Notice` (`components/ui/notice.tsx`)

Lab: `noticeR1`, `.notice` (ledge.css 706). `NoticeProps = { text: string }`.

Self-centred, padding 8 by 14, radius 14, `bg-accent-soft dark:bg-accent-soft-dark`, `text` in
`meta` coloured `text-accent dark:text-accent-dark`, centred. It rises 12 and fades in over 250,
`ease.out`, when mounted and each time `text` changes (key on text); leaves over `duration.fast`.
`accessibilityLiveRegion="polite"` and `AccessibilityInfo.announceForAccessibility(text)` on each
new text. Reduce Motion: snap. A failure is `InlineNotice`'s, not this.

### 4.11 `LinedField` (`components/ui/lined-field.tsx`)

Lab: `linedFieldR1`, `.linedfield` (785) and the sheet's `.notefield` (718).

```ts
export type LinedFieldProps = { value: string; onChange(t: string): void; placeholder: string
  limit: number; accessibilityLabel: string; counter?: (left: number) => string
  size?: 'page' | 'sheet' }   // added: page 236 tall (the free text), sheet 104 (the note)
```

A box, radius 16, 2 px `card-ledge` border (`action-face` while focused), `bg-card`. Behind the
text, horizontal rules 2 high in `border` every 33, the first at the top padding + 31, as many as
the box's height holds. A multiline `TextInput` in `objectType.linedInput`, `scrollEnabled={false}`
so the box grows with the text and the rules stay under the lines; min-height 236 (`page`, padding
5 top, 16 sides, 12 bottom) or 104 (`sheet`, padding 4 top, 14 sides, 12 bottom).
`maxLength={limit}`, placeholder in `content-muted`. With `counter`, `counter(limit -
value.length)` in `meta` sits under the box, right-aligned, live-region polite. Dark: tokens' dark
values.

### 4.12 `LetterPaper`, `ScoreDelta`, `SheetHeader`

**`LetterPaper`** (`letter-paper.tsx`). Lab: `letterOpenR1`, `.notecard.letter.read`,
`.letterscene` overrides. `LetterPaperProps` as Arch. Column, gap 20: `date` in `overline` and
`title` in `display` (gap 8, on the ground, so on navy they take navy ink); the note card, rotated
-1.2°, radius 6 / 20 / 20 / 20 (top-left square), 2 px border, padding 22 / 20 / 26, min-height 184,
rules every 34 starting at 14 in `border`, `text` in `objectType.letter`. The paper is light in
both themes: `bg-card border-card-ledge text-content` with **no** `dark:` variants (the night
ground is the same in both themes). Then `privacy` with a `lock` 14 in `meta` muted, gap 6. Read as
date, title, text, privacy. Motion belongs to S7.

**`ScoreDelta`** (`score-delta.tsx`). Lab: `.scorestrip .delta` (677 to 680) and `bonusR1`,
`.bonusline` (874 to 877).

```ts
export type ScoreDeltaProps = { name?: string; from: number; to: number; tone: 'success' | 'mint'
  play?: boolean; delay?: number      // added: when `play` turns true, `to` lands after `delay`
  accessibilityLabel?: string }       // added: what a screen reader says in place of the figures
```

| Tone | Layout | Was / arrow / now |
| --- | --- | --- |
| `success` (paper, Today's score strip) | Column gap 4: `name` in `meta`, then the delta row (baseline, gap 8) | `deltaWas` muted / `arrow` 16 muted / `deltaNow` in `success` |
| `mint` (night, the program moment) | Row, baseline, gap 10: `name` in `meta` `navy-muted`, then the delta | `deltaWasNight` `navy-muted` / `arrow` 16 `navy-muted` / `deltaNowNight` in `done-face` |

`play`: `now` pops from `scale.popFrom` on `spring.pop` (success) or drops in from 0 on
`spring.pop` (mint) after `delay`, once per value of `play`. Reduce Motion: there. One element,
labelled `accessibilityLabel`; without it, it is hidden from a screen reader and the caller says
the change elsewhere.

**`SheetHeader`** (`sheet-header.tsx`). Lab: `sheetR1`'s head. Column, gap 4: `title` in `subhead`
(`accessibilityRole="header"`), `sub` in `body` muted. It goes first inside a `Sheet`'s children;
the sheet's close button is the `Sheet`'s.

### 4.13 The primitives gallery (`components/dev/primitives-gallery.tsx`)

Rewritten from D0's trimmed version. `PrimitivesGallery` stays its export. Dev-only literal strings
are allowed here (it is not user-facing). A light/dark toggle at the top (as the gallery's existing
scheme control, or `Appearance.setColorScheme`). The groups, each with a `Heading`:

| Group | Shows |
| --- | --- |
| Type | Each of the nine variants on paper and in a `NavyCard`, with its size in `meta`; the `objectType` keys |
| Icons | Every `IconName` at 22 |
| Spider | (1) Results: 330, labels, printed, mark on Curiosity, draw, Replay; (2) Me: 330, printed, ghost and legend, gains on two dimensions; (3) Today strip: 92, no labels, step Expression 54 to 56, beside a `ScoreDelta success` with `play`, Replay; (4) stage moment: 290, printed, ghost; (5) moment: 330 in a `NavyCard`, printed, ghost, step and a `ScoreDelta mint`, Replay; (6) return baseline: 84 |
| Stage tiles | today variant: 2 done, current, 2 later; all done with `justDone` 5 and `justDelay` 340, Replay; program variant: the same states; locked |
| Stage row | live (done, current, later), live locked, preview locked with word, divider |
| Steppers | `ClockStepper` free; with `avoid`; with an `accept` that refuses after 21:00 (plus greys at 21:00); `NumberStepper` years 0 to 70, months 0 to 11, `unset` |
| Segmented | none picked, one picked |
| Notice | a button that cycles three texts |
| Lined field | page with counter, sheet |
| Letter paper | on paper and in a `NavyCard` |
| Score delta | both tones, with Replay |
| Sheet header | title only, title and sub, inside an open `Sheet` |
| Kept parts | what D0 left (buttons, ledge states, tokens, pills, effort bars at v1 size) |

Replay calls `forgetSpiderPlays()` and remounts with a new key. The gallery's last-press readout
stays.

### 4.14 Docs

`docs/design-system.md` is rewritten (it still describes the system font and `RulerProgress`):
frontmatter, then sections on the Ledge (pieces, slabs, `inert`), colour tokens (`global.css` and
the `theme` mirror, checked by `tokens.check.mjs`), type (the table in §4.1, object type, the
no-family rule), spacing and the gutter, pinned feet and Done's exception, the parts index (one line
per `components/ui` export: what it is, who draws it), motion (where numbers live, Reduce Motion),
dark theme. Under 150 lines. `docs/design/typography.md` (now two stray lines) becomes the §4.1
table with sizes in points and the lab class it mirrors.

---

## 5. Rules and checks

### 5.1 `components/ui/spider-geometry.ts` and its check

```ts
export function webRadius(width: number, labels: boolean): number
export function pointAt(i: number, r: number, c: number): { x: number; y: number }
export function polygon(values: number[], width: number, labels: boolean): { x: number; y: number }[]
export function stepValues(values: number[], index: number, from: number, to: number, p: number): number[]
export function nameAnchor(i: number, width: number, printed: boolean): { x: number; y: number }
export function flagAbove(i: number): boolean
export function vertexRadius(labels: boolean): number
```

`spider-geometry.check.mjs` holds: point 0 is straight up (`x = c`, `y = c - R`); point 3 straight
down; six points are 60° apart; score 100 lands on the outer ring and 0 on the centre; `webRadius`
is 0.30 and 0.42 of the width; `stepValues` at `p` 0 gives `from`, at 1 gives `to`, at 0.5 halfway,
other values untouched; `flagAbove` true for 0, 1, 5 and false for 2, 3, 4; `nameAnchor` sits 34
out when printed and 26 when not.

### 5.2 `components/ui/typing.ts` and its check

The lab's rules, same names and argument names, typed. See §9 for why F5 holds them.

```ts
export function clock(hhmm: Clock): string                                   // "09:00" to "9:00"
export function stepClock(hhmm: Clock, delta: number, avoid?: Clock | null): Clock
export function parseClock(typed: string): Clock | null
export function typedClock(typed: string, held: Clock, avoid?: Clock | null): Clock
export function typedNumber(typed: string, held: number, max: number): number
```

`typing.check.mjs` carries the lab's cases for these five (the matching `test(...)` titles in
`v1-revision-loop.check.mjs`) and adds: `stepClock("23:45", 15)` is `"00:00"`; `stepClock("00:00",
-15)` is `"23:45"`; stepping onto `avoid` skips it; `parseClock("7")` `"07:00"`, `"730"` `"07:30"`,
`"1830"` `"18:30"`, `"7:30"` `"07:30"`, `""` null, `"2400"` null, `"760"` null, `"12345"` null;
`typedClock` puts `held` back for null and for `avoid`; `typedNumber("", 3, 70)` 3, `"99"` 70,
`"a5"` 5, `"123"` 12; `clock("09:00")` `"9:00"`, `clock("18:30")` `"18:30"`.

### 5.3 `components/ui/motion.ts`

`PartsMotion`: `spider.step { ms: 500, popAt: 220, ringAt: 260, ringMs: 600, ringScale: 3.4 }`,
`spider.mark { at: 820, ms: 320, rise: 12 }`, `tile.tickAt` 140, `notice { ms: 250, rise: 12 }`,
`stepper.hold { after: 350, every: 70 }`. Everything else comes from `Motion`.

### 5.4 Theme checks (`theme/*.check.mjs`)

| Check | Change |
| --- | --- |
| `fonts.check.mjs` | `VARIANTS` becomes `todayTitle, display, subhead, overline, body, meta, label, button, ledgerNumber, default`; "the ramp matches the spec" holds §4.1's classes; new: `overline` and `meta` are muted by default (the file names both in its muted list); new: every `objectType` value names exactly one `font-gabarito*` family that has a token, and no weight class or `uppercase`; new: no file under `components/ui/` names a `font-gabarito` class except `dimension-token.tsx`, `pill.tsx` and `stat-tiles.tsx` (kept figures, listed in the check) |
| `tokens.check.mjs`, `contrast.check.mjs`, `no-raw-palette.check.mjs` | Unchanged and passing: F5 adds no colour token. Every colour a part uses exists today |

---

## 6. Contracts

**Provides:** Arch §6.5, every type and part, with the optional additions marked "added" above
(`gainLabel`, `delay`, `night`, `justDelay`, `intensityLabel`, `preview`, `divider`, `onDraft`,
`labels.done`, `unset`, `size`, `play`, `ScoreDelta.delay`, `accessibilityLabel`), plus
`TypedField`, `forgetSpiderPlays`, `objectType`, the `ThemedText` variants of Arch §6.5, and the
requested parts below. `Ledge.inert`, `Ledge.onPressOut` and `Link.tone` are additions to kept
parts with every existing signature unchanged.

**Consumes:** `types/domain.ts` (D0). Nothing from F1 to F4.

**How the parts use the typing rules.** No part imports data or copy. The steppers import the rules
from `components/ui/typing.ts` and do the parsing themselves, as Arch's `onChange(next: Clock)` and
`min`/`max` imply; the caller passes only values, limits (`avoid`, `accept`, `min`, `max`) and
words (`labels`). `typedLater` stays F2's alone: S1 applies it inside the `accept` it passes.

---

## 7. Files

| File | Job |
| --- | --- |
| `components/themed-text.tsx` (rewrite) | The v1 scale, muted defaults, `objectType` |
| `components/ui/spider.tsx` (create) | The chart |
| `components/ui/spider-geometry.ts` + `.check.mjs` (create) | Its geometry |
| `components/ui/stage-tiles.tsx` (create) | Five tiles, two variants |
| `components/ui/stage-row.tsx` (create) | One stage of the program screen |
| `components/ui/typed-field.tsx` (create) | A stepper's number, typed |
| `components/ui/stepper-button.tsx` (create) | The minus and plus pieces, with hold |
| `components/ui/clock-stepper.tsx`, `number-stepper.tsx` (create) | The two steppers |
| `components/ui/typing.ts` + `.check.mjs` (create) | The lab's typing rules (§5.2) |
| `components/ui/segmented.tsx`, `notice.tsx`, `lined-field.tsx`, `letter-paper.tsx`, `score-delta.tsx`, `sheet-header.tsx` (create) | The small parts |
| `components/ui/pick-row.tsx`, `choice-row.tsx`, `meta-row.tsx` (create; amendment 1) | Requested shared rows |
| `components/ui/motion.ts` (create) | F5's motion numbers |
| `components/ui/{ledge,icon,effort-meter,link,inline-notice,stat-tiles}.tsx` (edit) | §4.1 to §4.4, amendment 1 |
| `components/dev/primitives-gallery.tsx` (rewrite) | §4.13 |
| `theme/fonts.check.mjs` (edit) | §5.4 |
| `docs/design-system.md`, `docs/design/typography.md` (rewrite) | §4.14 |

**Foreign edits** (Arch §3.9; listed in the hand-back): `components/state-view.tsx`,
`components/onboarding/inputs/field.tsx`, `components/dev/ui-capture.tsx`,
`components/dev/spike/{camera-probe,carry-probe,hit-stop-probe,spike-index,spike-shell}.tsx`. Each
only swaps a retired variant (§4.1).

`theme/index.ts` and `global.css` are not changed: no token is added.

---

## 8. Gallery entries

F5 has no lab stills of its own. Its proof is §4.13: one gallery block per part and state, built
from literal values in the gallery file. Feature slices' scenarios (Arch §10) then render these
parts from fixtures.

---

## 9. Contract amendments requested

1. **Three shared rows and a link tone**, drawn by two or more feature slices and not in Arch §6.5:

   ```ts
   // pick-row.tsx: the lab's `pick` (a selectable option with a marker).
   // S1 (the Feedback's options), S5 (the ask's offers tick); S3a's quiz may re-export it.
   export type PickRowProps = { label: string; selected: boolean; onPress(): void
     kind: 'radio' | 'check'; disabled?: boolean }
   // choice-row.tsx: the lab's `choice` and `settingRowR1` (a row that opens something).
   // S1 (the when and later-today sheets), S4 (the time and letter rows).
   export type ChoiceRowProps = { label: string; sub?: string /* under the label, meta */
     value?: string /* right, before the chevron */; valueTone?: 'meta' | 'strong'
     onPress(): void; accessibilityLabel?: string }
   // meta-row.tsx: the lab's `metaRow` ("5 min · On your own" and the bars).
   // S1 (the card front, the closed card), S2 (the done-action sheet).
   export type MetaRowProps = { text: string; intensity: Intensity; intensityLabel: string }
   // link.tsx: the lab's quiet links (`.r1links`), drawn by S1, S2, S3a, S3b, S5, S7.
   export function Link(p: { onPress(): void; children: ReactNode; className?: string
     tone?: 'accent' | 'quiet' | 'danger' }): ReactNode   // tone added, default 'accent'
   export function LinkRow(p: { children: ReactNode }): ReactNode   // centred, wraps, gaps 4 by 22
   ```

   Geometry, from the lab: `PickRow` is `OptionRow`'s shape (`Ledge` soft neutral, `selected`, face
   padding 14, gap 12, min-height 52, `SelectMarker` round or square, label in `label`, selected in
   `FAMILY.action.inkText`), role `radio` or `checkbox`, haptic `select`. `ChoiceRow` is a soft
   neutral `Ledge`, face min-height 64 (52 inside a sheet when it has no `sub`), padding 14, gap 10:
   a column of `label` (`label`) and `sub` (`meta`), then `value` (`meta`, or `strong`: 17/22
   ExtraBold tabular, an `objectType.settingValue` key), then `chev` 18 muted; role `button`.
   `MetaRow` is a wrapping row, gap 10: `text` in `meta` then `EffortBars` in the context's tone,
   one element labelled `text` and `intensityLabel`. `Link tone="quiet"`: `objectType.link` in
   `content-muted`, min-height 40; `danger`: the same in `danger`. Why: one component per concept
   (FB 7), and Arch §4.1 lets a slice import only contract files, so without these each slice
   would draw its own.

2. **`TileState` is declared in `ui/stage-tiles.tsx`**, the same union as F2's `utils/loop/types.ts`,
   because F2's file does not exist while F5 builds. The two are structurally identical, so F2's
   values pass. Wave 4 may replace F5's with `export type { TileState } from '@/utils/loop/types'`.

3. **The typing rules live twice until wave 4.** F5 needs `parseClock`, `typedClock`, `stepClock`,
   `typedNumber` and `clock` to build the steppers, and F2 ports the same functions in parallel.
   F5's `components/ui/typing.ts` keeps the lab's names and signatures exactly. Wave 4 replaces its
   body with re-exports from `utils/loop/clock.ts` and `setup.ts` (F4 may not touch
   `components/ui`), and `typing.check.mjs` then proves F2's port against the same cases.

4. **`SpiderProps.size` comment.** Arch says Today's Done card passes 160. The lab draws the Done
   card's score strip at 92 and the stage moment at 290 (`v1-revision-lab.js` 266 to 267). The
   comment becomes the caller list in §4.5. No type changes.

---

## 10. Tasks

Each ends with `npm run typecheck && npm run lint && npm run check` from `good-partner/` at zero,
and its own commit (`feat(parts): …`).

1. **Text styles.** Rewrite `themed-text.tsx` (§4.1) with `objectType`; update `fonts.check.mjs`
   (§5.4); move every retired use (§4.1 table), including the gallery's 16 by mechanical swap for
   now. Proof: `rtk proxy grep -rn -E 'type="(heading|caption|numeral)"' src` prints nothing;
   `node --test src/theme/fonts.check.mjs` passes.
2. **Spider geometry.** `spider-geometry.ts` and its check (§5.1). Proof: `node --test
   src/components/ui/spider-geometry.check.mjs`.
3. **Spider.** `spider.tsx` from the master port (§3.1, §4.5): the static chart with every option,
   then the draw, then the step, then once, skip and Reduce Motion. `motion.ts` with the spider's
   numbers. Gallery block "Spider". This is the riskiest part: the Skia worklet lerp and the
   count-up. Proof: the three checks; the gallery compiles.
4. **Typing rules.** `typing.ts` and its check (§5.2). Proof: `node --test
   src/components/ui/typing.check.mjs`.
5. **Typed field and steppers.** `typed-field.tsx`, `stepper-button.tsx` (with `Ledge.onPressOut`),
   `clock-stepper.tsx`, `number-stepper.tsx`, icons `minus` and `plus`. Gallery block "Steppers".
   Proof: the three checks.
6. **Tiles and rows.** `Ledge.inert`; `stage-tiles.tsx`, `stage-row.tsx`; `EffortBars` at v1
   geometry. Gallery blocks. Proof: the three checks.
7. **Small parts.** `segmented`, `notice`, `lined-field`, `letter-paper`, `score-delta` (icon
   `arrow`), `sheet-header`; icons `swap` and `note`. Gallery blocks.
8. **Requested rows** (amendment 1): `pick-row`, `choice-row`, `meta-row`, `Link.tone`, `LinkRow`.
   Gallery blocks. If the amendment is refused at review, this task is dropped and nothing else
   changes.
9. **Kept strays.** `inline-notice`, `effort-meter`, `stat-tiles` onto variants (§4.1). The
   no-family check in `fonts.check.mjs` turns on here.
10. **Gallery.** Finish §4.13: the type and icon groups, the scheme toggle, Replay.
11. **Docs.** §4.14.

---

## 11. Acceptance

- From `good-partner/`: `npm run typecheck`, `npm run lint`, `npm run check` at zero errors and
  zero warnings; `theme/*.check.mjs`, `spider-geometry.check.mjs`, `typing.check.mjs` among the
  passing files.
- `rtk proxy grep -rn -E 'type="(heading|caption|numeral)"' src` prints nothing.
- `rtk proxy grep -rln "font-gabarito" src/components/ui` lists only `dimension-token.tsx`,
  `pill.tsx`, `stat-tiles.tsx`.
- `rtk proxy grep -rn -E "from [\"']@/(utils/(loop|sanity|supabase)|constants/copy|hooks/use-(copy|loop|app-config))" src/components/ui`
  prints only the kept `button.tsx` line (`useChrome`, the loading label, as on `master`); no file
  F5 creates imports data, copy or a data hook.
- Every file in Arch §6.5's list exists and exports the named type and component; the gallery
  imports and renders each in the states of §4.13.
- `git diff --stat feat/v1-app` shows only the files of §7 and its listed foreign edits.

---

## 12. Left for the device pass

How the spider's draw and step feel at 92 and 330; the count-up's legibility; the tile's pop on the
beat with S1's timing; the hold-to-run rate on the number stepper; the iOS Done bar on the number
pad and Android's return key; `selectTextOnFocus` replacing the first key on both platforms; the
lined field's rules staying under the text as it grows; the letter paper's rotation on small
screens; every part in dark mode against the lab's dark stills.

---

## 13. Risks and defaults

| # | Open point | Default built |
| --- | --- | --- |
| 1 | The lab draws the shape scaling from the centre with overshoot; the catalogue's `spider-draw` has four phases | The catalogue's four phases on the frozen `Motion.spider`, the mark rising at 820 as in the lab |
| 2 | The lab cross-fades the old and new polygons for the step; Arch says the point steps outward and the number counts up | The point travels and the printed number counts up, on the lab's offsets (0, 220, 260 after the cue) |
| 3 | F2 and F5 both need the typing rules in the same wave | A same-named copy in `ui/typing.ts`, swapped to re-exports in wave 4 (amendment 3) |
| 4 | Today's header tiles are pieces that do not press, against "a slab means it presses" | The owner's drawing wins: `Ledge.inert`, used there only |
| 5 | The lab's stepper buttons are flat discs; the app's `.iconbtn` is a piece | A piece with the subtle face, as `IconButton` |
| 6 | Text sizes the six roles do not cover (chart figures, stepper number, letter, segments, quiet links) | `objectType` in `themed-text.tsx`, so one file names the font |
| 7 | iOS has no return key on the number pad and the Done bar's word is copy | `labels.done` optional; callers pass it from `Copy.chrome` or their copy gap; without it a tap outside commits |
| 8 | A clock stepper held down | No hold on clocks (the lab has none); the number stepper runs after 350 ms every 70 |
| 9 | A stepper button whose step `accept` refuses | Drawn disabled |
| 10 | The spider's vertex rim on Results sits on the canvas, not a card | Rim in `card` everywhere (the lab's default), `navy-ink` on night |
| 11 | Gains formatted from copy | `gainLabel(n)`; no `gainLabel`, no gains |
| 12 | `heading` in dev tools and `StateView` | `subhead`; `caption` everywhere becomes `meta`; `Link` becomes `overline` |
| 13 | The note field in a sheet and the free text differ a little in the lab (16 vs 17 px) | One type, 17/33, in both sizes |
| 14 | `ScoreDelta`'s spoken form needs words | `accessibilityLabel` from the caller; without it the part is hidden from a screen reader |
| 15 | D0's gallery may differ from master's | F5 rewrites the gallery whole from §4.13 and keeps D0's kept-part blocks |

---

## As built


Built on `feat/v1-parts`, 5 December 2026, against the amendments file (§0, §3) and the review.

**Final checks** (from `good-partner/`): `npm run typecheck` exit 0, no output; `npm run lint` exit 0,
no warnings; `npm run check`: `tests 354, pass 354, fail 0` (327 at the cut). Acceptance greps: the
retired-variant grep prints nothing; the `font-gabarito` grep lists only `dimension-token.tsx`,
`pill.tsx`, `stat-tiles.tsx`; the import grep prints `button.tsx` (`useChrome`) and F2's
`@/utils/loop/{types,clock,setup,time}` only. `git diff --stat feat/v1-app...HEAD` shows only §7's
files, the listed foreign edits, `apple-button.tsx` and `envelope.tsx`, and the new pure modules below.

### Differences from this spec, and why

| Where | Built | Why |
| --- | --- | --- |
| §4.6, §5.2, task 4, §9 A2/A3 | No `typing.ts`, no `typing.check.mjs`, no local `TileState`. Steppers import `stepClock`, `parseClock`, `typedClock` (`utils/loop/clock`), `typedNumber` (`setup`), `clock` (`time`); tiles `import type { TileState } from "@/utils/loop/types"` | Amendments §3.1. The review's one "should fix" (`parseClock`'s signature) falls away: F2's own is used |
| §3.2 amendments | `Envelope.scheme`, `AppleButton.type` (default `signIn`, the old behaviour) | Amendments §3.2, §3.4 |
| §4.5 motion | The draw's shape lands on a spring tuned to the lab's `spDraw` curve (`PartsMotion.spider.land`, fix round 1), on `Motion.spider`'s start times; the rest `ease.out` | Risk 1 left the curve open; the lab has it, and a once-a-day draw should land with weight. One added `PartsMotion` key |
| §4.5 timeline | `spiderCues` (pure, checked) gives every cue; with `draw` and `step` the step starts at draw T + 800 | Arch §8.6 (more than two cues is a checked function); amendments §3.3 |
| §4.5 skip | A touch lands a draw or step only while one is running (`running` is 1 from its start to `spiderEnd`) | `useSnapOnTouch` would otherwise jump the Done strip's step to its end on any tap before the Feedback closes |
| §4.6 | `stage-tile-look.ts` + check: the state-to-look table, and every face on one floor | Dispatch: tile states to looks proven offline |
| §4.6 just | The pop is set in a layout effect when the hold ends; a tile that becomes `justDone` after mount also holds and lands. Once per tile instance (one instance per `n`) | No full-size frame of the done look before the pop |
| §4.8 | `TypedField` gains optional `muted` (the number stepper's `unset`). The stepper buttons' disabled look is 0.35 (the lab's), drawn by a wrapper, the `Ledge` not faded | `unset` needs it; spec's 0.35 |
| §4.11, §4.12 | `paper-rules.ts` + check. Lined field rules at 31 + 33k from the inside top (the lab's gradient starts at the padding box, not at padding + 31); letter rules at 12 + 34k (the lab's pattern set 14 down) | The lab is the visual truth; spec's "+ 31" read as from the padding |
| §4.12 | `score-delta-look.ts` + check: `play` omitted, false, true (amendments §3.3) | Dispatch: score delta proven offline |
| §4.12 | `ScoreDelta`'s arrow is lifted 3 off the baseline | An SVG sits its bottom on the baseline; the lab's "→" sits higher |
| §4.12 | `LetterPaper`'s text is a plain `Text`, `objectType.letter` + `text-content` | `ThemedText` adds the dark ink, which would be white on paper that stays light |
| amendment 1 | `MetaRow` is labelled `text`, valued `intensityLabel` (`accessibilityValue`) | No joining punctuation literal in a part |
| amendment 1 | `ChoiceRow` is 52 high with no `sub`, 64 with one | No sheet context exists; in the lab every sheet `choice` has no sub and every Me row has one |
| §4.13 | The gallery drops `OptionRow`, `TextInput`, `NumberInput` (S3a's, may be rebuilt) and `QuestionCard` (S7 deletes it); `PickRow` and `LinedField` take their places. Gallery built once at task 10, not per task | Fewer cross-slice imports |
| tasks | Tasks 1 and 9 done together (the strays moved with the scale); Link's tones landed in task 1 | The no-family check could be on from the first commit |

### Foreign edits (each only swaps a retired variant)

`components/state-view.tsx` (heading to subhead, caption to meta), `components/onboarding/inputs/field.tsx`
(caption to meta), `components/dev/ui-capture.tsx`, `components/dev/spike/{camera-probe,carry-probe,
hit-stop-probe,spike-index,spike-shell}.tsx`. Left alone as §4.1 says: `tab-bar.tsx`,
`onboarding/inputs/option-row.tsx`, `table/deck.tsx`.

### Copy gaps, SQL, blocked

None. Parts take every word as a prop; the gallery's strings are dev-only. Nothing blocked.

### For the slices that draw these parts

- `Spider` with `draw` is hidden until `active`; with only `step` it rests at `from`. Each plays once a
  session (`forgetSpiderPlays` is dev only); once `active`, a draw or step already played elsewhere
  arrives at its end. The chart is at most `size` wide, so it sits in a row with no wrapper.
- `StageTiles.justDone` may be set at mount or later; the tile holds `justDelay` then lands. The part
  has no skip of its own: S1's beat skip should pass `justDelay={0}` or accept the landing.
- `ScoreDelta` and the tile landing have no touch skip (each is a short spring after the caller's delay).
- `TypedField`: "a tap outside commits" needs the screen to blur on tap (a `ScrollView` with
  `keyboardShouldPersistTaps="handled"` or a dismiss); the part cannot.
- `Segmented<T>`: pass the type argument when `onChange` is a typed `setState` (inference widens to `string`).

### Fix round 1

| Review # | Fixed | How |
| --- | --- | --- |
| 1 critical | A draw or step already played (another chart, or scores changing to a set already seen) arrives at its end state | `spiderPlan` (pure, checked: first play, second chart same key, scores back to a played set, Reduce Motion) returns `play`, `land` or `none`; `land` cancels and sets the part's values to 1, so the count-up shows `to`. Gallery blocks 3 and 4 (same step) both end at 56 |
| 2 important | Outer view `maxWidth: size` too | A chart in a `flex-row` takes only its own width |
| 3 | `running` falls to 0 when the last cue ends (`spiderEnd`, checked) or on a skip | The comment now says so |
| 4 | The shape lands on a spring, `PartsMotion.spider.land` `{damping 17, stiffness 170}` (ratio 0.65, ~7% over at ~320 ms), checked against the lab curve's overshoot | Overshoot from springs only; Reduce Motion unchanged |
| 5 | Unmount cancels every animation: spider (and its `running`), score delta, tiles, the select mark and pop, `Ledge`'s press; timers (tile hold, stepper hold) were already cleared | No count calls back into a chart that has gone |
| 6 | Both steppers are one `adjustable` element: value, increment, decrement, activate (focuses the field). `TypedField` sits in a 44-high press area that focuses it; the drawn field stays 42 | `TypedField` takes an optional `ref` (`TypedFieldHandle`); no prop changed |
| 7 | `clampScore` holds scores to 0 to 100 in `polygon` and `stepValues`, checked | Bad data draws a capped chart |
| 8 | `Notice` announces on iOS only (Android reads its live region once) and renders nothing for empty text | |

### Left for the device pass

The spider's draw (the landing spring's give against the lab curve) and step at 92, 290 and 330, and the count-up's
legibility and width; the moved ring at 92 clipping at the canvas edge (3.4× of a 4 dot near the rim);
the Start here flag's position on each point; names and printed scores against the lab; the tile's
hold and pop with S1's 340 / 240 and its check drop; the today ring's canvas gap and the program
ring's alignment with neighbours; the stepper hold rate (350, then 70) and the first-step haptic; the
iOS Done bar on the number pad and Android's return key; `selectTextOnFocus` replacing the first key;
the clock field typing without a ":" key; the lined field's rules staying under the text as it grows
(iOS and Android line heights); the letter's rotation on small screens; the score delta's arrow on
the baseline; every part in dark against the lab's dark stills (the gallery's switch at the top).

### After the screen reviews and the runtime fixes (2026-12-06, docs pass)

- **`fit` is required on a self-aligned `Ledge`.** The face's `flexGrow` let a piece given `self-start`,
  `self-center` or `self-end` fill the height on offer: `StepperButton`'s minus and plus became columns the
  height of the screen (the clock sheets, Today's custom time, Setup's "Together for"), and `IconButton`'s
  close became a capsule (the next-program screen, the full-screen paywalls). Both pass `fit` now, and
  `ui/ledge-fit.check.mjs` fails on any `<Ledge>` that self-aligns without it.
- **A `TextInput`'s `textAlign` goes in `style`.** NativeWind's preview throws on render for a `textAlign`
  class on a `TextInput` (and a `bg-*` class on an `ImageBackground`); `theme/native-style-mapping.check.mjs`
  scans for both. Found through the sign-in code field (spec 10).
- **Foreign edits from the review fixes**, each with its slice's check: `Link` gains `disabled` and
  `underline` (Me M2); `AppleButton` gains `disabled` and `disabledLabel` (account I4); `StageTiles` takes
  `pulse` and `pulseDelay` (Today's ring pulse) and draws `tileLook`'s new `softEdge` (program M2);
  `LetterPaper` takes `ground` (Me I3); `StatTiles` sizes through `stat-tiles-layout.ts` (Me I1);
  `objectType` gains `aboveLine`, `metaFact` and `rowLink`; `global.css` gains the `corner` and
  `corner-ledge` tokens with their dark pair.
- **`TextAction` is a kit part,** `components/ui/text-action.tsx`, moved from S2's folder in wave 4's
  tidy pass (it serves the program screen, its done sheet and the next-program screen).
- **The sheet keeps its close control** (ledger ruling 28), a declared departure from the lab.

### Last fix round (review 17, the final review; 2026-12-06)

- **`Link` has no `external` prop** (review 17 M2). It had no caller: the only presses that leave the app for a URL
  are the paywall's terms and privacy, drawn by `LegalRow` (its own `Pressable`, announced as a link), and Me's
  Manage, a `Button` that opens the Customer Center. Every `Link` is announced as a button.
- **`StatTiles` sizes through `statTileWidth`** (review 17 I1; spec 11's As built), and `StatItem` takes `spoken`,
  the figure as a screen reader says it when `children` replace it.
- **`FullScreenFrame` takes `footerRule`** (review 17 M1; spec 14's As built).
