**The Good Partner**

Core Loop Architecture v2

*6 dimensions \| Action library v4 (107 actions) \| 8 programs with fixed sequences per profile \| Sequencing rules 1 to 7*

*November 2026. Supersedes Core Loop Architecture v1. Source of truth for product and engineering going forward.*

*Update, 27 November 2026: action library v4. Every action can now be completed the same day, every action carries a Feedback tag, and a day ends with the Feedback, with an optional One more today (sections 3 and 9).*

**0. What changed since v1**

| **Area**                      | **v1**                                       | **v2**                                                                                                                             |
|-------------------------------|----------------------------------------------|------------------------------------------------------------------------------------------------------------------------------------|
| **Action library**            | 4 behavioral categories, 50 actions          | 6 identity dimensions, 107 actions (v3). Every action tagged on 4 axes, with sources.                                              |
| **Programs**                  | 8 programs defined by arc and themes only    | 8 programs with a fixed 20-action canonical sequence plus generated variants per profile                                           |
| **Personalization**           | Tags filter actions dynamically within slots | Fixed sequence per profile, pre-loaded at program start (decision: Version A + pre-loaded)                                         |
| **Sequencing rules**          | None formalized                              | 7 rules, including a cap of 3 conversation actions per stage and no two in a row                                                   |
| **Program pools**             | Not measured                                 | Overlap measured. Taking ownership and Someone they can count on went from 19 shared actions to 0                                  |
| **Mid-program change**        | Not defined                                  | App proposes a switch. Abandoned program does not credit the spider graph                                                          |
| **Separated profiles**        | Assumed identical to cohabitants             | Not identical: up to 7 swaps per program. Variant still to generate                                                                |
| **Programs 1 and 2 variants** | Hand-written tables (validated doc)          | Regenerated with the engine. The hand-written tables contained duplicate and incompatible actions and are superseded by Appendix B |

**1. Design philosophy**

The Good Partner is a solo app. One person uses it to become a better partner, through one small action a day. Becoming a better partner is treated as a practice, not a problem to solve once.

The product is built on three layers. The dimensions say who the user wants to become. The programs give that a shape: four stages, a named goal, a visible arc. The actions are what the user actually does each day. Personalization happens at every layer, but the user only ever sees a program and today's action.

Programs are the unit of engagement and the unit of monetization. A 20-action program, paced over about a month, matches a monthly billing cycle: the user finishes a program as they decide whether to renew, and the next program is already recommended.

**2. The 6 dimensions**

Each dimension is one axis of the spider graph. No profile is better than another. A user strong on Initiative and weaker on Expression is a valid partner with a clear next step.

| **Dimension**   | **What it measures**                                                                    | **Library** | **Mapped from v1 categories**                          |
|-----------------|-----------------------------------------------------------------------------------------|-------------|--------------------------------------------------------|
| **Presence**    | Being truly there, physically and mentally. Turning toward rather than away.            | **19**      | ATTENTION (daily rituals), AFFECTION (touch)           |
| **Expression**  | Saying it: love, gratitude and admiration made explicit.                                | **14**      | AFFECTION (words, notes), ATTENTION (sharing feelings) |
| **Initiative**  | Taking ownership without being asked: anticipating, deciding, carrying the mental load. | **18**      | INITIATIVE (planning, tasks)                           |
| **Resilience**  | Navigating conflict and staying emotionally accessible under pressure.                  | **17**      | REPAIR                                                 |
| **Curiosity**   | Continuing to know a partner who keeps changing. Love Maps.                             | **20**      | ATTENTION (questions, listening)                       |
| **Reliability** | Consistency between what is said and what is done.                                      | **19**      | INITIATIVE (follow-through), REPAIR (keeping promises) |

**3. Action library v4**

The library holds 107 actions. Source file: action_library_v4.xlsx (one tab per dimension, a "New in v3" tab, a "Changes in v4" tab, and a gap analysis).

**3.1 Tag schema**

| **Tag**                | **Values**                                                           | **Used for**                                                                                             |
|------------------------|----------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------|
| **Dimension**          | Presence, Expression, Initiative, Resilience, Curiosity, Reliability | Program composition and spider graph                                                                     |
| **Living situation**   | cohabitants \| separated \| LDR \| all (combinable)                  | Rule 1: physical-presence actions swapped for LDR                                                        |
| **Relationship state** | healthy \| tension \| crisis \| all (combinable)                     | Rule 2: e.g. repair actions only when there is something to repair                                       |
| **Moment**             | solo \| presence \| conversation \| all                              | Rules 6 and 7. Conversation actions depend on the partner being available, so they are capped and spaced |
| **Intensity**          | easy \| moderate \| vulnerable                                       | Rule 3: intensity arc across the 4 stages                                                                |
| **Feedback**           | reaction \| feeling                                                  | Picks the question after Did it: "How did they react?" or "How do you feel now?" (section 9)             |
| **Old category**       | ATTENTION, AFFECTION, INITIATIVE, REPAIR                             | Traceability only. Not used by the app                                                                   |

**3.2 Coverage by dimension**

| **Dimension**   | **Total** | **Added in v3** | **LDR-compatible** | **Crisis-compatible** | **Non-conversation** | **Easy** | **Moderate** | **Vulnerable** |
|-----------------|-----------|-----------------|--------------------|-----------------------|----------------------|----------|--------------|----------------|
| **Presence**    | **19**    |                 | 6                  | 18                    | 15                   | 14       | 3            | 2              |
| **Expression**  | **14**    |                 | 11                 | 11                    | 8                    | 8        | 5            | 1              |
| **Initiative**  | **18**    | **9**           | 13                 | 12                    | 14                   | 9        | 7            | 2              |
| **Resilience**  | **17**    | **1**           | 16                 | 17                    | 8                    | 3        | 8            | 6              |
| **Curiosity**   | **20**    | **11**          | 20                 | 10                    | 7                    | 8        | 8            | 4              |
| **Reliability** | **19**    | **6**           | 13                 | 17                    | 14                   | 7        | 9            | 3              |

*No dimension is below the minimum thresholds (5 LDR-compatible, 3 easy, 1 vulnerable, 5 non-conversation). Resilience has no action usable in a healthy state by design: it only appears in programs gated to tension or crisis.*

**3.3 Authoring rules for new actions**

- **Format:** Title, Description, Why it matters, Sources, plus the 6 tags. Description in the second person, concrete enough to do without guessing, about 5 minutes of effort.

<!-- -->

- **Tone:** Warm, direct, human. No em dashes anywhere in user-facing copy.

- **Evidence:** Why it matters explains the mechanism in plain words, without citing studies. Sources go in their own column: author, year, journal or book. Peer-reviewed research first; widely validated practice (e.g. Gottman Method) accepted.

- **Tagging:** Tag living situation and state narrowly. An action tagged 'all' must genuinely work for an LDR couple and for a couple in crisis.

- **Doable today:** Every action can be completed the same day, by the user alone or with the partner if they are around. Never depend on an event the user cannot cause (a hard conversation, good news, a message). When the real moment matters, the action prepares for it: choose the words, plan the time-out.

- **Feedback tag:** Tag reaction when the partner sees or receives the action the same day, feeling when it is done alone or inwardly. Do not derive it from Moment: Send a Midday Text is solo but gets a reaction; Practice Naming Your Emotions is tagged conversation but is done inwardly.

- **Before adding:** Re-run the program engine. A new action can change automatic substitutions in existing variants.

**4. Onboarding inputs**

The onboarding quiz must capture the routing signals below. Its format (length, depth, how the spider graph baseline is set) is being explored separately: see quiz_brief.docx.

