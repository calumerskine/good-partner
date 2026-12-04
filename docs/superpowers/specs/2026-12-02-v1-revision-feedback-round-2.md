---
name: v1-revision-feedback-round-2
description: Round 2 of feedback on the v1 revision lab (pulled 2026-12-02 16:03 UTC, his answers pulled 16:40 UTC). Twelve notes pinned by Valentin on onboarding, Today and the card's back, plus his drawing of a new Today header, and his answers to five of the six questions asked back. Read before changing Today's header, the Results analysis, the intro, the program screen's reason, the other-programs sheet, or any stepper; and when replying to or resolving the twelve threads listed here.
---

# v1 revision lab: feedback round 2

Pulled 2026-12-02 16:03 UTC (`docs/lab-feedback/v1-revision/digest.md`). Twelve open threads, all
Valentin's, all made on build `dpl_JDs63p1nECRMWnEhYrPPRu4t3eZb`. No section is signed off.

One more item came outside the pipeline: Valentin's drawing of the Today screen in its Waiting
state, sent to Calum. It is kept at `docs/lab-feedback/v1-revision/media/round-2-today-as-drawn.png`
and is called **the drawing** below. It is his, so it is a decision for what it shows.

This is a first pass and he says so. Sections with no note are **not agreed**, only not yet read
(see "Not reviewed yet").

Six questions went back to him on his pins. **He answered five the same day** (pulled 16:40 UTC);
they are under "Answers" and written into each section. The sixth, which browser showed the
mirrored card, is still open and blocks nothing.

This file is the spec for the lab round. Each change then moves to the app in the phase that owns
its screen (design §15).

## The round at a glance

| Id | Where | His words, in short | Kind | Decision | Detail |
| --- | --- | --- | --- | --- | --- |
| the drawing | Today, Waiting | A new header: the program as a pill, the stage as the title, five numbered tiles, no big number, no weekly count, no tomorrow card | Look, Rule | Build as drawn. The two things it removes are gone on purpose (Q1, answered) | §1 |
| `c_65026a7905` | `today.active · reminder set`, on tomorrow's card | "This component should only appear when today's action is done" | Rule | Tomorrow's card shows in Done and in no other state | §1.5 |
| `c_cf162c5d18` | `today.done`, on the score strip | "Love this" | Agreement | Nothing changes under the header in Done. Not a sign-off | §1.6 |
| `c_91f243040f` | `results · thriving`, on the analysis | It describes the program before the program is shown. It should be an analysis of the 13 answers: "they understand me" | Rule, Copy | The analysis is about the person and never names or sells the program. Reverses part of FB 19, which he confirmed (Q2) | §2 |
| `c_5a3d304781` | `program · locked form`, on the reason | "In a white rounded section of its own" | Look | The reason sits in a white card under the title: the one reason line of the program shown, nothing more (Q3, answered) | §3 |
| `c_fc95026a36` | `sheet.other-programs` | The rows are bland; bring back the design system's colour combos | Look | Each row takes its program's dimension colours | §4 |
| `c_208c228ce8` | `intro`, the empty space | Describe each dimension there, Presence selected first. "WDYT?" | Look, Copy | Yes. The six tokens select, a line under them describes the one picked. His six definitions, "for now" (Q4) | §5.2 |
| `c_4698325856` | `intro`, the body line | A tighter version of his new sentence | Copy | The tighter line, which he approved (Q4) | §5.1 |
| `c_37b466da63` | `setup · nothing set`, on "0 years" | A number keyboard: twelve taps for twelve years is annoying | Look | A stepper's number can be tapped and typed | §6 |
| `c_b06f33abda` | `sheet.notification-time`, on "9:00" | The same, for the time | Look | The same, for every clock in the app | §6 |
| `c_6a0f35e8a2` | `welcome`, the logo | Reduce the logo to 75% | Look | Done as asked | §7 |
| `c_fc8bf68fc7` | `welcome`, the three lines | Centre them, as "Welcome to", "The Good Partner", the tagline | Look, Copy | Done as asked | §7 |
| `c_64b2959e4a` | `card.back · why this works` | Bug: the card's text shows mirrored | Bug | Not reproduced in Chrome. Fixed by construction. Which browser is still asked (Q6) | §8 |

