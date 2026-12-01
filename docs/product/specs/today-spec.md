# Today screen and daily loop: spec v1

Nov 28, 2026 · @Valentin

## Summary

Today shows one action at a time; a day only counts as done when the user says they did it, and nothing is ever lost or failed.

This spec replaces the current Today flow, where tapping "Begin day 1" marks the day done straight away (#30 to \#33 on the [review board](../screens/README.md)). Decisions behind it, all agreed between 26 and 28 November:

- **Two steps:** "I'm on it" activates today's action, "Did it" completes it. "Not today" closes the day with no penalty.

- **Carry-over:** an action not done comes back on the next open day. The sequence never skips ahead.

- **2 swaps per program** for an action the user doesn't want to do.

- **After Did it:** the Feedback, then a finished Today with the radar chart nudged. A "One more today" button lets the user pull the next action forward, once a day.

- **Progress by action, not by day:** "2 of 20", grouped in 4 stages. No daily streak.

- **Notifications** follow the day's state, and never name the action on the lock screen.

Related: [build review feedback](feedback.pdf), core_loop_architecture_v2.1.docx, program_sequences_v3.docx, action_library_v4.xlsx.

## Screen layout

The top of Today tells the user where they are in one read: program, action number, stage.

Getting through this 3 of 5 this week  
2 of 20  
Stage 1 · Stabilise ● ● ○ ○ ○  
  
\[ Action card: title, description, 5 min · On your own · intensity, Why this works \]  
  
\[ Main button \]  
Secondary links  
  
\[ Next · tomorrow at 9:00 Stage 1 · Stabilise 5 min · On your own · intensity \]

| Element         | Content                                                            | Behaviour                                                                       |
|-----------------|--------------------------------------------------------------------|---------------------------------------------------------------------------------|
| Program name    | Name from the CMS, eyebrow style                                   | Tap opens the program screen. No other label for it, and no "The board"         |
| Action number   | "2 of 20" in display style. The first time only: "2 of 20 actions" | Counts actions done + 1, never calendar days                                    |
| Stage line      | "Stage N · Theme" plus 5 dots for the current stage                | Dots fill as actions in the stage are done                                      |
| Weekly count    | "3 of 5 this week", top right                                      | Replaces the "1 day streak" chip. Resets every Monday, never punishes a day off |
| Action card     | Title, description, meta row, "Why this works" on the back         | No dimension label on the front (feedback doc, item 1)                          |
| Buttons         | Depend on the day's state                                          | See Buttons and copy per state                                                  |
| Tomorrow's card | "Next · tomorrow at 9:00", stage line, meta row                    | See Past and upcoming cards                                                     |

**The program screen** (today the board, \#31) has the program name as its title, the 4 stages as rows of 5 tiles, and the stage themes visible. A done tile opens that action's card with the user's Feedback and note (#36).

## Day states

Every day moves through four states, and the next morning always starts fresh with either the same action or the next one.

![Day states · 4 states, 2 next-morning loops](media/today/media/image1.png)

Day states · 4 states, 2 next-morning loops

"No tap" means the next morning time arrives while the card is still Waiting or Active; it closes exactly like Not today. A swap replaces the action with its backup and keeps the card Waiting.

## Buttons and copy per state

One main button per state; everything else is a quiet text link, so the screen always has one obvious next move.

| State   | Main button                                                 | Text links                            | Card shows                                                      |
|---------|-------------------------------------------------------------|---------------------------------------|-----------------------------------------------------------------|
| Waiting | I'm on it                                                   | Not today · Swap this one (2 left)    | The action, front side                                          |
| Active  | Did it                                                      | Remind me · Not today · Swap this one | The action + "You're on it" badge, and the reminder time if set |
| Done    | One more today (once a day, not before a vulnerable action) | Add a note                            | Done, with the celebration line. Tomorrow's card below          |
| Closed  | none                                                        | I did it after all                    | "Back tomorrow. It'll be here in the morning."                  |

**"I'm on it"** opens a small sheet: "When will you do it?" with two choices.

- **Now:** the card goes Active, no reminder.

- **Later today:** In 2 hours · This evening · Tonight at 9pm · Custom. The card goes Active and the reminder is set (notification type 4).

This is the scheduling step: no calendar invite. "Remind me" on an Active card reopens the same choices.

**"I did it after all"** stays available until the day closes, so a user who tapped Not today and then did it anyway isn't penalised. It runs the normal Did it flow.

**Swap this one** shows "(N left)" and disappears at 0. Its flow is under Swaps.

## Not today, carry-over and days off

An action that isn't done simply waits for the next day; the app never marks anything as missed or failed.

- **A day runs from one morning time to the next** (default 9:00). A user who does the action at 1am still completes the previous day's card.

- **Not today** closes the day. The same action comes back at the next morning time. The weekly count doesn't go up, and nothing goes down.

- **No tap at all:** at the next morning time, a Waiting or Active card closes on its own, exactly like Not today. No notification about it.

- **The next morning,** a carried-over card shows one neutral line above it: "Still here when you're ready." When it's completed, the celebration line is "Welcome back. Coming back is the habit."

- **Days off are taken as needed**, not chosen in advance. "5 a week" is the target the weekly count shows. The first time a user taps Not today, a toast says: "That's what days off are for." This replaces "2 rest days chosen by the user" in the core loop doc.

- **At most two actions a day.** Today's action, plus one more if the user taps One more today. Otherwise the next action opens at the next morning time.

## Swaps

Each program allows 2 swaps, for an action the user doesn't want to do at all; the replacement comes from a precomputed backup, so the app never runs the sequencing engine.

- **Flow:** "Swap this one" opens a sheet: "Swap this one?", three reason chips (Not for us · Too much right now · Already do this), and a "Swap it" button. The reason is optional. The backup card replaces the action in Waiting state, and the sheet closes with "1 swap left in this program".

- **Limit:** 2 per program run, reset when a new program starts. At 0 the link disappears; Not today always stays.

- **A backup can't be swapped again.** Hide the link on a swapped card.

- **Backups:** program_swaps_v1.xlsx lists one Backup and one Alternate for every slot of every program and profile (900 slots: 8 programs, canonical plus each variant). Use the Alternate when the Backup is already in the user's sequence because of an earlier swap.

- **Rules:** every backup passes Rules 1 to 7. Stage 1 stays easy, a vulnerable action becomes moderate first, and a non-conversation action is never replaced by a conversation one, so any 2 swaps together keep the stage valid.

- **Data to log:** program, profile, slot, original action, backup, reason. After a few weeks of beta this shows which actions to rewrite.

In 78 of the 900 slots the backup comes from another dimension, because the program already uses every fitting action of its own two. Most are in Showing up fully (Separated) and Saying it out loud (LDR, Separated). Getting through this stage 1 has no solo backup left, so its backups involve the partner.

## After Did it

"Did it" leads to the Feedback, then a finished Today; from there the user can choose to do one more action, at most once a day.

1.  **The Feedback.** A bottom sheet with one question, chosen by the action's Feedback field in the library:

    - reaction: "How did they react?" · They noticed · They smiled · We talked · Nothing yet

    - feeling: "How do you feel now?" · Lighter · Clearer · Not sure yet

    - One tap, plus an optional note (see The note, below). Skippable.

2.  **Done state on Today.** The card turns to Done with a celebration line (Copy bank), and a small radar chart where one edge grows a little, with no numbers. Tomorrow's card shows below.

3.  **One more today.** The existing button and card-draw animation stay, renamed from "Draw an extra". Tapping it brings the next action of the program onto Today in Waiting state, with the same two steps, and it counts toward the program. At most once a day, and not offered when the next action is vulnerable. If it isn't done, it simply becomes the next morning's card. Notifications treat it like any other card.

**The note.** The user's private record of the program; there is no separate diary or journal.

- Label: "Add a note", in the Feedback sheet and on the Done card.

- The prompt inside the field matches the action's Feedback field: reaction "What did they say or do?", feeling "What's going through your mind?"

- Under the field: "Only you can see this." People only write honestly when they know the partner can't read it.

- On a done card the note shows as "Your note".

**Milestones replace the small radar chart with the full one, animated:**

- End of a stage (actions 5, 10, 15): "Stage 2, done. 10 actions in."

- End of the program (action 20): "20 of 20. You showed up the whole way.", then "20 actions in 31 days" (the only place days are counted), then the end-of-program check-in (core loop doc, section 10).

**How the radar chart moves:** each Did it adds a small step to the dimension of that action; completing all 20 adds a bonus to the program's primary dimension. It never goes down. This changes the core loop doc, where the graph only moves when a program is completed and an abandoned program earns nothing. Step sizes are an open question.

## Progress and program completion

A program is 20 actions in 4 stages, finished when all 20 are done, however long that takes; there is no completion percentage.

| Term      | Meaning                                                                      | Where it shows                                  |
|-----------|------------------------------------------------------------------------------|-------------------------------------------------|
| N of 20   | Actions done + 1 (the current one)                                           | Display number on Today, the program screen     |
| Stage     | 5 consecutive actions with a theme: Stage 1 · Stabilise to Stage 4 · Rebuild | Stage line on Today, rows on the program screen |
| This week | Actions done since Monday, out of 5                                          | Weekly count on Today                           |
| Done      | One action completed                                                         | Tiles, status, celebration                      |

- **"Day" is never used for the program.** Today and tomorrow refer to the calendar only. "Day 2", "Day 2 · tomorrow" and the big "Day 1" all go.

- **"Kept" is never used.** "Another day kept" and "Kept for today" are replaced by the celebration line and "Done for today".

- **No daily streak.** The "1 day streak" chip goes; the weekly count replaces it.

- **Stages replace weeks** in the app and in the docs: the program screen shows Stage 1 to 4, not W1 to W4. Marketing copy keeps the duration: "4 stages · 20 actions · about a month".

- **How the rhythm is explained,** with no explainer screen:

  - program preview: "4 stages · 20 actions · 5 a week, days off whenever you need them"

  - first Today: "One action a day, 5 days a week. Take a day off whenever you need."

  - first Not today: "That's what days off are for."

- **Why 5 a week:** small enough to fit a real week, regular enough to become a habit, and missing a day doesn't undo it.

## Past and upcoming cards

Done cards can be reopened; upcoming cards show what's coming, never the action itself, so each card still turns over on its day.

| Card                                  | Shows                                                                                  | Tappable            |
|---------------------------------------|----------------------------------------------------------------------------------------|---------------------|
| Done (program screen tile, \#36)      | The action, the user's Feedback, their note                                            | Yes, read-only      |
| Today                                 | The full action                                                                        | Yes                 |
| Tomorrow (on Today, below the action) | "Next · tomorrow at 9:00", the stage line, 5 min · On your own or Together · intensity | No, except the time |
| Later (program screen)                | Numbered tile in its stage row, stage theme on the row                                 | No                  |

- **Tomorrow's card loses the dimension name** ("Resilience" in the current build) and shows the stage line instead, in line with feedback doc item 1. If tomorrow's action opens a new stage, it shows the new stage's name: a small preview of what's next.

- **"Together" or "On your own"** stays, because it helps the user plan (tomorrow needs the partner around).

- **The time is plain text, not a countdown.** Tapping "9:00" opens the morning time picker, which is the same setting as notification type 1.

- **On a carried-over day** tomorrow's card shows the action after the carried one, unchanged.

## First time on Today

The user goes from the trial screen straight to Today in a first-time state; the separate "One action a day" commit screen (#28) is removed (feedback doc, item 6).

The first-time state is the normal layout with three differences:

1.  **One intro line above the card:** "One action a day, 5 days a week. Take a day off whenever you need."

2.  **"1 of 20 actions"** instead of "1 of 20", so the unit is clear once.

3.  **The first "I'm on it"** asks for notifications, in this order:

    - "When should your next action open each morning?" with a time picker set to 9:00. This sets notification type 1.

    - Then the system permission prompt, framed by one line: "We'll nudge you at that time, and in the evening only if you started something."

If the user declines notifications, everything still works; the morning time still decides when the next card opens. The reminder setting also stays in Me, but no longer only there.

## Notifications v2

Three notifications, at most 2 a day, each fired by the day's state; the persistent reminder from the previous rules is dropped.

| Type          | When                                            | Condition                              | Copy                                                      |
|---------------|-------------------------------------------------|----------------------------------------|-----------------------------------------------------------|
| 1\. Morning   | Morning time (default 9:00, set on first Today) | A new card opens                       | "Your next 5 minutes are ready."                          |
| 2\. Remind me | The time picked under "I'm on it" or Remind me  | Card still Active                      | "Here's the nudge you asked for."                         |
| 3\. Evening   | Evening time (default 20:00, editable in Me)    | Card Active and no Remind me set today | "Did you get to it?" with two actions: Did it · Not today |

**Rules**

- **At most 2 a day.** A Remind me replaces the evening check-in for that day.

- **Nothing fires** for a Waiting card in the evening (no guilt-trip), for a Done card, or for a Closed card.

- **Evening actions:** "Did it" opens the app on the Feedback. "Not today" closes the day without opening the app.

- **Optional for MVP:** skip type 1 on days the user already opened the app 3 times.

- **Name the moment, never the action:** notification copy can name a time or a shared routine ("Before you're both home tonight: your 5 minutes."), but never the action, the program or the partner. Partners see each other's phones.

- **Persistent reminder dropped:** iOS has no persistent notification. The closest thing, a Live Activity, stays up 8 hours at most, can't cover carry-over, and would show the action on the lock screen.

| Card state           | Morning                   | Remind me | Evening |
|----------------------|---------------------------|-----------|---------|
| Waiting              | Fires when the card opens | No        | No      |
| Active, no reminder  | No                        | No        | Fires   |
| Active, reminder set | No                        | Fires     | No      |
| Done                 | No                        | No        | No      |
| Closed (Not today)   | No                        | No        | No      |

## Copy bank

Every user-facing line in this spec, in one place; pools live in the CMS as lists so they can grow and be translated.

**Celebration line** (Done state). Pick from the pool that matches the action; never repeat one of the last 5 shown. A milestone line replaces the pool on its action.

| Pool               | When                            | Lines                                                                                                                                            |
|--------------------|---------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------|
| Every day          | Any action                      | You showed up today. · Done. One small thing, chosen on purpose. · Today, you tended to it. · Small, real, done. · That's how drift gets undone. |
| Reaction           | Feedback field: reaction        | You turned toward them today. · That's the kind of thing they remember. · They may not say it. They'll feel it.                                  |
| Feeling            | Feedback field: feeling         | You did the work nobody sees. · Quiet work. It still counts. · That one was for both of you.                                                     |
| Vulnerable         | Intensity: vulnerable           | That took courage. · Not the easy one. You did it anyway.                                                                                        |
| First action       | Action 1 of a program           | First one, done. The hardest one is behind you.                                                                                                  |
| End of a stage     | Actions 5, 10, 15               | Stage {n}, done. {5n} actions in.                                                                                                                |
| End of the program | Action 20                       | 20 of 20. You showed up the whole way.                                                                                                           |
| Back after a gap   | First Did it after a closed day | Welcome back. Coming back is the habit.                                                                                                          |

**Other lines**

| Where                           | Copy                                                                            |
|---------------------------------|---------------------------------------------------------------------------------|
| First Today, above the card     | One action a day, 5 days a week. Take a day off whenever you need.              |
| "I'm on it" sheet               | When will you do it? · Now · Later today                                        |
| Active badge                    | You're on it                                                                    |
| Closed card                     | Back tomorrow. It'll be here in the morning.                                    |
| Carried-over card, next morning | Still here when you're ready.                                                   |
| First Not today (toast)         | That's what days off are for.                                                   |
| Swap sheet                      | Swap this one? · Not for us · Too much right now · Already do this · Swap it    |
| After a swap (toast)            | 1 swap left in this program.                                                    |
| Done status                     | Done for today                                                                  |
| Tomorrow's card                 | Next · tomorrow at {time}                                                       |
| Program end, after the line     | {n} actions in {days} days                                                      |
| Notification permission         | We'll nudge you at that time, and in the evening only if you started something. |
| Note label                      | Add a note                                                                      |
| Note prompt, reaction actions   | What did they say or do?                                                        |
| Note prompt, feeling actions    | What's going through your mind?                                                 |
| Under the note field            | Only you can see this.                                                          |
| Note on a done card             | Your note                                                                       |
| Button on the Done state        | One more today                                                                  |

## Open questions

Three points are still open and one idea is parked for later; none blocks building the states and buttons.

- [ ] **Radar chart step sizes:** how much one Did it adds, and the completion bonus (core loop doc, open decision 5).

- [ ] **Long absence:** after several closed days in a row, should the morning notification slow down (every other day, then weekly)? Proposal: after 5 closed days, every other day; after 14, one last "Your program is still here" and then stop.

- [ ] **Later, not v1: a collectible card deck.** Cards earned through the program, to trade for discounts at local shops or for activity ideas. Parked on 28 November to keep v1 simple; it would bring back the variable reward.

- [ ] **Getting through this stage 1 backups:** no solo action is left for them, so a swap there involves the partner. Accept, or write 2 more solo Resilience actions.