| **Signal**                | **Values**                                      | **App state** | **Engine tag**                | **Role**                                       |
|---------------------------|-------------------------------------------------|---------------|-------------------------------|------------------------------------------------|
| **Relationship state**    | Really good, I want to keep growing             | Thriving      | healthy                       | Gates programs, picks the variant              |
|                           | Mostly solid, but I sense some distance         | Drifting      | tension                       |                                                |
|                           | We're going through a rough patch               | In difficulty | crisis                        |                                                |
|                           | We've had a real crisis recently                | In difficulty | crisis                        |                                                |
| **Living situation**      | Live together / Live separately / Long distance |               | cohabitants / separated / LDR | Picks the variant                              |
| **Dimension baseline**    | Quiz answers, about 2 per dimension             |               |                               | Sets the spider graph, ranks recommendations   |
| **Relationship duration** | \<1y / 1-3y / 3-7y / 7+y                        |               |                               | Not used by routing in v2 (see open decisions) |
| **Gender**                | Man / Woman / Non-binary / Prefer not to say    |               |                               | Copy and framing only. Never routing           |

*The v1 'focus' question (presence, affection, mental load, conflict) is no longer a user-facing choice of program. It can stay in the quiz as a signal that maps to a dimension: presence to Presence, affection to Expression, mental load to Initiative, conflict to Resilience.*

**5. Program model**

|                                |                                                                                                                                                                                                                                                          |
|--------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Duration and rhythm**        | 4 stages of 5 actions, paced at 5 actions a week, about a month. Days off are taken as needed, not chosen in advance. 20 actions per program, all different.                                                                                             |
| **Pre-loaded**                 | The full 20-action sequence is fixed when the program starts. The user can see the whole plan from day one.                                                                                                                                              |
| **Fixed sequence per profile** | Each program has one canonical sequence and up to 3 variants (LDR, Drifting, LDR + Drifting). The variant is picked from living situation and state at program start.                                                                                    |
| **Dimensions**                 | One primary dimension (the one credited on the spider graph) and one supporting dimension. Target: primary dimension above 40% of the 20 actions.                                                                                                        |
| **Stage theme**                | Each stage has a theme and a one-line intent that the app can show the user.                                                                                                                                                                             |
| **Intensity arc**              | Stage 1 easy only. Stage 2 easy to moderate. Stages 3 and 4 moderate to vulnerable. Two intentional exceptions: Getting through this (one solo vulnerable action in stage 1) and Going further together (unlocked after 2 programs, starts at moderate). |

**5.1 Which sequence a user gets**

| **Program canonical**                              | **Thriving**                             | **Drifting**                                               | **In difficulty**                        |
|----------------------------------------------------|------------------------------------------|------------------------------------------------------------|------------------------------------------|
| **Thriving canonical (programs 1, 3, 4, 5, 6, 8)** | Cohabitants: canonical. LDR: LDR variant | Cohabitants: Drifting variant. LDR: LDR + Drifting variant | *Gated*                                  |
| **Difficulty canonical (programs 2, 7)**           | *Gated*                                  | Cohabitants: Drifting variant. LDR: LDR + Drifting variant | Cohabitants: canonical. LDR: LDR variant |

*Separated users currently receive the cohabitants sequence. This is wrong for some actions (see open decisions): a separated variant must be generated before launch. Going further together has no Drifting variant because it is thriving-only.*

**6. Sequencing and substitution rules**

Every canonical sequence and every variant complies with these 7 rules. Compliance is checked by script, not by eye.

| **Rule**                        | **Statement**                                                                                                                                               |
|---------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **1. Living situation**         | If an action does not fit the user's living situation, it is replaced. Living situation is checked before anything else.                                    |
| **2. State compatibility**      | If an action is not tagged for the user's relationship state, it is replaced.                                                                               |
| **3. Intensity arc**            | Stage 1 replacements stay easy. Later, easy can become moderate; moderate can become easy, or vulnerable from stage 3; vulnerable can only become moderate. |
| **4. Dimension**                | Replace from the same dimension first, then the program's other dimension. Borrowing from any other dimension is a flagged exception.                       |
| **5. No duplicates**            | An action appears at most once in a sequence.                                                                                                               |
| **6. Conversation cap**         | Maximum 3 conversation actions per stage.                                                                                                                   |
| **7. Conversation alternation** | Never two conversation actions in a row. A solo or presence action sits between them. A 3-conversation stage therefore follows the pattern C, S, C, S, C.   |

**6.1 Variant generation algorithm**

Variants are generated slot by slot from the canonical sequence. For engineering, this is deterministic and can be re-run whenever the library changes.

- **Step 1.** For each slot, check the canonical action against the target living situation and state. If compatible, keep it.

- **Step 2.** Otherwise, search candidates in this order: same dimension, then the program's other dimension, then any other dimension (flagged).

- **Step 3.** Within each tier, try allowed intensities in order (Rule 3), preferring candidates with the same moment class (conversation or not) as the original.

- **Step 4.** Among candidates, prefer actions tagged specifically for the target profile over actions tagged 'all', then library order.

- **Step 5.** Keep the first candidate that is not already used (Rule 5) and keeps the stage valid for Rules 6 and 7.

**6.2 Editorial overrides**

When the automatic pick is rule-compliant but off-theme, it can be replaced by hand. The override must still pass all 7 rules, and it is stored with its reason (marked with † in Appendix B). There are 23 overrides today, for example Offer Touch Without Agenda becoming Non-Sexual Physical Touch in Drifting variants instead of the automatic Work Boundary for One Evening. The Drifting variant of Getting through this also uses overrides on purpose, to soften its vulnerable actions for a tension state.

**7. State gating**

| **State**         | **Programs offered**                               | **Notes**                                                                              |
|-------------------|----------------------------------------------------|----------------------------------------------------------------------------------------|
| **Thriving**      | 1, 3, 4, 5, 6, and 8 once 2 programs are completed | Resilience programs hidden: they read as a warning sign to a couple that is doing well |
| **Drifting**      | 1, 2, 3, 4, 5, 6, 7                                | Everything except Going further together. Resilience available but not pushed first    |
| **In difficulty** | 2, 7                                               | Curiosity, Initiative and Reliability programs feel premature during a crisis          |

**8. The 8 programs**

| **Program**                      | **Primary + support**    | **Offered in**            | **Canonical** | **LDR** | **Drifting** | **LDR + Drift.** |
|----------------------------------|--------------------------|---------------------------|---------------|---------|--------------|------------------|
| **1. Showing up fully**          | Presence + Initiative    | Thriving or Drifting      | **60%**       | **30%** | **60%**      | **30%**          |
| **2. Getting through this**      | Resilience + Presence    | In difficulty or Drifting | **70%**       | **70%** | **65%**      | **65%**          |
| **3. Saying it out loud**        | Expression + Presence    | Thriving or Drifting      | **50%**       | **50%** | **50%**      | **55%**          |
| **4. Taking ownership**          | Initiative + Reliability | Thriving or Drifting      | **65%**       | **60%** | **65%**      | **60%**          |
| **5. Staying curious**           | Curiosity + Expression   | Thriving or Drifting      | **60%**       | **60%** | **55%**      | **55%**          |
| **6. Someone they can count on** | Reliability + Initiative | Thriving or Drifting      | **55%**       | **55%** | **55%**      | **55%**          |
| **7. Warmth under pressure**     | Resilience + Expression  | In difficulty or Drifting | **55%**       | **55%** | **55%**      | **55%**          |
| **8. Going further together**    | Curiosity + Reliability  | Thriving only             | **40%**       | **40%** | *gated*      | *gated*          |

*Percentages: share of the 20 actions that belong to the primary dimension. Red is below 40%. Full sequences are in Appendix A, variants in Appendix B, per-program detail for all 8 programs, including Separated variants, in program_sequences_v3.docx.*