## Approaches

Only the drawing leaves room for more than one reading. Everything else is one sensible change.

| | A. As drawn | B. As drawn, plus the number | C. The built header with tiles |
| --- | --- | --- | --- |
| Shape | Pill, stage title, five numbered tiles. No "2 of 20", no weekly count | A plus one meta line, "2 of 20 · 1 of 5 this week", under the tiles | Keep the eyebrow, the 44 pt number and the chip; swap the dots for tiles |
| For | It is the owner's newest word, and the tiles already say which action this is | Honours FB 8 and FB 14 to the letter | Smallest change |
| Against | Removes two things his feedback doc put on Today | Adds back a line the drawing took out, on a screen he redrew to be calmer | Not what he drew: the number and the tiles would say the same thing twice |

**Chosen: A, and he has confirmed it.** His rule is that the newest decision wins, and a drawing
of the whole header is explicit about what is on it. Asked whether the action number and the
weekly count had gone on purpose, he answered: "Yes, they are gone on purpose" (Q1). B is closed,
and there is no switch for it.

---

## 1. Today, as drawn

Applies to every state of Today, not only Waiting. `head()` in `v1-revision-lab.js` is the one
renderer; the app's is `scenes/home/today-region.tsx`.

### 1.1 The header, top to bottom

| Part | What it is | Behaviour |
| --- | --- | --- |
| Program pill | A white Ledge piece, top left: the name of the program in hand and a chevron. Text in the `label` control style | Press opens the live program screen. It is now the only way there from Today, and it is the same in every state, locked and program complete included. A long name ends in an ellipsis before the corner piece |
| Corner piece | A lavender rounded square, tilted, cut off by the top right corner of the screen. The same family as the quarter circle on the action card | Decoration. It does not press, does not move and is hidden from a screen reader. The same in every state |
| Stage title | "Stage 1 · Stabilise", the screen's title, in the new Today title style (§1.3) | Plain text. A long theme wraps to a second line ("Stage 4 · Admire, not just appreciate") |
| Stage intent | The stage's one line, Body, muted | Unchanged |
| Stage tiles | Five tiles across the full width, the program screen's own tile at a larger size | §1.2 |

Below the header: the action card, unchanged. The foot is unchanged: one main button and the
quiet links, pinned.

**Gone from Today:** the action number in Display ("2 of 20", and "1 of 20 actions" the first
time), the weekly count chip, the five dots, and tomorrow's card in every state but Done.

The body is shorter without tomorrow's card. The action card keeps its own height and the space
falls between it and the foot, as drawn. It is not stretched to fill.

### 1.2 The tiles

One component with the program screen's stage rows (FB 7: one component per concept). The number
on a tile is the action's number in the program, so stage 2 reads 6 to 10 (FB 8: actions are
numbered 1 to 20 everywhere).

| Tile | Looks | Press |
| --- | --- | --- |
| Done | Mint face, a tick, no number | Opens that action's sheet (`sheet.done-action`), as on the program screen |
| Current | Accent face, white number, an accent ring standing off it | Nothing. Its card is on the screen |
| Later | Grey face, muted number | Inert |

What the row shows in each state:

| State | Tiles |
| --- | --- |
| Waiting, Active, carried over | Done actions mint, the card's tile current |
| Closed | The same. The current tile stays current: a day off leaves no mark |
| Done | The card's tile turns mint. No tile is current until the next card exists |
| One more today, dealt | The next tile becomes current |
| Done at action 5, 10 or 15 | Five mint tiles. The title and tiles stay on the finished stage until the next card is dealt, then both move on together |
| Locked (no access, action 6 or later) | The finished stage's title and five mint tiles, above the locked card that names the next stage (design §8.5, unchanged) |
| Program complete | Stage 4's title and five mint tiles, above the finished card |
| Store not yet answered | The skeleton takes the new shapes: a pill, a title, five tiles |

