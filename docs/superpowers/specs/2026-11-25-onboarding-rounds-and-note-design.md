---
name: onboarding-rounds-and-note-design
description: Design spec for the onboarding quiz as six rounds (one per dimension, a token each into a tray) plus the sealed note returned on the program's last day. Built from onboarding lab variations 1 and 3. Read before building either, or before changing the quiz HUD, the note question, results' token carry or the program finale.
---

# Onboarding: six rounds and the sealed note

Status: **draft for approval** (2026-11-25). Source: `docs/design/ledge/onboarding-lab.html`, variations 1 ("Six rounds, a token each") and 3 ("Seal the note"), plus the note card from variation 2. Builds on the shipped Ledge v2 table (`table-flow`, `step-transition.ts`) and the flow sheet `docs/design/ledge/feel/flows/onboarding.md`, which stays the source for everything this spec does not change.

---

## 1. Intent

The quiz is 17 cards under one bar, and 12 of them are the same four-option card. Players get the same move 17 times and are never told what's being measured. Results then names six dimensions the player has never seen.

This change turns the scored middle into **six rounds, one per dimension**. Each round puts the dimension's token on a plate with its name and a one-line summary, then deals a hand of two cards. When the second card is answered, the token flies to its socket in a **tray** that replaces the progress bar. At results the six tokens leave the tray and become the score rows. The open-text question becomes a **note**. The player seals it in an envelope that goes into the deck as the scores come out, and it is handed back on the program's last day.

**Player need.** The player needs to answer honestly without it feeling like a form, so they understand the six things their program will work on before they see a score.

**Why now.** It's product gap D5 (the quiz is 17 identical draws) and C1 (the open text is collected and dropped), both in `docs/product-gaps.md`. The owner asked for the per-token approach combined with the note.

### Anchor fields served (`docs/design/ledge/feel/feel-profile.md` §1)

| Field | Quote | How this serves it |
| --- | --- | --- |
| Fantasy | "Tabletop. Days are tiles on a board … Controls are pieces that sit on a slab" | Rounds are hands dealt on the table. Each dimension is a piece you collect in a tray. The note is a real envelope that goes into the deck. |
| Hook | "One small action a day, kept." | The tray teaches the six pieces the board will be built from. The note is kept, and it comes back at the end. |
| Never feels like | "A slot machine (variable rewards, payouts for showing up)" | Tokens carry no score, the tray has no payout, and the screen never says "great job". |
| Colour grammar | "Lavender means act or chosen for you. Mint means done." | The current socket gets the lavender ring. Tokens keep their dimension colours, and nothing turns mint, because nothing here is kept yet. |

**Signature carrier.** S1 "Kept" stays with the daily loop. This flow's own carrier is **the token's journey**: plate, then tray, then score row, then program card. It's the same object the whole way, so the six dimensions are learned by handling them.

### Goals

1. The felt unit drops from 17 cards to 3 + 6 rounds + 2, and each round ends on one small, quiet landing.
2. The six dimensions are taught before they're scored.
3. **No added taps** in the rounds. A round opens with its hand already dealt.
4. **One reveal.** The tray shows which rounds are done and never a score. Scores appear once, on results.
5. Nothing that's asked gets thrown away. The note is stored and returned.

### Non-goals

- Variation 2's "set the table" screen (three relationship questions on one screen with a stepper) and the blind-spot spread. They stay ordinary cards. Both can be added later without changing this spec.
- Variation 4 (short quiz plus weekly check-ins).
- Any change to scoring, matching or the questions' wording.
- Doing anything with the note beyond returning it: no AI, no summary, no use in matching.
- The program match and copy mismatch noted in the motion-parity handover.

### Anti-goals (failure even if it works)

- The tray reads as a score, a grade or an achievement shelf.
- A round costs more taps or more waiting than today's two cards.
- Any repeated motion (the turn, the round end) grows past its budget, or holds input.
- The note appears anywhere except the device owner's own finale: no notification, share image, analytics event or log.
- The seal or the finale's return blocks the player from moving on.

---

## 2. Approaches considered

**Rounds: how the app knows a round.**

| | Approach | Trade-off |
| --- | --- | --- |
| **A (chosen)** | **One `quizStep` per round in Sanity**, with `layout: "round"` and a `dimension`. The 12-question section is re-authored as six. | Explicit in the Studio, so editors see six rounds. `check:content` can enforce them, and each round has its own `_key` for resume. Costs a content re-author and new resume ids, which is fine before production. Matches the lab's build notes. |
| B | Derive rounds at flatten time from consecutive questions sharing a `dimension`. | No schema change. But it's implicit: reorder two questions and a round silently splits. Editors can't see it. |
| C | One screen per round showing both questions. | Breaks one-question-per-screen and the auto-advance, and doubles the card's height at font scale 1.15. Rejected. |

