---
name: inner-app-extensions-design
description: Design spec for nine additions to the app after onboarding (card tags, the living-situation swap, tomorrow face down, the kept day's line and sources, a side deck, the board as a place, the weekly check-in, Profile filled in, the note's later home), fitted to the Ledge v2 Table motion. Built from docs/design/ledge/inner-app-lab.html and docs/product-gaps.md. Read before building any of them, or before changing Today's done state, the board region, the dealt card, the kept-day sheet or Profile.
---

# The inner app: nine additions on the Table

Status: **draft for approval** (2026-11-25). Source: `docs/design/ledge/inner-app-lab.html` (options 1–9) and `docs/product-gaps.md` (gaps A1, B2, B3, B4, C1–C3, D1, D2). Builds on the Ledge v2 Table (`feat/ledge-v2`, Phase 4: the deal from the deck, the stamp and toss, the cascade with its plaque and chips, the week's pop-up page on the board, the program's book) and on `docs/design/ledge/feel/flows/today.md`, which stays the source for everything this spec does not change. Option 9's arrival and opening are specified in `2026-11-25-onboarding-rounds-and-note-design.md` §6.7; this spec only adds its later home (§6.9).

The lab drew the options before the UI/UX, juice and review passes. **Where they differ, this spec wins.** §13 lists every change.

---

## 1. Intent

After onboarding the app has one verb: keep today's card. Once it's kept, Today shows a kept card and a list, and nothing else moves. Meanwhile the app holds data it never shows (each card's moment, effort, living situation and sources; each week's outcome; the blind spot; the day-1 scores), and the finale promises a change it can't measure ("See how you've changed").

This change gives the table more to hold without adding a second daily verb. Today stays one card a day. Around it:
- the card says when and how hard it is;
- tomorrow's card waits face down;
- a kept day can take a line;
- an optional extra can be drawn;
- the board becomes a place you can visit;
- each week ends with a short check-in that moves a score;
- Profile shows what the quiz and the days have learned.

**Player need.** The player needs to know what today's card asks of them before they start, to see where the program is going, and to see that it's working.

**Why now.** The content is complete: 8 programs and 107 actions, and every week has a focus dimension and an outcome. So every option can be built on real data. The owner asked for all nine.

### Anchor fields served (`feel/feel-profile.md` §1)

| Field | Quote | How this serves it |
| --- | --- | --- |
| Fantasy | "Tabletop. Days are tiles on a board. The day's action is a card dealt onto paper for you." | Tomorrow is the next card from the program's deck, set out face down. The board is a region you can pan to. An extra is a card drawn from a second, smaller deck. |
| Hook | "One small action a day, kept." | Nothing competes with the day's card. Extras never count, the check-in comes only after a week is kept, and a line is written only about a kept day. |
| Never feels like | "A slot machine … A streak-anxiety app … Clinical … Hyperactive." | Extras pay nothing and stop at three draws a day. Nothing nags or badges, a lower score is never animated, and every new piece is still unless a touch or a keep moved it. |
| Colour grammar | "Lavender means act or chosen for you. Mint means done. A slab means it presses." | The tomorrow card and future week rows are flat because they don't press. An extra's spine turns mint only when it's done. |
| Critical signals | "(1) Is today's action done? (2) Where am I in the week and the program? …" | (1) is unchanged and stays first on Today. (2) gains the board. |

**Signatures.** S2 (the deal) and S1 (Kept) are untouched. No option borrows S1's motion (the toss, the tile press and ring, the cascade's chips and plaque) or the word "kept" outside the kept card it already owns. The done state's mint is the colour grammar, not the signature.

### Goals

1. The day's card answers "when and how hard?" before the player flips it.
2. A long-distance or living-apart player is never dealt a day they can't do, where the library has a sibling. Where it doesn't, the gap is reported as a content job (§6.2).
3. The done state shows what's next and offers one optional thing. It is never a task list.
4. Every number the app shows can move, and the finale's "See how you've changed" has a "now".
5. **No new haptic tokens, springs, camera move kinds or clips.** Every motion is a shipped effect, a shipped token, or a shipped clip shape with changed parameters.
6. Before the day is kept, Today's first viewport gains only the tag line and the Board piece (§9 budgets both).

### Non-goals

- Next-program enrolment (it has its own plan and lab), and anything in the quiz.
- AI-written summaries, insights or advice from the lines or the check-ins.
- Streak milestones, badges for extras, rarity, collections.
- Push notifications for any of this.
- A deal from the tomorrow card when the day rolls over (§6.3, *later*).

### Anti-goals (failure even if it works)

- The done state reads as a to-do list.
- Drawing extras becomes the reason people open the app.
- A check-in feels like a test the player can fail, or a lower score reads as a loss.
- Private writing (a line, the note) can be read by someone glancing at the screen without the player choosing to show it.
- At font scale 1.15, today's card gets taller than it already is by more than one caption line.

---

## 2. Approaches considered

**Where history lives.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **"Kept so far" moves to the board as its diary.** Today keeps only the day. | Today gets shorter in both states, which pays for the tomorrow card and the extra. History is one pan away, beside the tiles it describes. |
| B | Keep the list on Today and add the new pieces above it. | The done state becomes five blocks, which fails the first anti-goal. |

**How the board is reached.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **The week's pips become a pressable Board piece. The camera pans down on `camera.tabPan`.** | A pan is the browse move, the same family as Today ↔ Profile. |
| B | The same piece, with the camera's `drop`. | `drop` is the week celebration's move. Camera distance is the rank of the moment (Ledge spec §9), and browsing would spend it. |
| C | A swipe up. | It's invisible, and it competes with the scroll. |

**Where the line is written.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **In the kept-day sheet, from an "Add a line" button on the kept card. The sheet can also edit and delete it.** | No keyboard inside the cascade or under the Stage HUD. It works whether or not a pill was picked, and it can be edited later. |
| B | A field that rises under the cascade's pills (the lab). | A layout change mid-celebration (rule 14), a field rule 6 would have to exempt, no keyboard handling in the HUD footer, and a field that only exists after a pill pick. |

**The check-in's home.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **Offered on Today's done state on the day a week is kept. If skipped, it waits on that week's row on the board.** It plays in whichever region it was started from. | It's never a gate and never lost, and it doesn't nag on later days. |
| B | Inside the week celebration, before Continue. | A form inside a T3 payoff, and two actions in one footer. |
| C | Offered every day until done. | It nags. |