*Stage theme names: the names in 8.1 and Appendix A are the reference for the app (decided 27 November).*

**8.1 Stage arcs**

| **Program**                      | **Stage 1**               | **Stage 2**          | **Stage 3**              | **Stage 4**                     |
|----------------------------------|---------------------------|----------------------|--------------------------|---------------------------------|
| **1. Showing up fully**          | **Daily anchors**         | **Being there**      | **Taking the lead**      | **Going deeper**                |
| **2. Getting through this**      | **Stabilise**             | **Stay open**        | **Repair**               | **Rebuild**                     |
| **3. Saying it out loud**        | **Small signals**         | **Say it directly**  | **Surprise them**        | **Admire, not just appreciate** |
| **4. Taking ownership**          | **See the invisible**     | **Ask first**        | **Own it fully**         | **Make it a ritual**            |
| **5. Staying curious**           | **Follow up**             | **Into the unknown** | **Share back**           | **What you never said**         |
| **6. Someone they can count on** | **Remember and execute**  | **Protect the time** | **Say what you will do** | **Be consistent**               |
| **7. Warmth under pressure**     | **Stay close**            | **Small repair**     | **Open a door**          | **Move forward**                |
| **8. Going further together**    | **Revisit the beginning** | **Into the deep**    | **Build meaning**        | **Who you are becoming**        |

**8.2 Distinctness between programs**

Shared actions between canonical sequences. The pairs that matter most are the ones the transition logic recommends one after the other.

| **Program**              | **Program**                   | **Shared**  | **Status**                   |
|--------------------------|-------------------------------|-------------|------------------------------|
| 2\. Getting through this | 7\. Warmth under pressure     | **12 / 20** | Accepted: never back to back |
| 1\. Showing up fully     | 4\. Taking ownership          | **9 / 20**  | Open decision                |
| 1\. Showing up fully     | 3\. Saying it out loud        | **8 / 20**  | OK                           |
| 3\. Saying it out loud   | 5\. Staying curious           | **7 / 20**  | OK                           |
| 1\. Showing up fully     | 8\. Going further together    | **6 / 20**  | OK                           |
| 1\. Showing up fully     | 6\. Someone they can count on | **5 / 20**  | OK                           |

**9. During a program**

|                               |                                                                                                                                                                                                                                                                                                                                                                                                                       |
|-------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Completing a day**          | The user taps Did it once today's part is done. Every action can be finished the same day (section 3.3), so every day can be completed.                                                                                                                                                                                                                                                                               |
| **After Did it**              | The Feedback: one question chosen by the action's Feedback tag ("How did they react?" or "How do you feel now?"), one tap, and an optional private note, saved with the action. Then the Done state, where a "One more today" button can pull the next action forward: it counts, once a day at most, never before a vulnerable action. Replaces "Draw an extra". A collectible card deck is parked for after launch. |
| **Missed days**               | The sequence does not skip ahead: an action not done comes back the next morning (carry-over), and Not today closes a day with no penalty. See the Today spec.                                                                                                                                                                                                                                                        |
| **State changes mid-program** | The app does not adapt the running program. It proposes a switch to a program suited to the new state. The user chooses.                                                                                                                                                                                                                                                                                              |
| **Abandoned program**         | The user restarts any program from zero, including the same one. Actions already done stay credited; only the completion bonus is lost. The graph never goes down.                                                                                                                                                                                                                                                    |
| **Swaps**                     | 2 per program run. The slot's backup (program_swaps_v1.xlsx) replaces the action; a backup can't be swapped again.                                                                                                                                                                                                                                                                                                    |
| **Completion**                | Completing the 20th action adds the completion bonus to the primary dimension and triggers the check-in.                                                                                                                                                                                                                                                                                                              |

**10. Transitions between programs**

After the 20th action the user answers a 3-question check-in. The app recommends one program, with a one-line reason. The user can always pick another one.

|                 |                                                                                  |
|-----------------|----------------------------------------------------------------------------------|
| **Check-in Q1** | How would you describe your relationship right now? (same options as onboarding) |
| **Check-in Q2** | What felt most useful in this program?                                           |
| **Check-in Q3** | What do you want to work on next?                                                |

**10.1 Recommendation logic**

- **1. State first.** If the state worsened to In difficulty, recommend Getting through this, or Warmth under pressure if Getting through this was completed recently.

- **2. Candidates.** Programs offered in the new state (section 7), excluding the program just completed.

- **3. Rank.** Lowest spider graph score on the candidate's primary dimension comes first. Q3 can override this ranking.

- **4. Avoid repeats.** Drop any candidate that shares 10 or more actions with the program just completed.

- **5. Tie-break.** Use the default transitions below.

*Steps 4 and 5 and the defaults below are new in v2 and still to validate.*

**10.2 Default transitions (proposed)**

| **Completed**                 | **Check-in state**     | **Recommended next**          | **Shared** | **Logic**                                     |
|-------------------------------|------------------------|-------------------------------|------------|-----------------------------------------------|
| 2\. Getting through this      | Thriving               | 3\. Saying it out loud        | **0**      | Re-enter through warmth before deeper work    |
| 2\. Getting through this      | Drifting               | 1\. Showing up fully          | **1**      | Presence as the bridge back to connection     |
| 7\. Warmth under pressure     | Thriving               | 5\. Staying curious           | **2**      | Moves away from the repair pool entirely      |
| 7\. Warmth under pressure     | Drifting               | 1\. Showing up fully          | **0**      | Presence as the bridge back to connection     |
| 1\. Showing up fully          | Thriving               | 5\. Staying curious           | **2**      | Presence is built: deepen with Curiosity      |
| 1\. Showing up fully          | Drifting               | 6\. Someone they can count on | **5**      | Presence needs Reliability to hold            |
| 3\. Saying it out loud        | Thriving or Drifting   | 5\. Staying curious           | **7**      | Expression and Curiosity are natural partners |
| 4\. Taking ownership          | Thriving or Drifting   | 5\. Staying curious           | **1**      | Initiative built: get to know them better     |
| 6\. Someone they can count on | Thriving or Drifting   | 4\. Taking ownership          | **0**      | Reliability built: start initiating           |
| 5\. Staying curious           | Thriving, 2+ completed | 8\. Going further together    | **2**      | Depth program unlocks                         |

*Shared = actions the user would repeat between the two programs, out of 20.*

**11. Spider graph**

|                    |                                                                                                                                                                                                |
|--------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **Baseline**       | Set by the onboarding quiz. Format still open (quiz_brief.docx: short, full, or split quiz).                                                                                                   |
| **Update**         | Each Did it adds a small step to the dimension of that action; completing all 20 adds a bonus to the program's primary dimension. Step sizes still to define. Increment sizes still to define. |
| **Framing**        | Relative progress from the user's own baseline, never a grade against a standard. 'You have grown here since you started', not a score out of 100.                                             |
| **Privacy**        | Never shown or shared with the partner.                                                                                                                                                        |
| **Long-term role** | Drives recommendations (section 10.1). After about 5 programs every dimension has been worked at least once, and Going further together opens a new cycle.                                     |

**12. Open decisions and next steps**

