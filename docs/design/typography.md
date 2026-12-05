---
name: typography
description: The app's type scale after the v1 revision: each ThemedText variant and objectType key with its size in points, weight family and the lab class it mirrors. Read when choosing a text style or checking one against the lab.
---

# Typography

One family, Gabarito, six static weights (Regular, Medium, SemiBold, Bold, ExtraBold, Black),
each its own font family. Sizes are points; "a/b" is size over line height. The source of truth
is `good-partner/src/components/themed-text.tsx`; `theme/fonts.check.mjs` holds it to this table.

## Content and control styles (`ThemedText type`)

| Variant | Size | Weight | Tracking | Colour | Lab class |
| --- | --- | --- | --- | --- | --- |
| `todayTitle` | 26/32 | ExtraBold | -0.4 | content | `.t-today` |
| `display` | 32/38 | ExtraBold | -0.6 | content | `body[data-type="r1"] .t-display` |
| `subhead` | 20/26 | ExtraBold | -0.2 | content | `body[data-type="r1"] .t-subhead` |
| `overline` | 14/20 | Medium | 0 | muted | `body[data-type="r1"] .t-overline` |
| `body` | 16/24 | Regular | 0 | content | `body[data-type="r1"] .t-body` |
| `meta` | 13/18 | Medium | 0 | muted | `.t-meta` |
| `label` | 16/22 | Medium | 0 | content | `.t-label` |
| `button` | 19/24 | Bold | 0 | content | `.t-button` |
| `ledgerNumber` | 14/20 | SemiBold, tabular | 0 | content | ledger figures |
| `default` | as `body` | | | content | |

## Object type (`objectType`)

| Key | Size | Weight | Lab |
| --- | --- | --- | --- |
| `stepperFigure` | 32/38, -0.6 | ExtraBold, tabular | `.clockinput`, `.numinput` |
| `linedInput` | 17/33 | Regular | `.linedfield` |
| `letter` | 19/34 | Medium | `.notecard` |
| `chartName` | 12/16 | Medium | spider names |
| `chartScore` | 15/18 | ExtraBold, tabular | spider scores |
| `chartGain` | 13/18 | Bold, tabular | `.sp-gain` |
| `chartFlag` | 12/16 | Bold | `.sp-mark` text |
| `tileNumber` | 20/24 | Black | `.tile-piece` |
| `tileNumberFlat` | 18/22 | ExtraBold | `.tile-flat` |
| `tileNumberLg` | 22/26 | Black | `.wt.lg .tile-piece` |
| `tileNumberLgLater` | 22/26 | ExtraBold | `.wt.lg .tile-piece.later` |
| `deltaWas`, `deltaNow` | 22/26 | SemiBold, ExtraBold, tabular | `.scorestrip .delta` |
| `deltaWasNight`, `deltaNowNight` | 24/28 | SemiBold, ExtraBold, tabular | `.bonusline .delta` |
| `segment` | 15/19 | SemiBold | `.segopt .t-label` |
| `link` | 15/20 | SemiBold | `.r1links button` |
| `settingValue` | 17/22 | ExtraBold, tabular | `.setrow .setval` |

Retired: `heading` (now `subhead`), `caption` (now `meta`), `numeral` (deleted with its user).