**The side deck's choosing.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **Draw, then do it or put it back. No filter UI.** The profile sets living situation and state. Three draws a day at most, fixed for the day. | A draw is the table's verb. The cap and the fixed order stop it becoming a slot machine. |
| B | The lab's filter sheet (time, moment), then draw. | A form in front of an optional extra, and more choice than the daily card has. |
| C | Unlimited draws. | Variable reward with no limit, which fails the anchor. |

**When swaps are decided.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **The whole program at once, at enrolment. Siblings are assigned day by day without reuse, then stored on the enrolment.** | Stable across devices and content edits, and never on Today's load path. Two days can't get the same sibling. |
| B | Each day as it's dealt (the first draft). | Needs the whole library on Today's critical path, and two days can pick the same sibling. |

---

## 3. Today, before and after

```
Active, before:  masthead (day, streak, week track + pips) · deck · dealt card · history · [Mark as done]
Active, after:   masthead (day, streak, week track + Board piece) · deck · dealt card (+ tag line) · [Mark as done]

Done, before:    masthead · kept card · history
Done, after:     masthead (+ Board piece) · kept card (+ "Add a line") · [check-in offer, week days only] · Tomorrow (face down) · side deck
Complete (S5):   masthead with the whole board (+ Board piece) · kept card · [week-4 check-in offer, §6.7]
```

The deck stays as shipped: on the table in the active state only.

**Precondition.** Build on the Ledge v2 Table once Phase 4 is committed and device-checked (`docs/status.md`). Every effect cited is in `feel/effects-catalog.md` §8 or `constants/motion.ts`.

---

## 4. Objects on the table

