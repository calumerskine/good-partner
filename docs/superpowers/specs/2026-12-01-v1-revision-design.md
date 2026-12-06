# v1 revision: design

1 December 2026. Covers every decision in the owner's review of the 26 November TestFlight build.

| File | Holds |
| --- | --- |
| This file | What the app does after the revision, and why it is built this way |
| `2026-12-01-v1-revision-data-model.md` | What is stored, the CMS shape, the import, the derived values, the checks |
| `2026-12-01-v1-revision-traceability.md` | Every source item mapped to where it is handled, the conflicts between source docs, and what is still the owner's to decide |

`S/` means the owner's source folder, `new_docs/tgp_docs/docs/`. **UI copy is not repeated here.**
The copy banks in `S/specs/*.md` and FB 14 are final and are implemented as written; this file
names the line or the bank. "FB 14" means item 14 of `S/specs/feedback.txt`.

---

## 1. Intent

The 26 November build marks a day done the moment its button is tapped, counts days and weeks,
sells on account age, and shows the user six dimensions at every turn. The review replaces that
with one idea: **a program is 20 actions, the user does them at their own pace, and nothing is
ever lost or failed.**

Four consequences drive almost every change:

1. **Actions, not days.** Progress is "2 of 20" in four stages. Days exist only on the calendar.
2. **Saying you did it is separate from saying you will.** "I'm on it", then "Did it".
3. **Value before money.** Quiz, results and stage 1 are free. The first paid thing is action 6.
4. **Program, stage, action.** Dimensions step back to Results, the Me tab, the card's back and
   the sheets where a program is chosen, where each row takes its program's dimension colour
   (feedback round 2).

## 2. Goals, non-goals, anti-goals

**Goals**

- All 27 feedback items, the six bugs, and the three specs, built as written.
- The v4 library, v3 sequences with every variant, and the swaps, live in the CMS.
- A data model where the review's rules are the natural reading of the data and need no special
  cases.
- Every "open" item either left out or shipped behind a default the owner can change without a
  build.

**Non-goals** (not built in this revision)

- Hard paywall, and any A/B test other than the paywall headline (§11.6).
- The end-of-program check-in's second and third questions (§12).
- Switching or abandoning a program mid-run.
- Remote push. Every notification is scheduled on the device.
- A server-side entitlement check.
- The collectible card deck, a quiz retake, translation.

**Anti-goals** (would make this a failure even if it works)

- Anything that reads as a penalty: a missed-day mark, a number going down, a streak.
- The action, the program or the stage theme appearing on a lock screen.
- A hardcoded price, or a testimonial that is not real.
- A second name for a thing that already has one. One word per concept (§5).

## 3. Approaches

Three ways to carry the change from days to actions.

| | A. Patch the day model | **B. Completions as the ledger** | C. Server-owned engine |
| --- | --- | --- | --- |
| Shape | Keep `current_day`; add Active and Closed flags; loosen the one-a-day rule | A run is a frozen list of 20 actions plus its completion rows; a small per-day row holds only what cannot be derived | Edge functions own the state machine, resolve sequences, verify purchases by webhook and send push |
| For | Smallest diff | The review's rules fall out of the data: carry-over is "no completion yet", two a day is a count, the paywall is "slot 6" | Trusted clock and entitlements; server-timed notifications |
| Against | The day counter is the thing the review found wrong. Two a day, carry-over and stage gating would each be an exception bolted to it | Device clock is trusted for the day boundary; entitlement stays client-mirrored | The repo has no backend today. Weeks of infrastructure for guarantees a pre-launch app does not need |

**Chosen: B.** It is the smallest design in which "N of 20" is a fact and not a calculation that
can drift. Server code is added only where the device cannot do the job: database triggers for
the invariants, and one edge function for the results analysis.

Three smaller choices follow the same reasoning.

- **Guest session, upgraded in place.** The spec wants the analysis before the account, the quiz
  answers to carry over, and an email account that works before its link is opened. A Supabase
  anonymous session gives all three: the function has a caller to authenticate, and Apple, Google
  or an email are linked onto the same user id. The alternative (device-only until signup, with
  an open function and a password behind the scenes) is weaker on each count.
- **Authored sequences, read flat.** Every program × profile × slot is imported as data. The
  current runtime substitution (`assign-swaps.ts`) is deleted. The owner's swaps spreadsheet
  already holds all 900 resolved slots, so nothing needs resolving.
- **Local notifications.** All three daily types and the purchase sequence can be scheduled from
  state the device already has. The one thing this cannot do is react to a server-side event,
  and the design has none.

## 4. What exists today

The app is a single route. `app/index.tsx` renders `AppShell`, which shows one of two scenes on a
camera stage: `onboarding` (the `wizard` region) or `home` (`today`, `profile`, `board`, `next`).
Moves between regions are camera pans, not routes. Onboarding is a CMS-authored list of
polymorphic steps, flattened to one screen per question and resumed from SQLite.

Today derives its position from the completion count already; only "done today" is a calendar
test with a four-hour grace. A database trigger advances `current_day` and enqueues celebration
events. Access is a seven-day trial on account age, then a full-app gate. Email sign-up uses a
password. Reminders are one local notification a day. There is no server code.