No rule about when a card is dealt changes. The header reads the same position Today reads now
(`d.pos`): the next card arrives at the next morning time or on One more today (data-model §4.2),
and until then the header stays with the card on screen.

A screen reader hears a tile as "Action 2 of 20, today's" or "Action 1 of 20, done", so the total
that left the screen is still said.

**Motion.** The tile fill is the reward the feedback doc asks to keep (FB Open, "Animation"). On
Did it the tile turns mint and its tick lands with the stamp on the card, once. It replaces the
dot's pulse. On arrival the header rises in reading order with the five tiles as one block: this
screen is opened every day, so nothing staggers. Reduce Motion: the states are simply there.

### 1.3 Text styles

FB 9 gives Display (44 pt) one use, the action number on Today, "nowhere else". That use is gone.

| Role | Was | Becomes |
| --- | --- | --- |
| Display, `numeral`, 44/48 Black | The action number on Today | Retired |
| Today title (new), 26/32 ExtraBold | none | The stage title on Today, nowhere else |

Six roles stay six. The size is read off the drawing. Going by the width of the stage line in
the lab today, at 26 pt all but one of the 32 stage titles fit on one line, and at Screen title's
32 pt six of them wrap. Elsewhere the stage line keeps
Section title (20 pt): the program screen's rows, tomorrow's card, the locked card.

### 1.4 The first time

Pill, corner piece, "Stage 1 · {theme}", the intent, tiles with 1 current, then the intro line
above the card ("One action a day, 5 days a week. Take a day off whenever you need.") and the
card being dealt. "1 of 20 actions" is gone with the number; the program screen one step earlier
has just said "4 stages · 20 actions". `position.actionNumberFirst` has no reader left and is
retired (§1.7).

### 1.5 Tomorrow's card

Shown in Done, and only there (`c_65026a7905`, and the drawing agrees). Not in Waiting, Active,
Closed, carried over, the first time, or on a card dealt by One more today. In Done it is as
built: "Next · tomorrow at 9:00", the stage line, the meta row, and the time opens the morning
time.

The morning time can therefore be changed from two places: this card after Did it, and the Me
tab. The Today spec's line about a carried-over day's tomorrow card no longer applies.

### 1.6 Done

Under the new header nothing moves: the Done card, the score strip he pinned "Love this" to, the
note, tomorrow's card, One more today, Add a note.

### 1.7 What left Today, and what happens to its copy

Both are gone on purpose (Q1), so neither comes back behind a switch.

| Field in `todayPage`, `position` | Was read by | Now |
| --- | --- | --- |
| `actionNumber` ("{n} of {total}") | The big number on Today, and the line under the title of a done action's sheet | Stays, for the sheet. Its description no longer says "the big number on Today" |
| `actionNumberFirst` ("{n} of {total} actions") | The first Today only | Retired: the field is removed from the schema and the import unsets its value in `revision` (a value with no field shows in the Studio as unknown) |
| `weeklyCount` ("{n} of {target} this week") | The chip on Today | Retired the same way. The Me tab's "This week" tile has its own words and is untouched |

The weekly target itself (five a week) is still a rule: it drives the Me tab's tile and the intro
line on the first Today. Only its place on Today is gone.

---

## 2. Results: the analysis is about the person

His note: the text under the graph describes a program that has not been shown yet. It should
read as an analysis of the 13 answers, so the user feels understood. The program's reason belongs
on the next screen, under the program's name.

**What the screen does now.** Results says who you are. The program screen says what to do about
it. "See your program" is the turn between them and stays as it is.

### 2.1 Rules for the text

