# Design rules

Colour, components and screens for Good Partner. The playable reference is `index.html`: switch theme, and
**Today's dimension** recolours the dealt card and the action-complete celebration.

Every motion says something. Nothing loops on an idle screen or looks like a control asking to be pressed.

## Where values live

| File | Holds |
| --- | --- |
| `tokens.js` | All values: `HUES_V2` (lavender, mint, danger, six dimension families keyed by dimension id), `DIM_COLOUR` (each tile's name, glyph and figure colour), `BRAND_V2`, `GRAY_V2`, `NEUTRALS_V2` (paper + navy), `TYPE_V2`. `applyTokens()` writes the CSS vars, including `--d-second`, `--d-figure`, `--d-ledge`, `--navy` |
| `ledge.css` | Styles: pieces, the screen kit, navy card, tiles, state view, kept-day sheet, celebrations, motion, dark |
| `parts.js` | Primitives: `ICONS_PH` and `icon()`, `tokenX`, `effort`, `bestTag`, `dimLabel`, `meta`, `scoreRows`, `altRow`, `weekTrack`, `board`, `dealtCard`, `dayNumeral`, `streakPiece`, `stage`, `iconBack`, `quizTop`, `historyV2`, `ticks`, `statTiles`, `keptCard`, `markArt`, `stateView`, `dimTile`, `keptSheet`, `replay` |
| `screens-v2.js` | Every screen, celebrations included. Its header comment is the rule set |
| `system.js` | Foundations (palette, dimension tiles, motion table) and primitives |

URL flags: `#dark`, `#flipped`, `#dim=<id>`. Celebrations play when scrolled into view; **Replay** is a reference
control, not app UI.

## Colour

Text, icons and glyphs all ≥ 4.5:1.

| Role | Light | Dark | Notes |
| --- | --- | --- | --- |
| **Navy**: ink · anchor card · night screen | `#262C46` | ink `#F8F1F3`; anchor and night stay `#262C46` | ink on paper 12.8:1. On navy: white 13.7:1, periwinkle `#BBCFFF` secondary text 8.8:1; raised `#343B58`, track `#49516F` |
| **Lavender**: action face / slab / label | `#8E86E9` / `#5E52B0` / `#FFFFFF` | same | act, chosen-for-you, today. White label is 3.1:1, so button labels are 19px Bold (large text). Small white text sits on the slab `#5E52B0` (6.3:1). Lavender text `#443393` (9.2:1 on paper) |
| **Periwinkle**: lavender's ground | `#BBCFFF` | `#242241` | streak piece, the state mark's disc |
| **Mint**: done | `#06F3A6` on `#06B57A`, label navy (9.4:1) | same | completion only. Done text `#056643` / `#61ECAE` |
| **Blush**: paper / card | `#FEF5F7` / `#FFFFFF` | `#0C0F1A` / `#191D2D` | |
| Muted / border / border-strong / card slab | `#575D72` / `#F0E4E7` / `#D8C5CA` / `#E3D0D5` | `#ABB0C5` / `#262A3C` / `#3C4155` / `#2D3245` | muted 6.1:1 on paper, 8.9:1 on dark paper |
| **Danger**: destructive / text | `#CC113A` (white label 5.7:1; 5.3:1 on paper) | text `#F8767C` (7.2:1) | darker than Expression's `#F91548` (ΔE 9.3) |
| Presence · Expression · Initiative | Cyan `#71E1F9` · Red `#F91548` · Orange `#FF9D01` | same | figures: Blue `#373EE6` · Orange · Red; glyph black (12.1 · 4.6 · 8.8:1) |
| Resilience · Curiosity · Reliability | Purple `#9330B1` · Lime `#B0EA02` · Hot pink `#FE2494` | same | figures: Hot pink · Green `#009D00` · Purple; glyph white on Purple (6.4:1), black on Lime (12.8) and Hot pink (5.2) |

Radios and checks: lavender fill, white dot or tick. Closest colour-blind pair: Orange / Lime, ΔE 7.9
(deuteranopia). Closest to a brand colour: Lime / Mint, ΔE 10.3.

**Dimension recipe (OKLCH).** Faces at the sheet's lightness. Ledge = face −.17 L; tint .965; edge .89; ink .40;
dark tint / edge / ink .27 / .37 / .92. Ink on paper ≥ 8.4:1 in both themes. Purple is 2.2:1 on navy, so **on
navy, and everywhere in dark, every token wears a white rim**.

**Tiles.** Each dimension is a tile: its colour as ground, a shape as the **figure**, the glyph on top (black;
white on Purple). The figure appears only on the dimension's own tile (action-complete celebration, foundations).
On paper, text about a dimension is in its ink.

## Rules every screen follows

1. **Paper for reading.** Blush paper, white cards, navy ink.
2. **One navy anchor a screen, at most**, for what is about you or chosen for you: the recommended program
   (results), the pitch (paywall), your identity and stats (profile), the day's action (Today).
3. **The night screen twice:** welcome and program complete.
4. **A slab means it presses.** Static content is flat. Pieces get a 2px outline in their slab colour and a lit
   top edge.
5. **Dimensions are tokens**: a disc with its glyph, plus the name. A dimension's colour is a ground only on the
   dealt card's band and its celebration tile. No tinted cards.
6. **Lavender means act, or chosen for you; mint means done.** Every other non-dimension colour is one of the five.
7. **One action per footer.** Back is a top-left icon (`iconBack`).
8. **Nothing is colour-coded alone.** Difficulty → effort meter. Reflections → plain words. Best match → a tab
   with a star on the card edge.
9. **Type.** Gabarito. Display 40/44 ExtraBold −1; heading 24/30 ExtraBold; labels 14 SemiBold sentence case;
   buttons 19 Bold sentence case; day number 64 Black.

## Components

| Piece | Rule |
| --- | --- |
| Selected option | White piece in a lavender frame on a lavender slab; filled marker with a white dot or tick; stays raised |
| Today's tile | Lavender piece; its ring pulses once on arrival |
| Difficulty | Effort meter: three rising bars and the word. Not coloured from the CMS |
| Progress | Week track (5 tiles) and board (4×5); the quiz has a chunky bar. Not set in the CMS |
| Kept tiles | Pressable: open the kept-day sheet |
| DealtCard | **Front:** navy, the day's action; its dimension a disc breaking the top-right corner. **Back:** white card, 14px spine in the dimension's colour, framed and slabbed in navy; the reason at 22 ExtraBold |
| Results | Two steps, no scrolling. `results.scores`: head, six bars growing in, the insight, "See your program". `results.program`: back, "Your program", the navy card, others collapsed under "Or start with". Lowest rows: neutral wash, heavier name, a star |
| Welcome | Logo at 216px on the night screen. Behind it a drifting glow (lavender, periwinkle, a little cyan; blurred; 14–20s) and 34 faint periwinkle shapes (circles, rounded squares, rings at 11–16%), each fading in, drifting and out on its own ~8s cycle (±30%), staggered so 18–30 show at once. Nothing behind the copy; a navy fade behind the button |
| Icons | Phosphor. **Fill** for the six dimension glyphs (leaf, heart, lightning, shield, compass, anchor), the star and the sparkle; **Bold** for the rest. The two-shapes mark (`pair`) is our own: streak piece, avatar, emblem, states |
| `StateView` | Two-shapes mark with a badge (warning: error, wifi-slash: offline, sparkle: empty), one heading, one line, one action. Today error / no program / no action, profile error / no scores, paywall nothing-to-sell, celebration error |
| Loading | Skeletons shaped like the screen, on paper |

Screens: onboarding (welcome, preamble, four quiz types, results ×2, program overview, account ×2, trial,
bridge), paywall ×3, Today ×9 states, celebrations ×4, profile ×4. No Programs tab.

## Celebrations

Escalate by **scale and sequence**. Frequency sets volume: the daily one is short and skippable. Under Reduce
Motion each shows its end state at once, with no ring or confetti.

**Action complete** (daily, ≤ 1.5s to settled, tap anywhere skips): on paper, the day's tile.

| t (ms) | Beat | Haptic |
| --- | --- | --- |
| 0 | "Mark as done" press-in | `press` |
| 200 | The day's tile (196px) drops in: scale 0 → 1.12 → 1 | — |
| ~420 | A ring in the tile's figure colour bursts once (400ms, fades) | `success` |
| 600 / 680 | "Another day kept", then the line, rise 12px and fade in | — |
| 900 | Today's tile on the week track flips lavender → mint | `tap` |
| 1200 | "How did that feel?" pills arrive; Continue is live from frame 0 | — |

**Week complete** (weekly, ≤ 2.5s): the program's tile drops in; the week's five tiles flip mint 90ms apart (a
`tap` each, rising); the mint **W2** badge drops in beside "Quality of attention, kept" at ~1.45s.

**Program complete** (once per program): the night screen. Confetti in all six faces falls once (2.4s); the
lavender emblem with the two-shapes mark drops in at 700ms (`triumph`); the 4×5 board assembles row by row from
950ms. Then "See how you've changed" → profile, the spider drawing from baseline to now.

**Error:** paper, `StateView` with the error mark: "Couldn't load your celebration. Your day is still kept." → Back to Today.

## Kept-day sheet

Tap a kept tile on the week track or board → bottom sheet (`today.kept-day`): date and day number, the action's
title, its dimension token and name, the chosen reflection, "Kept". Read-only; close top-right or drag down.

## Dark

Paper `#0C0F1A`, cards `#191D2D`, ink `#F8F1F3`. Tokens wear a white rim (Purple on dark card is 2.6:1). The navy
anchor card takes a navy-track outline. The state mark's disc is lavender. The night screen stays navy, a step
lighter than dark paper.

## Building it in the app

- Tokens in `good-partner/src/global.css` and `src/theme/index.ts`, checked by `tokens.check.mjs`: the five brand
  colours and white, `navy`, `navy-2`, `navy-muted`, `navy-track`, the six dimension families **keyed by dimension
  id**, each with `glyph` and `figure`. No `color-mix`.
- **Navy** is one component, two variants: `screen` (full-bleed night) and `card` (anchor: 22px radius, navy-2
  slab, outline in dark). Content on it uses the navy tokens.
- **Tile** (`DimensionTile`): ground `View`, two absolutely positioned figure `View`s (circle bottom-right, rotated
  rounded square top-left), glyph centred. Radius 13% of size, `overflow: hidden`.
- **Lit top edge**: a 2px absolutely positioned `View` at ~22% white, not a shadow. Best-match ring, token rims and
  today's ring are borders on wrapper `View`s.
- Icons: `phosphor-react-native`.
- Springs in Reanimated; haptics through the app's haptic helper (`tap`, `select`, `press`, `success`, `triumph`).
  Confetti: 54 pieces, one fall, then unmount.
- **Welcome field:** a seeded layout (stable between launches) of 34 absolutely positioned `View`s, each one
  Reanimated loop of opacity 0 → 1 → 1 → 0 with a small translate, scale and rotation, offset by its phase. The
  quiet zone comes from the measured copy block. Pause on blur; under Reduce Motion show it still. The glow needs
  Skia or a pre-rendered blurred image.
- React Compiler rules apply: hooks before early returns; no component resolved into a variable.

## Open questions

1. **Welcome tempo.** Medium (~8s per shape) is the default; Slow (~12s) and Quick (~5s) sit beside it under
   *Welcome tempo* in `index.html`.
2. **Bright bands at night.** If Cyan and Lime glare in the dealt card's band in dark, dim the band face ~10% in
   dark only.
