# Ledge v2 — Blush & navy on the Table: design

**Date:** 2026-11-23 (rewritten the same day after the palette, design and effects passes)
**Status:** design complete in the reference; nothing built; nothing felt on a device
**Scope:** iOS **and Android**, built and verified together

This began as a port of the old app's look ("Ledge": Gabarito, candy hues on white, the
press-down slab). Three passes then changed most of what it said. This rewrite folds their
results into one document so the build has a single place to argue from.

| Pass | Output | What it settled |
| --- | --- | --- |
| Palette | `docs/design/ledge/palettes.html` | Blush & navy structure (option D) in Category-tiles colours (option J) |
| Design | `docs/design/ledge/index.html`, `handover.md` | Every screen and state, the component set, icons, dark mode |
| Effects, first | `feel/feel-profile.md`, `feel/effects-catalog.md`, `feel/flows/*.md` | Motion and haptic vocabulary, per-flow beat sheets, seven bugs in today's code |
| Effects, second | `effects.html` (`effects-table.js`), `feel/alternatives/` | **The Table**: the app staged as one tabletop; the once-a-day moments restaged |

What survives from the old app: Gabarito, the ledge (a face on a slab that presses), the
roundness, and the rule that there is one styling system. The old palette does not. The audit
that produced those rules is kept as Appendix A.

## Sources and precedence

This spec records decisions and points at the file that holds each value. It does not restate
the 88 KB effects catalogue. When two sources disagree, the earlier in this list wins:

1. This spec.
2. `effects-table.js` card notes (second effects pass) — for `deal-in`, `mark-done-commit`,
   `celebrate-action`, `celebrate-week`, `celebrate-program`, scene transitions, and the
   **layout** of anything the Table adds or restages (deck, question card, plaque, pop-up
   page, book). `index.html`'s `celebration.*` frames are the first pass and are superseded.
3. `feel/flows/*.md` — state machines, slow and failed writes, implementation notes.
4. `feel/effects-catalog.md` — tokens, haptics, every other named effect, the rules.
5. `handover.md` — colour, components, screens. (Its line "this file wins over the spec"
   referred to the previous version of this spec.)
6. `tokens.js`, `parts.js`, `ledge.css`, `screens-v2.js` — exact anatomy not stated above.

Two things in the lower sources are overruled here and should not be built: celebrations as a
`transparentModal` route over `NativeTabs` (flows, catalogue Q5), and the native `formSheet`
(catalogue Q10). See *Architecture*.

## Goals

- The app on iOS and Android, light and dark, wearing Ledge v2 on every screen and state in
  the reference: onboarding, paywall ×3, Today ×9, celebrations ×4, Profile ×4.
- The Table: one staged world, with the five restaged moments and the scene transitions.
- One press primitive, one palette, one type ramp, one motion vocabulary — each stated once
  and machine-checked where a check can reach it.
- The seven bugs found by the effects pass fixed (*Behaviour changes*), because the new
  flows are built on the code that has them.
- `npm run check`, `typecheck` and `lint` at zero errors and zero warnings. (Lint crashes at
  baseline; fixing that is the first task.)

## Non-goals

- Old-app features: XP, levels, four categories, the swipe deck, Explore.
- A re-enrolment or program-switching flow after day 20 (open question 3).
- A re-score after the program, so no real "baseline → now" spider (open question 4).
- Sound. Streak-milestone celebrations. An in-app haptics switch.
- The alternatives not picked: Toybox, Diorama as a world, hold-to-commit, the bold
  "dealt from the stack" deal, the restrained "keepsake" celebration.
- New store assets. A runtime switch between looks.

## Anti-goals

- A second styling engine, raw palette classes in screens, dynamic class strings.
- Colour as the only carrier of meaning.
- Motion that asks for attention: nothing loops on an idle interactive element.
- Slot-machine reward, streak anxiety, an animated loss.
- Losing what the app got right: the pinned-CTA layout, Reduce Motion support, the CMS
  trust boundary, the check suite, "never optimistic" on the day's write.

## Constraints

- Expo SDK 57 · RN 0.86 · React 19 with **React Compiler on** · Reanimated 4.5 · Skia 2.6 ·
  NativeWind 5 preview + Tailwind 4 · react-native-gesture-handler 2.32.
- React Compiler: hooks before early returns; no component resolved into a render-scoped
  variable; shared values written with `.set()` in handlers and effects, read with `.get()`
  outside worklets, never in dependency arrays; no `useCallback` around a handler that
  writes a shared value.
- Classes are complete literals in source.
- Android by construction: no `shadow-*` (slabs, rings, rims, the lit edge and ground
  shadows are Views or Skia); `perspective` first in any transform array; fonts addressed
  by per-weight family; no iOS-only API in a primitive.
- `ios/` and `android/` are generated. Fonts, splash and icon colours need one native
  rebuild per platform; everything else is JS.
- Branch in place (`feat/ledge-v2`), no worktree.
- Device floor (assumed, open question 1): 2019-class iPhone, mid-range Android, New
  Architecture.

