# The Good Partner: start here (build plan)

1 December 2026 · Valentin

## How to use this page

This is the only page to read first: six milestones, 33 tasks, in build order. Everything else in `docs/` is reference, opened only for the task in hand.

- **One task at a time.** Each task says what "done" looks like and where the detail lives. Open that file, build, tick the box.
- **In order.** Milestone 1 is content in the CMS, because every screen after it reads from there.
- **When two docs disagree, the feedback doc wins** (`specs/feedback.pdf`). It is the record of decisions, item by item, and the newest decision there beats any older spec or file.
- **Not to build yet:** anything under "Open" in the feedback doc or "Open questions" in a spec. Those are still being decided.
- Screen numbers (#1 to #51) refer to `screens/`, taken from the 26 November TestFlight build.
- "FB 14" means item 14 of the feedback doc.

## The documents

| File | What it holds | Open it for |
| --- | --- | --- |
| `specs/feedback.pdf` (text copy: `specs/feedback.txt`) | Every decision since the 26 November build, items 1 to 27, plus bugs and what is still open | Checking a decision; it wins any conflict |
| `specs/onboarding-spec.md` | Welcome to first action, screen by screen: flow, copy, the soft offer, the sealed letter, users who don't pay | Milestone 3, and the paywall triggers in milestone 6 |
| `specs/today-spec.md` | The Today screen: day states, buttons, carry-over, swaps, the Feedback, One more today, progress, notifications v2 | Milestones 4 and 5 |
| `specs/paywall-and-pricing.md` | Prices, offers, gating, the 5 paywall screens and their copy, store checks | Milestone 6 |
| `screens/` | The 51 screens of the 26 November build, numbered, plus 7 animation strips | Seeing the screen a task is about |
| `content/action_library_v4.xlsx` | All actions: v4 descriptions (22 rewritten), the new Feedback column, moments, 2 renamed titles. Tab "Changes in v4" lists every change. CSV copies in `content/csv/` | Milestone 1 |
| `content/program_sequences_v3.docx` (Markdown copy: `.md`) | The 8 programs, 20 actions each in 4 stages, with every variant (Long distance, Drifting, Separated and their combinations) | Milestone 1 |
| `content/program_swaps_v1.xlsx` (CSV copies in `content/csv/`) | A backup and an alternate action for every slot of every program and variant | Milestones 1 and 4 |
| `content/core_loop_architecture_v2.1.docx` (Markdown copy: `.md`) | The rules behind the program engine: dimensions, sequencing rules 1 to 7, variants, end-of-program check-in. All changes accepted | Background on the engine. It predates FB 16 to 27, so the feedback doc wins (for example, scores are now shown, FB 25) |

Older versions (library v3, sequences v2, core loop v2) are out of date.

## The build plan

Six milestones, 33 tasks. Tick each box when it ships to TestFlight.

### 1. Content in the CMS

Everything else reads from here, so it goes first.

- [ ] **Action library v4.** Import `content/action_library_v4.xlsx`: 22 new descriptions, the Feedback column (reaction or feeling), Moment changes, and two renames (Plan the Weekend Early, Plan the Next Visit Now). Done = the CMS matches the file. FB 12, 13
- [ ] **Program sequences v3.** Import `content/program_sequences_v3.docx`: new stage 1 order for programs 1, 3, 6 and 7, and every variant, including Separated and Separated + Drifting. FB stage 1 order
- [ ] **Stage names.** One CMS field per stage, "Stage N · Theme" with the core loop doc's themes (Getting through this: Stabilise, Stay open, Repair, Rebuild). The app's current names go. FB 8
- [ ] **Swaps.** Import `content/program_swaps_v1.xlsx`: a backup and an alternate for every slot. Today spec, Swaps
- [ ] **Celebration lines.** The 8 pools from FB 14 as CMS lists, so they can grow and be translated.
- [ ] **Check the dimension mapping.** The preview tags stages 2 and 3 of Getting through this as Expression; the sequence says Resilience. FB Bugs

### 2. Bugs and quick fixes

Small, visible wins before the bigger screens.

- [ ] **Bugs.** Me tab dimensions empty (#42, #51), durations 10 min vs 5 min (#30, #32), "120 years" on Me, "Day streak" on Me. FB Bugs
- [ ] **Words.** Stage, never week. "N of 20", never "Day N". "Done", never "kept". No em dashes in the UI. FB 8, 14
- [ ] **Text styles.** The six roles of FB 9 mapped onto the existing tokens, one font family.
- [ ] **Dimensions out of the daily flow.** No dimension labels on the action card, the tomorrow card, the stage cards or the "Targeting..." eyebrow. FB 1
- [ ] **No quiz retake.** Remove "Take the quiz" from the Me tab. FB 5

### 3. Onboarding

All in `specs/onboarding-spec.md`, screen by screen.

- [ ] **Welcome.** Tagline "Your daily guide to being a better partner", background from the six dimension symbols. Spec step 1, FB 27
- [ ] **Setup screen.** "First, the two of you": living situation, state, time together (bounded steppers) on one screen, replacing #2 to #4. Spec step 2
- [ ] **Quiz count.** A real count of what's left on every screen; the 6 dots go. Spec steps 2 to 4
- [ ] **Free text.** Continue or Skip; "Seal it" and the envelope leave the quiz. Spec step 5, FB 18
- [ ] **Results.** Spider graph with starting scores, one Start here, the AI analysis with its fallback text. Bars go. Spec step 6, FB 19
- [ ] **Program screen.** One program, the 4 stages locked but readable, "Stage 1 is free", "See other programs". Replaces #22 to #24 and #27. Spec step 7
- [ ] **Account.** Apple, Google, or email with a sign-in link, no password; quiz answers carry over. Spec step 8

### 4. Today and the daily loop

All in `specs/today-spec.md`.

- [ ] **Day states and buttons.** Waiting, Active, Done, Closed. "I'm on it" (Now or Later today), "Did it", "Not today". Carry-over, at most two actions a day. Today spec, Day states
- [ ] **First time on Today.** "1 of 20 actions", the short intro, one button; "Commit to day 1" goes. Today spec, FB 6
- [ ] **The Feedback and the note.** One question matched to the action's Feedback type, one tap; "Add a note". FB 10, 11
- [ ] **Done state.** Celebration line from the right pool, then One more today: the existing button and animation, the next action of the program, once a day, never before a vulnerable one. FB 10, 14
- [ ] **Swaps.** 2 per program, with the three reasons. Today spec, Swaps
- [ ] **Progress.** Program eyebrow, "2 of 20", "Stage 1 · Stabilise" with 5 dots, "3 of 5 this week" in place of the streak; past and upcoming cards. Today spec, Progress
- [ ] **Spider graph growth.** It grows with each Did it; scores count up in green on the Me tab ("48", "+6"). Step sizes still open. FB 24, 25

### 5. Notifications

- [ ] **Notifications v2.** Morning, Remind me, Evening; at most 2 a day; name the moment, never the action. Today spec, Notifications v2
- [ ] **The ask.** At the first "I'm on it": time for tomorrow, unticked "Also tell me about offers", then the system prompt. Onboarding spec step 10, FB 22
- [ ] **Purchase sequence.** For users who don't pay: days 1, 3, 7, 30 and one launch-price notice, then silence. Onboarding spec, Users who don't pay, FB 26

### 6. Paywall and pricing

- [ ] **Paywall component.** One component, prices from a server config, screens 1 to 4 and their copy. Paywall spec
- [ ] **Stage 1 free, paywall at action 6.** Gate by actions, not days; never on the "Stage 1, done" moment; locked stage 2 on Today for users who don't pay. Onboarding spec, FB 17, 26
- [ ] **Soft offer.** Once, after the Done state of action 1, same price, "Not now, keep going for free". Onboarding spec step 11, FB 23
- [ ] **Sealed letter.** After any purchase, "What keeps you going?", Skip allowed, opens at action 20. Onboarding spec, FB 18
- [ ] **Store checks.** The one-shot product, the $14.99 credit, refund and renewal wording, local prices. Paywall spec, To verify