| Rule | Was | Becomes |
| --- | --- | --- |
| What it is built from | The six scores, the state, the living situation, the free text | Those, plus **the 13 answers themselves** (each question, the answer picked, its dimension), the blind spot picked, and time together |
| How it opens | With the reason for the program (FB 19, onboarding spec step 6) | With the person: one thing their answers show they do well |
| The program | Named, with its dimension | **Never named.** No program name, and not the word "program". No recommendation, no "start", no "we" |
| What it points at | The program's primary dimension | The same dimension, as a pattern in their answers and not as a plan. It is the one Start here sits on, so the marker and the words agree |
| A strained user | Opens "Things are hard right now, so we start by steadying you." | Opens by saying things are hard, in plain words, then a strength. "So we start by steadying you" is the program's reason and is on the next screen already |
| The free text | Used when there is one | Used when there is one, and it is the strongest material: say back what they hoped for in their own terms |
| Unchanged | | Second person. Two or three sentences, under 60 words. No number, no em dash. One strength before the area to work on, and the strength is never the Start here dimension. No diagnosis, no blame, nothing that assumes a crisis for a thriving or drifting user |

It reads as a pattern across answers and never quotes a question back.

**The check before it is shown** (`analysisAccepts`) gains one rule: a text that contains any of
the eight program names, or the word "program", is replaced by the fallback.

**The fallback** can no longer name the program. Two CMS fields change. He approved the first
as written (Q5); the second follows the rule he confirmed in Q2 and stays marked DRAFT, since he
has not read its words:

| Field | Was | Becomes |
| --- | --- | --- |
| `results.analysisFallback` | Your strongest area is {top}. {program} starts with {dimension}, where you have the most room to grow. | Your strongest area is {top}. {dimension} is where you have the most room to grow. |
| `results.analysisFallbackInDifficulty` | {reason} Your strongest area is {top}. | Things are hard right now. Your strongest area is {top}. |

### 2.2 The lab's three texts

The lab has no model. Its analyses stay as they are built now: written by hand, one fixed text
per persona, marked as stubs. They do not follow the answers a viewer picks in Play it, so "built
from the answers" is a rule for the app's function and its prompt and cannot be checked in the
lab. As built, a text shows only for a result with the same strongest dimension and the same
Start here as the persona it was written for; any other answers get the fallback sentence, so the
text never contradicts the graph beside it. What the lab does check is the text itself: `analysisAccepts` takes the text and the list of
program names. New stubs, for the builder to start from:

- **Thriving** (Reliability high, Start here on Curiosity): "You follow through, and it shows:
  what you say and what you do line up. Where your answers get quieter is the asking. You know
  their routines better than what is on their mind lately."
- **Strained** (Reliability high, Start here on Resilience): "Things are hard right now, and your
  answers say you have kept showing up anyway: you still do what you said you would. What gets
  harder is staying steady once a conversation turns tense."
- **Drifting** (Curiosity high, Start here on Expression): "You are still curious about them, and
  that is worth a lot. What has gone quiet is saying things out loud: the thanks, the compliment,
  the small I love you. It is felt, just not heard."

### 2.3 What this changes underneath

- The analysis function (data-model §3.9) takes the answers as well as the scores. The answers
  already live in SQLite until the account step; they now also go to the function, under the
  guest session, with the free text. Nothing new is stored on the server.
- The lab's panel under Results ("The analysis", "One reason, one marker") is rewritten to these
  rules. The marker rules do not change.
- Which model writes it is still open in the onboarding spec. This note raises the bar for it:
  the text must be specific to the answers, which is harder than restating a score.

---

## 3. The program screen: the reason in its own card

The line under the title ("Built around Curiosity, where you have the most room to grow.") moves
into a white rounded card of its own (`card-flat`), between the title and the meta line.

- With §2 this card is now the first place the program is explained, so it carries the program's
  dimension token on its left: the same coin the user has just seen on Results.
- Content is the one reason, by the existing rules (FB 2): the state's reason for a strained
  user, `scoreReason` for the recommended program, `otherReason` for one picked from the sheet.