The 26 November build is older than the working tree: several strings the review quotes
("Ready to commit?", "Commit to day 1", "19 left", the Me tab's empty-state sentence) are already
gone. The traceability file marks these.

## 5. Vocabulary

One name, one format, one text style per level (FB 8). The same word is used in copy, in the CMS
and, where a module is rewritten anyway, in code.

| Concept | UI | Never |
| --- | --- | --- |
| Program | Its CMS name. "Your program" is an eyebrow only | "The board" |
| Stage | "Stage 1 · Stabilise", intent on the line below | week, W1, "Week 1 of 4" |
| Action number | "2 of 20" | "Day 2" |
| Completed | "Done" | kept |
| Weekly count | "3 of 5 this week" | streak |
| The reaction tap | the Feedback | reflection |
| Private text on an action | note | line, diary, journal |
| Second action in a day | One more today | extra, draw, deck |
| The relationship state | Thriving, Drifting, Strained | In difficulty (docs and CMS only) |

No em dashes anywhere in UI copy. A new check fails the offline suite on an em dash or a retired
word in `constants/copy.ts`, and `check:content` does the same for CMS strings.

Identifiers are renamed only inside modules this revision rewrites. A repo-wide rename of `kept`
(about 300 lines) is not part of it.

## 6. Text styles

FB 9's six roles become the whole content scale. One family, Gabarito, as now. The existing
variants are retuned in `ThemedText`, which stays the only file that names a font.

| Role | Variant | Becomes | Used for |
| --- | --- | --- | --- |
| Today title | `todayTitle` (new) | 26/32 ExtraBold | The stage title on Today, nowhere else. Replaces Display, retired with the action number it was for (feedback round 2) |
| Screen title | `display` | 32/38 ExtraBold (was 40) | One per screen |
| Section title | `subhead` | 20/26 ExtraBold (was SemiBold) | Stage theme (everywhere but the stage title on Today), action title, "Done for today" |
| Eyebrow | `overline` | 14/20 Medium, muted by default (was SemiBold) | "Your program" above the program screen's title |
| Body | `body` | 16/24 Regular, unchanged | Stage intent, descriptions, Why this works |
| Meta | `meta` (new) | 13/18 Medium, muted by default | "4 stages · 20 actions", "5 min · On your own", tile captions |

`heading` (24) and `caption` (14 regular) are retired; each use moves to the nearest role.
`button`, `label` and `ledgerNumber` stay as control styles outside the content scale. The inline
`text-[13px]` and `text-[14px]` strays become `meta` and `overline`. `docs/design-system.md` and
`docs/design/typography.md` describe fonts the app no longer uses and are rewritten with this
table.

Intensity is three bars everywhere (`EffortBars`). The word (Easy, Moderate, Vulnerable) appears
only on the program screen's stage rows during onboarding.

## 7. Onboarding

Eleven steps, one main button each. The table in `S/specs/onboarding-spec.md` ("Screen by
screen") is the specification; this section records what changes in the build.

| Step | Was | Becomes |
| --- | --- | --- |
| 1. Welcome | `welcomeStep`, abstract field | New tagline. The six dimension tokens sit on the six points of the graph's hexagon around the logo, on the night ground, replacing `WelcomeField`'s shapes. The ring draws and the tokens land once on arrival; nothing loops (feedback round 1, 2026-12-02: the drifting glyphs were dropped). The logo is drawn at 75% of its size, and the text is centred on three lines: "Welcome to", "The Good Partner", then the tagline (feedback round 2) |
| 2. Setup | Three `QuizCardScreen`s | New `setupStep`: three inputs on one screen. Living situation and state are single-select rows; time together is two steppers, years 0 to 70 and months 0 to 11, stored as months. The number in a stepper can be tapped and typed on the number pad: two digits, held to 0 to 70 years and 0 to 11 months, and an empty field goes back to what it held; the minus and plus stay (feedback round 2). Continue activates when all three are set |
| 3. Intro | Preamble of the first round | The body line is "These questions shape your relationship profile across six dimensions and highlight the areas to work on." The six dimension tokens select (Presence selected on open) and one line under them describes the one picked, from `config.dimensions[].description`. It asks nothing, and Continue is live from the start (feedback round 2). The "4-6 minutes" chip is a CMS field |
| 4. Questions | Six rounds of two, then the blind spot | Thirteen plain card screens, one question each. A pick moves on by itself after 350 ms, as in the 26 November build (feedback round 3: the owner liked the one tap). Continue and Back stay for changing an answer, and with a screen reader nothing moves by itself. The round plate, the hand of two and the six-socket tray go |
| 5. Free text | The sealed note | A lined field, Continue once something is typed, Skip otherwise. No envelope here |
| 6. Results | Score rows with bars, two Start here stars | The spider graph with each starting score printed at its point, one Start here marker, and the analysis |
| 7. Program | "Your program" hero, "Or start with", then a preview with a vertical timeline | One program screen in its locked form (§9) |
| 8. Account | Apple, Google, email and password | Apple, Google, or an email field. No password |
| 9. Today | Trial screen, then the bridge | Today in its first-time state (§8.6). `paywallStep` and `bridgeStep` are deleted |
| 10. Notification time | none | A sheet at the first "I'm on it" (§10.2) |
| 11. Soft offer | none | The paywall's soft variant, once (§11.3) |

**The count.** Every screen from Setup to the free text shows "N left" top right, where N is the
number of screens still to come up to and including the free text: 15 on Setup, 1 on the last
question, hidden on the free text. One function over the flattened step list produces it, so it
cannot disagree with the flow.

**Motion.** The question swap is cut to a plain cross-slide at the short duration; it is seen
thirteen times in a row. The reward motion is kept where something is earned: the spider drawing
on Results, the card being dealt on first arrival at Today.

**Results.** The Start here marker sits on the recommended program's primary dimension, always.
The analysis is two or three sentences from the edge function (data-model §3.9), about the person
and built from their 13 answers as well as the scores (feedback round 2). It never names the
program, never uses the word "program" and makes no recommendation: the program's reason belongs on
the next screen. A strained user's analysis still opens by saying things are hard. The screen
shows the graph at once and the analysis in a skeleton; after 4 seconds or on any error, or when
the text names a program, a fallback line takes its place. Neither fallback names the program. The text shown is cached with the local answers
so a resumed onboarding does not ask again.

**Matching.** Data-model §4.6. A strained user is offered programs 2 and 7 and the reason is the
state. Everyone else is ranked by their lowest score on each program's primary dimension and the
reason is that one score. The reason never cites a dimension the program does not work on. "See
other programs" lists the rest of the user's eligible programs, each with its own one reason;
picking one replaces the program on the screen. Each row is a Ledge piece in its program's primary
dimension colour (§9).

**Account and the guest session.**

- A guest session is created the first time the server is needed, which is Results. Quiz answers
  stay in SQLite as now and are written to the profile at the account step.
- Apple and Google link onto the guest with `linkIdentity` and the native ID token. Email calls
  `updateUser({ email })`, which sends the sign-in link, and the user goes straight on to Today.
- Until the link is opened the account lives only on this device. The Me tab shows a quiet row,
  "Confirm your email to keep your progress safe", and sign-out warns before it discards an
  unconfirmed account.
- If the identity or email already belongs to an account, the app signs in to that account and
  discards the guest. The existing account's program wins.
- **Link first, enrol second.** The run is written only once the account step has a settled
  user, so a discarded guest never owns one.
- **One thing to prove before this phase is planned in detail:** what `updateUser({ email })`
  returns for a guest when the email is already taken. The step needs to know at submit, so it
  can show the code screen and not send a second account onward to Today. If Supabase only
  reports the clash at confirmation, the step asks a small security-definer function first.
- "Already have an account? Sign in" offers Apple, Google and an emailed link. The email also
  carries a six-digit code and the waiting screen has a field for it, because a link opened on a
  laptop cannot sign in a phone. The app gains its first deep-link handler for `goodpartner://`.

Enrolment happens at the end of the account step. It computes the profile key, reads that
`programSequence`, and writes the frozen 20 ids to the run.

## 8. Today

`S/specs/today-spec.md` is the specification for layout, states, buttons and copy.

### 8.1 Layout

Top to bottom, in every state (feedback round 2, from Valentin's drawing): the program name as a
white pill top left, which is the only way to the program screen from Today; a decorative lavender
corner piece top right, which does nothing; the stage ("Stage 1 · Stabilise") as the screen's
title in the Today title style; the stage intent; five numbered tiles for that stage; the action
card; one main button; quiet text links. The Done state alone pins nothing (feedback round 3):
under the score and the note comes one line for tomorrow, then the buttons, which close the page
(feedback round 4).

| Was | Becomes |
| --- | --- |
| `DayNumeral` ("Day" + number) | Gone from Today, on purpose. The action number ("2 of 20", and "1 of 20 actions" the first time) stays on the done action's sheet |
| `StreakPiece` | Gone from Today, on purpose. The weekly count ("3 of 5") lives only on the Me tab. It resets on Monday and is never shown as lost |
| `WeekTrack` (five tiles, caption, board pill) | The stage title and five numbered tiles. A tile carries its action's number in the program, so stage 2 reads 6 to 10. Done is mint with a tick and opens that action's sheet; current is the accent with a ring; later is grey and inert. The tiles are the program screen's tile, drawn as pieces with a ledge on Today and flat when later on the program screen. The pill is the only way to the program screen |
| Card front with dimension token and name | No dimension on the front. Title, description, the meta row (minutes, moment, three bars), and the flip hint |
| Card back | Unchanged: Why this works, the dimension, sources |
| "Why this one" citing a score | The stage's intent line |
| `TomorrowCard` with dimension | In the Done state only: one line on the page ground, "Next · tomorrow at 9:00", centred, under the score and the note and above the buttons (feedback round 4, §3). Pressing it opens the morning time. No card, no stage line and no meta row (feedback round 3, §4; the owner agreed to both drops on 2026-12-04) |

### 8.2 States

Data-model §4.2 gives the derivation. The four states and their controls are the Today spec's
table. What each control does:

- **I'm on it** opens "When will you do it?". Now makes the card Active. Later today offers In 2
  hours, This evening (18:30), Tonight at 9pm and Custom; picking one makes the card Active and
  sets the reminder. A choice is hidden when its time has passed or falls after the next morning
  time, when the card will already have rolled over. Custom is bounded the same way.
- **Remind me** on an Active card reopens the same choices.
- **Did it** writes the completion, then opens the Feedback (§8.3).
- **Not today** closes the day. The first time ever, a toast: "That's what days off are for."
- **I did it after all** on a Closed card runs Did it.
- A card left Waiting or Active when the next morning time passes is simply yesterday's. It
  returns as today's card with "Still here when you're ready." No notification mentions it.

### 8.3 After Did it

1. The completion is written (never optimistically, as now) and Did it plays its beat on the
   card, about 1.2 s and ended by a tap anywhere (feedback round 3, §3): the card lifts a hair,
   slams flat and turns mint with a 70 ms hold; the check drops into the stamp; a mint ring and a
   burst of 24 pieces leave it; the header's tile turns mint; "Done for today" and the day's line
   rise onto the card. The burst is mint, white and the accent, never a dimension's colour. A
   second completion the same day plays the short form (no ring, no burst, 600 ms). With Reduce
   Motion the card is simply mint and the Feedback follows after 400 ms.
2. **The Feedback** sheet rises when the beat has played: one question chosen by the action's `feedbackType`, one tap,
   "Add a note" beneath, skippable. The answer and note update the completion row.
3. The sheet closes onto the **Done** card: the celebration line (data-model §4.8), "Done for
   today", and a small spider on which the action's point steps outward and its number counts up
   in green ("42 → 43"). The card's tile turns mint.
4. **One more today** is the main button when allowed (data-model §4.2), in the page and not
   pinned (feedback round 3, §2), so it covers nothing. The page reads: the Done card, the score,
   "Your note" when there is one, tomorrow's line, then the button section (One more today, Add a
   note), which closes the page (feedback round 4, §3). On a page shorter than the screen the
   section rests at the bottom; on a longer one it is met by scrolling. It keeps the card-draw
   motion and deals the next action in Waiting. If that card is not done it is tomorrow's.

At slot 5, 10 and 15 the small spider is replaced by the stage moment: the full graph, animated,
with the `stageEnd` line. This reuses the week-end celebration's place in the director. At slot
20, §12.

The old per-action celebration screen (the plaque, "How did that feel?") is removed. The reward
for an ordinary action is on Today itself: stamp, tile, score. Once a day is a moment that earns
its show, and it now plays where the user already is.

### 8.4 Swaps

"Swap this one (2 left)" opens the sheet from the spec. On "Swap it" the app picks the slot's
backup, or its alternate when the backup is already in the user's sequence, writes a `user_swaps`
row (which rewrites the sequence), and shows the replacement in Waiting with "1 swap left in this
program." A swap from an Active card puts the day back to Waiting and cancels its reminder. The
link is hidden on a swapped card and when none are left.

This replaces the Shuffle, which exchanged today's card with a later one in the same week.

### 8.5 The locked card

When the next action is 6 or later and the user has no access, Today shows the done stage above a
locked card: "Stage 2 · {theme}", its intent, and "Continue my program". No swap, no Not today,
no One more: there is no open action. Routing is in §11.4.

### 8.6 First time

The normal layout with one difference: the notification sheet at the first "I'm on it". There is
no intro line above the card (feedback round 4, §2): it competed with the card, and the rhythm it
stated ("one a day") is now said one screen earlier, by the program screen's free block (§9).
Stage 1's tiles show 1 as current. The card is dealt onto Today as the
screen arrives; the blocks rise in reading order as they do now.

## 9. The program screen

One component in two forms, replacing the onboarding preview (`ProgramHero`, `MiniTrack`,
`WeekPath`), the board, the week sheet and the diary.

- **Title:** the program name. **Eyebrow:** "Your program". On Today the program name is a pill
  that opens this screen (§8.1).
- **Four stage rows**, the same row everywhere: "Stage N · Theme", the intent, five numbered
  tiles.
- **Locked form (onboarding step 7):** the one reason, in its own white rounded card under the
  title with the program's primary dimension token on its left, and nothing else in the card (a
  program opened from "See other programs" shows its own reason there); the meta line "4 stages ·
  20 actions · 5 a week, days off whenever you need them"; stage 1 open and stages 2 to 4 locked
  but readable, with the intensity word beside the bars; the free block, "Complete 5 actions to get
  through Stage 1, one a day, at your own pace." (feedback round 4, §1; it replaces the spec's
  "Stage 1 is free: your first 5 actions. You decide after that. No card needed today."), pinned
  with "Start this program"; and "See other programs". No price. In the other-programs sheet each row is a
  Ledge piece in its program's primary dimension colour, in that set's ink, in ranking order; the
  recommended program stays the one navy card (feedback round 2).