| **\#** | **Item**                                 | **Why it matters**                                                                                                                           | **Proposal**                                                                                                                            |
|--------|------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------|
| **1**  | **LDR Presence pool**                    | Showing up fully in LDR drops to 30% Presence: only 6 Presence actions work at a distance, and this is likely the most common entry program. | Write about 4 LDR Presence actions built on shared live moments (a meal on video, a walk on the phone, working side by side on a call). |
| **2**  | **Showing up fully vs Taking ownership** | 9 shared actions, mostly program 1's Initiative support slots.                                                                               | Swap 3 or 4 of those slots for v3 Initiative actions. Touches a validated program: needs approval.                                      |
| **3**  | **Separated variants**                   | Up to 7 cohabitants-only actions per program (most in programs 1 and 6).                                                                     | Generate with the engine for all 8 programs before launch. Done in program_sequences_v3.docx and approved on 27 November.               |
| **4**  | **Saying it out loud in LDR**            | 2 slots borrow outside the program's dimensions.                                                                                             | Write 2 LDR Expression actions that are not conversations.                                                                              |
| **5**  | **Quiz format and spider increments**    | Sets the baseline and how visible progress feels during and after a program.                                                                 | Decide between the 3 quiz options, then size the increments.                                                                            |
| **6**  | **Relationship duration**                | Collected at onboarding but no longer used by routing.                                                                                       | Drop it, or use it for copy and default transitions.                                                                                    |
| **7**  | **Pace in intense stages**               | Getting through this stage 3 has 3 vulnerable actions in 5 days.                                                                             | Decide whether 5 actions per week also applies to vulnerable-heavy stages.                                                              |

**13. Reference files**

| **File**                                                                                                                                                  | **Status**     | **Content**                                                                                         |
|-----------------------------------------------------------------------------------------------------------------------------------------------------------|----------------|-----------------------------------------------------------------------------------------------------|
| **core_loop_architecture_v2.docx**                                                                                                                        | **Current**    | This document                                                                                       |
| **action_library_v4.xlsx**                                                                                                                                | **Current**    | 107 actions with all tags, copy and sources                                                         |
| **program_sequences_v3.docx**                                                                                                                             | **Current**    | All 8 programs: canonical sequences, LDR, Drifting and Separated variants, variant health           |
| program_swaps_v1.xlsx                                                                                                                                     | **Current**    | Backup and alternate action for every slot of every program and profile (swaps)                     |
| today_spec (Claude doc)                                                                                                                                   | **Current**    | Today screen and daily loop: day states, carry-over, swaps, Feedback, One more today, notifications |
| **program_sequences_validated.docx**                                                                                                                      | **Superseded** | Replaced by program_sequences_v3.docx                                                               |
| **quiz_brief.docx**                                                                                                                                       | **Current**    | Onboarding quiz exploration                                                                         |
| **core_loop_architecture.docx (v1), program_archetypes.docx, program_sequences.docx, program_sequences_v2.docx, program_sequences_3_to_8.docx**           | **Superseded** | Earlier versions                                                                                    |
| **actions_tagged, new_actions, new_actions_v2, new_gap_actions, action_library_full, action_library_v2, action_library_final, action_library_v3 (.xlsx)** | **Superseded** | Earlier library versions, all merged into v3                                                        |

**Appendix A. Canonical sequences**

Moment colors: blue solo, green presence, amber conversation.

Stage 1 order updated on 27 November in programs 1, 3, 6 and 7 (approved stage 1 audit). The same sequences, with Separated variants, are in program_sequences_v3.docx.

**1. Showing up fully**

Presence + Initiative \| canonical profile: Cohabitants, Thriving \| primary share 60%

| **\#**                                                                           | **Action**                               | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|----------------------------------------------------------------------------------|------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Daily anchors** *Building presence as a default, not an effort*        |                                          |                 |            |                  |                |
| 1                                                                                | Handle One Invisible Task                | **Initiative**  | cohab      | **solo**         | **easy**       |
| 2                                                                                | Morning Moment                           | **Presence**    | cohab      | **presence**     | **easy**       |
| 3                                                                                | Phone-Free First 10 Minutes              | **Presence**    | cohab      | **presence**     | **easy**       |
| 4                                                                                | The Goodbye Ritual                       | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 5                                                                                | Device-Free Meal                         | **Presence**    | cohab      | **presence**     | **easy**       |
| **Stage 2 Being there** *Quality of attention in shared moments*                 |                                          |                 |            |                  |                |
| 6                                                                                | Touch Every Time You Pass                | **Presence**    | cohab      | **presence**     | **easy**       |
| 7                                                                                | Eye Contact Check-In                     | **Presence**    | cohab\|sep | **conversation** | **easy**       |
| 8                                                                                | The Six-Second Kiss                      | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 9                                                                                | Evening Wind-Down                        | **Presence**    | cohab      | **conversation** | **easy**       |
| 10                                                                               | Book the Date Night                      | **Initiative**  | all        | **solo**         | **easy**       |
| **Stage 3 Taking the lead** *Initiative as a form of presence: showing up first* |                                          |                 |            |                  |                |
| 11                                                                               | Work Boundary for One Evening            | **Presence**    | cohab      | **presence**     | **moderate**   |
| 12                                                                               | The 20-Second Hug                        | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 13                                                                               | Plan a Mini-Surprise                     | **Initiative**  | all        | **solo**         | **easy**       |
| 14                                                                               | Non-Sexual Physical Touch                | **Presence**    | cohab\|sep | **presence**     | **moderate**   |
| 15                                                                               | Plan Something Big                       | **Initiative**  | all        | **solo**         | **easy**       |
| **Stage 4 Going deeper** *Presence that invites vulnerability*                   |                                          |                 |            |                  |                |
| 16                                                                               | Be Fully There for One Hard Conversation | **Presence**    | all        | **conversation** | **vulnerable** |
| 17                                                                               | Protect One Weekend Morning              | **Reliability** | cohab\|sep | **solo**         | **easy**       |
| 18                                                                               | Tell Them What You Are Committed To      | **Initiative**  | all        | **conversation** | **vulnerable** |
| 19                                                                               | Specific Compliment                      | **Expression**  | all        | **all**          | **easy**       |
| 20                                                                               | Create a New Ritual                      | **Initiative**  | all        | **conversation** | **moderate**   |

**2. Getting through this**

Resilience + Presence \| canonical profile: Cohabitants, Difficulty \| primary share 70%

| **\#**                                                                          | **Action**                                     | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|---------------------------------------------------------------------------------|------------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Stabilise** *Solo actions: building internal footing before engaging* |                                                |                 |            |                  |                |
| 1                                                                               | Write It Down Before You Say It                | **Resilience**  | all        | **solo**         | **easy**       |
| 2                                                                               | Do One Thing That Is Not About the Problem     | **Resilience**  | all        | **solo**         | **easy**       |
| 3                                                                               | Take a Real Time-Out                           | **Resilience**  | all        | **solo**         | **easy**       |
| 4                                                                               | Identify Your Part                             | **Resilience**  | all        | **solo**         | **vulnerable** |
| 5                                                                               | Do One Small Thing That Says You're Still Here | **Expression**  | cohab      | **presence**     | **easy**       |
| **Stage 2 Stay open** *First conversations: asking, not defending*              |                                                |                 |            |                  |                |
| 6                                                                               | Practice Naming Your Emotions                  | **Resilience**  | all        | **conversation** | **moderate**   |
| 7                                                                               | Do Something That Brings You Back to Yourself  | **Resilience**  | all        | **solo**         | **moderate**   |
| 8                                                                               | Ask How Something Made Them Feel               | **Resilience**  | all        | **conversation** | **moderate**   |
| 9                                                                               | Plan Something to Look Forward To              | **Initiative**  | all        | **solo**         | **easy**       |
| 10                                                                              | Acknowledge Their Perspective                  | **Resilience**  | all        | **conversation** | **moderate**   |
| **Stage 3 Repair** *Full repair actions: apology, vulnerability, presence*      |                                                |                 |            |                  |                |
| 11                                                                              | Make a Full Apology                            | **Resilience**  | all        | **conversation** | **vulnerable** |
| 12                                                                              | Make a Repair Attempt                          | **Resilience**  | all        | **solo**         | **vulnerable** |
| 13                                                                              | Notice When You're Getting Defensive           | **Resilience**  | all        | **solo**         | **vulnerable** |
| 14                                                                              | Offer Touch Without Agenda                     | **Presence**    | cohab\|sep | **presence**     | **moderate**   |
| 15                                                                              | Ask for a Do-Over                              | **Resilience**  | all        | **conversation** | **moderate**   |
| **Stage 4 Rebuild** *Reinstating warmth and forward-looking commitment*         |                                                |                 |            |                  |                |
| 16                                                                              | Take Full Responsibility                       | **Resilience**  | all        | **conversation** | **vulnerable** |
| 17                                                                              | Follow Through on Your Promise                 | **Reliability** | all        | **solo**         | **moderate**   |
| 18                                                                              | Share a Vulnerability                          | **Resilience**  | all        | **conversation** | **vulnerable** |
| 19                                                                              | Remember and Execute                           | **Reliability** | all        | **solo**         | **moderate**   |
| 20                                                                              | Be Fully There for One Hard Conversation       | **Presence**    | all        | **conversation** | **vulnerable** |

