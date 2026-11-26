# Bridge board — the commit screen shows the program, not a button to it

**Goal:** On the onboarding commit screen ("Your first action", `bridge-step.tsx`): drop the deck's
"19 left" pill, the "Week 1 of 4" caption and the inert Board chip, and draw the board itself under
the card so the whole program is always visible before the player commits.

**Preview:** `docs/design/ledge/bridge-board-lab.html` (site: `/lab/bridge-board`). The middle phone
is the pick. `#dark`, `#full` URL flags.

**Scope:** the bridge, plus one change on Today: Today's deck loses its count pill too (owner's call,
2026-11-26). Today keeps its week caption and its Board piece.

---

## What's there now

`good-partner/src/components/onboarding/steps/bridge-step.tsx` renders, top to bottom:

1. `Deck` (top-right, `slot={PROGRAM_SLOT}`) with `label={b.deckLabel ?? Copy.bridge.deckLabel}` →
   the "19 left" pill.
2. `DimensionLabel` + "Your first action" (`Rise 0`).
3. `WeekTrack` inside `CarrySlot scope="bridge" name="track"` (`Rise 1`), with
   `caption="Week {week} of {weeks}"` and `board="inert"`. The inert chip exists **only** so the
   carried copy is the same height as Today's track (comment at bridge-step.tsx ~L257).
4. `DealtCard` inside `CarrySlot … name="card"` (`Rise 3`).
5. "Why this one" insight card (`Rise 4`).

Today's `TodayActive` wraps its whole `WeekTrack` (tiles **and** caption row) in
`CarrySlot scope="today" name="track"`. `CarrySpec.render` draws the copy at the source box and
scales it to the destination box, so the two must keep the same aspect or the flight squashes.

## Decisions (made; the lab shows each)