**Note: where the sealed envelope goes.**

| | Approach | Trade-off |
| --- | --- | --- |
| **a (chosen)** | **Seal in place, then trade it into the deck as the scores are drawn.** The envelope rests on the table after sealing. On "See what we found" it goes into the deck as the results card comes out. | One beat that says "you gave something, you got something". It reuses the deck already on screen and adds no screen. |
| b | The lab's drawing: a large centred deck with the envelope tucked under it on the sealed screen. | Brings in a second, bigger deck that exists nowhere else on the table. |
| c | No seal. Just show the note on the last day. | Loses the promise, which is what makes the player write something worth reading. |

---

## 3. The flow, before and after

```
Today (live Sanity):  welcome · 3 relationship cards · preamble · 12 scored cards · blind spot · open text · results …
After:                welcome · 3 relationship cards · preamble · round ×6 (plate + hand of 2) · blind spot · note (seal) · results …
```

Only the quiz section changes. Results, program, account, paywall and bridge are unchanged apart from the token carry into results (§6.6).

**The preamble stays.** Today it belongs to the first scored step. It moves to the round-1 step (`showPreamble: true`), so it still opens the scored part. Its six-token card is the first time the player sees the six, and the rounds then deal them one at a time.

**Round order is `config.dimensions` order**, which live is presence, expression, initiative, curiosity, reliability, resilience. *My call:* socket *i* in the tray, row *i* on the scores card and token *i* on the preamble's card are then the same place every time. An easiest-first order would break that. Rounds are authored in whatever order config holds; reordering config reorders everything together.

**Precondition.** Build on top of Ledge v2 Phase 4 (`feat/ledge-v2`) once it is committed and device-checked. The "shipped" moves this spec cites (`deck`, `undraw`, `unthrow`, `barLeave`, `carry`) are that working tree.

---

## 4. Objects on the table

| Object | What it is | Where | Size |
| --- | --- | --- | --- |
| **Tray** | A pill on the HUD's top row holding six sockets in round order. It replaces `QuizBar`. | Top row, right of the back icon, in the bar's place | Sockets 28 dp, gap 6, padding 5. The pill uses `bg-card`. |
| **Socket** | An empty disc in the `track` colour. The current round's socket has a 2.5 dp dashed lavender ring instead. | In the tray | 28 dp |
| **Token** | The existing `DimensionToken`. | On the plate, in the tray, then on the score rows and the program card | 56 dp on the plate, 28 dp in the tray |
| **Plate** | A row with the token, the dimension name (`heading`) and its summary line (`caption`, muted). It stays for both cards of the round. | Top of the body, above the hand | About 64 dp tall |
| **Hand** | The round's two question cards, drawn as one object. The second card peeks out behind the first, offset (7, 10) dp and turned 2.2°. | Body, below the plate | As `QuestionCard` |
| **Pips** | Two short bars at the top of each card in the hand. The first is filled on card 1, both on card 2. No "1 of 2" text: the peek and the pips already show it. | Top of the card | 14 × 6 dp each |
| **Note card** | Lined white card stock with one corner squared, tilted −1.2° at rest. A multiline text field sits on the lines. | Body | Full width, min height 220 |
| **Envelope** | Card stock with a darker flap and the label "Opens on your last day". The seal is a **slab disc**: a 46 dp face holding the `pair` icon on a 4 dp slab, the same material as every pressable piece. | Body (after sealing), then the deck, then the finale | 216 × 142 dp |

*My call, against the lab:* the plate holds the **token at 56 dp, not the 64 dp tile**. The thing that flies is then the thing that lands: no morph from a square tile into a disc. It also keeps design rule 5 ("a tile is a ground in two places") intact. This settles the lab's first open question.

---

## 5. HUD and chrome

- **The tray is on screen from the first relationship card to the last quiz step, preamble included.** It never changes shape mid-quiz: on the relationship cards and the preamble it shows six empty sockets with no ring, so the chrome doesn't jump when round 1 opens. When round 1 opens, socket 1 takes the ring (fade, `dur-fast` 150). Until then the tray is hidden from assistive tech (`importantForAccessibility="no-hide-descendants"`, `accessibilityElementsHidden`).
- `StepHud.showBar` becomes `tray: { filled: number; now: number | null } | null`. `barLeaves` becomes `trayLeaves`. `ProgressCtx` (0–1) is replaced by the tray state, and the wizard stays its only writer.
- The footer's Continue stays on every card. Single picks still auto-advance after `delay-advance` 350. With a screen reader or Switch Control on there is no timer, and Continue is the only way on (unchanged).
- **Accessibility label:** the tray reads "{done} of 6 rounds done". There's no separate announcement on a landing, because focus moving to the next plate at 610 would cut it off. The plate's focus label carries it instead: "Presence done. Expression: saying what you feel and need." Round 1's label has no prefix, and the blind-spot card's heading label gets "Resilience done." The peeking card 2 is hidden from assistive tech until it comes forward.