**3. Saying it out loud**

Expression + Presence \| canonical profile: Cohabitants, Thriving \| primary share 50%

| **\#**                                                                              | **Action**                                        | **Dimension**  | **Living** | **Moment**       | **Intensity**  |
|-------------------------------------------------------------------------------------|---------------------------------------------------|----------------|------------|------------------|----------------|
| **Stage 1 Small signals** *Low-stakes expression: texts, gratitude, compliments*    |                                                   |                |            |                  |                |
| 1                                                                                   | Send a Midday Text                                | **Expression** | all        | **solo**         | **easy**       |
| 2                                                                                   | Gratitude Before Sleep                            | **Expression** | cohab      | **conversation** | **easy**       |
| 3                                                                                   | The Goodbye Ritual                                | **Presence**   | cohab\|sep | **presence**     | **easy**       |
| 4                                                                                   | Eye Contact Check-In                              | **Presence**   | cohab\|sep | **conversation** | **easy**       |
| 5                                                                                   | Specific Compliment                               | **Expression** | all        | **all**          | **easy**       |
| **Stage 2 Say it directly** *Named appreciation and affection, out loud*            |                                                   |                |            |                  |                |
| 6                                                                                   | Acknowledge Their Effort                          | **Expression** | all        | **conversation** | **moderate**   |
| 7                                                                                   | The 20-Second Hug                                 | **Presence**   | cohab\|sep | **presence**     | **easy**       |
| 8                                                                                   | Say Why You Love Them                             | **Expression** | all        | **conversation** | **moderate**   |
| 9                                                                                   | Touch Every Time You Pass                         | **Presence**   | cohab      | **presence**     | **easy**       |
| 10                                                                                  | Thank Them for Emotional Work                     | **Expression** | all        | **conversation** | **moderate**   |
| **Stage 3 Surprise them** *Expression through action: notes, gestures, timing*      |                                                   |                |            |                  |                |
| 11                                                                                  | Leave a Hidden Note                               | **Expression** | cohab\|sep | **solo**         | **easy**       |
| 12                                                                                  | Compliment Them to Others                         | **Expression** | all        | **all**          | **moderate**   |
| 13                                                                                  | Plan a Mini-Surprise                              | **Initiative** | all        | **solo**         | **easy**       |
| 14                                                                                  | Remember One Thing They Told You                  | **Curiosity**  | all        | **conversation** | **easy**       |
| 15                                                                                  | The Six-Second Kiss                               | **Presence**   | cohab\|sep | **presence**     | **easy**       |
| **Stage 4 Admire, not just appreciate** *Expressing who they are, not what they do* |                                                   |                |            |                  |                |
| 16                                                                                  | Say What You Admire, Not Just What You Appreciate | **Expression** | all        | **conversation** | **moderate**   |
| 17                                                                                  | Non-Sexual Physical Touch                         | **Presence**   | cohab\|sep | **presence**     | **moderate**   |
| 18                                                                                  | Share Your Emotional State                        | **Expression** | all        | **conversation** | **vulnerable** |
| 19                                                                                  | Revisit Something From Your Early Days            | **Curiosity**  | all        | **presence**     | **moderate**   |
| 20                                                                                  | Ask a Question You Don't Know the Answer To       | **Curiosity**  | all        | **conversation** | **moderate**   |

**4. Taking ownership**

Initiative + Reliability \| canonical profile: Cohabitants, Thriving \| primary share 65%

| **\#**                                                                           | **Action**                                  | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|----------------------------------------------------------------------------------|---------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 See the invisible** *Noticing what needs doing without being asked*    |                                             |                 |            |                  |                |
| 1                                                                                | Handle One Invisible Task                   | **Initiative**  | cohab      | **solo**         | **easy**       |
| 2                                                                                | Remember One Thing They Told You            | **Curiosity**   | all        | **conversation** | **easy**       |
| 3                                                                                | Anticipate Tomorrow's Pinch Point           | **Initiative**  | all        | **solo**         | **easy**       |
| 4                                                                                | Make the Call on a Small Decision           | **Initiative**  | all        | **all**          | **easy**       |
| 5                                                                                | Book the Date Night                         | **Initiative**  | all        | **solo**         | **easy**       |
| **Stage 2 Ask first** *Checking what is actually needed before acting*           |                                             |                 |            |                  |                |
| 6                                                                                | Take One Thing Off Their Plate              | **Initiative**  | cohab      | **conversation** | **moderate**   |
| 7                                                                                | Take Over One Thing They Keep Track Of      | **Initiative**  | cohab\|sep | **solo**         | **moderate**   |
| 8                                                                                | Acknowledge Their Effort                    | **Expression**  | all        | **conversation** | **moderate**   |
| 9                                                                                | Plan a Mini-Surprise                        | **Initiative**  | all        | **solo**         | **easy**       |
| 10                                                                               | Own One Recurring Task                      | **Reliability** | cohab      | **solo**         | **moderate**   |
| **Stage 3 Own it fully** *Taking whole projects off their mind, start to finish* |                                             |                 |            |                  |                |
| 11                                                                               | Own One Shared Project End to End           | **Initiative**  | all        | **solo**         | **moderate**   |
| 12                                                                               | Notice What You Always Leave to Them        | **Initiative**  | cohab\|sep | **solo**         | **vulnerable** |
| 13                                                                               | Plan Something Big                          | **Initiative**  | all        | **solo**         | **easy**       |
| 14                                                                               | Work Boundary for One Evening               | **Presence**    | cohab      | **presence**     | **moderate**   |
| 15                                                                               | Try Something Neither of You Has Done       | **Initiative**  | all        | **solo**         | **moderate**   |
| **Stage 4 Make it a ritual** *Initiative that creates lasting shared structures* |                                             |                 |            |                  |                |
| 16                                                                               | Create a New Ritual                         | **Initiative**  | all        | **conversation** | **moderate**   |
| 17                                                                               | Protect One Weekend Morning                 | **Reliability** | cohab\|sep | **solo**         | **easy**       |
| 18                                                                               | Tell Them What You Are Committed To         | **Initiative**  | all        | **conversation** | **vulnerable** |
| 19                                                                               | Specific Compliment                         | **Expression**  | all        | **all**          | **easy**       |
| 20                                                                               | Agree on One Thing You Both Want to Protect | **Reliability** | all        | **conversation** | **moderate**   |

**5. Staying curious**

Curiosity + Expression \| canonical profile: Cohabitants, Thriving \| primary share 60%