- **Order: track → card → reason → board.** The reason stays beside the card it explains; the board
  is last, under the fold. (Lab's third phone shows the alternative.)
- **Board header is an overline + caption**, not a display title: "The board" / "4 weeks · 20 daily
  actions". One display per screen.
- **Weeks ahead are plain lines** (theme + "Day 6"), not Today's future-week chips. The chips open a
  sheet whose data (`useActionSummaries`) is Today's; on the bridge that's a second press beside the
  commit. Week 1 reads "Theme · now" with its outcome, as on the board region.
- **Copy comes from `todayPage`**, which the bridge already fetches (`useTodayPage`, for moment
  labels): `boardTitle`, `boardMeta`, `boardWeekLabel`, `nowLabel`, tile labels. No new CMS fields.
  One new string — the plain future line's "Day {day}" — reuses `futureWeekA11y`'s day wording; if
  that doesn't fit, add `futureWeekDay` to `todayPage` + `Copy.today` + backfill.
- **W1's row repeats the track above.** Kept on purpose: the track is the piece that flies to Today,
  the board is the map.

## Tasks

### 1. `WeekTrack`: a tiles-only mode, and a tiles-only carry slot
`good-partner/src/components/ui/week-track.tsx`
- Make `caption` optional. When `caption` is undefined **and** `board` is undefined, don't render
  the caption row at all (today it renders bare pips — the gallery is the only other caller; check
  `components/dev` for usages and give them a caption so they're unchanged).
- Add `tilesSlot?: (tiles: ReactNode) => ReactNode` — wraps just the tile row. This is what lets
  each end carry only the tiles.
- Remove the `"inert"` variant of `BoardSlot` once Task 2 lands (its only caller is the bridge).

### 2. Bridge: remove the three pieces, carry only the tiles
`good-partner/src/components/onboarding/steps/bridge-step.tsx`
- `Deck`: drop `label` (the pill goes; `Deck` already hides it and its a11y when `label` is
  undefined). Keep `accessibilityLabel` off too, so the deck is pure decoration — it still deals.
- `WeekTrack`: no `caption`, no `board`. Move the `CarrySlot scope="bridge" name="track"` from
  around the whole track to `tilesSlot`, with the `render` copy also tiles-only.
- Delete the "board="inert"" comment.

### 3. Today: carry only the tiles, and drop the deck count
`good-partner/src/components/scenes/home/today-region.tsx` (`TodayActive`)
- Move `CarrySlot scope="today" name="track"` from around `WeekTrack` to its `tilesSlot`. The
  caption row ("Week 1 · theme") and Board piece stay — they're Today's own and are simply there
  while the copy flies.
- `Deck`: drop `label` and `accessibilityLabel`, as on the bridge. The deck still gives on the deal
  (`give`) and still thins as `count` falls; it just doesn't print or speak the number.
- `today-controller.ts` (~L105): remove `deckLabel` / `deckA11yLabel` from the resolved copy.
- Verify on device: the bridge → Today hand-off (`table-flow`) lands the tiles without a squash or
  a jump. This is the one real risk in the plan.

### 4. Bridge: the board under the card
`bridge-step.tsx`, after the insight card, `Rise index={5}`:
- A header (`ThemedText type="overline"` muted for `boardTitle`; `type="caption"` muted for
  `boardMeta`), then `<Board day={1} keptToday={false} totalDays={days} … weeks={…} weekLines={…} />`.
- `weeks`: `boardWeeks(selectedProgram, 1, false, [])` from `@/utils/program/board-weeks`.
- `Board`/`WeekLine` (`components/ui/board.tsx`): make `onPressFuture` optional in `WeekLines`.
  Without it a future week renders as a plain muted caption line — theme left, "Day {firstDay}"
  right — instead of the `Ledge` chip. `onPressCheckIn` already omits its button when absent.
- Gate on `selectedProgram && days > 0`, as the track is.
- Tile labels: the bridge's own `trackLabel`. No `onPressKept` (nothing is kept).

### 5. CMS: delete the unread fields outright (owner's call, 2026-11-26)
Five fields go unread and are deleted completely — schema, code and stored values:

| Document | Fields |
| --- | --- |
| `bridgeStep` (inside the onboarding flow) | `weekCaption`, `deckLabel`, `deckA11yLabel` |
| `todayPage` | `deckLabel`, `deckA11yLabel` (Today's `weekCaption` **stays**) |

- **Studio schema:** remove the `defineField`s from `studio-gp/schemaTypes/onboarding/bridgeStep.ts`
  and `studio-gp/schemaTypes/pages/today/todayPage.ts`.
- **App:** remove from `Copy.bridge` and `Copy.today` (`constants/copy.ts` L46/52–53, L181–182),
  the types (`utils/sanity/types/onboarding.ts` ~L174/186/188, `types/pages.ts` L57–58), the GROQ
  projections (`queries/onboarding.ts` L83–84, `queries/pages.ts` L79–80), and every reader
  (`bridge-step.tsx`, `today-controller.ts`). `npm run typecheck` finds anything missed.
- **Backfill:** remove from `studio-gp/scripts/backfill-content.ts` (~L206–207, plus the bridge's).
- **Stored values:** unset them in the dataset, or Studio shows "unknown field" on every document
  that had them. Drafts and published both: `patch … unset(["deckLabel","deckA11yLabel"])` on
  `todayPage`; on the onboarding flow, unset the three fields on the `bridgeStep` array member
  (`steps[_type=="bridgeStep"].weekCaption` etc.). Do it with a one-off script beside the backfill
  (or the Sanity MCP `patch_documents`), **after** the app build that stops reading them is live —
  the shipped app falls back to `Copy`, but this build deletes those fallbacks too, so order is:
  schema + app ship → unset values.
- Redeploy the schema (`sanity:deploy-schema`) so the MCP / Content Lake match.
- Note: `todayPage.ts` and `backfill-content.ts` already have uncommitted edits on
  `feat/ledge-v2`; commit or stash those first so this diff stays clean.

### 6. Design system + docs
- `docs/design/ledge/screens-v2.js` bridge phone: redraw to match (no caption/pips, board under
  the reason). Then delete `bridge-board-lab.{html,css,js}` and its entries in `index.html` and
  `design-gp/src/content.json`.
- `docs/design/ledge/feel/flows/onboarding.md`: the bridge's arrival list gains the board at rise 5;
  the `table-flow` hand-off now carries the tile row only.
- `docs/design/ledge/feel/flows/today.md` and the Today phones in `screens-v2.js`: the deck has no
  count pill.
- `docs/status.md`: note it done.

### 7. Checks
- `cd good-partner && npm run lint && npm run typecheck` — zero errors, zero warnings.
- `npm run check`.
- Device pass: onboarding → bridge (deal-in, scroll to the board, flip the card), Start day 1 →
  hand-off to Today, light and dark, Reduce Motion on. On Today: the deck shows no count, the
  deal-in still draws from it, and VoiceOver skips it.

## Settled (2026-11-26)
1. Today: loses the deck count, keeps the week caption (Task 3).
2. Unread CMS fields: deleted completely, stored values included (Task 5).