- **Nothing else goes in the card** (Q3): "No just the reason line for the selected program. If I
  open another program, I want to read that program's reason line." So there is no second
  paragraph and no `program.summary` field. A program opened from the other-programs sheet shows
  its own reason in the same card, which is the `otherReason` rule above.
- Locked form only. The live program screen, reached from Today's pill, has no reason, as now.

## 4. The other-programs sheet: each program in its colours

The "colour combos" are the dimension sets in the design system (`palettes.js`): each dimension's
face colour with its deep partner, which draws anything that sits on it.

- Each row is a Ledge piece in its program's primary dimension: the face in the dimension's face
  colour, the ledge in its deep edge, the name and the reason in the partner's ink, the
  dimension's glyph on the left, the chevron on the right.
- Every text pair meets 4.5:1. A set whose face cannot carry its partner's ink at the reason's
  size uses the set's tint as the face and its ink for the text.
- The order is still the ranking. The colour says what a program is built on, not how good a fit
  it is.
- The same component is the sheet after action 20 (`sheet.other-programs · next`). There a locked
  program stays flat and grey, so colour also reads as "open to you".
- The recommended program stays the one navy card. It is not recoloured.

This does not break the rule that keeps dimension colour out of the daily flow: both sheets are
moments of choosing a program, where the dimension is the reason.

## 5. The intro

### 5.1 The body line

His sentence, to be tightened: "The following questions will help shape your relationship profile
off of 6 dimensions and highlight what areas to work on".

**Approved (Q4):** "These questions shape your relationship profile across six dimensions and
highlight the areas to work on." It is the new `intro.body`, with no DRAFT mark.

### 5.2 The six dimensions, explained

He asks what we think. It is a good idea and it is built: the space was empty, and this is the
only place before Results where the six words can be learned.

- The six tokens become six pieces that select, in the grid they are in now. **Presence is
  selected when the screen opens.**
- The selected one sits pressed in, with a ring and its name in the content colour. The other
  five keep their colour, at rest.
- Under the grid, in the same white card, below a hairline: the dimension's name and one line
  about it. The space is tall enough for the longest line, so the card never changes height.
- Pressing another token swaps the line with a short cross-fade. Nothing moves on its own.
- It asks nothing. Continue is live from the start and the count stays "14 left".
- To a screen reader the six are one group of options and the line is announced when it changes.

The six lines are his, from the core loop doc's "What it measures", with one cut: Curiosity loses
"Love Maps", a term of art no user knows. They live in a new field,
`config.dimensions[].description`, so Results, the Me tab and the card's back can use them later.

| Dimension | Line |
| --- | --- |
| Presence | Being truly there, physically and mentally. Turning toward rather than away. |
| Expression | Saying it: love, gratitude and admiration made explicit. |
| Initiative | Taking ownership without being asked: anticipating, deciding, carrying the mental load. |
| Resilience | Navigating conflict and staying emotionally accessible under pressure. |
| Curiosity | Continuing to know a partner who keeps changing. |
| Reliability | Consistency between what is said and what is done. |

They were written for a design doc, not for a user. Asked whether to reword them, he said: "Let's
use those for now" (Q4). They are imported as they are and can be changed in the CMS at any time;
the lab's "For Valentin" section keeps a line saying so.

## 6. Typing a number

Two notes, one change: the number in a stepper can be tapped and typed. The minus and plus stay,
and holding one still runs.

**Time together** (Setup):

- Tapping "0" above "years" or "months" turns it into a field with the number pad open and its
  content selected, so the first key replaces it.
- Digits only, two at most. On leaving the field the value is held to its bounds: 0 to 70 years
  (`setup.maxYears`), 0 to 11 months. Months do not roll over into years.
- Left empty, the field goes back to what it held.
- The number pad has no return key on iOS, so a Done bar sits on it. A tap outside the field does
  the same. The screen scrolls so the row stays above the keyboard.