- **Live form (the `board` region):** done tiles filled, the current tile marked, later tiles
  numbered, flat and inert. For a user without access, stages 2 to 4 carry the lock and "Continue my
  program".
- **A done tile** opens the action sheet (today's `KeptDaySheet`): the action, the Feedback
  given, "Your note" with edit, Why this works. This is the only place past actions are read.

Upcoming actions are never shown before their day. The week sheet, which showed them, goes.

## 10. Notifications

### 10.1 The daily three

The types, conditions and copy are the Today spec's "Notifications v2". All are local. One pure
function turns state into the list to schedule, and the list is rebuilt on every app open and
every state change, as `syncReminders` does now.

| Type | Scheduled |
| --- | --- |
| Morning | At the morning time on days 1 to 5 after the app was last used, then on days 7, 9, 11 and 13, while a card will be open: not while the user is locked out, not once the run is complete |
| The last line | Once, on the fifteenth morning after the app was last used: "Your program is still here." Then nothing |
| Remind me | Once, at the picked time, while the card is Active |
| Evening | Once, today at the evening time, while the card is Active with no reminder set, and not within an hour of "I'm on it". Carries two actions |

- **At most two a day** is enforced by the planner from the times it has scheduled, since a
  local notification cannot report that it fired. Only One more today can reach a third: the
  morning, a reminder for the first card, then something for the second. When two are already
  scheduled for the day key, the pulled card gets none, and its "I'm on it" goes straight to
  Active without offering Later today.
- **The evening actions.** Did it opens the app, writes the completion and shows the Feedback.
  Not today runs in the background, records the closed day on the device and syncs the row at
  the next open. The app gains notification categories and a response listener; it has neither
  today.
- **Privacy.** Copy names a time or a moment. Never the action, the program, the stage or the
  partner.
- **A long absence thins out.** The Today spec's own proposal is built (final lab build,
  2026-12-04): five daily mornings, then every other day, then one last line on the fifteenth
  morning, then silence. The count starts again each time the app is used. The last line is a
  draft in the CMS (`todayPage.notifications.stillHere`).