---

## 1. The rules every screen follows

1. **Paper for reading.** Blush paper, white cards, navy ink. Almost every screen.
2. **One navy anchor a screen, at most**, for what is about you or chosen for you: the
   recommended program (results), the pitch (paywall), identity and stats (Profile), the
   day's card (Today).
3. **Night twice:** welcome and program complete. Nowhere else.
4. **A slab means it presses.** Static content is flat. Pieces carry a 2px outline in their
   slab colour and a lit top edge. One exception: the navy anchor card sits on a slab and
   does not travel.
5. **Dimensions are tokens** — a disc with its glyph, plus the name. A dimension's colour is
   a ground only on its own moments (the corner disc of the dealt card, its celebration
   tile, its figures in the cascade). No tinted cards.
6. **Lavender means act, or chosen for you. Mint means done.** Every other non-dimension
   colour is one of the brand five.
7. **One action per footer.** Back is a top-left icon.
8. **Nothing is colour-coded alone.** Difficulty is an effort meter; a reflection is plain
   words; best match is a tab with a star.
9. **Objects persist.** The card on the bridge is the card on Today is the card that is
   stamped; the tile it becomes is the tile on the week track and the board.

## 2. Colour

Declared in `good-partner/src/global.css`, mirrored in `src/theme/index.ts`. No `color-mix`.
Every token has a `-dark` pair (identical where the table shows one value).

**Brand five and white:** Navy `#262C46` · Lavender `#8E86E9` · Periwinkle `#BBCFFF` ·
Mint `#06F3A6` · Blush `#FEF5F7`.

**Neutrals**

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `canvas` | `#FEF5F7` | `#0C0F1A` | paper |
| `canvas-subtle` | `#F6EAED` | `#131624` | recessed areas, skeletons |
| `card`, `surface` | `#FFFFFF` | `#191D2D` | cards, pieces, sheets, fields, tab bar |
| `card-ledge` | `#E3D0D5` | `#2D3245` | neutral slab and piece outline |
| `content` | `#262C46` | `#F8F1F3` | text |
| `content-muted` | `#575D72` | `#ABB0C5` | secondary text |
| `border`, `track` | `#F0E4E7` | `#262A3C` | dividers, empty tiles, bar tracks |
| `border-strong` | `#D8C5CA` | `#3C4155` | unselected radio ring, path line |
| `accent` | `#443393` | `#B7B5FC` | lavender text: links, "start here" |
| `accent-soft` | `#E8EEFE` | `#302D55` | lavender wash |
| `success` | `#056643` | `#61ECAE` | done text |
| `success-soft` | `#D2FAE4` | `#083724` | done wash |
| `danger` | `#CC113A` | `#F8767C` | validation text |