**Clock times.** The same on every clock stepper: the ask at the first "I'm on it"
(`sheet.notification-time`), Later today's Custom, and the two time sheets on the Me tab.

- Tapping "9:00" opens the number pad. One or two digits are an hour ("7" is 7:00); three or four
  are an hour and minutes ("730" is 7:30, "1830" is 18:30).
- Times are typed on the 24-hour clock, the way the app writes them everywhere ("18:30", never
  "6:30 pm"). So "7" on the evening sheet is seven in the morning. There is no AM and PM control.
- A time that does not exist (an hour past 23, minutes past 59) puts the old time back. So does
  one outside the sheet's own limits, which are unchanged: Later today cannot pass the next
  morning time, and the evening time cannot sit on the morning time.
- The button under it follows what was typed: "Remind me at 7:30".

**In the lab** the field is a web input with `inputmode="numeric"`: Enter or leaving the field
commits it. The Done bar and the scroll above the keyboard are the app's, and the lab shows them
in one still only (`setup · typing the years`), drawn, not working.

FB 20 asks for steppers on Setup, and they are still there. The 26 November build had a number
pad on its own screen (#4); this is the same help without the screen.

## 7. Welcome

- **The logo is 75% of its size.** The ring and its six tokens keep theirs, so there is more air
  between them.
- **The text is centred, on three lines:** "Welcome to", "The Good Partner", then the tagline.
  The first two are one heading in Screen title with a fixed break; the tagline stays Body.
  `welcome.title` becomes a two-line field holding the break.
- The button and the sign-in link were already centred, so the whole screen now sits on one axis
  under the ring.

## 8. The card's back shows mirrored

He sees the text on `card.back · why this works` backwards. It does not happen in Chrome, here or
headless. The likely cause: the flip turns the whole card 180 degrees and relies on the browser to
hide the face that points away (`backface-visibility` under `preserve-3d`, `ledge.css` line 192).
Safari drops that for a child with its own layer, and the pieces' faces have one. He would then
see the front, reversed. That is a guess until Q6 is answered.

The fix does not wait for the answer, because it removes the dependency:

- A card at rest shows one face with no 3D on it at all. The other face is not hidden behind it,
  it is not drawn (`visibility: hidden`).
- The turn swaps the faces at its half-way point, when the card is edge on.
- A still in the gallery draws only the face it shows.
- Checked in Safari on a Mac and on an iPhone before the thread is closed.

Lab only. The app's card flip is its own code and showed correctly in the 26 November build (#29,
#49). The same two rules go into its plan when Today is built.

---

## Conflicts

His rule: the feedback doc wins, and the newest item wins. A lab note is newer and stands for
what it says, but it does not silently reverse a Resolved item. Each of these is built as the
newer one says. The two that were asked are answered: the newer one stands in both.

| Newer | Older, Resolved | Built as | Asked |
| --- | --- | --- | --- |
| The drawing: no action number on Today | FB 8 (action number "2 of 20" on Today), FB 14 ("Today shows the action number"), FB 9 (Display is for it), Today spec ("1 of 20 actions" the first time) | The drawing. The tiles carry the number; "of 20" is on the program screen and in the celebration lines | Q1: "gone on purpose" |
| The drawing: no weekly count on Today | FB 8 ("3 of 5 this week" on Today, in place of the streak chip), build plan task "Progress" | The drawing. The count stays on the Me tab | Q1: "gone on purpose" |
| The drawing: the program is a pill | FB 8 and FB 9 (the program name is an eyebrow above Today) | The drawing | No: a matter of look |
| `c_65026a7905`: tomorrow's card only in Done | Today spec, Screen layout (the card is part of every state) | The note | No: he says it outright |
| `c_91f243040f`: the analysis does not describe the program | FB 19 and onboarding spec step 6 ("opening with the reason for the program"); FB 3 ("Results leads with the state reason" for a strained user) | The note. A strained user's text still opens with the state, without the program's half of the sentence | Q2: "OK" |

Not a conflict, though it looks like one: typing a number (§6) adds to FB 20's steppers and
removes nothing.

## Answers

**From Valentin.** The six questions were posted as replies on his pins on 2026-12-02 at 16:15
UTC, on Calum's word. Q2 and Q5 went as one reply on `c_91f243040f`; Q4 went as two, the line on
`c_4698325856` and the six descriptions on `c_208c228ce8`. He answered between 16:18 and 16:22.

| | Thread | The question | His answer | So |
| --- | --- | --- | --- | --- |
| Q1 | `c_65026a7905` | "Your Today drawing has no '2 of 20' and no '3 of 5 this week'. Your items 8 and 14 put both on Today. Gone on purpose, or should one come back as a small line under the tiles?" | "Yes, they are gone on purpose" | Both stay off Today. No lab switch. Two copy fields retire (§1.7) |
| Q2 | `c_91f243040f` | "So the analysis never names the program or gives its reason, which reverses 'opening with the reason for the program' in your item 19. For a strained user it still opens by saying things are hard. Right?" | "OK" | §2.1 stands as written |
| Q3 | `c_5a3d304781` | "Now that Results no longer explains the program, is the card under its name just the one reason line, or do you want a sentence describing each program there too? That is 8 lines to write." | "No just the reason line for the selected program. If I open another program, I want to read that program's reason line" | The reason only. `program.summary` is not added (§3) |
| Q4 | `c_4698325856`, `c_208c228ce8` | "Tighter line: 'These questions shape your relationship profile across six dimensions and highlight the areas to work on.' And the six descriptions are your core loop definitions, Curiosity without 'Love Maps'. OK as they are, or reword?" | "OK" to the line. "Let's use those for now" to the six | The line is final. The six are in use and his to reword later (§5) |
| Q5 | `c_91f243040f` | "The fallback when the model fails can no longer name the program: 'Your strongest area is {top}. {dimension} is where you have the most room to grow.' OK?" | "OK" (one answer to the reply that held Q2 and Q5) | `results.analysisFallback` is final. The strained fallback was not quoted to him and stays DRAFT (§2.1) |
| Q6 | `c_64b2959e4a` | "Which browser and device showed the mirrored card? Safari?" | **Not answered yet** | Nothing waits on it: the turn is rebuilt for every browser, and is to be checked in Safari before its thread closes (§8) |

**For Calum.** All three answered on 2026-12-02.

1. **Post the questions on his pins?** Yes. Done.
2. **The 13 answers now leave the device** for the analysis, not only the scores (§2.3). They go
   under the guest session and are not stored. Accepted. If the privacy text lists what is sent
   to the model, it needs this before the onboarding build ships.
3. **Notifications had never been deployed,** so he could not have reviewed them. Deployed on
   2026-12-02 with the lab as it stood at `bfeccdc`: slices 1 to 6, none of this round's changes.

## Signed off

No section is signed off, in this round or before it. "Love this" on `today.done` is a note, not
the section's Sign off button.

## Not reviewed yet

No note and no sign-off on: Questions, Account, After Did it, Locked and the live program screen,
Paywall, Sealed letter, End of a program, Me tab, Notifications, Text styles, For Valentin. His
answers to traceability §6 are also still owed. None of that is settled by silence.

Three sections he did read are changed by this round and will need his eye again once deployed:
Day states, First time (both take the new header), and Results.

## Where it lands

| Change | Lab | CMS | Specs to amend when built | App phase (design §15) |
| --- | --- | --- | --- | --- |
| §1 Today | `head()`, `nextCard()`, the skeleton, every `today.*` still; a Today size for the stage tile in `parts.js`; `.r1top`, `.r1head` in `ledge.css` | `position.actionNumberFirst` and `position.weeklyCount` leave the schema; `actionNumber` stays for the done action's sheet (§1.7) | Design §6 (Display), §8.1, §8.6, call 15; Today spec's layout is superseded here | 2 (styles), 3 (the loop) |
| §2 Analysis | The three stubs, the Results notes panel; `analysisAccepts`, `analysisFallback` in `v1-revision-loop.js` with checks | `results.analysisFallback`, `analysisFallbackInDifficulty` | Design §7 Results; data-model §3.9 | 4 |
| §3 Reason card | The program screen's locked form in `v1-revision-onboarding.js` | None | Design §9 | 4 |
| §4 Sheet colours | The other-programs sheet in onboarding and in `v1-revision-ending.js`; a coloured row in `parts.js` | None | Design §9, §12; the handover's rule on dimension colour | 4, 6 |
| §5 Intro | The intro screen; a selecting token in `parts.js` | `intro.body`; `config.dimensions[].description`, a field that existed and was empty | Design §7 step 3 | 4 |
| §6 Typing | The stepper in `parts.js`; a pure `parseClock` and the bounds in `v1-revision-loop.js` with checks | None | Design §7 step 2, §10.2, §13 | 4, 5 |
| §7 Welcome | `welcomeRingR1`, `.wring`; the title's break | `welcome.title` becomes two lines | Design §7 step 1 | 4 |
| §8 Flip | `.flip` in `ledge.css`, the card's still | None | None | Note for 3 |

**Scope of the round:** the lab and the CMS. The CMS column is real schema work in `studio-gp/`
against the `revision` dataset only, followed by the import and the export that regenerates
`v1-revision-lab-data.js`. Nothing touches `production`, and nothing in `good-partner/` changes
until its phase.

Order in the lab: §1 first, since it touches the most stills and the smoke run; then §2 and §3
together; then §5, §6, §7, §4, §8. Every new line goes through the handover's loop (schema field,
import, export), and each change adds its line to the lab's "For Valentin" section.

