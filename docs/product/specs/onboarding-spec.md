# The Good Partner: onboarding spec

Dec 1, 2026 · @Valentin

## Summary

Onboarding takes a new user from Welcome to their first action in 21 screens and about 4 minutes, with no payment and no commitment ritual on the way. The build has 29 screens before Today, with two commitment moments.

- **Value before money.** Quiz, Results and stage 1 (actions 1 to 5) are free. One soft offer after action 1, then the paywall at action 6. Freemium at launch; a hard paywall is an A/B test for later.

- **One decision per screen, one main button.**

- **Commitment after payment.** The sealed letter moves from the quiz to right after purchase.

- **Permission when the reason is visible.** Notifications are asked for at the first "I'm on it", not at launch.

Decided on 30 November and 1 December: items 16 to 26 of the [feedback doc](feedback.pdf). Related: the [Today spec](today-spec.md) (first time on Today, notifications) and the [paywall and pricing doc](paywall-and-pricing.md) (offers, prices, the 4 paywall screens). Screen numbers (#1 to \#51) refer to the [screen review Whiteboard](../screens/README.md).

## The flow

![onboarding flow · 10 steps, a soft offer after action 1, the paywall at action 6](media/onboarding/media/image1.png)

onboarding flow · 10 steps, a soft offer after action 1, the paywall at action 6

Ten steps lead to the first action, and a soft offer follows it once. The paywall at action 6 is the only gate. Users who pay write the sealed letter, users who don't keep everything and get a short reminder sequence.

## Screen by screen

Eleven steps, each with one main button. Copy in quotes is final unless the copy bank marks it open.

| Step                      | Replaces           | What's on it                                                                                                                                                                                           | Main button                                 | Secondary                          |
|---------------------------|--------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|---------------------------------------------|------------------------------------|
| 1\. Welcome               | \#1                | "Welcome to The Good Partner" / "Your daily guide to being a better partner". Background built from the six dimension symbols                                                                          | "Get started"                               | "Already have an account? Sign in" |
| 2\. First, the two of you | \#2 to \#4         | "Three quick things, one screen." You live: Together, Apart, Long distance. Right now it feels: Thriving, Drifting, Strained. Together for: years and months steppers. Count of what's left, top right | "Continue", active once all three are set   | Back                               |
| 3\. Intro                 | \#5                | "Let's get to know you better", the six dimensions, "4-6 minutes" (to check), "No wrong answers"                                                                                                       | "Continue"                                  | Back                               |
| 4\. 13 questions          | \#6 to \#18        | One question per screen, four answers (Rarely, Sometimes, Often, Almost always). Count of what's left on every screen                                                                                  | "Continue", active once an answer is picked | Back                               |
| 5\. Free text             | \#19               | "What would a better relationship look like for you?" / "There are no wrong answers. This helps us personalise your program." Lined text field                                                         | "Continue", active once something is typed  | "Skip"                             |
| 6\. Results               | \#20, \#21         | "Here's what we found", the spider graph with the six starting scores, one Start here marker, the AI analysis                                                                                          | "See your program"                          | None                               |
| 7\. Program screen        | \#22 to \#24, \#27 | Eyebrow "Your program", the program name as title, its one reason, the 4 stage rows, the free stage 1 block                                                                                            | "Start this program"                        | "See other programs"               |
| 8\. Account               | \#25, \#26         | "Create your account": Apple, Google, or email with a sign-in link. No password                                                                                                                        | "Continue with email"                       | "Already have an account? Sign in" |
| 9\. Today, first time     | \#28, \#30         | As in the Today spec: "1 of 20 actions", a short intro above the action card                                                                                                                           | "I'm on it"                                 | Not today, swap                    |
| 10\. Notification time    | New                | At the first "I'm on it", once Now or Later today is picked: "When should tomorrow's action arrive?", time picker set to 9:00, unticked "Also tell me about offers"                                    | "Remind me at 9:00", then the system prompt | "Not now"                          |
| 11\. Soft offer           | New                | After the Done state of action 1, once: the paywall component at the action 6 price, headline "That's one. Want the whole program?"                                                                    | "Continue my program"                       | "Not now, keep going for free"     |

Removed from the build: the envelope and "Seal it" (#19, \#20, moved after payment), the "Or start with" card (#22), the vertical timeline (#23, \#24), "Ready to commit?" and "I want to improve" (#27), "One action a day" and "Commit to day 1" (#28).

### Step 1: Welcome

- Tagline: "Your daily guide to being a better partner". It replaces "Your secret weapon": wanting to be a better partner is nothing to hide. Decided 1 December.

- The background reuses the six dimension symbols (Presence, Expression, Initiative, Curiosity, Reliability, Resilience, as on the intro, \#5) in place of the abstract blue shapes, so the first screen already shows what the app works on.

### Step 2: First, the two of you

- "Strained" is the label for the In difficulty state. The CMS and the docs keep "In difficulty".

- The steppers need bounds: years 0 to 70, months 0 to 11. The Me tab shows "120 years" today (Bugs, feedback doc).

- The count top right ("6 left") must match the screens that follow: 1 intro, 13 questions and the free text make 15.

### Step 6: Results

- **Spider graph**: the Me tab's design, with each dimension's starting score shown. No bars. This is the baseline every later change is measured from (feedback doc, item 25).

- **Start here**: one marker, on the recommended program's primary dimension (item 3).

- **The analysis**: 2 to 3 sentences, under 60 words, written by the model from the six scores, the state, the living situation and the free text when there is one.

  - It opens with the reason for the program: the state for In difficulty ("Things are hard right now, so we start by steadying you"), the lowest primary score otherwise (item 2).

  - It names one strength before the area to work on. No diagnosis, no blame, and nothing that assumes a crisis for Thriving or Drifting users.

  - No em dashes, no score out of 100 in the text: the graph carries the numbers.

  - Fallback when generation fails or takes more than a few seconds: "Your strongest area is {top dimension}. {Program} starts with {primary dimension}, where you have the most room to grow."

### Step 7: Program screen

- The locked month from item 7: the 4 stage rows as "Stage N · Theme" with the intent under each. Stage 1 open, stages 2 to 4 locked but readable.

- The free block, in place of "Ready to commit?": "Stage 1 is free: your first 5 actions. You decide after that. No card needed today."

- No offer or price on this screen (item 23).

- "See other programs" lists the programs open to this user's state, with the same one-reason line each.

### Step 8: Account

- Proposal: entering the email creates the account and goes straight to Today. The sign-in link confirms the address and signs in on other devices; an unconfirmed account works normally. Sending the user to their inbox before action 1 would put a step between them and the first action.

- Answers given before the account are kept on the device and attached to the account when it is created.

### Step 10: Notification time

- Shown at the first "I'm on it", right after the user picks Now or Later today, before the action card turns active. Later today needs notifications anyway, and the ask never clashes with the soft offer after Did it.

- The picked time drives the Morning notification and the "Next · tomorrow at 9:00" line on Today (Today spec).

- "Also tell me about offers" starts unticked: Apple only allows promotional notifications with an explicit opt-in and a way to opt out (App Store guideline 4.5.4). It can be changed in settings.

- "Not now": ask once more at the next "I'm on it", then never. The system prompt itself only shows once, so it comes only after a yes on this screen.

- Later today picked and notifications refused: Today says "Notifications are off, so no reminder later. Your action stays here."

### Step 11: Soft offer

- Shown once, after the Done state of action 1 has played (Did it, the Feedback, "First one, done. The hardest one is behind you."). Never before action 1.

- The paywall component (screen 1 or 2, by launch pricing) with its own header: "That's one. Want the whole program?", the program chip, the main card at the same price as at action 6.

- "Not now, keep going for free" sits plainly under the main button. No extra discount.

- Buying here skips the action 6 paywall and goes to the sealed letter.

- Watch the share of users who come back for action 2. If it drops, move the offer to the Done state of action 2.

## Stage 1, the paywall and the sealed letter

Stage 1 is the free part: 5 actions, unlocked by stage, not by days. The paywall opens when Today would open action 6, and the sealed letter follows payment.

**Stage 1**

- Everything on Today works as in the Today spec: "I'm on it", Not today, carry-over, swaps, One more today, the Feedback, notes.

- Counting actions, not days: days off and One more today both change how long stage 1 takes. Stage 1 lasts at least 3 days (at most two actions a day) and has no upper limit.

- The spider graph grows with each Did it during stage 1, then holds until payment (item 24).

**When the paywall opens**

- When Today would open action 6: the next morning after action 5 is done, or on a tap on One more today right after action 5.

- Never on the Done state of action 5. That moment belongs to "Stage 1, done. 5 actions in."

- Which screen: 1 (Launch) while launch pricing is on, 2 (Standard) after. Screen 3 (Return) when the user comes back after leaving the paywall. Screen 4 only after a one-shot program is finished. All four are specified in the [paywall and pricing doc](paywall-and-pricing.md).

- The program chip reads "Stage 2 of 4 is ready for you".

**After payment: the sealed letter**

- Shown once, right after any purchase (annual or one-shot, at the soft offer or the paywall), before the next action.

- "What keeps you going?" / "Write it down. We'll give it back to you at action 20." Lined text field, "Only you can see this."

- Main button "Seal it": the existing envelope animation (#20), with "Opens at action 20" on the envelope. Then Today, action 6.

- Secondary: "Skip". Nothing is asked again.

- At action 20 the letter opens after "20 of 20. You showed up the whole way." and before the end-of-program check-in (core loop doc, section 10).

- The build's "Opens on your last day" becomes "Opens at action 20": the program counts actions, not days.

## Users who don't pay

Nothing resets, the daily notifications stop, and a five-step purchase sequence over 30 days replaces them before the app goes quiet.

**What they keep**

- Today shows the done actions of stage 1 and a locked stage 2 card ("Stage 2 · {theme}", the intent under it) with the main button "Continue my program". The button opens screen 3 (Return) on any day after the first paywall, the current screen (1 or 2) on the same day.

- Done actions, their Feedback and notes, the Me tab and the spider graph (held at its stage 1 level) stay readable.

- No swaps, no One more today, no Not today: there is no open action.

**Notifications**

- Daily notifications (Morning, Remind me, Evening) stop after the paywall.

- Reminders that the program is waiting go to everyone who allowed notifications. Anything about price goes only to users who ticked "Also tell me about offers" (step 10).

- One a day at most, at the user's morning time, never in the evening.

- Same privacy rule as the daily notifications: never the program, the stage theme or an action on the lock screen.

- The sequence stops for good on purchase, or when the user turns notifications off.

| When                                    | Who              | Copy                                                              | Opens             |
|-----------------------------------------|------------------|-------------------------------------------------------------------|-------------------|
| Day 1 after the paywall                 | Notifications on | Stage 2 is ready when you are.                                    | Paywall           |
| Day 3                                   | Notifications on | Your progress is saved. Nothing resets.                           | Screen 3 (Return) |
| Day 7                                   | Notifications on | A week since your last action. Your program is where you left it. | Screen 3          |
| 3 days before launch pricing ends, once | Offers ticked    | Early access pricing ends on {date}.                              | Paywall           |
| Day 30, the last one                    | Notifications on | Still thinking about it? Five minutes is enough to start again.   | Screen 3          |

## Data

Every input either routes the program, feeds the analysis or drives a notification. Until the account exists (step 8), everything stays on the device; if the app is closed before then, onboarding resumes where it stopped.

| Input            | Step          | Used for                                                                                                                                                                         | Stored                                  |
|------------------|---------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------|
| Living situation | 2             | Variant: Together = core, Apart = Separated, Long distance = LDR                                                                                                                 | Profile                                 |
| State            | 2             | Routing: In difficulty offers Getting through this or Warmth under pressure; Thriving and Drifting rank programs by the lowest primary score. Drifting adds the Drifting variant | Profile                                 |
| Time together    | 2             | Profile line on the Me tab; not used by routing (core loop doc, open decision 6)                                                                                                 | Profile                                 |
| 13 answers       | 4             | The six starting scores: the spider graph baseline and the program ranking                                                                                                       | Profile                                 |
| Free text        | 5             | The AI analysis only                                                                                                                                                             | Profile, private, never shown elsewhere |
| Program picked   | 7             | Today, the sequence and its variant                                                                                                                                              | Account                                 |
| Email            | 8             | Account, sign-in link                                                                                                                                                            | Account                                 |
| Morning time     | 10            | Morning notification, "Next · tomorrow at 9:00"                                                                                                                                  | Settings                                |
| Offers opt-in    | 10            | Price notifications for users who don't pay                                                                                                                                      | Settings                                |
| Sealed letter    | After payment | Opened at action 20                                                                                                                                                              | Account, private                        |

## Copy bank

| Where             | Copy                                                                                                                                                      |
|-------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------|
| Welcome           | "Welcome to The Good Partner" / "Your daily guide to being a better partner"                                                                              |
| Setup             | "First, the two of you" / "Three quick things, one screen." / "You live" / "Right now it feels" / "Together for"                                          |
| Intro             | "Let's get to know you better" / "These questions will help shape your relationship profile and what areas to work on" / "No wrong answers"               |
| Free text         | "What would a better relationship look like for you?" / "There are no wrong answers. This helps us personalise your program." / "Continue" / "Skip"       |
| Results           | "Here's what we found" / "Start here" / "See your program"                                                                                                |
| Program screen    | "Your program" / "Stage 1 is free: your first 5 actions. You decide after that. No card needed today." / "Start this program" / "See other programs"      |
| Account           | "Create your account" / "Continue with email" / "Already have an account? Sign in"                                                                        |
| Notification time | "When should tomorrow's action arrive?" / "Also tell me about offers" / "Remind me at {time}" / "Not now"                                                 |
| Sealed letter     | "What keeps you going?" / "Write it down. We'll give it back to you at action 20." / "Only you can see this." / "Seal it" / "Skip" / "Opens at action 20" |
| Locked stage 2    | "Stage 2 · {theme}" / "Continue my program"                                                                                                               |
| Soft offer        | "That's one. Want the whole program?" / "Continue my program" / "Not now, keep going for free"                                                            |

## Open questions

- [ ] **Account before confirmation.** Proposal in step 8: the account works before the sign-in link is opened. Check that the auth provider allows it.

- [ ] **Setup counter.** "6 left" on the new setup screen, while 15 screens follow it.

- [ ] **Intro length.** "4-6 minutes" on \#5, to time again on the shorter flow.

- [ ] **The analysis.** Which model, the timeout before the fallback, and the language when the app is translated.

- [ ] **Free text and privacy.** Where it is stored, and whether the user can delete it from the Me tab.

- [ ] **Hard paywall against freemium.** Freemium at launch for the sake of feedback; an A/B test once there is traffic.