| **\#**                                                                           | **Action**                                        | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|----------------------------------------------------------------------------------|---------------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Follow up** *Asking one more question than you usually would*          |                                                   |                 |            |                  |                |
| 1                                                                                | Ask One Follow-Up Question                        | **Curiosity**   | all        | **conversation** | **easy**       |
| 2                                                                                | Write Down Three Things You Don't Know About Them | **Curiosity**   | all        | **solo**         | **easy**       |
| 3                                                                                | Curious Check-In                                  | **Curiosity**   | all        | **conversation** | **easy**       |
| 4                                                                                | Notice What Drained or Energized Them Today       | **Curiosity**   | all        | **solo**         | **easy**       |
| 5                                                                                | Respond to Their Good News Like It Matters        | **Curiosity**   | all        | **conversation** | **easy**       |
| **Stage 2 Into the unknown** *Questions you genuinely do not know the answer to* |                                                   |                 |            |                  |                |
| 6                                                                                | Ask a Question You Don't Know the Answer To       | **Curiosity**   | all        | **conversation** | **moderate**   |
| 7                                                                                | Learn Something About Their World                 | **Curiosity**   | all        | **solo**         | **moderate**   |
| 8                                                                                | Active Listening Recap                            | **Curiosity**   | all        | **conversation** | **moderate**   |
| 9                                                                                | Remember and Execute                              | **Reliability** | all        | **solo**         | **moderate**   |
| 10                                                                               | Feelings Check-In                                 | **Curiosity**   | all        | **conversation** | **moderate**   |
| **Stage 3 Share back** *Reciprocal disclosure: curiosity as a two-way door*      |                                                   |                 |            |                  |                |
| 11                                                                               | Share Your Emotional State                        | **Expression**  | all        | **conversation** | **vulnerable** |
| 12                                                                               | Leave a Hidden Note                               | **Expression**  | cohab\|sep | **solo**         | **easy**       |
| 13                                                                               | Ask About Their Day Differently                   | **Curiosity**   | all        | **conversation** | **easy**       |
| 14                                                                               | Close the Loop on Something You Said              | **Reliability** | all        | **solo**         | **moderate**   |
| 15                                                                               | Remember One Thing They Told You                  | **Curiosity**   | all        | **conversation** | **easy**       |
| **Stage 4 What you never said** *The things that have been left unsaid*          |                                                   |                 |            |                  |                |
| 16                                                                               | Share Something You've Never Said Out Loud        | **Curiosity**   | all        | **conversation** | **vulnerable** |
| 17                                                                               | Non-Sexual Physical Touch                         | **Presence**    | cohab\|sep | **presence**     | **moderate**   |
| 18                                                                               | Say What You Admire, Not Just What You Appreciate | **Expression**  | all        | **conversation** | **moderate**   |
| 19                                                                               | Compliment Them to Others                         | **Expression**  | all        | **all**          | **moderate**   |
| 20                                                                               | Be Fully There for One Hard Conversation          | **Presence**    | all        | **conversation** | **vulnerable** |

**6. Someone they can count on**

Reliability + Initiative \| canonical profile: Cohabitants, Thriving \| primary share 55%

| **\#**                                                                            | **Action**                                 | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|-----------------------------------------------------------------------------------|--------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Remember and execute** *Small, daily proof that you show up*            |                                            |                 |            |                  |                |
| 1                                                                                 | Plan the Weekend Early                     | **Reliability** | cohab\|sep | **solo**         | **easy**       |
| 2                                                                                 | Calendar Check-In                          | **Reliability** | cohab\|sep | **conversation** | **easy**       |
| 3                                                                                 | Morning Moment                             | **Presence**    | cohab      | **presence**     | **easy**       |
| 4                                                                                 | The Goodbye Ritual                         | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 5                                                                                 | Ask About Their Day Differently            | **Curiosity**   | all        | **conversation** | **easy**       |
| **Stage 2 Protect the time** *Showing up to shared time without being reminded*   |                                            |                 |            |                  |                |
| 6                                                                                 | Remember and Execute                       | **Reliability** | all        | **solo**         | **moderate**   |
| 7                                                                                 | Say You're Busy, Then Follow Up            | **Reliability** | cohab      | **presence**     | **moderate**   |
| 8                                                                                 | Close the Loop on Something You Said       | **Reliability** | all        | **solo**         | **moderate**   |
| 9                                                                                 | Evening Wind-Down                          | **Presence**    | cohab      | **conversation** | **easy**       |
| 10                                                                                | Let Them Know Before They Have to Wonder   | **Reliability** | all        | **solo**         | **easy**       |
| **Stage 3 Say what you will do** *Making explicit commitments, then keeping them* |                                            |                 |            |                  |                |
| 11                                                                                | Make One Micro-Commitment and Keep It      | **Reliability** | all        | **solo**         | **vulnerable** |
| 12                                                                                | Weekly Relationship Check-In               | **Reliability** | all        | **conversation** | **moderate**   |
| 13                                                                                | Decline One Thing for Relationship Time    | **Reliability** | all        | **solo**         | **moderate**   |
| 14                                                                                | Thank Them for Emotional Work              | **Expression**  | all        | **conversation** | **moderate**   |
| 15                                                                                | Phone-Free First 10 Minutes                | **Presence**    | cohab      | **presence**     | **easy**       |
| **Stage 4 Be consistent** *Reliability as identity, not occasional effort*        |                                            |                 |            |                  |                |
| 16                                                                                | Hold a Boundary You Set Together           | **Reliability** | all        | **solo**         | **moderate**   |
| 17                                                                                | Acknowledge Where You Have Been Unreliable | **Reliability** | all        | **conversation** | **vulnerable** |
| 18                                                                                | Device-Free Meal                           | **Presence**    | cohab      | **presence**     | **easy**       |
| 19                                                                                | Gratitude Before Sleep                     | **Expression**  | cohab      | **conversation** | **easy**       |
| 20                                                                                | Leave a Hidden Note                        | **Expression**  | cohab\|sep | **solo**         | **easy**       |

**7. Warmth under pressure**

Resilience + Expression \| canonical profile: Cohabitants, Difficulty \| primary share 55%

| **\#**                                                                                  | **Action**                                     | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|-----------------------------------------------------------------------------------------|------------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Stay close** *Warmth while things are hard, without forcing the conversation* |                                                |                 |            |                  |                |
| 1                                                                                       | Send a Midday Text                             | **Expression**  | all        | **solo**         | **easy**       |
| 2                                                                                       | Write It Down Before You Say It                | **Resilience**  | all        | **solo**         | **easy**       |
| 3                                                                                       | Do One Small Thing That Says You're Still Here | **Expression**  | cohab      | **presence**     | **easy**       |
| 4                                                                                       | Take a Real Time-Out                           | **Resilience**  | all        | **solo**         | **easy**       |
| 5                                                                                       | Leave a Hidden Note                            | **Expression**  | cohab\|sep | **solo**         | **easy**       |
| **Stage 2 Small repair** *Micro-gestures that keep the relationship intact*             |                                                |                 |            |                  |                |
| 6                                                                                       | Acknowledge Their Perspective                  | **Resilience**  | all        | **conversation** | **moderate**   |
| 7                                                                                       | Offer Touch Without Agenda                     | **Presence**    | cohab\|sep | **presence**     | **moderate**   |
| 8                                                                                       | Thank Them for Emotional Work                  | **Expression**  | all        | **conversation** | **moderate**   |
| 9                                                                                       | Do Something That Brings You Back to Yourself  | **Resilience**  | all        | **solo**         | **moderate**   |
| 10                                                                                      | Ask What They Need                             | **Resilience**  | all        | **conversation** | **moderate**   |
| **Stage 3 Open a door** *Proposing a reset, creating space for reconnection*            |                                                |                 |            |                  |                |
| 11                                                                                      | Circle Back After Cooling Off                  | **Resilience**  | all        | **conversation** | **moderate**   |
| 12                                                                                      | Propose a Reset, Not a Resolution              | **Resilience**  | cohab\|sep | **presence**     | **moderate**   |
| 13                                                                                      | Ask for a Do-Over                              | **Resilience**  | all        | **conversation** | **moderate**   |
| 14                                                                                      | Plan Something to Look Forward To              | **Initiative**  | all        | **solo**         | **easy**       |
| 15                                                                                      | Say Why You Love Them                          | **Expression**  | all        | **conversation** | **moderate**   |
| **Stage 4 Move forward** *Naming your part, following through, looking ahead*           |                                                |                 |            |                  |                |
| 16                                                                                      | Identify Your Part                             | **Resilience**  | all        | **solo**         | **vulnerable** |
| 17                                                                                      | Share a Vulnerability                          | **Resilience**  | all        | **conversation** | **vulnerable** |
| 18                                                                                      | Follow Through on Your Promise                 | **Reliability** | all        | **solo**         | **moderate**   |
| 19                                                                                      | Share Your Emotional State                     | **Expression**  | all        | **conversation** | **vulnerable** |
| 20                                                                                      | Make a Repair Attempt                          | **Resilience**  | all        | **solo**         | **vulnerable** |