- **The plan is what the last run of the app set.** Nothing rebuilds it while the app is closed,
  so every rule here has to hold for a user who never comes back. The lab keeps that plan frozen
  between two uses of the app, and its five-week strips are run that way.
- **What a tap opens:** Today, for all three. The evening one's Did it opens the Feedback.

### 10.2 The ask

At the first "I'm on it", after Now or Later today is picked and before the card turns Active:
the time sheet with the stepper at 9:00 and the unticked "Also tell me about offers". "Remind me
at 9:00" stores the time and raises the system prompt. "Not now" is offered once more at the next
"I'm on it" and then never.

The number in a clock stepper can be tapped and typed on the number pad, on this sheet, on Later
today's Custom and on the Me tab's two time sheets (feedback round 2). One or two digits are an
hour ("7" is 7:00); three or four are an hour and minutes ("1830" is 18:30). Times are on the
24-hour clock, as everywhere in the app, with no AM and PM control. A time that does not exist, or
that falls outside the sheet's own limits, puts the old time back. The minus and plus stay, and the
button follows what was typed ("Remind me at 7:30").

The morning time decides when a day starts whether or not notifications are allowed, and a
change to it takes effect from the next morning (data-model §4.1). Later today with
notifications refused shows the line from the onboarding spec. Morning time, evening time
and the offers switch are editable on the Me tab. They are stored on the profile and mirrored on
the device, so the scheduler works offline.