| Object | What it is | Where | Presses? |
| --- | --- | --- | --- |
| **Tag line** | One caption line on the dealt card's front: minutes, moment (icon and word), and the effort bars. The effort word is in the accessibility label only. | Under the body; minutes leave the footer row | No (part of the card, which presses to flip) |
| **Tomorrow card** | A card **back** (the shipped periwinkle `CardBack`), smaller than the dealt card (about 104 dp tall). It shows the dimension token and name, and the tag line in the back's ink. On a week's last day it carries a band, "New week · {theme}". | Done state, below the kept card | **No.** Flat, no slab (rule 11) |
| **Add a line** | A text button on the kept card ("Add a line"). It reads "Your line" once a line exists. | Kept card, done state | Yes (`btnText`) |
| **Card line** | Lined white card stock (the onboarding note card's material) holding the line. It's shown in the kept-day sheet. | Kept-day sheet | The field focuses; no slab |
| **Sources line** | One line on the card back: "From {first short form}" plus " +{n}" when there are more. The full list is in the kept-day sheet. | The dealt card's back, under the why | No |
| **Side deck** | A **new** pressable piece: a small stack of three card backs (52 × 72 dp) on a slab, with the label "Draw an extra". It isn't the decorative `Deck`, which is pointer-inert and pinned to the screen edge. | Done state, last block | **Yes** |
| **Extra card** | White card stock with a 12 dp spine in the dimension's colour, the token, title, body and tag line. Lesser than the navy day card on purpose. | Where the side deck was | No; its buttons do |
| **Board piece** | The week's pips inside a 24 dp slab chip, with a chevron. No word on screen; "Board" is its accessibility label. `hitSlop` brings it to 44 × 44. | Masthead, right end of the week caption row, where the pips are | **Yes** |
| **Week theme line** | "Quality of attention" above each row of five tiles, spanning the row. The board's 24 dp "W{n}" column stays where it is. The current week adds its outcome under the row. A future week's line is a slab chip with a chevron. | Board | Future weeks' chips only |
| **Check-in offer** | A white card with the focus dimension's token, "Week {n} check-in", a line, and a lavender button. | Today's done state (week days), the board's row (later) | Its button |
| **Check-in hand** | Two question cards dealt from a small deck by the shipped quiz move (`table.draw` in, `table.throw` out). If the onboarding rounds have shipped, it uses their hand and `turn` instead. | The region it was started from | Options |
| **Score row** | The shipped `score-rows` row for one dimension. A thin tick marks the day-1 value. | Check-in result | No |
| **Spider ghost** | The day-1 polygon, dashed, under today's. It's the catalogue's `profile-arrival` "baseline polygon", now shown on every visit once a check-in exists. | Profile | No |

---

## 5. Intensity ladder (amends `feel-profile.md` §6)

Every new event sits at or below an existing event of the same frequency. No tier gains a channel.

| Event | Tier | How often | Motion | Haptic |
| --- | --- | --- | --- | --- |
| Tag line, sources line, theme lines, profile sections | none | always | Arrive with their parent, never on their own | none |
| Tomorrow card appears | T0 | once a day | `content-rise` with the done state's blocks. No flight | none |
| Board pan | T0 | on demand | `camera.tabPan` | `tap` (the piece) |
| Future week sheet | T1 | on demand | `sheet-open`. Five face-down mini cards `content-rise` as one block (no draw) | `tap` (the chip) |
| Kept-day sheet in edit mode | T1 | on demand | `sheet-open` (as shipped) | `tap` (the button) |
| Side deck draw | T1 low | ≤ 3 a day, optional | `table.draw.shape`, face up by 55%, no landing beat | `tap` (the stack) |
| Put back | T0 | ≤ 2 a day | `table.throw` | `tap` |
| Extra done | T0 | ≤ 1 a day | Spine to mint and the check in, cross-faded over `dur-base`. No scale, no pop | `tap` (the button) only |
| Check-in cards | T0 | weekly | the quiz's draw and throw (or the rounds' `turn`) | `select` per pick |
| Check-in result | T1 | weekly | `score-bars-grow` and `count-up` on one row | none (the pick's `select` answered the touch) |

**Checks.**
- No new event is above T1.
- Nothing optional fires `success`, `triumph`, `tick`, `press` or `thud`.
- The extra's "done" is below the day's keep on every channel: no plaque, chips, ring, counter or pop.
- **One deal-like flight a day at most:** the morning `deal-in`. Tomorrow's card *appears*; it isn't dealt (rules 8 and 12).

---

## 6. The options

Conventions as `flows/today.md`: times in ms, with frames at 60 fps after a slash. "Input live?" means a control acts on its press frame.

**Input rule for every sheet.** A touch-down while an arrival runs snaps it to its end (catalogue rule 6). HUD presses (back, footer, tabs) snap any camera move first, then act (Ledge spec §9).

**Inert while busy.** Every new pressable is inert while any of these is true: the stamp is holding, a write is pending, a deal is in flight, a celebration is up, or the camera is moving.

### 6.1 Read the card (tags) · B3

The front gains one caption line under the body: `clock 15 min · chat A conversation · ▮▮▮`. Minutes move into it from the footer, so the footer row holds only "Why this works".

| Field | Shown as | Rule |
| --- | --- | --- |
| `estimatedMinutes` | Clock icon + "{n} min" | Absent: omitted (as today) |
| `momentTag` | Icon + word: `solo` "On your own" (`user`), `presence` "Together" (`pair`), `conversation` "A conversation" (`chat`, a new Phosphor glyph in `Icon`) | `all`: omitted ("any moment" says nothing) |
| `intensityLevel` | The effort meter's three bars, **without the word** | The word is in the accessibility label. The bar count is shape, not colour, so rule 8 holds |

- **Width.** The worst case ("15 min · A conversation · ▮▮▮") is about 210 dp at 1.0 and 240 at 1.15, inside the card's ~280 dp. It wraps only above font scale 1.3, and it never truncates.
- **No motion of its own.** It's printed on the card's face, so it arrives with `deal-in`'s turn to face (at 60% of the flight) and leaves with the stamp.
- **VoiceOver.** The card's label gains ", {minutes} minutes, {moment}, {effort word}".
- **On navy.** The bars are `stage-track` with the lit ones white, and the text is `stage-muted`. The art direction owns the values.
- One component, `ActionTags`, prints the same line on the tomorrow card, the extra card and the future week sheet.

### 6.2 Swap for where you live · B2

**Rule.** A day's authored action doesn't fit when its living-situation tags hold neither `all` nor the player's `living_situation`. Such a day is dealt a sibling instead.

**Assignment, `assignSwaps(program, livingSituation, library)`.** Pure, checked, and run once, when the player enrols or retakes the quiz:
1. No living situation → no swaps.
2. Walk the program's days in order. For each day that doesn't fit, take the candidates:
   - same `primaryDimensionTag`;
   - fits the living situation;
   - `intensityLevel` no higher;
   - not one of the program's own days, and not already assigned to an earlier day.
3. Rank them: same `momentTag` first, then nearest `estimatedMinutes`, then a tag naming the situation over `all`, then `actionId`. Take the first.
4. No candidate → keep the authored action. It's playable, if awkward. Never an empty day.

The result `{ day: actionId }` is stored on the enrolment (`user_programs.swaps jsonb`). `computeCurrentDayInfo` applies it, so Today's load path gains no query. The completion row stores the action that was done (`action_id`, as today), so history, the board and the diary all show the swapped card.

**Coverage today** (computed from the live library on 2026-11-25; days that don't fit / days with no sibling):

| Program | Long distance | Living apart |
| --- | --- | --- |
| 1 Showing up fully | 13 / **7** | 7 / **5** |
| 2 Getting through this | 2 / 0 | 1 / 0 |
| 3 Saying it out loud | 8 / **2** | 2 / **1** |
| 4 Taking ownership | 7 / 0 | 4 / 0 |
| 5 Staying curious | 2 / 0 | 0 / 0 |
| 6 Someone they can count on | 10 / **1** | 6 / **1** |
| 7 Warmth under pressure | 4 / 0 | 1 / 0 |
| 8 Going further together | 2 / 0 | 0 / 0 |

**Program 1 is the content job.** Seven long-distance days and five living-apart days have no Presence sibling. Program 1 is also the most common thriving/drifting match. `check:content` prints this table as a warning, so it shrinks as content is added. Until then those days stay as authored.

- **Where the player learns of it.** On the card's back, above the sources line: "Picked for long distance. Day {n} was written for couples who live together." There's one template per situation (drafts). The front shows nothing.
- **Motion.** None new. The swapped card is dealt from the same deck with the same `deal-in`. A swap animation on every affected day would be a repeated ceremony that points at a lack.
- **Living situation changes** (a quiz retake): swaps are re-assigned for days not yet kept.

### 6.3 Tomorrow, face down · D1

After the day is kept, a small card back below the kept card shows tomorrow's dimension, minutes, moment and effort. It never shows the title, so the player can plan ("tomorrow needs us both home") without spending tomorrow's deal.

**When Today returns.** T0 is the moment Today is visible and not covered:
- After an ordinary day's Continue, T0 is Continue's finger-up (the overlay starts to leave).
- On days 5, 10 and 15, T0 is when the week celebration's pan back up lands (`camera.tabPan`, 460 ms after its Continue).
- When the week-one paywall follows, T0 is when the paywall is dismissed. While Today is covered nothing plays, and it settles unseen.

| t from T0 ms / f@60 | Target | Effect + token | Haptic | Input live? |
| --- | --- | --- | --- | --- |
| 0 / 0 | Kept card | `content-rise` (as shipped) | none | yes |
| 200 / 12 | Streak piece | `streak-roll` (as shipped) | none | |
| 600 / 36 | Check-in offer (week days), Tomorrow card, side deck | `content-rise`, 80 ms apart (`stagger-base`), as blocks. **A quiet beat after the roll, no flight** | none | each from its rise |
| ~1010 / 61 | Settled | | | |

- A touch-down anywhere snaps every beat to its end.
- On a cold launch, a re-open, or a tab return in the done state, everything is at rest (rule 12).

**The deck count doesn't change.** Tomorrow's card *appears*; it isn't drawn off the deck. The deck isn't on screen in the done state, so the count sequence stays the shipped one.

**The next day.** Unchanged: cold launch and in-place rollover deal from the deck as shipped (`flows/today.md` §3.1, §3.8). *Later:* the rollover could deal from the tomorrow card's place. That would need it hoisted out of `Rollover`'s keyed subtree and a stable measured origin. It's out of this spec.

**Contents and edges.**

| Case | Behaviour |
| --- | --- |
| Days 5, 10, 15 kept | The band "New week · {next week's theme}". On day 5 under the trial it's the same: a fair preview, shown after the paywall is dismissed |
| Day 19 kept | The overline reads "Last day" |
| Day 20 kept | No tomorrow card; the finale plays |
| Tomorrow's action missing from content | No tomorrow card, and never a placeholder |
| A swapped tomorrow (§6.2) | The swapped card's tags |

- **Flat, not pressable** (rule 11). A press that did nothing would break the slab grammar, and one that showed the title would spend the deal.
- **VoiceOver.** One element: "Tomorrow: {dimension}, {minutes} minutes, {moment}, {effort}."

### 6.4 The kept day: a line, and sources · D2, B3

**The line.** The kept card in the done state gains a text button, "Add a line". Pressing it opens the shipped kept-day sheet for today **in edit mode**:
- the card line (a text field) sits under "How it felt";
- the sheet's footer shows "Save" and, once a line exists, "Delete line".

Any kept tile's sheet offers the same: "Add a line" as a text button, or the line with "Edit".

| Case | Behaviour |
| --- | --- |
| Keyboard | The sheet is a native `formSheet` and handles its own keyboard. The fallback sheet uses `KeyboardAvoidingView` with the field and Save above the keyboard. |
| Save | `update` on the completion row (`note`). The button shows `button-loading` after `delay-spinner`. On success the sheet closes (`sheet-dismiss`) and the kept card's button reads "Your line". |
| Save fails | `inline-notice` "Couldn't save your line. Try again." and `warn`. The text stays in the field, and a draft is kept locally (`kv-store`, `line:<completionId>`) until it saves. Nothing is lost. |
| Delete | `note` set to null, no confirm (it's one line and can be rewritten). |
| Max length | 140, `maxLength`. A counter appears in the last 20: "{n} left". |
| No reflection picked | Doesn't matter: the line belongs to the kept day, not to the pill. |

- No prompt to write, ever. No badge for an empty day.
- **Privacy.** A line appears only inside a kept-day sheet the player opened. The diary (§6.6) and Profile show that a line exists (a small `note` glyph), never its text. It never goes into a notification, a share image, an analytics event or a log.

**Sources.**
- **On the card's back**, under the why: one caption line, "From {first short form}", plus " +{n}" when there are more. One line, truncated with an ellipsis.
- **In the kept-day sheet** (and the extra card's sheet, §6.5): the full citations, under "Why it works".
- **Short form:** a `;`-separated segment up to and including its first "(yyyy)", or up to its first comma if it has no year.
- `check:content` asserts every action has `sources`. It doesn't limit their length, because the card line truncates.

### 6.5 A side deck · B3, B4

Only in the done state, as its last block: the side deck stack, "Draw an extra", and, in muted caption, "Extras never count toward your days."

**Draw** (a press on the stack):

| t ms / f@60 | Target | Effect + token | Haptic | Input live? |
| --- | --- | --- | --- | --- |
| 0 / 0 | Stack | `ledge-press` (`press-sm`) | `tap` | accepted |
| finger-up | Extra card | Drawn from the stack into the block's place: `table.draw.shape`, face up by 55% of the flight, no landing beat. The stack and its label fade (`dur-fast`). | none | the buttons from the landing (~450) |
| ~450 / 27 | Buttons | `content-rise` under the card | none | yes |

The buttons depend on which draw it is:

| Draw | Buttons |
| --- | --- |
| 1st and 2nd | "Did it" (green) and "Put it back" (text). Put it back: the card is thrown (`table.throw`, 380 ms) and the stack returns with one card fewer. |
| 3rd | "Did it" and "Not today" (text). Not today fades the card and leaves "That's the deck for today." (no motion beyond the fade). |

**Did it.**
- The write goes to `user_extra_completions`. Never optimistic: the button shows `button-loading` after `delay-spinner`.
- On success the spine cross-fades from the dimension's colour to mint and a check fades in on the corner (`dur-base`), and the buttons fade. No scale, no pop, no plaque, chips, counter, streak or `success`.
- On failure: `inline-notice` "Couldn't save that. Try again." and `warn`. The buttons stay.

**Rules.**
- **The day** is the same day `done-today.ts` uses (the 4-hour grace). An extra drawn at 00:30 belongs to the previous day, like the kept card above it.
- **The order is fixed for the day.** The pool is shuffled with a seed of the user and the day, and the draw count and done flag are stored (`kv-store`, `extra:<userId>:<day>`). Re-opening shows the same card at rest, never a new draw.
- **The pool** is every published action whose living-situation and relationship-state tags fit the profile, minus the current program's 20 (excluding every program would leave 16 cards). It's fetched in the background when the done state mounts and cached. Not loaded, offline or empty → the side deck block is absent. There's no error state for an optional extra.
- The extra card's title opens a sheet with its why and sources. The why isn't on the card itself, which keeps the card short.
- An extra never appears in history. In the diary its day gets "+1 extra" after the reflection word.

### 6.6 The board as a place · D1

**Reaching it.** The Board piece is in the masthead in every Today state with a program (S2–S6).
- **Press:** `ledge-press` (`press-sm`), `tap`, then `go("board", { kind: "pan", ...Motion.camera.tabPan })`.
- **On the board:** the HUD's back icon fades in (`dur-fast`) when the pan lands, and fades out as the pan back starts. No footer. The tab bar stays, with Today selected.
- **Back,** the Today tab, or Android's hardware back all pan up with the same move.
- The board joins `KEPT` in `region.tsx`, so it stays mounted once visited, like Today and Profile.
- The piece is inert while busy (§6). During a celebration it isn't on screen.

**Layout.** The `Board` component and its tile geometry don't change: the same 24 dp "W{n}" column and the same tile sizes as the board the week celebration and the finale draw. Theme lines go between rows; they're full-width rows above each row of tiles.

```
Showing up fully                          (overline, the program)
The board                                 (display)
4 weeks · 20 daily actions

   Presence as a default                  (caption, muted: a kept week)
W1 [✓][✓][✓][✓][✓]
   Quality of attention · now             (caption, bold, a lavender dot)
W2 [✓][✓][8][ ][ ]
   Move from being nearby to being …      (the current week's outcome, caption, muted)
   [Taking the lead                  ›]   (a future week: slab chip)
W3 [ ][ ][ ][ ][ ]
   [Depth and commitment             ›]
W4 [ ][ ][ ][ ][ ]

The diary                                 (section)
07  Phone-Free First 10 Minutes   ✎  Insightful
06  Ask About Their Day…              Easy · +1 extra
```

- Kept tiles press to the kept-day sheet, as on Today.
- A week with a check-in not taken (§6.7) shows "Check in" as a text button at the end of its theme line.
- **Future week sheet** (press a future week's chip): `sheet-open`, then:
  - the theme (heading) and the outcome (body);
  - the week's five cards as small card backs in a row, each with its dimension token and minutes (one `content-rise` block);
  - "The cards turn over on their day."

  It's read-only, and it uses the swapped cards (§6.2).
- **The diary** is the old "Kept so far" list, newest first. Each row has its reflection word, a `note` glyph if it has a line (never the text), and "+1 extra" when there was one. It scrolls with the board.
- **S5 (program complete)** already draws the whole board in Today's masthead. The Board piece still pans to the board region for the theme lines and the diary.
- **Celebrations are unchanged.** The week's celebration replaces the region's content while it plays (`board-region.tsx`, `celebration.board`) and pans back up on Continue. If the player was on the board when a celebration needs it, the celebration still plays there (the region is the same). The finale still pulls out over Today and the board.

### 6.7 Weekly check-in · A1

**Offer.**

| When | Where |
| --- | --- |
| Days 5, 10 and 15 | Today's done state, after the week celebration (§6.3's arrival): the week's focus dimension token, "Week {n} check-in", "Two questions about {dimension}. About a minute.", and a lavender "Check in" button. |
| A later day, if skipped | Gone from Today. It waits on that week's theme line on the board until the program ends. |
| Day 20 (week 4) | The finale runs as shipped. After it, Today's S5 shows the week-4 offer under the kept card, and Profile shows it above the spider. |

Never a gate and never a notification. A player locked after the free week can't reach Today, the board or Profile (`home-scene.tsx`, `locked`), so they can't check in either. That's unchanged and fine.

**Where it plays.** In the region it was started from. On Today's done state, the kept card, tomorrow card and side deck fade (`dur-fast`) and the hand is dealt into their place. On the board, the board's content fades and the hand is dealt into the centre. On Profile, the sections below the navy card fade. Nothing else on Today is touched: on a later day the check-in is only on the board, never in Today's active slot. The HUD shows a back icon that leaves without saving (the hand is thrown, the region's content returns). Android's back does the same.

**The cards.**
- The dimension's two scored questions from the live quiz, with their original wording under an overline "This week". No rewording: a reworded question makes the "good" answer obvious.
- Picks auto-advance after `delay-advance` 350. There's no auto-advance with a screen reader on; Continue shows in the footer instead.

**Result** (0 = the second pick's auto-advance):

| t ms / f@60 | Target | Effect + token | Haptic | Input live? |
| --- | --- | --- | --- | --- |
| 0 / 0 | Hand | Thrown (`table.throw`) | none | |
| 0 | Write | `user_check_ins` insert. Never optimistic. On failure the second card comes back (the throw reversed), with `inline-notice` and `warn` | | |
| 200 / 12 | Score row | `content-rise`: token, name, bar **at the day-1 value**, with a thin tick there | none | |
| 420 / 25 | Bar and number | **Higher than day 1:** `score-bars-grow` to the new value, `count-up`. **Same or lower:** both snap to the new value at 420 (rule 4: never animate a loss) | none | |
| 600 / 36 | Heading and line | `content-rise`. Higher: "{Dimension}, up {n} since day 1". Same or lower: "{Dimension}: {score}" and "Weeks vary. It'll show in the next one." Drafts | none | |
| ~1040 / 62 | Footer | "Done" (`content-rise`). Press: the region's content returns | | yes |

- **No `success` and no extra haptic.** The pick's `select` answered the touch; the result is an arrival. On days 5, 10 and 15 the week celebration has already fired `success`.
- **Score, like for like.** The check-in runs the same scoring function as onboarding, **including the blind-spot penalty** when this dimension is `profiles.blindspot_dimension`. So day 1 and the check-in are scored the same way and a penalised dimension shows no phantom gain. The result is stored per check-in.
- **"Now"** for a dimension is its latest check-in, or its day-1 score if it has none. The day-1 scores (`profiles.dimension_scores`) are never rewritten; they are the baseline.
- **Always compared to day 1**, never to last week. Programs 3 and 6 check the same dimension four weeks running, and week-to-week wobble would read as failure.
- **Coarse by design.** A score is two answers, so it moves in steps. The copy never claims more than "up {n}".

### 6.8 Profile, filled in · C2, C3, D2

Profile's sections, in order. New ones are marked.

1. **Identity** (navy card): email, then "{living situation} · {n} years" (*new*: years from `relationship_age_months` plus the time since onboarding, omitted if unknown), then the Pro pill.
2. **Stat tiles:** unchanged (actions done, streak, focus).
3. *New, from day 20 until taken:* **the week-4 check-in offer** (§6.7).
4. **Your six dimensions:** the spider. *New:* once any check-in exists, every visit shows the day-1 polygon as the dashed ghost under today's. This is the catalogue's `profile-arrival` baseline polygon, now kept outside the finale form. It's at rest when `spider-draw` starts. In the tab form only the "now" line draws (1.0 s, as shipped). In the finale form `spider-draw` runs baseline → now (as shipped), and the ghost is that same baseline, not a second one.
5. **Strongest / where to grow:** unchanged.
6. *New:* **How it's felt.** Three rows (Insightful, Easy, Challenging), each with the word, an ink bar and the count. Shown from five reflections; below that, the section is absent. Under it, "{n} lines written" when there are any (never their text). Static: no bar growth.
7. *New:* **Your blind spot.** Shown when the player's picked blind spot isn't their lowest score: two tokens, then "You named {picked}. Your lowest score is {lowest}." When they match: "You named {picked}, and it's your lowest score too." Static. Factual on purpose: the displayed scores include the blind-spot penalty, so the card doesn't claim to know more.
8. *New, after a first program:* the sealed note, if unopened (§6.9).
9. **Reminder, subscription, sign out:** unchanged.

New sections join `profile-arrival`'s blocks. The 320 ms stagger cap holds: blocks past it arrive with the last.

**C2 is fixed whatever else ships:** `saveOnboardingResults` saves `relationship_age_months`.

### 6.9 The note, later · C1

Arrival and opening on the last day: rounds spec §6.7, unchanged. This spec answers that spec's open question ("where else can an unopened note be opened later?"): **Profile.**

- **Unopened:** once the first program is complete and while `onboarding_note_opened_at` is null, Profile shows the sealed envelope (the same object, at 0.7 scale) with "Kept for you" and the date it was sealed.
- **Opening it:** a press plays the same open beat in place (`tap` on the press, the note card slides out, the envelope fades). Nothing bobs, glows or badges to ask for the press.
- **Once opened:** the section shows the envelope, opened and empty. A press shows the note card again, and a press on the card puts it back. The note is never at rest on screen by default (the privacy anti-goal).

---

## 7. Reduce Motion

Same end states. Haptics unchanged.

| Effect | Form |
| --- | --- |
| Done state's blocks (tomorrow, offer, side deck) | Fade, 100 ms |
| Board pan | Cut (the camera's rule) |
| Board back icon | Snap |
| Future week sheet | Fade, 100 ms (native sheet follows the OS) |
| Side deck draw / put back / not today | Fade, 100 ms, card in place / gone |
| Extra done | Snap: spine mint, check shown |
| Check-in draw, throw, return | Fade, 100 ms |
| Check-in bar | Snap to the new value, number shown |
| Spider ghost | Static (as the baseline already is) |
| Note open on Profile | As the finale's open under Reduce Motion |

---

## 8. Accessibility

- Only the active region is exposed (Ledge spec §9). After the board pan, focus moves to "The board" when the move ends. After the pan back, focus moves to Today's day numeral.
- **Tomorrow card:** one element, labelled as §6.3, not a button.
- **Board piece:** "Board, week {n} of 4" (button). **Future week chip:** "Week {n}, {theme}. Opens on day {d}." (button).
- **Side deck:** "Draw an extra card. Extras don't count toward your days." (button). After the third: "That's the deck for today." is announced once.
- **Extra card:** the title is a heading and a button (opens the why). Its two action buttons follow.
- **Check-in:** no auto-advance with a screen reader on (Continue appears instead). The result's heading is announced when it rises.
- **Card line:** a text field labelled "A line about this day, optional", with the counter announced at 20 left.
- **Diary rows:** "Day 7, Phone-free first 10 minutes, insightful, has a line" (button, opens the sheet).
- Every new hit area is at least 44 × 44 pt (`hitSlop` on the Board piece).

---

## 9. Layout at the extremes

**Owner's phone, 360 × 780 dp at font scale 1.15.**
- **Active card.** It gains one caption line (about 30 dp with its gap) and loses nothing. Handover #7 already notes the card is taller than the viewport at 1.15; this is the only height the spec adds to it. The back adds only the swap note (when swapped) and one sources line, and both faces take the taller height.
- **Masthead.** The Board piece is 24 dp in a caption row that's 16 dp today, so the row grows by 8 dp in every state. The caption ("Week 2 · Quality of attention") keeps about 200 dp and wraps to two lines only for long themes. The piece and the week track are `CarrySlot` and cascade geometry, so measure them after the change. The track's tiles don't move.
- **Done state:** masthead (about 200), kept card with "Add a line" (about 130), tomorrow card (about 104), side deck (about 84), gaps (72) ≈ 590. That fits. On week days the check-in offer (about 140) pushes the side deck below the fold, which is fine because it's optional.

**375 × 667 at 1.0, or font scale above 1.15.**
- The done state scrolls (the shipped `ScreenShell` ScrollView). The first viewport must hold the masthead and the kept card; the tomorrow card may be cut by the fold.
- No element changes form for size, so nothing reflows mid-day.

**The board** scrolls. Its first viewport holds the header and at least three rows.

**Long strings:**

| String | Limit |
| --- | --- |
| Theme | ≤ 32 characters (as authored) |
| Outcome | wraps to three lines |
| The line | ≤ 140 |
| Sources line | one line, truncated |

---

## 10. Data and content

**Sanity (`studio-gp`)**

| Where | Change |
| --- | --- |
| `todayPage` | New copy. All drafts, for the UX writer:<br>• Tags: `momentLabels` (`solo`, `presence`, `conversation`).<br>• Tomorrow: `tomorrowLabel` "Tomorrow", `tomorrowOverline` "Day {day} · tomorrow", `lastDayOverline` "Last day", `newWeekBand` "New week · {theme}".<br>• Card back: `swapNote` per situation, `sourcesLine` "From {source}", `sourcesMore` "+{n}".<br>• The line: `addLine` "Add a line", `yourLine` "Your line", `lineField`, `lineSave`, `lineDelete`, `lineCounter` "{n} left", `lineSaveFailed`.<br>• Board piece: `boardA11y`.<br>• Side deck: `extraLabel` "Draw an extra", `extraNote` "Extras never count toward your days.", `extraDone` "Did it", `extraPutBack` "Put it back", `extraNotToday` "Not today", `extraEmpty` "That's the deck for today.", `extraFailed`.<br>• `checkIn` block: title, line, cta, overline "This week", result headings and lines, footer. |
| `todayPage` (board fields) | `boardTitle` "The board", `diaryLabel` "The diary", `diaryExtra` "+1 extra", `futureSheetNote` "The cards turn over on their day.", `checkInRow` "Check in". |
| `profilePage` | `feltLabel` "How it's felt", `linesWritten` "{n} lines written", `blindSpot` (differ / match templates), `noteLater` "Kept for you". |
| `check:content` | Fails when: a week has no `focusDimension` or `outcome` (all pass today); an action has no `sources`. Warns with the swap coverage table (§6.2). |

**Supabase**

| Change | Notes |
| --- | --- |
| `user_action_completions.note text null check (char_length(note) <= 140)` | The update policy has no column filter, and `freeze_completion_columns` guards only its five columns, so `note` is writable like `reflection`. Update the trigger's error message ("only reflection and note may be updated"). |
| `user_programs.swaps jsonb null` | `{ "day": "actionId" }`, written at enrolment and retake (§6.2). |
| `user_extra_completions (id, user_id, action_id, day date, done_at timestamptz, unique (user_id, day))` | `day` is the `done-today` day. RLS: owner only. Not seen by the day-advance trigger or the event queue. |
| `user_check_ins (id, user_id, program_id, week_number, dimension, answers jsonb, score smallint, created_at, unique (user_id, program_id, week_number))` | RLS: owner only. |
| `profiles.relationship_age_months smallint null` | Written by `saveOnboardingResults` (C2). |
| `utils/supabase/types/database.ts` | Hand-apply all of it: generate to a temp file and diff (CLAUDE.md). |

**Local (`kv-store`):** `extra:<userId>:<day>` (the side deck's day) and `line:<completionId>` (an unsaved line).

**Queries:**
- `actionSummariesQuery` gains `rationale` and `sources` (for the sheets).
- A new library query feeds `assignSwaps` (at enrolment) and the side deck pool (done state, background). It's never on Today's first-load path.

---

## 11. Code touched (for the plan)

- **The card:** `ui/dealt-card.tsx` (tag line on the front; swap note and sources line on the back). New `ui/action-tags.tsx`. A `chat` glyph in `ui/icon.tsx`.
- **The swap:** `utils/program/compute-day.ts` (apply swaps); new `utils/program/assign-swaps.ts` and `assign-swaps.check.mjs`. The enrolment paths in `utils/supabase/api/onboarding.ts` and the next-program flow.
- **Today:** `scenes/home/today-region.tsx`, `today-controller.ts` (the done state's blocks, history removed, the check-in in place, T0 for chained returns), `today-masthead.tsx` and `ui/week-track.tsx` (the Board piece).
- **New pieces:** `ui/tomorrow-card.tsx`, `table/side-deck.tsx`, `ui/extra-card.tsx`, `ui/card-line.tsx`, `scenes/check-in.tsx` (region-agnostic).
- **The kept-day sheet:** edit mode, sources.
- **The board:** `stage/region.tsx` (`KEPT` gains `board`); `scenes/home/board-region.tsx` and `ui/board.tsx` (theme lines, the diary, the future week sheet, the check-in row).
- **The HUD:** `stage/stage.tsx` (the back icon on the board, Android back).
- **Profile:** `scenes/home/profile-region.tsx` and `onboarding/spider-graph.tsx` (the ghost outside the finale form).
- **Data:**
  - a Supabase migration;
  - `utils/supabase/api/completions.ts` (`note`) and `CompletedAction`;
  - `onboarding.ts` (C2, swaps);
  - new `extras.ts` and `check-ins.ts`;
  - `utils/scoring/calculate-scores.ts` (a per-dimension entry point with the same penalty);
  - hooks for each.
- **Sanity:** the schema, the queries and `check:content`.
- **Docs:**
  - `flows/today.md` (§2 states, §3.3c, §5 interactions);
  - `feel-profile.md` §6 rows;
  - catalogue `profile-arrival` (the ghost outside the finale);
  - `product-gaps.md` and `status.md`.
  - Then move the lab's pieces into `screens-v2.js` and delete the lab.

**Build order** (each phase ships alone):

1. **No schema:** 6.1 tags, 6.3 tomorrow, 6.6 the board (history moves), and 6.4's sources.
2. **One migration:** 6.4's line, C2, and Profile's felt and blind-spot sections (6.8).
3. **Check-ins:** 6.7 and the spider ghost (6.8). The hand uses the quiz's shipped draw and throw. The rounds' `turn` replaces them only if the rounds have shipped.
4. **Fitting the player:** 6.2's swap (after program 1's content gap is worked on), then 6.5's side deck (it shares the library query).
5. **With the onboarding rounds:** 6.9.

---

## 12. Acceptance criteria

1. **Tags.** Given an action with `momentTag: "all"`, the tag line shows minutes and the effort bars only. Given the widest case at 360 dp and 1.15, it's one line.
2. **Swap.**
   - Given a long-distance enrolment in program 3, `user_programs.swaps` covers 6 of its 8 misfit days, with no action used twice and none from program 3's own days.
   - Today's card, history and diary show the swapped action.
   - Re-opening deals the same card.
3. **Tomorrow card.** Given the day is kept, the card is at rest by about 1010 ms after T0. It's face down, and no title is on screen or in its label. No haptic fires after Continue's `tap`.
4. **Chained returns.** Given day 5 under the trial, the done state's arrival plays only after the paywall is dismissed. Given day 10, it plays after the pan back up lands.
5. **The line.** Given "Add a line" and a save that fails, the text is still in the field and in `kv-store`, and a later save succeeds. Given a line, the diary shows a glyph and never the text.
6. **Side deck limits.** Given two cards put back, the third card offers "Did it" and "Not today", and no fourth draw exists that day. Re-opening shows the same state.
7. **Extras pay nothing.** Given "Did it" on an extra, the streak, days kept and week counter are unchanged, and no `success` fires.
8. **The board's motion.** Given the Board piece is pressed, the camera pans on `camera.tabPan`, not `drop`. The board's tiles have the same size and the same "W{n}" column as the board `celebrate-week` draws.
9. **The board region.** Given the board was visited, a tab switch and return doesn't remount it. Android back on the board pans up.
10. **Check-in scoring.**
    - Given a check-in on the blind-spot dimension with the same answers as onboarding, the score equals the day-1 score.
    - Given a lower score, no bar or number travels.
11. **Spider ghost.** Given any check-in exists, Profile's spider shows the dashed day-1 polygon on every visit, and `spider-draw` settles in about 1.0 s on a tab visit.
12. **Inert while busy.** Given the stamp is holding or a write is pending, the Board piece, "Add a line" and the side deck ignore presses.
13. **Reduce Motion.** Every end state matches, and the board pan is a cut.
14. **VoiceOver.** The tomorrow card is read once as a single element and isn't a button.
15. **Privacy.** Given a note or a line exists, it appears in no push payload, analytics event or log line.

---

## 13. Passes

### UI/UX and juice (2026-11-25)

Each option was checked against:
- the anchor;
- the feel words (Weighty, Landing, Earned, Kind);
- the catalogue's fifteen rules;
- the shipped Table moments.

Changes from the lab:

| Lab | This spec | Why |
| --- | --- | --- |
| Tags as a footer row with minutes, moment and effort | One caption line under the body. Minutes leave the footer, and the effort word goes to VoiceOver | Fits 360 dp at 1.15 in one line |
| "Any moment" for `all` | Omitted | It says nothing |
| Swap note under the card on the front | On the back, above the sources | The front stays the action; the back is "why this card" |
| Tomorrow card "lifts and settles" on press | Flat, not pressable | Rule 11: a slab that does nothing breaks the grammar |
| Full-screen celebration with a note field | The line is written in the kept-day sheet | The Table's celebration lives in Today's card slot, and has no room for a keyboard |
| Every full citation on the back | One sources line; full list in the sheet | Keeps the back near the front's height |
| Side deck: filter sheet, then draw | Draw, put back or do it; three a day, fixed for the day | The table's verb. The cap and fixed order stop a slot-machine loop |
| Side deck excludes every program's cards | Excludes the current program's only | Only 16 cards are in no program |
| The board as stacked week cards | The grid unchanged; theme lines between rows | The week page and the finale's gather rise out of the same tiles |
| The board reached by "the existing pan down" | A Board piece; `tabPan`, not `drop` | `drop` is the week's rank, and a browse can't spend it |
| Check-in result: tile pops, `success` | Score row only; no haptic beyond the pick | `success` already fired for the week that day |
| Profile stat tile "Notes kept" in place of Focus | Stat tiles unchanged | No reason to remove Focus |
| Felt counts always shown | From five reflections on; static | Statistics on one day read as a grade |

### Independent review (2026-11-25)

A reviewer checked the first draft against the motion docs, the code and the library. All 18 findings were applied. The table names how each one landed.

| # | Finding | Where it landed |
| --- | --- | --- |
| 1 | Day-1 scores carry the blind-spot penalty, so a check-in would show a phantom gain, and "your answers point to" was biased | §6.7: same penalty on check-ins. §6.8: blind-spot copy made factual |
| 2 | The line's field in the cascade: no keyboard handling under the HUD, rule 6 and rule 14 conflicts, a silent loss on a failed save, and no field without a pill | §2, §6.4: written in the kept-day sheet's edit mode, with a local draft, retry, edit and delete |
| 3 | Per-day swaps could reuse a sibling and needed the library on Today's load path, and the content is thin | §2, §6.2: assigned once at enrolment without reuse and stored. The coverage table is now in the spec; program 1 is a content job |
| 4 | The done state's beats were timed from Continue, but on week days Today returns after the pan, and on day 5 after the paywall. Locked users can't reach the board | §6.3: T0 = Today visible and uncovered. §6.7: the lock noted |
| 5 | A later check-in into "Today's card slot" would collide with the active card | §6.7: it plays in the region it was started from, never in Today's active slot |
| 6 | The board isn't kept mounted; moving the "W{n}" labels changes the grid; the celebration layout differs, so "pixel-identical" was untestable | §6.6: `KEPT` gains the board. The W column stays and theme lines are added. AC 8 checks tile size and column |
| 7 | Board piece height, wrapping, busy states, S5, Android back, the HUD back icon | §6 "inert while busy", §6.6, §9 |
| 8 | The tomorrow card as a navy back broke the one-navy rule and the deck's colour. The deck count would jump. Four arrivals in 400 ms after a T3 | §4: periwinkle back. §6.3: it appears (no draw), so the count is untouched, after a quiet beat at 600 |
| 9 | The rollover deal from the tomorrow card needs hoisting and a reliable origin | §6.3: out of scope; marked *later* |
| 10 | The tag line could wrap; sources on the back made both faces taller; the 375 × 667 layout | §6.1: effort word to VoiceOver. §6.4: one sources line. §9: scroll plan |
| 11 | Side deck caps contradicted each other; `Deck` is decorative; offline pool; day rule vs the 4-hour grace; "done" borrowed the stamp's pop and peaked over 1.12 | §4, §6.5 |
| 12 | Check-in copy framed a contest; the bar's start was ambiguous; week 4 had no check-in | §6.7: bar starts at day 1, kinder copy, no rewording, week 4 offered after the finale |
| 13 | The check-in hand depended on the unbuilt rounds spec | §4, §11: the quiz's shipped draw and throw, rounds optional |
| 14 | Lines printed in the open on the board; the opened note always at rest on Profile; no edit or delete | §6.4, §6.6, §6.9 |
| 15 | §11 missed files | §11 |
| 16 | The short-form length check would fail | §6.4: no limit, the line truncates |
| 17 | Two S2-like ceremonies a day | §5 check: tomorrow appears, it isn't dealt |
| 18 | The finale already draws baseline → now | §6.8: the ghost is that baseline, not a second one |

**Still `NOT ASSESSED`** until there's a build:
- measured timings;
- the done state's quiet beat on a device (does 600 ms read as calm or as lag?);
- the Board piece's 8 dp on the cascade's geometry;
- whether three extras a day reads as generous or as a slot (playtest);
- whether players read "From Gottman & DeClaire (2001)" as reassuring or as clutter (playtest).

---

## 14. Open questions and assumptions

| Question | Owner | Needed by |
| --- | --- | --- |
| Program 1's swap gap: 7 long-distance and 5 living-apart days with no Presence sibling. Write more actions, author per-day alternates, or accept as-is? | Owner (content) | Phase 4 |
| Three draws a day for the side deck, or one? | Owner | Phase 4 |
| Should the week-4 check-in come *before* the finale's spider reveal (more honest, but it stands between the player and the payoff), rather than after it as specified? | Owner | Phase 3 |

| Assumption | Why | Confirm with |
| --- | --- | --- |
| The native `formSheet` handles the keyboard for the line's field | The shipped kept-day sheet is a `formSheet` route | Device (Android: the fallback sheet) |
| The Board piece's 8 dp doesn't break the cascade's chip targets or the bridge's track carry | They measure their slots at run time | Device, `[cascade-geom]` log |
| A program's enrolment path can fetch the library once | Enrolment already writes to Supabase after network calls | Builder |

---

## 15. Calls made in this spec (check these while reading)

1. History moves from Today to the board's diary.
2. The board keeps its grid and gains theme lines between rows.
3. The board is reached by a piece and a pan, never the week's `drop`.
4. Tomorrow's card is a flat periwinkle back that appears (no draw, no title, no count change).
5. The swap is decided at enrolment, explained on the card's back only, and program 1's gap is left to content.
6. The line is written in the kept-day sheet, never in the cascade, and its text is shown only there.
7. The side deck draws without a form: three a day, fixed for the day, the third with "Not today".
8. Extras pay nothing: no plaque, chips, counters, streak, pop or `success`.
9. The check-in is offered once on Today, then waits on the board. It's scored with the same penalty, always compared to day 1, and drops snap.
10. No new haptic tokens, springs, camera move kinds or clips.
11. Profile's new sections are static. The ghost is the catalogue's baseline polygon, kept.
12. The unopened note lives on Profile; once opened, it's shown only on a press.