**8. Going further together**

Curiosity + Reliability \| canonical profile: Cohabitants, Thriving \| primary share 40%

| **\#**                                                                       | **Action**                                        | **Dimension**   | **Living** | **Moment**       | **Intensity**  |
|------------------------------------------------------------------------------|---------------------------------------------------|-----------------|------------|------------------|----------------|
| **Stage 1 Revisit the beginning** *Going back to what brought you together*  |                                                   |                 |            |                  |                |
| 1                                                                            | Look Back Through Old Photos or Messages          | **Curiosity**   | all        | **solo**         | **easy**       |
| 2                                                                            | Say Why You Love Them                             | **Expression**  | all        | **conversation** | **moderate**   |
| 3                                                                            | Revisit Something From Your Early Days            | **Curiosity**   | all        | **presence**     | **moderate**   |
| 4                                                                            | The 20-Second Hug                                 | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 5                                                                            | Ask About a Dream They Have Put Aside             | **Curiosity**   | all        | **conversation** | **moderate**   |
| **Stage 2 Into the deep** *Questions and stories that go further than usual* |                                                   |                 |            |                  |                |
| 6                                                                            | Ask the Questions That Build Closeness            | **Curiosity**   | all        | **conversation** | **vulnerable** |
| 7                                                                            | Write the Story of How You Became Us              | **Curiosity**   | all        | **solo**         | **moderate**   |
| 8                                                                            | Ask What Home Means to Them                       | **Curiosity**   | all        | **conversation** | **moderate**   |
| 9                                                                            | The Six-Second Kiss                               | **Presence**    | cohab\|sep | **presence**     | **easy**       |
| 10                                                                           | Be Fully There for One Hard Conversation          | **Presence**    | all        | **conversation** | **vulnerable** |
| **Stage 3 Build meaning** *New rituals and a shared vision*                  |                                                   |                 |            |                  |                |
| 11                                                                           | Create a New Ritual                               | **Initiative**  | all        | **conversation** | **moderate**   |
| 12                                                                           | Start a List of Things You Want to Do Together    | **Initiative**  | all        | **solo**         | **easy**       |
| 13                                                                           | Agree on One Thing You Both Want to Protect       | **Reliability** | all        | **conversation** | **moderate**   |
| 14                                                                           | Hold a Boundary You Set Together                  | **Reliability** | all        | **solo**         | **moderate**   |
| 15                                                                           | Weekly Relationship Check-In                      | **Reliability** | all        | **conversation** | **moderate**   |
| **Stage 4 Who you are becoming** *Articulating the partner you want to be*   |                                                   |                 |            |                  |                |
| 16                                                                           | Ask Who They Want to Become                       | **Curiosity**   | all        | **conversation** | **vulnerable** |
| 17                                                                           | Picture Your Life Together in Five Years          | **Curiosity**   | all        | **solo**         | **vulnerable** |
| 18                                                                           | Tell Them What You Are Committed To               | **Initiative**  | all        | **conversation** | **vulnerable** |
| 19                                                                           | Plan Something Big                                | **Initiative**  | all        | **solo**         | **easy**       |
| 20                                                                           | Say What You Admire, Not Just What You Appreciate | **Expression**  | all        | **conversation** | **moderate**   |

**Appendix B. Variant substitutions**

Only slots that change are listed. 'same' means the canonical action is kept for that profile. \* = Rule 4 exception (borrowed from another dimension). † = editorial override.

**1. Showing up fully**

LDR: 13 swaps, primary 30%, 0 exceptions \| Drifting: 0 swaps, primary 60%, 0 exceptions \| LDR + Drifting: 13 swaps, primary 30%, 0 exceptions

| **Slot** | **Canonical**                 | **LDR**                                         | **Drifting** | **LDR + Drifting**                              |
|----------|-------------------------------|-------------------------------------------------|--------------|-------------------------------------------------|
| S1 · 1   | Handle One Invisible Task     | Plan the Next Visit Now                         | *same*       | Plan the Next Visit Now                         |
| S1 · 2   | Morning Moment                | Share Your Day in Photos                        | *same*       | Share Your Day in Photos                        |
| S1 · 3   | Phone-Free First 10 Minutes   | Watch Something Together                        | *same*       | Watch Something Together                        |
| S1 · 4   | The Goodbye Ritual            | Send a Good Morning Message With Something Real | *same*       | Send a Good Morning Message With Something Real |
| S1 · 5   | Device-Free Meal              | Create a Shared Playlist                        | *same*       | Create a Shared Playlist                        |
| S2 · 1   | Touch Every Time You Pass     | Send a Voice Note Instead of a Text †           | *same*       | Send a Voice Note Instead of a Text †           |
| S2 · 2   | Eye Contact Check-In          | Ask About Their Day Differently †               | *same*       | Ask About Their Day Differently †               |
| S2 · 3   | The Six-Second Kiss           | Send a Midday Text †                            | *same*       | Send a Midday Text †                            |
| S2 · 4   | Evening Wind-Down             | Respond to Their Good News Like It Matters †    | *same*       | Respond to Their Good News Like It Matters †    |
| S3 · 1   | Work Boundary for One Evening | Tell Them What You Miss Specifically            | *same*       | Tell Them What You Miss Specifically            |
| S3 · 2   | The 20-Second Hug             | Try Something Neither of You Has Done           | *same*       | Handle Something for Them From a Distance       |
| S3 · 4   | Non-Sexual Physical Touch     | Own One Shared Project End to End               | *same*       | Try Something Neither of You Has Done           |
| S4 · 2   | Protect One Weekend Morning   | Schedule Your Next Call Like a Date             | *same*       | Schedule Your Next Call Like a Date             |

**2. Getting through this**

LDR: 2 swaps, primary 70%, 0 exceptions \| Drifting: 4 swaps, primary 65%, 0 exceptions \| LDR + Drifting: 5 swaps, primary 65%, 0 exceptions

| **Slot** | **Canonical**                                  | **LDR**                   | **Drifting**                    | **LDR + Drifting**              |
|----------|------------------------------------------------|---------------------------|---------------------------------|---------------------------------|
| S1 · 4   | Identify Your Part                             | *same*                    | Bring Back One Small Ritual †   | Reach Out First †               |
| S1 · 5   | Do One Small Thing That Says You're Still Here | Send a Midday Text †      | *same*                          | Send a Midday Text †            |
| S3 · 1   | Make a Full Apology                            | *same*                    | Circle Back After Cooling Off † | Circle Back After Cooling Off † |
| S3 · 4   | Offer Touch Without Agenda                     | Send Something Physical † | Non-Sexual Physical Touch †     | Send Something Physical †       |
| S4 · 1   | Take Full Responsibility                       | *same*                    | Ask What They Need †            | Ask What They Need †            |