### 10.3 Users who do not pay

The sequence from FB 26 is anchored on **the day action 5 was done without access**, which is
read from the completions and needs no stored date. It is scheduled in the same planner pass
that sees action 5 land, so it reaches a user who never opens the app again. Anchoring it on the
first sight of the paywall would leave exactly that user in silence.

From that day the daily three stop. Day 1 is the next morning ("Stage 2 is ready when you are."),
standing where the ordinary morning notification would have been, then days 3, 7 and 30, each at
the morning time and each opening the screen the table names. After day 30, silence.

- **Who.** Someone locked out of action 6 who has never bought anything. "Stops for good on
  purchase" is read as the store's purchase history: a subscriber who lapses mid-program is locked
  out too, gets no daily three, and gets no sequence either.
- **The four reminders go to everyone who allowed notifications.** Only the price notice needs
  "Also tell me about offers" (FB 26). The offers switch therefore stops the notice and nothing
  else. All four open a paywall, which guideline 4.5.4 may count as marketing: raised with the
  owner (traceability §6.7, question 32).
- **The price notice** goes out three mornings before `launchEnds` (§11.2), once, and only while
  the launch offering is the current one and the date exists. One a day at most: when that
  morning already has a reminder, or has passed, it takes the next free morning before the end
  (two days before, then one), and otherwise is not sent. It is the only one that can follow
  day 30.
- **What a tap opens.** Day 1 and the price notice open the paywall by the usual rule (§11.4):
  Launch or Standard at first sight, Return on a later day. Days 3, 7 and 30 open Return whatever
  has been seen. When that is the first sight, `paywall_first_seen_at` is stamped with the day
  the lock began, so "Continue my program" stays on Return for the rest of the day.
- **Each goes out once.** The planner keeps the types it has already set whose time has passed,
  so a morning time moved later on the day one went out does not send it again.
- **A reminder counts toward the day's two.** On the day someone buys after one, a reminder for
  action 6 makes two, and a One more today card gets none.
- **What stops it.** A purchase, for good. Notifications turned off in the system, along with
  everything else. Finishing is not possible: nothing can be done between action 5 and paying.

## 11. Paywall, entitlements and the sealed letter

`S/specs/paywall-and-pricing.md` is the specification for the offers, the anatomy and the copy.

### 11.1 Access

Data-model §4.7. Stage 1 of the program is open. From action 6, the `premium` entitlement or
that program's own entitlement opens it. The seven-day trial, `TRIAL_DAYS`, the full-app gate in
`AppShell` and the `week_one` prompt are deleted. Nothing outside Today and the program screen is
ever locked.

While the store has not yet answered, access is `pending` and Today waits on its skeleton. It
never guesses open, which would flash a paid action at a free user on every cold start.

Starting a second program is a separate rule (`canStart`, data-model §4.7): the first run is
free to start, any later one needs `premium` or that program's entitlement.

### 11.2 Store products

| Product | Type | Entitlement |
| --- | --- | --- |
| Annual, launch ($34.99) | Subscription | `premium` |
| Annual, standard ($49.99) | Subscription, same group | `premium` |
| Monthly (price not set) | Subscription, same group | `premium` |
| One program ($14.99), one per program | Non-consumable × 8 | `program_1` to `program_8` |

- **Launch and standard are two products.** A launch subscriber then renews at the launch price
  without anyone having to remember a promise, which makes "Lock it in now" true by construction.
- **One-shots are non-consumables,** not one consumable tied to a program. A program is permanent
  content, so this is the type the stores expect, and restore and a second device work with no
  server record. The cost is eight products to price.
- **Prices are never in the app or the CMS.** Two RevenueCat offerings, `launch` and `standard`;
  whichever is current decides screen 1 or 2, and switching it needs no build. The offering's
  metadata carries `launchEnds` (a date, optional) and `headline` (optional, §11.6). Every price
  in copy is a token (`{annual}`, `{oneShot}`, `{standardAnnual}`) filled from the store's
  localised string.

### 11.3 One component, five variants

`PaywallScreen` takes a variant; the body is shared and the variant changes the header, badge,
price note and buttons, as the paywall spec's table lists.

