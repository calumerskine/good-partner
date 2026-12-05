# v1 revision: traceability

Addendum to `2026-12-01-v1-revision-design.md`. Its job is to show that nothing in the owner's
documents was dropped, and to put every undecided point in one list.

"D §8" is a section of the design file, "M §4" of the data-model file. `S/` is
`new_docs/tgp_docs/docs/`. Phases are the six in D §15.

---

## 1. What was read, and how

| Source | Read by | Used for |
| --- | --- | --- |
| `S/START-HERE.md`, `S/README.md`, `S/screens/README.md`, `CLAUDE.md.snippet` | In full | Precedence rules, the 33 tasks |
| `S/specs/feedback.txt` | In full | Every decision. Wins any conflict |
| `S/specs/onboarding-spec.md`, `today-spec.md`, `paywall-and-pricing.md` | In full | Screens, states, copy |
| `S/content/core_loop_architecture_v2.1.md` | Digest: rules, variants, vocabulary, end of program, open items, contradictions | Engine rules. Predates FB 16 to 27 |
| `S/content/program_sequences_v3.md`, all `S/content/csv/*` | Profiled by script: columns, value sets, row counts, cross-references | CMS shape and the import. Action copy was not read and does not need to be |
| `S/screens/*.jpg` | A handful, to tie screen numbers to components | Mapping #1 to #51 onto code |
| `new_docs/Architecture - action library - program sequence/` | Checksummed | Four byte-identical duplicates of `S/content/`. Nothing unique |
| `new_docs/program_sequences_3_to_8_v2.md` | Header only | Superseded (library v3, no Separated variants) |
| `S/specs/feedback.pdf`, the `.docx` and `.xlsx` originals, `S/specs/media/*.png` | Not read | The text and CSV copies stand in for them; the three diagrams restate tables in the specs |

One risk follows from the last row: if a `.docx` or `.xlsx` differs from its copy, the original
wins and this design has not seen it. The import script's cross-checks (M §2.5) would catch a
difference in the content; nothing would catch one in the feedback PDF.

---

## 2. Feedback items

| FB | Decision | Handled | Phase |
| --- | --- | --- | --- |
| 1 | Program, stage, action; dimensions out of the daily flow | D §5, §8.1; M §2.2 | 2 |
| 2 | One reason per recommendation | M §4.6; D §7 | 4 |
| 3 | One Start here; state reason leads when the state picks | D §7 Results | 4 |
| 4 | One recommended program; "See other programs" | D §7, §9 | 4 |
| 5 | No retake | D §14 | 2 |
| 6 | "One action a day" merged into Today | D §8.6 | 3, 4 |
| 7 | One component per concept | D §9 (program screen), §13 (one spider) | 3 |
| 8 | Naming format | D §5; M §2.2 | 1, 2 |
| 9 | Text styles | D §6 | 2 |
| 10 | The Feedback, then One more today | D §8.3; M §4.2 | 3 |
| 11 | The question matches the action | D §8.3 | 3 |
| 12 | Feedback type is a library field | M §2.1 | 1 |
| 13 | Every action can be done today (22 rewrites) | M §2.1, §2.5 | 1 |
| 14 | "Done", celebration pools | M §2.4, §4.8; D §8.3 | 1, 3 |
| 15 | Two-step button, carry-over, 2 swaps, stages, weekly count, radar growth, notifications v2 | D §8, §10; M §3, §4 | 3, 5 |
| Stage 1 order | New order for programs 1, 3, 6, 7; variants; two renames | M §2.3, §2.5 | 1 |
| 16 | The flow | D §7 | 4 |
| 17 | Stage 1 free, paywall at action 6 | M §4.7; D §11.1, §11.4 | 3, 6 |
| 18 | Sealed letter after payment | D §11.5; M §3.1 | 6 |
| 19 | Results: spider with scores, analysis | D §7; M §3.9 | 4 |
| 20 | Setup screen, real count, "Strained" label | D §7; M §2.1 | 4 |
| 21 | Passwordless email; answers carry over | D §7 Account | 4 |
| 22 | Notifications asked at the first "I'm on it" | D §10.2 | 5 |
| 23 | Soft offer after action 1 | D §11.3, §11.4 | 6 |
| 24 | Free users see the graph grow in stage 1, then hold | M §4.4 | 3 |
| 25 | Scores read as progress | D §8.3, §13; M §4.4 | 3 |
| 26 | Users who don't pay | D §8.5, §10.3 | 3, 5, 6 |
| 27 | Welcome tagline and background | D §7 | 4 |

## 3. Bugs