### Intensity ladder (amends `feel-profile.md` §4)

The profile puts quiz steps at `Present`, low end: only press, select and the group slide run. This spec adds pieces that land, so it amends that zone. Recorded here; the profile gets the same row when this ships.

| Event | Tier | How often | Ceiling |
| --- | --- | --- | --- |
| Pick, turn inside a round | T0 | 12 | ≤ 240 ms, no landing |
| Round end, rounds 2–5 | T1 low | 4 | 280 ms flight, pop peak ≤ 1.06 |
| Round end, round 1 (teaches the move) | T1 | 1 | 380 ms flight, peak 1.12 |
| Round end, round 6 (tray full) | T1 | 1 | 380 ms flight, peak 1.12. The largest landing in the quiz, with no extra ripple. |
| Seal | T1, once | 1 | A press, not a pop (§6.5) |
| Results (exchange, tokens, bars) | T1, once | 1 | As shipped `results-reveal`, settling ≈ 1900 (exception below) |
| Last-day note | Inside T3 `celebrate-program` | 1 | Player-opened, no haptic of its own |

**Recorded exception:** results settles at about 1900 ms against the shipped 1570–1700. It's the one earned reveal, it plays once, and a touch snaps it.

---

## 6. Beat sheets

Conventions as `onboarding.md` §2. `A` is the moment a step change starts: the 350 ms mark of the auto-advance, or Continue's finger-up. Times are ms, with frames at 60 fps. Unless a sheet says otherwise, haptics stay as the flow's ledger (`select` on a pick, `tap` on buttons, nothing on arrivals).

**Input rule for every sheet.** A touch-down while a move runs snaps every running move to its end state. Two cases:

- If the incoming card is past the halfway point of its move (from 120 ms into a turn, or from 385 ms into a draw), a touch on one of its options snaps the move **and selects** that option. A fast player never loses a tap.
- Earlier than that, the touch only snaps.

The back icon and the footer are live throughout. Pressing either during a move snaps the move, then acts.

### 6.1 Round opens (relationship card 3 to round 1, or round *n* to *n*+1)

The previous step ends either with a thrown relationship card (into round 1) or with a round end (§6.3). The incoming half is the same in both cases:

| t ms / f | Target | Motion | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| 160–610 / 10–37 | Hand | Two cards drawn from the deck as one object: `Motion.table.draw` (wind 50, flight 300, arc 24, no squash or rock) | Deck still | none |
| 240–480 / 14–29 | Plate | Rises 10 dp and fades in, `ease-out`, no overshoot (it's text and a flat token) | | none |
| 240–390 / 14–23 | Next socket | Dashed ring fades in | Filled sockets still | none |
| 610 / 37 | Settled | Card 1's options are live | | |

VoiceOver: focus goes to the plate (its label in §5), then the question. That's on card 1 only.

### 6.2 Inside a round: card 1 to card 2

Seen 6 times. The budget is ≤ 300 ms, with no flight and no landing beat.

| t ms / f | Target | Motion | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| 0–180 / 0–11 | Card 1 | Slides 54 dp left and 22 down, turns −6°, fades out, `ease-in` | Plate, tray and deck still | none (the pick's `select` already fired) |
| 0–240 / 0–14 | Card 2 | Comes forward from its peek pose (7, 10, 2.2°) to flat, `ease-out`. It's already on the table, so it doesn't fly. | | none |
| 0 / 0 | Pip 2 | Fills (`dur-instant`) | | |
| 240 / 14 | Settled | Card 2's options are live | | |

Focus moves to card 2's question.

### 6.3 Round end: card 2 answered

Seen 6 times. It's the round's one landing. The flight is full length the first time, to teach where the token goes. It is trimmed for rounds 2–5 and full again for round 6, the last (ladder in §5). `F` is the flight: 380 for rounds 1 and 6, 280 for rounds 2–5.

| t ms / f | Target | Motion | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| 0–200 / 0–12 | Card 2 | Thrown down-left and faded: the shipped throw, shortened to 200 ms (`ease-in`) | | none |
| 0–F | Plate token | Lifts off the plate and arcs above the straight line to its socket (28 dp for rounds 1 and 6, 16 dp for rounds 2–5), shrinking 56 to 28 dp, `ease-out` | Plate name and line fade out 0–150 | none |
| F | Token in socket | **Lands:** `spring.pop` from 0.55. Rounds 1 and 6 peak at **1.12**; rounds 2–5 at **1.06** or less (a stiffer spring). Settles within 5% by about F + 180. The ring leaves this socket on the same frame. | Neighbouring tokens still | **none** (arrivals are silent) |
| 160 onward | Next round, or the blind-spot card after round 6 | §6.1, or the shipped `deck` draw with no plate | | |
| 610 / 37 | Settled | | | |

*Juice pass:* the lab's peak was 1.15. The feel profile caps overshoot at 12% for pieces over 24 dp, and the token is 28, so the peak is 1.12. The peaks are targets: measure the real `spring.pop` from 0.55 and tune the spring, not the number. Round 6's full-size landing is the "set complete" moment. There's no extra ripple, so nothing quieter than a landing pretends to be bigger.

### 6.4 Back

| From to | Motion | Haptic |
| --- | --- | --- |
| Card 2 back to card 1 (same round) | Card 2 returns to its peek pose (200, `ease-in-out`). Card 1 comes back in from the left (240, `ease-out`). Pip 2 empties. Card 1 shows its answer at rest. | `tap` (the back icon) |
| Round *n* card 1 back to round *n*−1 card 2 | **Capped at 250 ms; nothing flies.** Token *n*−1 fades out of its socket (150) as it fades in on the plate (100–250). The ring moves back to socket *n*−1. Hand *n* is undrawn to the deck and card 2 of round *n*−1 unthrows (the shipped `undraw` / `unthrow`). The plate cross-fades (150). | `tap` |
| Round 1 card 1 back to the preamble | The ring fades from socket 1. Plate and hand leave as the shipped `undraw`. | `tap` |
| Blind spot back to round 6 card 2 | Token 6 fades back to the plate as above, so the tray is no longer full. | `tap` |

**Rule:** a socket holds a token exactly when the player is past that round. The tray shows position, not answers.

### 6.5 The note and the seal

**Writing state** (it arrives like any card: drawn from the deck, but as note stock)

| Control or moment | Behaviour | Haptic |
| --- | --- | --- |
| Arrival | Drawn as a card. **No autofocus**, so the keyboard and the draw don't compete. | none |
| Field focus | The card straightens from −1.2° to 0° over 150 ms (`ease-out`), "picked up to write", and `field-focus` runs. On blur it goes back to −1.2°. This also keeps a rotated `TextInput` caret off Android. | none |
| Keyboard open | The body scrolls so the card's caret line and the counter sit above the keyboard. The footer rides above the keyboard (`KeyboardAvoidingView`, as the account step's email form). The heading may scroll off. On a 667 dp-tall screen the card's min height drops to 140. | none |
| Typing | Text sits on the lines (19/34). At 130 characters a counter appears under the card: "{n} left". The limit is **160**. | none |
| Footer | Labelled **"Skip"** while the field is empty and **"Seal it"** once it holds non-space text. The label swaps with a 150 ms cross-fade. | `tap` |
| Skip | No seal. A `deck` move straight to results, with the tray tokens as §6.6. | `tap` |

**Seal** (`A` = the press on "Seal it"; it plays once)

| t ms / f | Target | Motion | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| 0 / 0 | Keyboard, field | The keyboard dismisses and the field becomes read-only | Footer relabels to "See what we found", **live from 0** | `tap` |
| 0–150 / 0–9 | Question heading | Exit leg (fades, 12 dp left) | | |
| 0–220 / 0–13 | Note card | Folds: scales towards the envelope's footprint (`ease-in`). Its lines and text fade 0–160. | | |
| 140–220 / 8–13 | Envelope | Cross-fades in over the folded card, flap open | | |
| 220–360 / 13–22 | Flap | Closes (scaleY −1 to 1, `ease-in-out`). It dips 2 dp as it shuts. | | |
| 360–510 / 22–31 | Seal disc | Fades in **above** the flap, raised on its slab, and holds still for 150 ms: the anticipation, the one held beat in the quiz | | |
| 510–600 / 31–36 | **Seal disc (contact at 600)** | **Presses in:** the face travels the full 4 dp slab depth on `ease-in` (the app's press material, not a pop) and stays down. The envelope dips 3 dp on contact and releases on `spring.settle`. | | **none**: the touch was at 0, and haptics never answer an arrival |
| 600–860 / 36–52 | Envelope | Turns 0° to −6° and settles. The label "Opens on your last day" fades in 700–850. | | |
| 760 / 46 | Heading block | `content-rise`: "Sealed". No body line: the envelope's label already says when it opens. | | |
| 860 / 52 | Settled | | | |

Every other landing in the quiz pops. This one presses and stays down. That's what makes it the once-only beat without making it louder.

A press on the footer before 860 snaps the seal to its end and goes straight on to §6.6. Input never waits on the seal. A second press on "Seal it" during the fold does nothing: the footer has already relabelled at 0.

**Back from the sealed state** cross-fades to the writing state with the text intact (150, no reverse fold). Back again goes to the blind spot.

### 6.6 To results: the exchange, then the tokens

`A` = the press on "See what we found" (or on Skip, which drops the envelope rows). This replaces the start of `results-reveal`. Everything from the bars onward is the shipped sheet, re-timed per row.

| t ms / f | Target | Motion | Neighbours | Haptic |
| --- | --- | --- | --- | --- |
| 0 / 0 | | | | `tap` |
| 0–360 / 0–22 | Envelope | Flies to the corner deck, shrinking and turning to the deck's 9°, `ease-in`. It slides **under** the top card (z below) and is gone by 360. | | none |
| 100–450 / 6–27 | Scores card | Drawn from the same deck (shipped draw). The deck takes one and gives one. | | none |
| 360 / 22 | Deck | Gives 4 dp on `spring.pop` (`Deck` `give`) | | none |
| 450 + 60·i / 27 + 4·i | Token *i* | Lifts from its socket and travels to row *i*'s token slot: 420 ms, lift 24, `ease-out`. A new token, `Motion.table.trayToRows` `{ ms: 420, lift: 24, apart: 60 }`; `carry.tokens` (500) stays for the program card. No pop: the row is a slot, and the bar is the beat. | | none |
| 750–1010 / 45–61 | Tray pill (now empty) | Fades and lifts 14 dp (the `barLeave` shape, re-timed to after the last token departs at 750) | | none |
| 870 + 60·i / 52 + 4·i | Bar *i* and count *i* | `score-bars-grow` and `count-up` start **as token *i* lands**. Wash and star follow each bar as shipped. | | none |
| about 1900 / 114 | Settled | | | |

`Motion.reveal.barsAt` stays 870, the row stagger becomes 60 and the 320 cap goes. The last bar starts at 1170, against 1190 today. The touch-down skip and the Reduce Motion end state are unchanged. The program card's existing token carry (scores row to program card) then continues the same tokens' journey.

### 6.7 The last day: the player opens the note

Plays inside `celebrate-program` (`program-end.tsx`), only when the profile has a note **and** this is the player's first completed program.

**The envelope arrives sealed, and the player opens it.** The note is a private sentence about their relationship, and this screen may be seen by whoever is beside them. So it never plays on its own: the envelope arrives with its seal intact, and the player chooses to open it. The CTA keeps its shipped cue (`fin` + 440) and is never held for the note. A player who moves on without opening it leaves it sealed. Opening sets `profiles.onboarding_note_opened_at`, so an unopened note stays in the data. A later surface (Profile, a program re-take) can offer it, but that's outside this spec (§11).

**Arrival** (book style, the default, with `fin` = 2460; times on the finale clip, after the confetti's last group has fallen past the book):

| t on clip / f | Target | Motion | Haptic |
| --- | --- | --- | --- |
| 3000 (`fin` + 540) / 180 | Envelope | Slides out from behind the book, 40 dp down and right into the caption slot, turning −6° to 0°, 320 ms, `ease-out`. Seal disc up, label "Opens on your last day". The caption fades out over 150 if it shares the slot. | none |
| 3320 / 199 | Settled | The envelope is a button: "Open your note" (accessibility label). It rests; nothing bobs or pulses to ask for the tap. | |

**Open** (`O` = the press on the envelope):

| t ms / f | Target | Motion | Haptic |
| --- | --- | --- | --- |
| O + 0 | Seal disc | Pressed: the face travels the slab (`ledge-press`, 4 dp) | `tap` |
| O + 90–210 | Seal disc | **Breaks:** lifts 6 dp and fades. No pop. | none |
| O + 180–300 | Flap | Opens (scaleY 1 to −1) | none |
| O + 260–660 | Note card | Slides 60 dp up out of the envelope and grows from 0.9 to 1, turning to 1.6°, `ease-out`. Overline "You wrote this on {date}", then the note in quotes. The envelope fades and drops 8 dp under it (O + 260–500, `ease-in`). | none |
| O + 660 / 40 | Rest | Focus moves to the note card | |

- **Space is reserved from mount** when a note exists: the finale's area grows by the note card's measured height, so nothing reflows mid-clip or on open.
- **Emblem style:** the same beats, with the envelope rising from below the emblem into the caption slot.
- Skip (touch) and `settle`: the envelope at rest, still sealed, CTA live. The skip never opens it.
- The note card is white stock with navy text in both themes, because the ground is the night (`.lab-back` in the lab). Colour is the art direction's call; this spec doesn't set it.
- **Fetch:** the profile in cache does **not** hold the note (`auth-context.tsx` selects `id, onboarding_completed_at`; `profile.ts` selects scores and living situation). Use a dedicated query, `useOnboardingNote`, prefetched when a `program_complete` event is dequeued, before the finale mounts. Keep it out of any persisted query cache. If it hasn't resolved when the arrival cue fires, no envelope this time.

### 6.8 Reduce Motion

The same end states throughout. Card moves are the shipped 100 ms fades. The round-end token **appears in its socket** with a 100 ms fade (no flight, no pop). The turn is a 100 ms cross-fade. The seal cross-fades from the note card to the sealed envelope in 100 ms, seal pressed in. In the exchange, the envelope fades out as the scores fade in, and the tokens appear in their rows. On the last day the envelope fades in at its cue. Opening it is a press (the face still travels; that's touch feedback, not motion), then the note cross-fades in over 100. Haptics and `delay-advance` are unchanged. Nothing is carried by motion alone: the tray's filled sockets, the pips and the heading text carry every state.

### 6.9 Errors and edge states

| Case | Behaviour |
| --- | --- |
| A dimmed Continue on a card | As shipped: `field-error` and `warn`, with no change to the tray |
| Relaunch mid-round | The tray is set without pops (filled up to the current round, ring on it). Plate and hand are shown at rest, with the card the cursor points to at the front. |
| Relaunch on the sealed screen | The note step comes back in its **writing** state with the text, because the sealed flag isn't persisted (*my call*: one extra tap after a kill is cheap). |
| A saved cursor from the old 12-card flow | New `_key`s mean it doesn't resolve, so the quiz restarts with answers still saved. This is acceptable before production (lab build notes). |
| The finale can't read the note | The finale plays as today, with no envelope. The note's query (§6.7) is never on the finale's critical path. |
| Note skipped | No envelope anywhere, and the finale is unchanged |
| Content error (a round without two questions of its dimension) | Caught by `check:content` (§8). At runtime a round with one card shows a hand of one: no peek, a single pip. |

---

## 7. Layout at the extremes

- **Owner's phone:** 360 × 780 dp at font scale 1.15. Budget: status bar 28, top row 64, plate 64, gaps 32, card (heading over three lines and four options, some over two lines) about 440, footer about 90. That's about 718, so it fits with about 60 to spare.
- **Short screens and large type:** 375 × 667 dp (iPhone SE class) at 1.0, and any phone at a font scale above 1.15 (Dynamic Type up to the largest non-accessibility size, Android up to 1.3). The plate **collapses to a one-line header**: a 32 dp token and the name, no summary. It's decided from the window height and the font scale at mount, not mid-round, so it never jumps. The summary is still read by the screen reader in the plate's label.
- **Anything still taller** scrolls in the body (the existing `ScreenShell` ScrollView), and the plate scrolls with it. Accessibility text sizes (above the largest standard size) are expected to scroll; that's acceptable.
- **The note with the keyboard open:** §6.5.
- **Largest:** tablets and 448 dp phones. The tray stays its natural width, left-aligned after the back icon, and doesn't stretch.
- **Longest strings:** the plate summary is capped at 40 characters in Sanity, one line, and wraps to two before it truncates. The note is capped at 160 characters by `maxLength`. On the finale the card takes at most 6 lines at 17/26 and grows downward into the reserved space.

---

## 8. Data and content

**Sanity (`studio-gp`)**

| Where | Change |
| --- | --- |
| `quizStep` | Add `layout`: `"cards"` (default) or `"round"`. Add `dimension` (the six values), required and shown only when `layout` is `round`. |
| `config.dimensions[]` | Add `summary` (string, at most 40 characters): the plate's line. Draft copy is in the lab's `LINES`. |
| `onboardingQuestion` | No change. The note is the `text` question with `isOpenText: true`. |
| Content | Re-author the 12-question section as six `round` quizSteps in config order, no preambles. The relationship questions stay before them. The blind spot and the note stay after them, in a `cards` step. Every question `key` is kept, so scoring and saved answers don't change. |
| Copy (via the existing onboarding copy fields) | `note.skip` "Skip" · `note.seal` "Seal it" · `note.counter` "{n} left" · `note.sealedTitle` "Sealed" · `note.envelope` "Opens on your last day" · `note.next` "See what we found" · `tray.a11y` "{done} of 6 rounds done" · `tray.done` "{Dimension} done" (prefix of the plate's label) · finale `noteOpen` "Open your note" (accessibility label) · finale `noteOverline` "You wrote this on {date}". These are drafts; the wording is for the UX writer to revise. |

No string names a day number, because the program, and therefore its length, is chosen after the seal. "Kept" is not used: it belongs to S1 (a kept day), and nothing here is kept yet.

**`check:content`** adds:
- Every `round` step has exactly two scored questions, both of its `dimension`.
- Each of the six dimensions has exactly one round, and the rounds are consecutive.
- At most one `isOpenText` question, and it's the last question before the results step.
- Every dimension in config has a `summary`.

**Supabase**
- `profiles.onboarding_note text null`, `profiles.onboarding_note_at timestamptz null` (when it was sealed, for the overline's date) and `profiles.onboarding_note_opened_at timestamptz null`. Existing row-level security limits them to their owner.
- **Write path.** `saveOnboardingAnswers` (`utils/supabase/api/onboarding.ts`) reads the in-memory answers blob, into which the wizard already merges `openText` (`wizard.tsx`, the results merge). Forward it as `onboarding_note`, with `onboarding_note_at` set from the seal's time (held in the answers blob next to `openText`). It runs where it runs today: from the account step when the profile isn't yet onboarded, and from the bridge's commit. Both paths carry the note. A skipped note writes `null`.
- **Read path.** `useOnboardingNote` (§6.7), its own query, not part of any cached profile shape. Opening writes `onboarding_note_opened_at` (fire and forget; a failed write only means it may be offered again later).
- Hand-apply the column to `utils/supabase/types/database.ts` (generate to a temp file and diff).
- "First completed program" is the earliest `user_programs` row for the user, with status complete. The builder confirms the column.

**Privacy.** The note never goes into a notification, a share image, an analytics payload (`openText` is already redacted; keep it that way), a log or an error report. It's deleted with the profile.

---

## 9. Code touched (for the plan)

- `flatten-steps.ts` (and its check): a `round` step flattens to its questions as today, and each flat step carries `round?: { index: number; card: number; of: number }`. `getStepId` doesn't change. The resume contract holds.
- `step-transition.ts` (and its check): new `turn` / `unturn` transitions for card to card in the same round. Across rounds it stays `deck`, and the wizard runs the round-end extras (token carry, plate) beside it. Note to scores stays `deck`, plus the envelope exchange.
- `step-hud.tsx`, `quiz-progress-context.ts`, `onboarding-scene.tsx`, `ui/quiz-bar.tsx`: the tray replaces the bar.
- `steps/quiz-step.tsx`: the plate, the hand with its peek and pips, the note card, the seal.
- `steps/results-step.tsx`, `ui/score-rows.tsx`, `constants/motion.ts`: tokens from the tray, and per-row bar timing.
- `celebrations/program-end.tsx`, `table/program-pose.ts`: the note's return and the moved CTA cue.
- `utils/supabase/api/onboarding.ts`, a migration, `database.ts`.
- Docs: `feel/flows/onboarding.md` §4.4 and §4.5 (the tray, the rounds, the note), `product-gaps.md` C1 and D5, `status.md`. Then move the lab's tray, plate, hand, note and envelope into `screens-v2.js` and delete the lab (its header says so).

---

## 10. Acceptance criteria

1. Given round 1 or 6's card 2 is answered, when the auto-advance fires, then the token is in its socket by 380 ms with a measured peak ≤ 1.12. For rounds 2–5 it's in by 280 ms with a peak ≤ 1.06. No haptic beyond the pick's `select` fires.
2. Given card 1 of a round is answered, when the auto-advance fires, then card 2 is flat and live by 240 ms, and nothing is drawn from the deck.
3. Given a card is more than halfway into its move, when the player taps one of its options, then the move snaps and that option is selected. Earlier, the tap only snaps.
4. Given the player is on round 4 card 1, when they press back, then within 250 ms token 3 is on the plate, socket 3 shows the ring, and nothing flew.
5. Given the note field is empty, the footer reads "Skip", and pressing it goes to results with no envelope.
6. Given the player presses "Seal it", then the footer reads "See what we found" and is live on the same frame. Pressing it at 100 ms goes straight to the exchange. A second press on "Seal it" can't happen because the label has already changed.
7. Given results arrive, then each token leaves its socket and its row's bar starts when that token lands, and the empty tray is gone by about 1010 ms.
8. Given Reduce Motion, then every end state matches and no token flies.
9. Given VoiceOver, then there's no auto-advance, the tray is silent until round 1 and then reads "{done} of 6 rounds done", each plate after round 1 is announced as "{previous} done. {Dimension}: {summary}", and the peeking card is never focusable.
10. Given 360 × 780 at font scale 1.15, then every round's card 1 shows the full plate and needs no scroll. Given 375 × 667, or a font scale above 1.15, the plate is one line from the round's first frame and never changes mid-round.
11. Given the note card has focus and the keyboard is open, then the caret line, the counter and the footer are all above the keyboard.
12. Given a note exists and the first program completes, then a sealed envelope arrives at `fin` + 540, the CTA is live at `fin` + 440 whether or not it's opened, nothing opens it except a press on it, and opening sets `onboarding_note_opened_at`.
13. Given a note exists, then it appears in no push payload, analytics event or log line (grep the event schemas and the notification builders).
14. Given content with a round holding one question of another dimension, then `check:content` fails and names the round.

---

## 11. Open questions and assumptions

| Question | Owner | Needed by |
| --- | --- | --- |
| **Is the note optional?** This spec makes it optional ("Skip"). Today an empty answer is a validation error (`validateAnswer`, `textError`). | Owner (product) | Before the quiz-step task |
| Where else can an unopened note be opened later (Profile, a program re-take)? A lasting envelope on the board or Profile was suggested in review; it's left out here as new UI outside this flow. | Owner | Not blocking |
| Does the finale's area have room for the note at font scale 1.15 on 360 dp, or does the book need to shrink when a note is shown? | Builder, device check | The finale task |

| Assumption | Why | Confirm with |
| --- | --- | --- |
| The incoming card's options are live from its landing, and an earlier touch only snaps | It matches the shipped `deck` move | `step-transition.ts` / device |
| All programs end on their last day with `celebrate-program` | `program-end.tsx` is the only finale | `status.md` |
| The live flow is 3 relationship + preamble + 12 scored (all `select_one`, two per dimension) + blind spot + open text | Checked against the live dataset in the builder review | The Studio |

---

## 12. Calls made in this spec (check these while reading)

1. **Token, not tile, on the plate** (56 dp). It's one object end to end and keeps design rule 5.
2. **Rounds follow config order.** Socket, row and preamble positions then match.
3. **The tray is visible from the first relationship card**, empty and silent to the screen reader, so the chrome never changes shape.
4. **The note is optional**, with one footer whose label follows the field ("Skip" or "Seal it").
5. **No copy names a day number**, and none uses "Kept".
6. **The envelope trades into the deck as the scores come out**, rather than the lab's big centred deck.
7. **No haptic on the seal or the token landing.** Arrivals stay silent, per the flow's ledger. Opening the note is a press, so it gets `tap`.
8. **Landings are tiered:** rounds 1 and 6 peak at 1.12 with a full flight; rounds 2–5 trim to 280 ms and 1.06. There's no tray-full ripple.
9. **The seal presses in; it doesn't pop.** After a 150 ms held beat, it's the one landing in the quiz that stays down.
10. **The player opens the note on the last day.** It never plays by itself, and the CTA is never held for it.
11. **Back across rounds is capped at 250 ms**, with the token faded back rather than flown.
12. **The sealed state is not persisted.** A kill returns to the writing state with the text.
13. **The note is offered only on the first completed program**, and stays in the data if left unopened.

## 13. UI/UX and juice passes (2026-11-25)

An independent review against the game-experience gates (screen SCR-1 to 8, feel RF-1 to 10, sharp edges), plus a builder check against the code and the live dataset. Every finding was applied except the one noted.

| Finding | Where it landed |
| --- | --- |
| The note auto-played on a screen others may see, and held the CTA | §6.7: a sealed envelope the player opens, with the CTA unchanged |
| No tiers; the quiz zone added pieces without amending the profile | §5, intensity ladder; §6.3 tiered landings |
| A tap during a move could be eaten | §6 input rule: past halfway, a tap snaps and selects |
| Strings: three repeats on the sealed screen, "Kept" borrowed from S1, a day number in the overline | §6.5 "Sealed" with no body line; §8 copy; overline uses the seal date |
| Accessibility: the peeking card was focusable, the landing announcement was cut off, and the tray spoke before round 1 | §5 |
| Layout only checked at one size; no keyboard case for the note | §7; §6.5 keyboard row |
| The seal's pop matched a landing seen six times; the tray-full ripple was quieter than a landing | §6.5 seal presses in; §6.3 ripple removed |
| Back across rounds was heavier than the shipped `step-back` | §6.4, capped at 250 ms |
| Results settles about 200 ms past T1 | Recorded as an exception in §5 |
| A lasting envelope on the board or Profile | **Not applied:** it's new UI outside this flow. Listed in §11. |
| Builder: config order, preamble position, note fetch and write paths, `carry.tokens` value | §3, §6.6, §6.7, §8 |

Still `NOT ASSESSED` until there's a build: measured timings (RF-11), the real `spring.pop` peaks, frame rate on a low-end Android (the six-token carry into results), and anything only a playtest can show (does the tray read as progress and not as a score?).