| Variant | Shown |
| --- | --- |
| `soft` | Once, after 4 s of stillness on action 1's Done card (feedback round 3, §5, at 8 s; halved in round 4, §4). The wait is content, `paywallPage.variants.soft.waitSeconds`, default 4. Any touch or scroll restarts the wait; One more today or the next morning ends it. It rises over a dimmed Today and slides back down onto it, and counts as shown when it rises. "Not now, keep going for free" under the button. Its program chip reads "All 4 stages are ready for you" |
| `launch` / `standard` | The first time Today would open action 6 without access |
| `return` | From the locked card on any later day |
| `upgrade` | Anyone without `premium` who has finished a program: a one-shot holder, or a subscriber who has lapsed |

Blocks that depend on an undecided or unverified item render only when their content exists:

- **Quotes:** hidden while the CMS list is empty. The mockup's placeholders are not imported.
- **Reassurance:** rendered from the CMS. It ships as "Cancel anytime"; the refund and
  commitment phrases wait for sign-off.
- **See other options:** hidden while the offering has no monthly package.
- **The upgrade maths box** ("$35 more"): shown only to a holder of that program's one-shot, and
  only when the offering has an upgrade package. Otherwise the upgrade variant shows the current
  annual card under its own headline.

### 11.4 When it shows

- Action 5's Done state always belongs to "Stage 1, done. 5 actions in." The paywall never
  covers it.
- The paywall opens when Today would deal action 6: on the next morning's open, or on a tap on
  One more today after action 5. That first showing stamps `paywall_first_seen_at`.
- Dismissed, it leaves the locked card (§8.5). "Continue my program" reopens the current variant
  on the same day and `return` afterwards.
- Buying at the soft offer means action 6 simply opens.

### 11.5 The sealed letter

Shown once, immediately after any purchase and before the next action: the screen and copy from
the onboarding spec, built from the existing note card and envelope, with "Opens at action 20" on
the envelope. Seal it or Skip both set `sealed_letter_asked_at`, and nothing is asked again. The
letter opens at the next action 20 the user reaches (§12).

### 11.6 The headline test

The one planned A/B test changes only the headline. It runs as a RevenueCat experiment between
two offerings that differ in their `headline` metadata, which gives assignment and conversion by
variant with no new tooling.

## 12. The end of a program

At action 20, in order:

1. The Did it flow and the Feedback, like any action.
2. The program moment, in place of a Done card: a full night screen, the second and last use of
   that ground. The program's four stage names, ticked, stand where the board was. Under them the
   full spider, with a dashed outline of where this program started and the completion bonus
   landing on the primary dimension, which turns mint; the step is written under the graph
   ("Resilience 52 → 57"). Then "20 of 20. You showed up the whole way." and "20 actions in
   {days} days". Confetti falls once, from the landing. One button, Continue, and no close.
3. The sealed letter, if one was written and not yet opened. It comes back as the envelope the
   user sealed, and they open it themselves ("Open your letter", or a press on the envelope). Opened,
   the note stands under "You wrote this on {date}" and the question it answered. It is given back
   once. Reading it needs no store.
4. What comes next, by entitlement:
   - **Subscriber:** the next-program screen. It asks the state again (the check-in's first
     question), and shows one recommended program as the screen's one navy card: name, one reason,
     the four stages with their intensity bars. The others are behind "See other programs", each
     with its one reason, each row a Ledge piece in its program's primary dimension colour with
     that set's ink (feedback round 2); a program not open yet is listed last, flat and grey, with
     how many more to finish.
     The ranking is data-model §4.6. The state answered is saved when a program is started, not
     before. The check-in's second and third questions have no defined effect yet and are not built.
   - **Everyone else:** the `upgrade` variant with the recommended program and its reason, in the
     state the user last gave. The annual plan goes on to the next-program screen. The secondary
     line buys the recommended program on its own, and that program starts at once, with no
     check-in.

A user who is not a subscriber cannot start another program without one of those two purchases.
Until a next program is started, Today rests on the finished one: its name, the title and the
days on a mint card, the graph under it, and "Choose your next program", which goes on from
wherever the ending was left (the moment and the letter are not shown twice). While the store has
not answered, that button waits. This is the conservative reading of the gating table and is
flagged for the owner.

A second program starts from the scores the first one left (data-model §4.4), counts toward the
same week, has its own two swaps and its own sequence for the user's profile, and deals its first
action the moment it is started. Nothing that was for the first time shows again: no notification
ask, no soft offer, no letter. (The first Today's intro line is gone altogether since feedback
round 4.)

Shown in the lab's "The end of a program" section. Its "For Valentin" lists what this section
decides that the sources do not, among them that a strained user who finishes Getting through
this is offered Warmth under pressure, which shares 12 of its 20 actions.

## 13. The Me tab

| Was | Becomes |
| --- | --- |
| Spider, with a dashed Day 1 ghost when check-ins exist | The same spider as Results, current scores, with the baseline as the ghost. Each dimension lists its score and its gain: "48" and "+6" in green. No gain shown at zero |
| Stat tiles: Actions done, Day streak, Focus | Actions done, This week ("3 of 5"), Focus |
| "Take the quiz" when there are no scores | Removed. The empty state has no button |
| "How it's felt" | Removed with the reflection words it counted |
| Blind spot, Strongest, Where to grow | Kept |
| One reminder with presets | Morning time, evening time, "Tell me about offers" |
| Identity line | Living situation and time together: "N years", or "N months" under a year |
| none | "Confirm your email" row for an unconfirmed account |

As drawn in the lab (slice 5), top to bottom: the identity card (the account's address, the
identity line, the three stat tiles), the confirm row when it applies, the graph, three lines
(Strongest, Where to grow, Your blind spot), the three settings on the tab itself, then Manage
subscription for a subscriber and Sign out.