**3. Saying it out loud**

LDR: 8 swaps, primary 50%, 2 exceptions \| Drifting: 2 swaps, primary 50%, 0 exceptions \| LDR + Drifting: 10 swaps, primary 55%, 2 exceptions

| **Slot** | **Canonical**                               | **LDR**                                         | **Drifting**                  | **LDR + Drifting**                              |
|----------|---------------------------------------------|-------------------------------------------------|-------------------------------|-------------------------------------------------|
| S1 · 2   | Gratitude Before Sleep                      | Send a Voice Note Instead of a Text             | *same*                        | Send a Voice Note Instead of a Text             |
| S1 · 3   | The Goodbye Ritual                          | Share Your Day in Photos                        | *same*                        | Share Your Day in Photos                        |
| S1 · 4   | Eye Contact Check-In                        | Watch Something Together                        | *same*                        | Watch Something Together                        |
| S2 · 2   | The 20-Second Hug                           | Create a Shared Playlist                        | *same*                        | Create a Shared Playlist                        |
| S2 · 4   | Touch Every Time You Pass                   | Send a Good Morning Message With Something Real | *same*                        | Send a Good Morning Message With Something Real |
| S3 · 1   | Leave a Hidden Note                         | Send Something Physical                         | *same*                        | Send Something Physical                         |
| S3 · 5   | The Six-Second Kiss                         | Schedule Your Next Call Like a Date \*          | *same*                        | Reach Out First                                 |
| S4 · 2   | Non-Sexual Physical Touch                   | Handle Something for Them From a Distance \*    | *same*                        | Plan Something to Look Forward To \* †          |
| S4 · 4   | Revisit Something From Your Early Days      | *same*                                          | Bring Back One Small Ritual † | Schedule Your Next Call Like a Date \* †        |
| S4 · 5   | Ask a Question You Don't Know the Answer To | *same*                                          | Active Listening Recap        | Active Listening Recap                          |

**4. Taking ownership**

LDR: 7 swaps, primary 60%, 0 exceptions \| Drifting: 0 swaps, primary 65%, 0 exceptions \| LDR + Drifting: 7 swaps, primary 60%, 0 exceptions

| **Slot** | **Canonical**                          | **LDR**                                        | **Drifting** | **LDR + Drifting**                        |
|----------|----------------------------------------|------------------------------------------------|--------------|-------------------------------------------|
| S1 · 1   | Handle One Invisible Task              | Plan the Next Visit Now                        | *same*       | Plan the Next Visit Now                   |
| S2 · 1   | Take One Thing Off Their Plate         | Handle Something for Them From a Distance      | *same*       | Handle Something for Them From a Distance |
| S2 · 2   | Take Over One Thing They Keep Track Of | Start a List of Things You Want to Do Together | *same*       | Plan Something to Look Forward To         |
| S2 · 5   | Own One Recurring Task                 | Remember and Execute                           | *same*       | Follow Through on Your Promise            |
| S3 · 2   | Notice What You Always Leave to Them   | Make One Micro-Commitment and Keep It          | *same*       | Make One Micro-Commitment and Keep It     |
| S3 · 4   | Work Boundary for One Evening          | Watch Something Together                       | *same*       | Watch Something Together                  |
| S4 · 2   | Protect One Weekend Morning            | Schedule Your Next Call Like a Date            | *same*       | Schedule Your Next Call Like a Date       |

**5. Staying curious**

LDR: 2 swaps, primary 60%, 0 exceptions \| Drifting: 2 swaps, primary 55%, 0 exceptions \| LDR + Drifting: 4 swaps, primary 55%, 0 exceptions

| **Slot** | **Canonical**                               | **LDR**                             | **Drifting**                             | **LDR + Drifting**                       |
|----------|---------------------------------------------|-------------------------------------|------------------------------------------|------------------------------------------|
| S2 · 1   | Ask a Question You Don't Know the Answer To | *same*                              | Look Back Through Old Photos or Messages | Look Back Through Old Photos or Messages |
| S3 · 2   | Leave a Hidden Note                         | Send a Voice Note Instead of a Text | *same*                                   | Send a Voice Note Instead of a Text      |
| S4 · 1   | Share Something You've Never Said Out Loud  | *same*                              | Say Why You Love Them                    | Say Why You Love Them                    |
| S4 · 2   | Non-Sexual Physical Touch                   | Watch Something Together            | *same*                                   | Watch Something Together                 |

**6. Someone they can count on**

LDR: 10 swaps, primary 55%, 0 exceptions \| Drifting: 0 swaps, primary 55%, 0 exceptions \| LDR + Drifting: 10 swaps, primary 55%, 0 exceptions

| **Slot** | **Canonical**                   | **LDR**                                         | **Drifting** | **LDR + Drifting**                              |
|----------|---------------------------------|-------------------------------------------------|--------------|-------------------------------------------------|
| S1 · 1   | Plan the Weekend Early          | Schedule Your Next Call Like a Date             | *same*       | Schedule Your Next Call Like a Date             |
| S1 · 2   | Calendar Check-In               | Keep Your Reply Promise                         | *same*       | Keep Your Reply Promise                         |
| S1 · 3   | Morning Moment                  | Watch Something Together                        | *same*       | Watch Something Together                        |
| S1 · 4   | The Goodbye Ritual              | Share Your Day in Photos                        | *same*       | Share Your Day in Photos                        |
| S2 · 2   | Say You're Busy, Then Follow Up | Agree on One Thing You Both Want to Protect     | *same*       | Follow Through on Your Promise                  |
| S2 · 4   | Evening Wind-Down               | Create a Shared Playlist                        | *same*       | Create a Shared Playlist                        |
| S3 · 5   | Phone-Free First 10 Minutes     | Send a Good Morning Message With Something Real | *same*       | Send a Good Morning Message With Something Real |
| S4 · 3   | Device-Free Meal                | Plan the Next Visit Now                         | *same*       | Plan the Next Visit Now                         |
| S4 · 4   | Gratitude Before Sleep          | Send a Voice Note Instead of a Text             | *same*       | Send a Voice Note Instead of a Text             |
| S4 · 5   | Leave a Hidden Note             | Send Something Physical                         | *same*       | Send Something Physical                         |

**7. Warmth under pressure**

LDR: 4 swaps, primary 55%, 0 exceptions \| Drifting: 1 swaps, primary 55%, 0 exceptions \| LDR + Drifting: 4 swaps, primary 55%, 0 exceptions

| **Slot** | **Canonical**                                  | **LDR**                                    | **Drifting**                | **LDR + Drifting**                         |
|----------|------------------------------------------------|--------------------------------------------|-----------------------------|--------------------------------------------|
| S1 · 3   | Do One Small Thing That Says You're Still Here | Send a Voice Note Instead of a Text        | *same*                      | Send a Voice Note Instead of a Text        |
| S1 · 5   | Leave a Hidden Note                            | Send Something Physical                    | *same*                      | Send Something Physical                    |
| S2 · 2   | Offer Touch Without Agenda                     | Watch Something Together                   | Non-Sexual Physical Touch † | Watch Something Together                   |
| S3 · 2   | Propose a Reset, Not a Resolution              | Do One Thing That Is Not About the Problem | *same*                      | Do One Thing That Is Not About the Problem |

**8. Going further together**

LDR: 2 swaps, primary 40%, 0 exceptions

| **Slot** | **Canonical**       | **LDR**                  |
|----------|---------------------|--------------------------|
| S1 · 4   | The 20-Second Hug   | Watch Something Together |
| S2 · 4   | The Six-Second Kiss | Share Your Day in Photos |