| Bug | Handled |
| --- | --- |
| Me tab dimensions stay empty (#42, #51) | D §13. Reproduce, find the cause, fix, add a check. The empty-state sentence is already gone from the working tree; the cause is not confirmed gone |
| Retake doesn't change the program (#44 to #50) | Goes with the retake (D §14) |
| Stage dimensions don't match the sequence (#23, #24) | M §2.2. `focusDimension` is deleted; the sequences were verified against the library row by row |
| Durations 10 min vs 5 min (#30, #32) | M §2.1. One field, set to 5 by the import, no literal fallback |
| Time together reads 120 years | D §7 (bounded steppers), D §13 (cause found and fixed) |
| Day streak still on Me | D §13 |

## 4. The build plan's 33 tasks

| # | Task | Phase |
| --- | --- | --- |
| 1 to 6 | Library v4, sequences v3, stage names, swaps, celebration lines, dimension mapping | 1 |
| 7 | Bugs | 1 (durations), 2 (the rest) |
| 8 to 11 | Words, text styles, dimensions out, no retake | 2 |
| 12 to 18 | Welcome, setup, count, free text, results, program screen, account | 4 (the program screen component itself in 3) |
| 19 to 25 | Day states, first time, Feedback and note, Done, swaps, progress, spider growth | 3 |
| 26 to 28 | Notifications v2, the ask, purchase sequence | 5 |
| 29, 31, 32 | Paywall component, soft offer, sealed letter | 6 |
| 30 | Stage 1 free, paywall at action 6 | 3 (the gate), 6 (the screens) |
| 33 | Store checks | Owner, before 6 |

## 5. Where the sources disagree

The feedback doc wins, and within it the newest item.

| Point | Older | Newer, applied |
| --- | --- | --- |
| The notification question | Today spec: "When should your next action open each morning?" | FB 22: "When should tomorrow's action arrive?", asked after Now or Later today is picked |
| How the user reaches Today | Today spec: "from the trial screen" | FB 17: the trial screen is gone; from the account step |
| The small radar on the Done card | Today spec: "with no numbers" | FB 25: the number counts up in green |
| Showing scores at all | Core loop: "never a score out of 100" | FB 25: shown, always with their progress |
| When the graph moves | Core loop: only on program completion | Today spec, FB 24: on every Did it |
| Rest days | Core loop: two chosen in advance | Today spec: taken as needed |
| Which chart | FB 7: "still open" | FB 19: the spider |
| Number of paywall screens | Paywall doc: 4 | Build plan: 5, counting the soft offer |
| The setup counter | Build: "6 left" | Onboarding spec: must match; 15 screens follow |
| State question | Core loop: four answers | Onboarding spec: three, on the setup screen |
| Vocabulary | Sources: healthy, tension, crisis, In difficulty, LDR | Code and CMS: thriving, drifting, strained, ldr (M §2.1) |
| Separated variants | Core loop §0, §5.1: "still to generate" | FB stage 1 order: generated and approved 27 November |
| Abandoned program | Core loop §0: earns nothing | Core loop §9: actions stay credited, bonus lost. Not built either way |
| Program 7 straight after 2 | Core loop §8.2 forbids it; §10.1 step 1 recommends it; step 4 would drop it | Step 4 (drop programs sharing 10 or more actions) is marked unvalidated and is not built |
| Focus question, gender, duration bands | Core loop §4 | Not in the onboarding spec; not built |
| Action number and weekly count on Today | FB 8 ("2 of 20", "3 of 5 this week"), FB 14 ("Today shows the action number"), FB 9 (Display is for the number) | Feedback round 2: Valentin's drawing, confirmed gone on purpose. Five numbered tiles carry the position; the weekly count lives on the Me tab. D §6, §8.1 |
| What the analysis says | FB 19, onboarding spec step 6: opens with the reason for the program | Feedback round 2, confirmed: about the person and their 13 answers, never names the program. A strained user's still opens by saying things are hard. D §7, M §3.9 |

## 6. Decisions that are the owner's

Nothing here blocks phases 0 to 2. The phase column is when the default starts to matter.

### 6.1 Needed before the paywall phase

| # | Question | Default built | Phase |
| --- | --- | --- | --- |
| 1 | Can a non-subscriber start a second program on a free stage 1, or must they buy first? | Must buy | 6 |
| 2 | One-shot product: eight non-consumables, or one consumable? | Eight non-consumables | 6 |
| 3 | The $14.99 credit on upgrade. Likely route: a third annual product shown only on the upgrade screen, with a pay-up-front first year at $35. To verify on both stores | Maths box hidden until the package exists | 6 |
| 4 | When launch pricing ends: 500 users or 3 months | Switched by hand in RevenueCat; the three-day notice needs a date | 6 |
| 5 | Monthly price and the "other options" screen | Link hidden | 6 |
| 6 | "7-day refund" and "No commitment after year one" wording | Only "Cancel anytime" ships | 6 |
| 7 | Real beta quotes, or none | Block hidden | 6 |
| 8 | Screen 3: keep or drop the five bullets | Kept (shared body) | 6 |
| 9 | One-shot recommendation without the check-in questions | Adopted as proposed: lowest score on a primary dimension | 6 |
| 10 | Local price grid | Store-localised strings only | 6 |

### 6.2 Needed earlier

| # | Question | Default built | Phase |
| --- | --- | --- | --- |
| 11 | Removing the weekly check-in and the Me tab's "How it's felt". Not in any source; inferred | Removed | 2, 3 |
| 12 | Score steps: how much one Did it adds, and the completion bonus | 1 and 5, in the CMS | 3 |
| 13 | Getting through this, stage 1: backups involve the partner | Accepted as authored | 3 |
| 14 | Program 7 has no in-difficulty reason line | Settled 2026-12-04: its own line, a draft in the import ("Things are hard right now, so we keep the warmth going while you work through it.") | 4 |
| 15 | Quiz answers contain em dashes in the live CMS | The build replaces each with a full stop or comma, punctuation only, and lists the changed lines for the owner to review | 4 |
| 16 | "4-6 minutes" on the intro | CMS field, unchanged | 4 |
| 17 | The analysis: model, timeout, language | Haiku, 4 seconds, English | 4 |
| 18 | Free text: can the user delete it from the Me tab? | Stored on the profile; deleted with the account; no separate control | 4 |
| 19 | Long absence: slow the morning notification? | Settled 2026-12-04 as the Today spec proposes: 5 daily, then every other day to day 13, one last line on day 15, then silence | 5 |

### 6.3 Not built, waiting on a decision

Hard paywall against freemium. The check-in's second and third questions. The default
transitions and core loop §10.1 steps 4 and 5 beyond their use as a tie-break. The collectible
deck. Mid-program switch and abandon. Relationship duration in routing. The pace of
vulnerable-heavy stages (core loop open item 7).

### 6.4 Setup only the repo owner can do

| What | For |
| --- | --- |
| Supabase: enable anonymous sign-ins and manual linking; add the code to the email template; set the function secret | Phase 4 |
| An Anthropic API key for the analysis function | Phase 4 |
| App Store Connect and Play Console: the subscription group and eight one-shot products; RevenueCat: entitlements and the two offerings | Phase 6 |

### 6.5 Raised by the lab's end-of-program slice

All are in the lab's "For Valentin" section, where they can be seen on screen.

| # | Question | Default built | Phase |
| --- | --- | --- | --- |
| 20 | A strained user who finishes Getting through this has one program open: Warmth under pressure, 12 of whose 20 actions they have just done. Core loop §10.1 step 1 recommends exactly this, while §8.2 accepts the overlap because the two are "never back to back", and step 4, which would drop it, is still to validate | Offered, as step 1 and the ranking give it. The lab's panel counts the repeats for any pair | 6 |
| 21 | A strained user who has finished both has nothing to start. May a finished program be done again? | Empty state; the state can be answered differently | 6 |
| 22 | A one-shot holder gets no check-in, so their recommendation uses the state from onboarding | As the gating table says | 6 |
| 23 | Is the opened letter kept anywhere after it is read? | Settled 2026-12-04: kept on the Me tab once opened | 6 |
| 24 | May a new program's first action be done on the day action 20 was? | Yes | 6 |
| 25 | "Your next program is ready." on Upgrade when nothing is left for that user | Headline unchanged; the one-shot line is hidden | 6 |

### 6.6 Raised by the lab's Me tab slice

All are in the lab's "For Valentin" section. 26 is not a matter of taste: a build without it is
rejected in review.

| # | Question | Default built | Phase |
| --- | --- | --- | --- |
| 26 | Deleting an account. Both stores require a way to start it from inside any app that creates accounts. The 26 November build has none and no source mentions it. What is erased, when, and in what words? | Settled 2026-12-04: drawn at the foot of the Me tab beside Sign out. Everything is erased at once; a subscriber is told to cancel in the store first. Five draft lines in the CMS | Before release |
| 27 | Focus: the program's dimension, or the lowest score as in the build (which repeats Where to grow)? | The program's dimension | 2 |
| 28 | Do the three lines under the graph follow today's scores or the quiz result? | Today's scores | 2 |
| 29 | A way back to notifications from the Me tab after two "Not now"s, and "Send the link again" on the confirm row. Neither is in a source | Both drawn, as drafts | 4, 5 |
| 30 | The card is headed by the account's address, which for Sign in with Apple's hidden email is a relay address. Show how they signed in instead? | Settled 2026-12-04: "Signed in with Apple" for a relay address, the address otherwise | 4 |
| 31 | The no-scores state keeps only its title once "Take the quiz" is gone. Can any account still reach it, and what should it say? | Settled 2026-12-04: title only. Every account leaves the quiz with scores, so the state is a safety net | 2 |

### 6.7 Raised by the lab's notifications slice

All are in the lab's "For Valentin" section. 32 is a review risk, not a matter of taste.

| # | Question | Default built | Phase |
| --- | --- | --- | --- |
| 32 | The four purchase reminders go to everyone who allowed notifications, and each opens a paywall. Guideline 4.5.4 wants an opt-in for marketing notifications. Send all five only to users who ticked offers? | As FB 26: only the price notice needs the tick. Kept on 2026-12-04 as the owner's knowing decision; the safe form is one condition in the planner | 5 |
| 33 | A subscriber who lapses mid-program: locked out, so no daily three. Any notification at all? | None: "stops for good on purchase" read as anyone who has ever bought | 5 |
| 34 | Between two programs nothing is sent, however long the user waits to start the next | Nothing | 5 |
| 35 | The price notice: gives way to a reminder (next free morning before the end, or not sent), can follow day 30, and is not sent to a user still in stage 1 who ticked offers | As described | 5 |
| 36 | The evening check can arrive minutes after "I'm on it" when that is said just before the evening time. A floor? | Settled 2026-12-04: no evening check within 60 minutes of "I'm on it" | 5 |
| 37 | Long absence (already question 19): the same morning line on 14 days running, then silence. The proposed last line "Your program is still here" is not in the CMS | Settled 2026-12-04 with question 19; the line is now a draft in the CMS | 5 |
| 38 | A notification is one line under the app's name. A title line? | No title | 5 |

### 6.8 Settled in the final lab build (2026-12-04)

Calum asked for the lab to be brought fully up to date "with everything solved". Every question
above that changes a screen or a rule now has a built default that we recommend, marked "Settled"
in its row. Also settled there, with no row of their own: the soft offer's chip reads "All 4
stages are ready for you"; Return's line names the stage that is locked; the stage intensity
words stay as imported (each is the level most of its five actions carry); "Edit" and "No answer"
are CMS fields. What is left is what only the owner can supply: real quotes, a monthly price, the
refund wording, the date launch pricing ends, the model for the analysis, the 4.5.4 call (row
32), and his eye on every line marked draft. The lab lists them under "Only you can supply".

### 6.9 Lab feedback round 4 (2026-12-05)

Valentin's last notes on the lab (`2026-12-05-v1-revision-feedback-round-4.md`). Each is his
decision; the rows say what it changes against FB and his specs.

| Thread | Decision | Reverses | Lands in |
| --- | --- | --- | --- |
| `c_304ae2d1b2` | The free block reads "Complete 5 actions to get through Stage 1, one a day, at your own pace." | FB 16 step 7's "Stage 1 is free" on the program screen, and the onboarding spec's "...You decide after that. No card needed today." Stage 1 itself stays free (FB 17) | D §9; `todayPage.programScreen.freeBlock` |
| `c_f6e0d92737` | No intro line on the first Today | FB 6, "a short intro above the action card", and the Today spec's intro line. His promised "word in onboarding" is read as the free block above (D §17 call 46) | D §8.6; `todayPage.position.firstTimeIntro` retired |
| `c_351c312ade` | Tomorrow's line under the note, outside the button section; the stage and "Together" dropped (his answer of 2026-12-04) | The Today spec's "Tomorrow" row (stage line, "Together", next stage's name) | D §8.1, §8.3; call 47 |
| `c_fc1cda64c2` | The soft offer waits 4 s ("halfway" from 8 s) | None: FB 23 sets no delay | D §11.3; M §3.1; `paywallPage.variants.soft.waitSeconds` (call 48) |
| `c_86b9160025`, `c_b06f33abda` | No change: built in rounds 3 and 2, left open without a reply | None | The device pass |

## 7. Reviewed before handover

A fresh reader was given the three files, the source specs and the repo, and asked what they
would still have to guess. Six gaps and eight errors came back; all are folded in. The ones that
changed a rule: where the purchase reminders start (D §10.3), when a new morning time applies and
how long the first day lasts (M §4.1), what number a Done card shows (M §4.3), unknown access
being its own state (M §4.7), the second-program rule living at enrolment (M §4.7), and the
`revision` dataset (D §15). One item could not be settled on paper and is a spike at the start of
phase 4: how Supabase reports an email that is already taken when a guest claims it (D §7).

## 8. Content the import cannot supply

- A `reasonInDifficulty` line for program 7: a draft is now imported, for the owner's eye.
- Real testimonials.
- `estimatedMinutes` has no column in the library; 5 is applied to all.