- **The gain** is printed beside its score on the graph, in the success green of the Done card's
  "42 → 43". Mint stays for things done. The dashed outline and its legend appear only once a
  score has moved.
- **Focus** names the dimension the program in hand is built on (the build used the lowest score,
  which repeated Where to grow). Between two programs it stays on the one just finished.
- **The three lines follow today's scores.** Strongest and Where to grow read
  "{dimension} {band}." from the dimension's score bands in the CMS; the blind spot line says
  whether the dimension named in the quiz is also today's lowest.
- **Time together** is `relationship_age_months` plus the whole months since sign-up, as in the
  build: whole years, or months under a year (the build showed nothing under a year).
- **Morning and evening time** are pieces that open a small sheet whose clock can be typed (§10.2); the offers switch is a flat row
  that rests while notifications are not allowed. On the day the morning time was changed its row
  reads "From tomorrow morning". Under the settings, "Turn on notifications" for a user who was
  never asked or said Not now twice, and the build's "Open settings" for one who refused.
- **Signing out** asks first. For an unconfirmed account the sheet says the account will be lost
  and its main button is Cancel.

Drawn in the final lab build (2026-12-04), each as a recommended default with draft copy in the
CMS (`profilePage.account`):

- **Delete account** is a quiet link beside Sign out. A sheet says what is erased (the account,
  the answers, the scores, the notes and the letter, at once and for good); its main button is
  Cancel and the way on is the quiet red one. A subscriber is told that the store goes on
  billing and to cancel there first. After it the app is back at Welcome.