New checks: the analysis is refused when it names a program; neither fallback names one;
`parseClock` on one to four digits and on a time that does not exist; the bounds on years and
months; tomorrow's card only in Done; the tiles' numbers and states for actions 1, 5, 6 and 20.

## Calls made here that the notes do not make

1. The drawing is applied to every state of Today, not only the one drawn (§1.2).
2. The stage title on Today is 26/32, a new role in Display's place (§1.3).
3. Only the pill opens the program screen; the stage title no longer presses.
4. A done tile on Today opens that action's sheet, as it does on the program screen.
5. The corner piece is decoration and never changes.
6. Stage 2's tiles read 6 to 10.
7. Closed loses tomorrow's card too, and so does a card dealt by One more today.
8. A copy field with no reader left is taken out of the schema, and the import unsets its value
   in `revision` (§1.7).
9. The analysis keeps its limits (two or three sentences, under 60 words) and is refused if it
   names a program.
10. The program's reason card carries the dimension token and is on the locked form only.
11. A sheet row takes the full face colour, not a tint, where contrast allows.
12. The intro's tokens stay coloured when not selected, and reading them is never required.
13. A time is typed as digits on the number pad, not picked on the system's wheel. One way of
    entering a number everywhere. Easy to swap for the wheel if he prefers it once he has tried it.
14. The mirrored card is fixed without waiting to learn the browser.
15. Typed times are on the 24-hour clock, with no AM and PM control.
16. The lab's analyses stay fixed per persona; only the app's are built from the answers. Answers
    that give another strength or another Start here than the persona's get the fallback.

## Status

Built and deployed on 2026-12-02 (commit `e815997`), with his answers written in. Five questions are answered
and one (Q6) is open; the rebuilt turn was checked in Chrome and not yet in Safari. All
twelve threads stay open: a thread is closed when he can see the change on the deployed lab, and
`c_cf162c5d18` ("Love this") when the new Today is up and Done is still as he liked it.

The build of this round is recorded in the handover
(`docs/superpowers/handovers/2026-12-01-v1-revision-lab.md`, "Round 2 as built").