**Navy** (same in both schemes): `navy` `#262C46` · `navy-2` `#343B58` (raised things and
slabs on navy) · `navy-muted` `#BBCFFF` (secondary text) · `navy-track` `#49516F` (tracks,
empty tiles, the anchor card's outline in dark) · `navy-ink` `#FFFFFF`.

**Families.** Named by meaning, not hue — the hue changed twice in one day; the meaning did
not. Roles: `face`, `ledge`, `on` (label or glyph on the face), `soft`, `soft-ledge`, `ink`
(text on paper). `face`, `ledge` and `on` are the same in both schemes except for `neutral`.

| Family | face | ledge | on | soft L / D | soft-ledge L / D | ink L / D |
| --- | --- | --- | --- | --- | --- | --- |
| `action` | `#8E86E9` | `#5E52B0` | `#FFFFFF` | `#BBCFFF` / `#242241` | `#98B0EB` / `#3D3A60` | `#443393` / `#E1E1FF` |
| `done` | `#06F3A6` | `#06B57A` | `#262C46` | `#E7F8EF` / `#002F1D` | `#BCE7CF` / `#044C32` | `#005638` / `#CEEDDC` |
| `destructive` | `#CC113A` | `#7B011E` | `#FFFFFF` | `#FEEFEF` / `#42131A` | `#FDCDCC` / `#632A30` | `#7B242D` / `#FEDBDA` |
| `presence` | `#71E1F9` | `#31AAC1` | `#141414` | `#E4F8FC` / `#062C33` | `#B2E5F1` / `#1D464F` | `#0A515D` / `#C7ECF5` |
| `expression` | `#F91548` | `#A5012B` | `#141414` | `#FEEFEF` / `#421518` | `#FDCDCC` / `#632C2E` | `#7B242D` / `#FEDBDA` |
| `initiative` | `#FF9D01` | `#B87002` | `#141414` | `#FEF1E4` / `#392001` | `#F4D4B5` / `#5B3606` | `#663D03` / `#F8E0C9` |
| `resilience` | `#9330B1` | `#59006F` | `#FFFFFF` | `#FAEFFE` / `#341A3D` | `#EAD0F3` / `#51315B` | `#612E71` / `#F0DDF7` |
| `curiosity` | `#B0EA02` | `#83AF05` | `#141414` | `#F0F6E7` / `#1E2C00` | `#D2E2BB` / `#354711` | `#3B5002` / `#DEEACD` |
| `reliability` | `#FE2494` | `#AE0062` | `#141414` | `#FEEFF3` / `#401527` | `#FACCDB` / `#602C40` | `#772549` / `#FCDAE5` |

`neutral` flips every role: face `#FFFFFF` / `#2D3245`, ledge `#E3D0D5` / `#191D2D`, on
`#262C46` / `#F8F1F3`, soft `#FFFFFF` / `#191D2D`, soft-ledge `#E3D0D5` / `#2D3245`, ink
`#262C46` / `#F8F1F3`.

Each dimension also has a **figure** — the shape drawn on its tile, decoration only, never
type: presence `#373EE6`, expression `#FF9D01`, initiative `#F91548`, resilience `#FE2494`,
curiosity `#009D00`, reliability `#9330B1`.

Dimension families are **keyed by dimension id**. An id the app does not know resolves to
`neutral` with a `circle` glyph. The CMS no longer chooses a dimension's colour.

**Contrast, as computed for this rewrite** (`contrast.check.mjs` asserts each line):

- `on` / `face` ≥ 4.5 for `done`, `destructive` and all six dimensions (lowest: expression
  4.59).
- `action-on` / `action-face` is **3.12**. It passes only as large text, so the button
  label is 19px Bold (WCAG large = 18.66px bold) and the type check pins that. Small white
  text on lavender is not allowed; it goes on `action-ledge` (6.34).
- `ink` ≥ 4.5 on `canvas`, on `card`, on its own `soft` and its own `soft-ledge`, both
  schemes (lowest: action ink on its soft-ledge, 4.55).
- `content`, `content-muted`, `accent`, `success`, `danger` ≥ 4.5 on `canvas`,
  `canvas-subtle` and `card`, both schemes (lowest: danger on canvas-subtle, 4.83).
- `navy-ink` and `navy-muted` ≥ 4.5 on `navy` and `navy-2` (lowest 7.05).
- `accent` on `accent-soft` and `success` on `success-soft` ≥ 4.5.

Known and accepted: lavender against blush paper is 2.91:1 and mint is 1.36:1, so neither
may be the only sign of a state. Selection also carries a filled marker with a dot or tick
and a heavier label; a kept tile carries a check; today's tile carries its number and ring.
Resilience's purple is 2.15:1 on navy and 2.63:1 on a dark card, so **on navy, and
everywhere in dark, every token wears a 2px white rim** (a border on a wrapper View).

## 3. Type

Gabarito only, six static weights, embedded with the `expo-font` config plugin, each weight
its own family. `ThemedText` is the only place a family is named. Variant names are
unchanged, so no screen's `type=` prop moves.

| Variant | Size / line | Weight | Notes |
| --- | --- | --- | --- |
| `display` | 40 / 44 | ExtraBold | tracking −1 |
| `heading` | 24 / 30 | ExtraBold | tracking −0.3 |
| `subhead` | 20 / 26 | SemiBold | |
| `numeral` | 64 / 64 | Black | tracking −2; the day number |
| `body` | 16 / 24 | Regular | |
| `caption` | 14 / 20 | Regular | |
| `label` | 16 / 22 | Medium | |
| `overline` | 14 / 20 | SemiBold | **sentence case**, no tracking |
| `ledgerNumber` | 14 / 20 | SemiBold | tabular figures |
| `button` | 19 / 24 | Bold | **sentence case**; large text on purpose |

`statusBadge` is removed with `StatusBadge`.

## 4. Shape, depth and the piece

- Radii: `sm` 6 · `tile` 14 · `card` 16 (options, fields, tab tile) · `sheet` 20 (flat
  cards, the dealt card) · `anchor` 22 · `button` 24 · `pill` 999. Sheets round 28 at the
  top. A dimension tile rounds at 13% of its size.
- Depth: `sm` 4 (icon buttons, pills, tiles, the streak piece) · `control` 6 (buttons,
  option rows) · `card` 10 (the dealt card) · the anchor's static slab 8.
- Buttons are 56 high (filled, outline and Apple alike), option rows pad 14, fields are 52
  minimum with a 2px border always.
- **A piece** = face + slab + a 2px outline in the slab colour + a lit top edge (a 2px
  absolutely positioned View at ~22% white). No drop shadows anywhere.
- Touch targets are at least 44 × 44pt. The reference's 40px icon button and 42px streak
  piece are too small as drawn; `hitSlop` makes up the difference.

## 5. Icons

Phosphor (`phosphor-react-native`, MIT). **Fill** for the six dimension glyphs (leaf,
heart, lightning, shield, compass, anchor), the star and the sparkle. **Bold** for the rest
(calendar, user, check, carets, lock, clock, envelope, arrows, x, warning, wifi-slash,
bell). The two-shapes mark stays our own drawing. `lucide-react-native` is unused and is
removed, as is `moti` (its only callers, `pulse.tsx` and `spin.tsx`, are retired).

| Dimension | Tile | Figure | Glyph |
| --- | --- | --- | --- |
| presence | Cyan | Blue | leaf, black |
| expression | Red | Orange | heart, black |
| initiative | Orange | Red | lightning, black |
| resilience | Purple | Hot pink | shield, **white** |
| curiosity | Lime | Green | compass, black |
| reliability | Hot pink | Purple | anchor, black |

## 6. Components

Anatomy for each is the named function in `parts.js` and its rules in `ledge.css`.

| Component | What it is | Reference |
| --- | --- | --- |
| `Ledge` | The press primitive. States: rest, pressed, selected (**stays raised**; frame and slab turn lavender, face stays white), dimmed (travels, runs validation, no `tap`), disabled, static | `.ledge` |
| `Button` | `filled` (intents `primary` → action, `success` → done, `destructive`, `neutral`), `outline` (flat), `text`. Loading shows a spinner only after 150 ms | `btn`, `btnOutline`, `btnText` |
| `IconButton` | Back and close. Slab depth 4 | `iconBack` |
| `OptionRow` | White piece; selected = lavender frame and slab, filled marker with a white dot or tick | `option` |
| Field | Card shape, no slab; focus = lavender border; error = danger border plus message | `field`, `textarea` |
| `Pill` | Selected = white fill, lavender border, ink label | `pill` |
| `Card` | Flat white card, radius 20, no slab. Replaces `Surface` and `cardClasses` | `.card-flat` |
| `NavyCard` | The anchor. Content inside reads the navy tokens; an outline in `navy-track` in dark | `stage(…, "navycard")` |
| `DimensionToken` · `DimensionLabel` | Disc with glyph; disc plus name | `tokenX`, `dimLabel` |
| `DimensionTile` | Ground, two figure shapes, glyph | `dimTile` |
| `EffortMeter` | Three rising bars plus the word. Replaces coloured difficulty badges | `effort` |
| `BestMatchTag` | Tab with a star on the card edge, on `action-ledge` | `bestTag` |
| `ScoreRows` | Six bars; the two lowest take a neutral wash, a heavier name and a star | `scoreRows` |
| `Tile` · `WeekTrack` · `Board` | `kept` (mint piece, check, **presses**), `today` (lavender, static, ring), `next` (socket), `future` (flat). Five in a row; four rows of five | `tile`, `weekTrack`, `board` |
| `DayNumeral` · `StreakPiece` | "Day" plus a 64 Black number; the streak, **static** | `dayNumeral`, `streakPiece` |
| `DealtCard` | Front: navy, the dimension as a disc breaking the top-right corner. Back: white with a 14px spine in the dimension's colour, navy frame and slab, the reason at 22 ExtraBold. Tap flips | `dealtCardV2` |
| `KeptCard` · `StatTiles` · `HistoryList` | The done state; Profile's stats on navy; "Kept so far" | `keptCard`, `statTiles`, `historyV2` |
| `KeptDaySheet` | Date, day number, action title, dimension, the chosen reflection, "Kept". Read-only | `keptSheet` |
| `StateView` | The two-shapes mark with a badge (warning, wifi-slash, sparkle), one heading, one line, one action | `stateView`, `markArt` |
| `Skeleton` | Loading, shaped like the screen it stands in for | `skel` |
| `QuizBar` | 12px chunky bar beside the back icon | `quizTop` |
| `TabBar` | Card-coloured, 2px top edge, each tab a 48px tile; active tile lavender with a white icon | `tabbar` |
| Apple / Google | Apple: native button, 56 high, radius 24. Google: the outline button | `btnApple` |

**Table objects** (second pass; anatomy in `effects-table.js` and `effects-table.css`):
`Deck` (the program's stack at the table's top-right edge, periwinkle backs with the
two-shapes mark, a count), `CardBack`, `QuestionCard` (flat, outlined, no slab), the stamp
(mint face with a check, ink ring, footprint), `Plaque` (copy plus two counters: days kept
of 20, this week of 5), chips, per-dimension figure bursts, the pop-up page (doors, lead
tile, seven paper figures, light sweep), the week badge, the book (cover, a spread per
week, the finale spread), the emblem, confetti, the welcome field and glow, and a ground
shadow under any lifted card.

**Retired, not ported:** `ActionCard`, `RulerProgress` and the dots / bar / ruler styles,
`StatusBadge`, `Surface`, `cardClasses`, `HistoryLogRow`, `ProgramWash`, `Pulse`, `Spin`,
the day pill, hued cards, the medallion.

## 7. Screens

Every frame is in `index.html` under its id. Dark is the same structure throughout.

- **Onboarding:** `welcome` (night; logo at 216px; glow and a come-and-go field of faint
  periwinkle shapes) → `quiz-preamble` → questions (`select_one`, `select_many`, `number`,
  `text`) → `results.scores` → `results.program` → `program-overview` →
  `account-creation` (+ `.email`) → `trial` → `bridge`. This is the live Sanity order,
  confirmed against the published dataset on 2026-11-23 (17 questions in five quiz steps).
- **Paywall:** `paywall.prompt`, `paywall.gate`, `paywall.nothing-to-sell`.
- **Today:** `first-run`, `mid-streak`, `kept-day` (sheet open), `done`,
  `program-complete`, `no-action`, `loading`, `error`, `no-program`.
- **Celebrations:** action, week, program, error — laid out as the second pass stages
  them (§9), not as `index.html` draws them.
- **Profile:** `full`, `no-scores`, `loading`, `error`.
- **Programs: removed.** The two routes are already unreachable from any screen.
- **Launch:** splash `#FEF5F7` / `#0C0F1A`; the Android adaptive-icon background and
  notification colour move to the new palette.

Copy for the new states is a first draft and goes through the UX-writing pass before
shipping. Every new string gets a `Copy` fallback and a Sanity field, as now.

## 8. Behaviour changes

Not styling, but the new flows depend on them.

| # | Change | Why |
| --- | --- | --- |
| 1 | Results is two steps. `flattenSteps` splits one `resultsStep` into `…:scores` and `…:program`; no second Sanity step is needed. A saved step id without a suffix resumes at `:scores` | Handover §7 #4 |
| 2 | A quiz preamble is its own step | Onboarding flow §9.3 |
| 3 | Wizard history is a trail (advance pushes, back pops) and back skips an account step the user has already passed | Its effect re-runs sign-in sync |
| 4 | Single-pick questions auto-advance 350 ms after a pick. Not with a screen reader on | Catalogue `quiz-auto-advance` |
| 5 | A dimmed Continue still presses and runs validation | PAT-3 |
| 6 | The day's write is never optimistic. The insert returns its row; the celebration is built from that row, not from the event-queue fetch | Bugs 1, 2 |
| 7 | A failed write shows an inline notice and `warn`; a `23505` on retry counts as success; the whole attempt is capped at 10 s | Bug 3 |
| 8 | Celebrations play in rank order — day, then week, then program. Client sort by rank, then `created_at` | Bug 7 |
| 9 | **Day 20 plays all three**: the day (with its reflection), week four, then the program. The first pass followed the trigger (program only); the second pass stages all three and is later, so it wins. The plan is derived on the client; the queue is only acknowledged. Recovery after a kill plays the highest tier alone | Open question in both passes, settled here |
| 10 | A read for a completed program, so Today's `program-complete` state and Profile do not see `null` after day 20 | Bug 5 |
| 11 | Profile stats are lifetime (all completions, any program); `fetchProfileRow` throws on a Supabase error instead of reading as "no scores" | Bug 4 |
| 12 | The card is dealt once per day-number (`lastDealtDay`, persisted in `expo-sqlite/kv-store`, keyed by user and program). Day 1 is dealt on the bridge | Catalogue rule 12 |
| 13 | "Done today" is re-evaluated on app resume and tab focus | Day rollover |
| 14 | Tapping a kept tile opens the kept-day sheet | Kept tiles are pieces |
| 15 | `useReduceMotion` is seeded from the synchronous Reanimated value | One frame of motion leaks today |

The seven bugs, with file locations, are in `feel/README.md`.

## 9. Motion: the Table

**The world.** The app is one tabletop seen from above. Screens are regions of it. A
transition is a camera move. Objects that exist in two places travel instead of being
redrawn. **Camera distance is the rank of the moment:** a day leans in 4.5%, a week drops
to the board, a program pulls right out and the lights go down. The top row, the footer
CTA and the tab bar are a HUD outside the camera: they never move with it and are always
live — a press during a move snaps the move to its end first.

**The picks**

| Moment | Staging | Length |
| --- | --- | --- |
| `deal-in` | Drawn from the top of the deck: 90 ms wind-up, 340 ms flight on a 26px arc with an 8° tilt, flips to face by 60% of the flight, lands with almost no squash; the track hops 1.5px nearest-first; the deck's count ticks down. No haptic. Touching the card afterwards tilts it toward the finger once (`tap`) | ~0.95 s, once per day-number |
| `mark-done-commit` | One tap. The card lifts a hair (`press`), slams flat at 110 ms and turns mint with a check, the table holds 70 ms (hit-stop) and dips 3px, an ink ring spreads (`thud`). It stays pressed and mint while the write is pending. When the write resolves it is tossed onto today's tile on a 310 ms arc; the tile presses in, a second hit-stop, mint, ring | write time + ~0.5 s |
| `celebrate-action` | T0 is that landing (`success`). The dimension's own figures leave the tile (rings, a fan, lines, a fall and bounce, a spiral, tidy rows); the plaque is dealt into the footprint the card left; 12 chips fly in three groups to the week counter, the streak and the days-kept counter, each ending in a roll and `tick(1..3)`; the reflection pills are dealt like small cards; the camera leans 4.5% and eases back. Continue is live from frame 0 | 1.24 s |
| `celebrate-week` | The camera drops one screen to the 4 × 5 board, pulling out 8% on the way. A mint page rises out of the week's row, hinges open, the program's lead tile pops forward (`success`), seven paper figures stand up behind it, one light sweep. The week's five tiles are filed 90 ms apart on `tick(0..4)`; the week badge drops. Continue pans back up | ~2.25 s, cap 2.5 |
| `celebrate-program` | The camera pulls out until Today and the board are both small, the ground goes navy, it pushes in on the board. A navy book rises; the 20 kept tiles fly into it row by row (`tick(0..3)`); the cover opens and four pages turn, one per week; on the last spread the emblem stands up (`triumph`, twice, 140 ms apart), the six faces stand around it, confetti falls once, the board is laid back out. "See how you've changed" pans to Profile in daylight | CTA at 2.9 s, settled ~3.3 s |
| Scene transitions | Question → question: the old card is thrown down and away (380 ms), the next drawn from the deck. Results → program: pan right; the two lowest-score tokens fly to the program card and gain a white rim. Program → bridge: the program card shrinks into the deck; day 1 is drawn. Bridge → Today: pan; the card and the week track are carried; the tab bar rises. Today ↔ Profile: pan 460 ms with a 4% pull-out; the tab bar stays put | per `effects-table.js` |

Text never rotates: only paper pieces turn, stand or hinge.

**Everything else** — presses, selection, fields, notices, content rise, the progress
spring, score bars, the card flip, the sheet, the skeleton, the welcome field — is as the
catalogue names it (§8 index). Cite those names in code comments.

**Vocabulary.** `constants/motion.ts` becomes catalogue §1.6 plus the second pass's
springs: `thud` 13/520/1, `wobble` 9/230/1 (contact), `stand` 15/190/1, `hinge` 17/150/1
(pop-up), and a `camera` block (`lean` 1.045, `pan` 460–600 ms with a 4–6% pull-out,
`drop` 560 ms with 8%, `hitStop` 70 ms). Every value is a starting value, to be tuned by
hand on a device.

**Haptics.** Tokens as catalogue §2 — `select`, `tap`, `press`, `success`, `triumph`,
`tick(step)`, `warn` — plus `thud` (impact Rigid, the commit's slam only). An 80 ms floor
between haptics, measured in real time, so a hit-stop counts. Haptics answer a touch or a
change to the record; arrivals are silent in the hand. They are **not** gated on Reduce
Motion; under it a ladder collapses to its one peak.

**Rules.** The catalogue's fifteen stand, with the second pass's amendments:

- *Rule 3.* Still no shake and no flash. Camera moves are transitions, and one whole-scene
  dip is allowed on the commit's contact (3px, once, no repeat).
- *Rules 1 and 12.* Input is still taken on the press frame and never blocked, including
  during a hit-stop. Once-a-day moments may run past the 1.5 s daily budget: the commit and
  the cascade total about 2.3 s with a 700 ms write.
- *Rule 8.* The deal and the keep now share the Today region, but never the same moment.
- *Rule 9.* The commit fires `press` then `thud` from one touch. If that reads as mush on a
  device, `thud` goes.
- *Rule 15.* Arrival guard: 150 ms on a chained week, 400 ms on the finale.
- The feel profile's "no camera, no hit-stop" rows are superseded.

**Reduce Motion.** Same end state, always, in one of three forms: Snap, Fade (100 ms,
opacity only) or Static (not rendered). Under it the camera cuts, nothing flies, the
celebration shows its end state after a 100 ms fade, and the peak haptic fires once.

**Accessibility.** Only the active region is exposed to the screen reader. After a camera
move, focus goes to the new region's heading when the move ends, not before. Celebrations
are modal and announce their heading. "Tap anywhere to skip" always has a focusable twin
(Continue). No effect moves a focused element out from under the focus ring.

## 10. Architecture

**A. One stage — chosen.** A `Stage` holds regions at world coordinates, one camera
transform, a HUD layer outside it, and an overlay layer for carried objects and sheets.
Navigation between regions is state, not routes: `AppShell` already swaps the wizard, the
paywall and the tabs by state, and no deep link, notification handler or `router.push`
reaches Today or Profile today. `NativeTabs` is replaced by a JS `TabBar` in the HUD;
`app/today.tsx`, `app/profile.tsx` and `app/programs/*` are removed; `app/index.tsx`
renders the shell. The paywall stays an overlay above the stage. The kept-day sheet is a
Reanimated sheet in the stage's overlay layer, on both platforms.

This is what the second pass's staging requires, and it removes three device unknowns the
first pass carried: a `transparentModal` over `NativeTabs`, whether `NativeTabs` takes a JS
wrapper's opacity, and the native `formSheet` on Android.

Its seam: `stage.go(region, move)`. Built first with every move a **cut**, which is also
the Reduce Motion form, so the whole app works on the stage before any camera animation
exists. Camera moves, carried objects and the five moments are added behind that seam.

**B. expo-router with overlays — the fallback.** Keep the stage as built with cuts, and use
the first pass's effects in place of camera moves (fades, the 24px step slide, the
tile-drop celebrations in `index.html`). Taken only if the device spike fails; nothing
built before the spike is thrown away.

**C. A stage for the two tabs only, router transitions for onboarding.** Rejected: the
bridge → Today carry crosses the boundary, and the quiz's discard-and-draw needs the same
machinery anyway.

**How an effect is built.** One clock per effect: a single shared value `t` that every
transform derives from, a list of cues (`{ at, id }`) for haptics and state changes, and
hit-stops as freezes of that clock. Skip sets `t` to the end and fires the unfired peak
once. This is the one helper every moment uses; hit-stop, skip, the arrival guard and
Reduce Motion live in it and nowhere else.

## 11. CMS

Verified against the published dataset on 2026-11-23: no action or program sets
`visualStyle` (0 of 140, 0 of 2), `config.badgeStyles` is empty, every dimension's `color`
is empty, and `progressStyle` is `dots`. So all four are removed with **no content
migration**:

- `config.progressStyle`, `config.badgeStyles`, `config.dimensions[].color` — removed
  from the Studio schema, the app's queries and types, and `content.check.mjs`.
- `visualStyle` on actions and programs — removed the same way; `visual-style.ts` and its
  check are deleted.
- `resultsStep` gains copy fields for the second results screen. New copy fields for the
  new states (StateView variants, the plaque, the kept-day sheet, the week and program
  celebrations) are added to their page singletons, with `Copy` fallbacks.
- `chrome.backCta` becomes the back icon's accessibility label.
- Schema edits ship in the repo; **deploying the Studio and backfilling the new copy fields
  are the owner's steps** (the backfill writes to the live dataset). They can happen before
  or after the app ships, because every removed field is unread and every new one has a
  fallback. Until they happen `npm run check:content` fails on the new fields and only on
  those: it asserts that every copy field is populated in production.

## 12. Android

Built and checked alongside iOS at every phase, not after.

- Google sign-in needs `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` (absent from `.env.local` today)
  and the app's SHA-1 registered; without them `signIn()` fails with `DEVELOPER_ERROR`.
- Hardware back: closes the sheet, steps the wizard back, does nothing during a
  celebration, exits from Today. `predictiveBackGestureEnabled` stays `false`.
- The riskiest motion on Android is the 3D: the card flip, the pop-up page's hinge and the
  book's page turn. The second pass says so itself. Each has a flat fallback (cross-fade
  for the flip; the first pass's tile-drop week; emblem-and-board finale) chosen per effect
  at the spike.
- `expo-haptics` flattens the `tick` ladder on Android; the sequence still plays.
- Status and navigation bar colours follow the ground, including night.

## 13. Verification

- Every task: `npm run check`, `typecheck`, `lint`.
- Pure logic (token mirror, contrast, class maps, tile state, the celebration plan, the
  day-arrival rule, camera maths, the clip clock, step flattening) has a `.check.mjs`.
- Every phase: the UI capture gallery on an iOS simulator **and** an Android emulator,
  light and dark, and a look at every frame against `index.html`. A **Primitives**
  scenario shows every component and state on one screen.
- Motion cannot be checked by a script. It is checked by hand against `effects.html` at
  three owner checkpoints (primitives and press feel; the device spike; the tuning pass),
  on physical devices, once with Reduce Motion on and once with a screen reader.
- Before merge: `check:all` and `docs/release-smoke-checklist.md` on both platforms.

## 14. Open questions (facts only the owner holds)

Each has a default the build proceeds on.

| # | Question | Default |
| --- | --- | --- |
| 1 | Lowest supported iPhone and Android device? Sets confetti count, the 34-shape welcome field, the book | 2019-class iPhone, mid-range Android; cull to 27 confetti if frames drop |
| 2 | Welcome tempo: Slow 12 s, Medium 8 s, Quick 5 s? | Medium |
| 3 | After day 20, does the user re-enrol, and in what? Programs is removed, so there is no way to start a second program | Today rests on `program-complete`; no re-enrolment in this work |
| 4 | Where do "now" scores come from? `dimension_scores` is written once, at onboarding | Plain spider draw; "See how you've changed" needs different words from the UX pass |
| 5 | Where do "Finish the quiz" (Today, no program) and "Take the quiz" (Profile, no scores) go? No route exists | Both restart the wizard at the first question |
| 6 | Real p95 latency and server timeout of the completion insert? | 10 s budget, spinner after 150 ms |
| 7 | Is `completeOnboarding` + `saveOnboardingAnswers` safe to run twice? | Read the code in the bridge task; make it so if not |
| 8 | Does the splash logo sit where the 216px welcome logo sits? | Assumed; adjust the splash image if not |

Settled since the passes: the live onboarding order (matches the reference); the second
results step (a client split); whether day 20 gets a reflection (it does, §8 #9);
celebrations over the tab bar and the Android sheet (moot under architecture A).

## 15. Device checks (not questions)

Is `onPressIn` immediate inside a ScrollView? Does a region containing a ScrollView or a
focused TextInput behave under a camera transform? Do `perspective` and
`backfaceVisibility` hold on Android for the flip, the hinge and the page turn? Is the
`tick` ladder felt as separate beats? Do `press` then `thud` read as two? Do 54 confetti
pieces, the welcome field and the book hold frame rate at the floor? Does a 6px release
spring read as springy (fallback: damping 15 / stiffness 250)? Does the navy anchor
separate from dark paper at low brightness? Do Cyan and Lime glare at night (fallback: dim
those faces ~10% in dark)?

### Device spike results (plan Task 19)

**Status: built 2026-11-24, not yet run on hardware.** The emulator was unusable under host
load that day and the owner's phone was not driven. On the owner's instruction the build did
not block on Checkpoint C: Tasks 20+ proceed on the **"build as specified"** default for every
effect, and each verdict below can still switch an effect to its named fallback (§12) before
the tuning pass (Checkpoint D).

**How to run.** A `__DEV__` build (`npx expo start --dev-client`), the "UI" chip top-right →
**Spike** (beside Theme) → a probe. Each probe has Replay and a frame readout (UI-thread worst
frame, mean fps, and how many frames ran past 60 fps's ~17.5 ms budget since Replay). The code
is `good-partner/src/components/dev/spike/`, outside the capture scenario list; delete the
folder (and the Spike button in `ui-capture.tsx`) once the verdicts are in.

| Probe / effect | Toggle to compare | Device | 60 fps (y/n) | Worst frame | Looks right | Notes | Verdict (as specified / fallback / stop) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Camera — scroll, type, hit-test at rest | — | | | | | | |
| 1 Camera — the same mid-pan (Slow, Hold mid) | Hold mid, Speed | | | | | **Fail on either platform = stop: architecture B** | |
| 2 3D — card flip | Flip: 3d / flat (cross-fade) | | | | | | |
| 2 3D — two-leaf hinge (week page) | Hinge: 3d / flat (tile-drop) | | | | | | |
| 2 3D — four-page turn (book) | Book: 3d / flat (cross-fade) | | | | | | |
| 3 Hit-stop — freeze reads as weight | Hit-stop: 70 ms / off | | | | | | |
| 3 Hit-stop — `press` then `thud` read as two | thud: on / off | | | | | Rule 9: if mush, `thud` goes | |
| 3 Hit-stop — `tick` ladder as separate beats | Ladder | | | | | Android flattens the ladder (§12) | |
| 4 Load — confetti 54 | Confetti: 54 | | | | | | |
| 4 Load — confetti 27 (cull) | Confetti: 27 | | | | | | |
| 4 Load — welcome field, blurred glow | Glow: blur | | | | | | |
| 4 Load — welcome field, pre-blurred glow | Glow: pre-blurred / none | | | | | | |
| 4 Load — cascade, 26 Views on one clock | Cascade | | | | | | |
| 5 Carry — copy lands on the slot during a pan | Pan: with carry / off | | | | | Landing miss is shown in px; > 1 px is a seam | |

Devices to fill: the oldest iPhone and Android phone to hand, and a current one of each (the
owner's Galaxy S23 is the current Android).

## 16. Calls made here that are taste, and reversible

1. Families named by meaning (`action`, `done`) rather than hue.
2. Day 20 plays day, week and program (one line in `eventsForCompletion`).
3. One custom sheet on both platforms rather than native on iOS.
4. Outline and Apple buttons at 56 to match filled buttons (the reference draws 52).
5. Quiz and no-scores buttons restart the wizard.
6. The stage is built with cuts first, so the look can ship without the camera.
7. From the passes, unchanged: white on lavender; selected stays raised; static streak
   piece and today tile; the cascade every day; Phosphor; Programs removed.

---

## Appendix A — the old-app audit (why some rules exist)

The old app (`../good-partner/app`) carried two stacked styling systems; git history showed
the NativeWind layer (6–11 May, last touched 5 Oct 2026) was the current one. Its findings
still shape this design even though its palette does not:

| Finding in the old app | Rule it left behind |
| --- | --- |
| Three styling systems at once, colours duplicated by hand | One system: `global.css` tokens and the `theme/index.ts` mirror, checked |
| Two different indigos on one screen (Tailwind v3 vs v4 hexes) | Colours are our own named tokens; no raw palette class, checked |
| White labels at 1.5–3.0:1 on candy faces | Every pair is computed and asserted |
| The press mechanic implemented three times, four depths | One `Ledge`, three depths, one timing |
| Runtime-built class names — the likely cause of the Android failures | Classes are complete literals in one map |
| Green meant both "selected" and "completed" | Lavender selects; mint is completion only |
| Gutters of 12, 20 and 24 | One 20px gutter, 8px grid |
| Dark mode on the newest components only | Every token has a checked dark pair |
| Four font families downloaded and never drawn | Gabarito only, embedded at build time |
| Half-finished text field | Field = card shape, focus takes the action border |
| Confetti on every completion | Particles only at the program finale |