- **The opened letter is kept.** Once opened at action 20, a row under the three lines ("Your
  letter", with the date it was written) opens it to read again. Before that there is no row.
- **A hidden email is not shown.** When Sign in with Apple gives a relay address, the card is
  headed "Signed in with Apple".

Two bugs are fixed here by finding their cause, not by the redesign. The dimensions staying empty
after the quiz (#42, #51) and "120 years" both sit in the path from the onboarding answers to the
profile; each is reproduced on a fresh account first, then fixed, then covered by a check.

## 14. Removed

| Removed | With it |
| --- | --- |
| Quiz retake | `retakeSteps`, the `retakingQuiz` shell state, both entry points. Today's no-program state keeps its button, which now resumes an unfinished onboarding |
| Weekly check-in | `scenes/check-in.tsx`, `CheckInOffer`, `utils/scoring/check-in.ts`, `user_check_ins`. Scores now move with each action |
| Side deck and extras | `table/side-deck.tsx`, `ExtraCard`, `utils/program/side-deck.ts`, `user_extra_completions` |
| Shuffle | `shuffle.ts`, `ShuffleSheet`. Replaced by swaps |
| Runtime variant substitution | `assign-swaps.ts`. Replaced by authored sequences |
| Streak | `streak.ts`, `StreakPiece`, the `streak-roll` motion |
| Diary, history list, week sheet | `DiaryList`, `HistoryList`, `FutureWeekSheet` |
| Quiz rounds | `RoundPlate`, `Tray` and its motion, `rounds.ts`, `motion-rounds.ts` |
| Trial and bridge | `paywall-step.tsx`, `paywall-timeline.tsx`, `bridge-step.tsx`, `access.ts`'s trial |
| Action celebration screen | `action-end.tsx`, the plaque, the cascade, the reflection pills |
| Password sign-up | The password fields and `signUpWithEmail` |
| Dead code met on the way | SQLite `onboarding_results`, `studio-gp/data/library-v4.json`, the stale ndjson seeds |

## 15. Build order

Six phases. Each gets its own implementation plan and ends with the app running and
`npm run check:all` green. The owner's 33 tasks are mapped onto them in the traceability file;
the order differs from his in one place, explained below.

| Phase | Contains | Leaves the app |
| --- | --- | --- |
| 0. Ground | Move `S/` to `docs/product/`, delete the duplicate folder and the superseded v2 file, correct `CLAUDE.md` (Expo 57, the font). Copy the Sanity `production` dataset to `revision` and point the branch at it | Unchanged |
| 1. Content | CMS schema additions beside the old fields, the import, `check:content` | Unchanged; new content live but unread |
| 2. Words and styles | §5, §6, dimensions out of the daily flow, the retake removed, the Me tab bugs | Same loop, new language |
| 3. The loop | The migration, the derived functions, enrolment with profiles, Today's states, the Feedback, Done, One more today, swaps, the program screen, scores, access by slot. The trial step and the bridge leave the flow here, with the trial they describe; the account step becomes the last step and does the enrolment | New daily loop, old quiz and password sign-up in front of it, old paywall screen behind the locked card |
| 4. Onboarding | The guest session, steps 1 to 9, the analysis function, passwordless sign-in | Complete except notifications and selling |
| 5. Notifications | The planner, the ask, the evening actions, the purchase sequence | Complete except selling |
| 6. Paywall | Products and offerings, the five variants, the soft offer, the sealed letter, the end of a program | Done |

**The one reordering.** The owner's plan builds onboarding before Today. Onboarding ends by
writing an enrolment, and the shape of that row (profile, frozen sequence) is defined by the
loop, so the loop goes first. Phase 2 still delivers his "small visible wins" early.

The old weeks fields are removed from the CMS at the end of phase 3, once nothing reads them.

**Content is changed in a copy.** Every installed build reads the same `production` dataset, and
this revision changes step types and deletes fields the 26 November build depends on. All CMS
work therefore happens in a `revision` dataset; `production` is left alone until the release
build is cut over to the new content. The app already takes its dataset from
`EXPO_PUBLIC_SANITY_DATASET`.

## 16. Left to the builder

- Component boundaries, file names, and which existing pieces are adapted or replaced.
- Exact motion values, within the Ledge rules (`docs/design/ledge/handover.md`,
  `feel/effects-catalog.md`): nothing loops on an idle control, overshoot only on objects that
  land, never animate a loss, everything over 200 ms skippable, a Reduce Motion form for each.
- The look of the welcome background, the locked card and the printed scores on the spider.
- Field-level structure of the CMS singletons.
- How the "at most two" count and the device mirror of settings are stored locally.

## 17. Calls made here that the sources do not make

Each is a default chosen so the work is not blocked. The traceability file lists the ones that
are properly the owner's to confirm.

1. The weekly check-in is removed. No source mentions it; scores moving on every Did it replaces
   what it was for.
2. "How it's felt" on the Me tab is removed with the reflection words.
3. Program ties break on the supporting dimension, then program number.
4. Celebration line precedence: milestones, then back after a gap, then vulnerable, then the
   feedback pool with the everyday pool.
5. Score steps default to 1 per action and 5 on completion, in the CMS.
6. "This evening" is 18:30.
7. Sign-in mail carries a code as well as the link.
8. One-shots are eight non-consumables; launch and standard annual are separate products.
9. A second program needs a purchase; stage 1 is free once, on the first program.
10. The note's limit rises from 140 to 500 characters; the sealed letter stays at 160.
11. Action ids are kept through the two renames.
12. The loop is built before onboarding.
13. The purchase reminders count from the day action 5 was done, not from the first sight of the
    paywall.
14. A new morning time applies from the next morning, and a run's first day lasts until the
    first morning boundary on a later date.
15. The stage title and tiles on Today are those of the card on screen, so a Done card for action 5
    keeps stage 1 and five mint tiles until the next card is dealt. The action number is not on
    Today (feedback round 2).
16. When two notifications are already set for a day, a One more today card gets none.
17. A lapsed subscriber who finishes a program sees the upgrade variant.
18. CMS work happens in a `revision` dataset until release.
19. The program moment is a full night screen, with the four stage names where the board was.
20. The sealed letter comes back sealed and is opened by the user. Once opened it is kept on the
    Me tab (call 38).
21. Buying the next program on its own starts it at once, with no check-in.
22. A new program's first action is dealt when the program is started, whatever was done that
    day. "At most two a day" is counted per program.
23. The dashed outline on the stage moments and the program moment is where that program
    started. The Me tab keeps the quiz result as its outline.
24. The Me tab's settings sit on the tab, not behind a row.
25. Focus is the dimension the program in hand is built on, not the lowest score.
26. Strongest, Where to grow and the blind spot line follow today's scores, not the quiz result.
27. "Turn on notifications" on the Me tab raises the system prompt for a user who has not been
    asked or has said Not now twice. The confirm row carries "Send the link again".
28. Signing out of an unconfirmed account warns that the account is lost, and Cancel is the main
    button.
29. Call 14 is stated as a floor: the day key is never earlier than the day the morning time was
    changed, so a time moved earlier also opens tomorrow's action at the new time.
30. The four purchase reminders go to everyone who allowed notifications, and the offers switch
    gates only the price notice. FB 26 says so; an earlier note in the lab's handover had the
    switch stopping the whole sequence.
31. The purchase sequence is only for someone who has never bought anything. A lapsed subscriber
    locked out mid-program hears nothing.
32. The price notice gives way to a reminder: the next free morning before the end, or not at all.
    It is sent only to someone already locked out.
33. Days 3, 7 and 30 open Return even at the first sight of the paywall, and stamp the first sight
    with the day the lock began.
34. A purchase reminder counts toward "at most two a day".
35. Each notification is one line under the app's name. The sources give no title.
36. Done pins nothing. Its buttons sit in the page under the score, and tomorrow's line closes the
    page. The owner asked for the buttons at the very bottom; on a phone that hides One more today
    on every ordinary day, so they follow the score. (Feedback round 4 moved tomorrow's line above
    the buttons, which now close the page: call 47.)
37. Deleting an account erases everything at once, with no waiting period, and does not cancel a
    store subscription.
38. The opened letter is kept on the Me tab from the moment it is opened, and never before.
39. A relay address from Sign in with Apple is replaced by "Signed in with Apple".
40. A long absence follows the Today spec's proposal: five mornings, four more every other day,
    one last line on the fifteenth morning, then nothing.
41. No evening check within 60 minutes of "I'm on it".
42. The soft offer's chip has its own line; Return's line names the stage that is locked.
43. Program 7 has its own in-difficulty reason line (a draft), no longer program 2's.
44. Stage intensity words stay as imported: each is the level most of the stage's five actions
    carry in the program's main sequence.
45. Did it celebrates at action 20 as on any other day; the program moment follows the Feedback.
46. The owner's note on the program screen's free block (feedback round 4) is read as the "word in
    onboarding" his note on the first Today promised, so the first Today loses its intro line with
    nothing added in its place.
47. Done's order is the card, the score, the note, tomorrow's line, then the buttons. The button
    section takes `margin-top: auto`, so on a short page it rests at the bottom of the screen
    (feedback round 4). Call 36 still holds: nothing on Done is pinned.
48. The soft offer's wait is a CMS number in seconds (`paywallPage.variants.soft.waitSeconds`,
    default 4, between 1 and 30), with 4 s in code as the fallback, because the owner has tuned it
    twice.
49. The free block is now one line of the owner's: it no longer says "free" or "No card needed
    today". Stage 1 stays free; only the words changed.
