---
name: v1-revision-feedback-round-4
description: Round 4, the last round of feedback on the v1 revision lab (pulled 2026-12-05 00:35 UTC). Six open threads: the program screen's free block in Valentin's words, no intro line on the first Today, tomorrow's line placed under the note, the soft offer at half the wait (now a CMS number), and two notes left as built. Read before changing the free block, the first Today, Done's order or the soft offer's wait, or when replying to or resolving the six threads listed here.
---

# v1 revision lab: feedback round 4

Pulled 2026-12-05 00:35 UTC (`docs/lab-feedback/v1-revision/digest.md`). Six threads are open:
two new notes from Valentin on build `dpl_5Ph2zH6abD79t5cgMar7msZpzouQ` (2026-12-04 17:37 and
17:38), two new replies from him on round 3 threads (17:07 and 17:14), and two older notes he left
open without a reply. He closed the other fourteen himself on 2026-12-04. No sign-off exists, and no
media came outside the pipeline.

**Is any note about a build that has since changed?** The two new notes were made on the build that
carries round 3 (commit `c48e047`, "and deploy it"; read from that commit, not looked up in Vercel); both are about the lab as it stands, and each
place was rendered before it was changed (headless Chrome: `ob-program`, `first`, `after`, and the
live phone on the preset "Action 1 done: the soft offer"). His two replies answer questions asked on
round 3 threads and are read against the round 3 build.

Valentin owns the product: each note is a decision for what it says. Nothing goes back to him as a
question in this round. One reading is a call made here (§2), said to him in the lab.

## The round at a glance

| Id | Where | His words, in short | Kind | Decision | Lands in |
| --- | --- | --- | --- | --- | --- |
| `c_304ae2d1b2` | `program · locked form`, on the free block | "Change this to 'Complete 5 actions to get through Stage 1, one a day, at your own pace.'" | Copy | That line, word for word, replaces "Stage 1 is free: your first 5 actions. You decide after that. No card needed today." | §1. `todayPage.programScreen.freeBlock` |
| `c_f6e0d92737` | `today.first-time`, on the intro line | Remove it, it competes for attention; "I'll add a word for this in the onboarding" | Look and copy | The first Today has no intro line. The "word in onboarding" is read as `c_304ae2d1b2`, written a minute later | §2. `todayBody`; `todayPage.position.firstTimeIntro` retired |
| `c_351c312ade` | `today.done · with a note` | Reply 2026-12-04 17:07: dropping the stage and "Together" is fine; the line goes "below the 'your note' card and outside of the 'one more today' button section" | Look | Card, score, note, tomorrow's line, then the button section, which closes the page | §3. `todayBody`, `.r1tail`, `.nextline` |
| `c_fc1cda64c2` | The paywall section's lead | Reply 2026-12-04 17:14: "now it's taking a bit too long, can we do halfway?" | Rule | 8 s becomes 4 s, as a CMS number (seconds, default 4) with `LOOP.SOFT_OFFER_WAIT` as the fallback | §4. `paywallPage.variants.soft.waitSeconds`, `LOOP.softOfferWait` |
| `c_86b9160025` | `today.done`, Done's button over "39 → 40" | (no reply since round 3) | Look | No change. Built in round 3: Done pins nothing. Carried to the device pass | §5 |
| `c_b06f33abda` | `sheet.notification-time`, on "9:00" | (no reply since round 2) | Look | No change. Built in round 2: a time can be typed on the number pad | §5 |

Kinds: Copy 1, Look and copy 1, Look 3 (two unchanged), Rule 1, Question 0, Not this lab 0.

---

## 1. The free block, in his words

The program screen's locked form pins the free block above "Start this program". It read "Stage 1
is free: your first 5 actions. You decide after that. No card needed today." (the onboarding spec's
line, step 7).

**Decided (his):** it reads, exactly,

> Complete 5 actions to get through Stage 1, one a day, at your own pace.

- Same place, same part (`freeBlockR1`, the lavender block, centred), pinned with the button. It
  wraps to two lines on a 390 pt phone, as the old one did; nothing else moves.
- Stage 1 is still free and the paywall still opens at action 6 (FB 17). Only the words changed: the
  screen no longer says "free" or "No card needed today". See Conflicts.
- "one a day, at your own pace" sits under the meta line "4 stages · 20 actions · 5 a week, days off
  whenever you need them". Both are true; they say the rhythm twice on one screen, which is his
  choice.

Lands in: `studio-gp/schemaTypes/pages/today/loop.ts` (`programScreen.freeBlock`'s `initialValue`
and a description); `SUPERSEDED['todayPage.programScreen.freeBlock']` in
`studio-gp/scripts/revision-sources.mjs`, so the import moves the dataset's old line and keeps any
editor's own; the import and the export. Stills: `program · locked form`, `program · strained`,
`program · another one picked`. Design §9.

## 2. The first Today, without its intro line

`today.first-time` showed "One action a day, 5 days a week. Take a day off whenever you need." between
the tiles and the card. He says it competes for attention on the main screen, and that he will "add a
word for this in the onboarding".

**Decided (his):** the line goes. **Call made here:** his note on the program screen (§1), written one
minute later, is that word. "one a day, at your own pace" is the line removed here said one screen
earlier, so nothing new is written for onboarding and the first Today gets nothing in place of the
line. If he meant a line of its own somewhere else, it is one CMS field to add; the lab says so to
him.

- The first Today is the normal layout with one difference: the notification ask at the first "I'm
  on it" (design §8.6). The tiles, the card and the button sit where they do on any other day.
- The carried-over line ("Still here when you're ready.") keeps the same slot and style
  (`.aboveline`): it is not a first-time line.
- `todayPage.position.firstTimeIntro` has no reader left. It leaves the schema and goes in `RETIRED`,
  so the import unsets it from `revision` and the Studio shows no unknown field.

Lands in: `todayBody`'s card branch in `v1-revision-lab.js`; `loop.ts`; `RETIRED` in
`revision-sources.mjs`; the `first` section's lead ("One difference: ..."), the preset "First time on
Today"; the smoke run (no intro line on preset 1). Still: `today.first-time`. Design §8.6, §12.

## 3. Done: tomorrow's line under the note

Round 3 built tomorrow as one centred line, "Next · tomorrow at 9:00", and asked whether the stage and
"Together" or "On your own" could leave it. His answer: "Yes, that's fine, but in terms of placement,
it should be below the 'your note' card and outside of the 'one more today' button section."

**What was built before this round** (round 3, commit `c48e047`): the Done card, the score, the note,
the buttons (One more today, Add a note), then the line, closing the page with `margin-top: auto`.
His reply was written on the round 2 build, where the buttons were pinned in the foot and the old
card sat in the page.

**Decided:** the order he describes, read as Calum read it:

1. the Done card;
2. the score (the small graph and "39 → 40", or the stage moment's graph at 5, 10 and 15);
3. "Your note", when there is one;
4. tomorrow's line, "Next · tomorrow at 9:00", centred on the page ground, pressing it opens the
   morning time;
5. the button section: the notice when there is one, One more today when allowed, Add a note when
   there is no note. It closes the page.

- **On a page shorter than the screen** the button section rests at the bottom of the screen
  (`.r1tail { margin-top: auto }`), so the line stays with the content above and the buttons read as
  a section of their own: "outside" in the plainest sense.
- **On a longer page** the section follows the line and is met by scrolling. On the 844 pt live
  phone, on a day with a two-line celebration line (the day he reported in `c_86b9160025`), the top
  of One more today now sits at the fold, under the tab bar's edge. That is what his round 3 note
  asked for ("appear when screen is scrolled to the bottom of the page"); round 3 had kept it in
  sight instead. The edge showing is the cue that the page goes on.
- **Was another reading plainly better?** The round 3 build (line after the buttons) also puts the
  line below the note and outside the button section, and keeps One more today higher. It was not
  taken: his words list the note and then the line, the line placed last reads as a footnote to the
  buttons rather than as the day's content, and the cost (One more today met by scrolling on a long
  day) is the very thing he asked for in round 3. Neither is plainly better, so his order as read
  stands.
- Nothing is pinned on Done (round 3, design §17 call 36). The tab bar stays.
- The line's words are unchanged, and so is the screen reader's sentence (`nextCard.a11y`). The stage
  and "Together" stay off it: he agreed.

Lands in: `todayBody`'s done branch (the line before the tail); `.r1tail` and `.nextline` in
`ledge.css`. Smoke run: on Done with a note, the score, the note, the line and the buttons appear in
that order. Stills that change: `today.done`, `today.done · with a note`, `today.done · stage end`,
`today.done · two today`, `today.done · next is vulnerable`. Design §8.1, §8.3, §17 call 47.

## 4. The soft offer, halfway

Round 3 made the soft offer wait 8 s of stillness on action 1's Done card (was 2.6 s). He found that
too long and asks for "halfway".

**Decided (his):** **4 s.** Everything else about it is unchanged: any touch, scroll or key restarts
the wait; it rises over a dimmed Today and slides back down; it counts as shown when it rises; One more
today or the next morning ends its window.

**Call made here:** it has now been tuned twice, so the number is content.

- `paywallPage` → Variants → Soft offer → **Wait (seconds)** (`waitSeconds`): a number, default 4,
  required, from 1 to 30. It is exported with the paywall's variants
  (`R1_DATA.paywall.variants.soft.waitSeconds`).
- `LOOP.SOFT_OFFER_WAIT` is now **4000**, the fallback. `LOOP.softOfferWait(seconds)` returns the
  milliseconds for a positive finite number of seconds and the fallback for anything else (missing,
  null, zero, negative, NaN, Infinity, a string). Checked in `v1-revision-loop.check.mjs`.
- The lab reads it once (`SOFT_WAIT`) and writes every mention from it: the preset "Action 1 done:
  the soft offer", the panel line beside the live phone, and "When each one shows" in the paywall
  section. The smoke run reads "4 seconds" in the panel.
- In the app the same field and the same fallback: the wait is read with the paywall's copy.

Lands in: `studio-gp/schemaTypes/pages/paywall/offer.ts`; `v1-revision-loop.js` and its check;
`softLater` in `v1-revision-lab.js`. Design §11.3, data-model §2.4 and §3.1 (`soft_offer_seen_at`),
§17 call 48.

## 5. Left as built

- **`c_86b9160025`** ("the button appeared in front of the Progression card"). Round 3 took the
  buttons out of the foot on Done, so nothing covers the score; round 4 (§3) puts them at the end of
  the page, which is what this note asked for. He left the thread open without a reply on the round 3
  build. No change; it is checked on a phone in the device pass.
- **`c_b06f33abda`** ("a number keyboard" for times). Round 2 made every clock stepper's number a
  field typed on the number pad (design §10.2). No reply since. No change.

Both are resolved after the deploy with a note saying what he will see; he can reopen either.

---

## Conflicts

His rule: the feedback doc wins and the newest item wins. A lab note is newer and stands for what it
explicitly says; where it reverses a Resolved item, both are listed here.

| Newer (his note) | Older | Built as | Asked |
| --- | --- | --- | --- |
| `c_304ae2d1b2`: the free block is "Complete 5 actions to get through Stage 1, one a day, at your own pace." | FB 16 step 7, "Program screen: the locked month, 'Stage 1 is free', ..." (Resolved: flow); onboarding spec step 7 and its copy table, "Stage 1 is free: your first 5 actions. You decide after that. No card needed today." | His note, word for word. The screen no longer says "free" or "No card needed today". FB 17 (stage 1 is free, the paywall at action 6) is untouched: only the words go | No. His newest note is explicit, quotes the old line and gives the new one |
| `c_f6e0d92737`: remove the first Today's intro line | FB 6, "First-time state: the same Today layout with a short intro above the action card and a single button" (Resolved: flow); Today spec, first Today's intro line and its copy-bank row | His note. FB 6's "single button" and "same layout" hold; the intro goes | No. He states the reason and where the word moves |
| `c_351c312ade`: tomorrow is a plain line, under the note, outside the buttons | Today spec's "Tomorrow" row (stage line, "Together" or "On your own", the next stage's name). Not in `feedback.txt`: FB 1 only took the dimension label off that card | His reply: both dropped | Already asked in round 3, answered 2026-12-04 |
| `c_fc1cda64c2`: 4 s | Round 3's 8 s, which was ours. FB 23 sets no delay | His note | No |

## Signed off

No section is signed off, in this round or before it. Sections this round changes, which need his
eye once deployed: The program screen, locked form (`ob-program`, §1); First time, and the ask
(`first`, §2); After Did it and Day states (`after`, `states`, §3); The paywall (`offer`, §4).

## Calls made here that the notes do not make

1. The "word in onboarding" of `c_f6e0d92737` is the free block of `c_304ae2d1b2`; nothing else is
   added (§2; design §17 call 46).
2. Done's button section rests at the bottom of a short page (`margin-top: auto`) and follows the
   line on a long one (§3; call 47).
3. The round 3 order (line last) was not kept, though it also fits his words (§3).
4. The soft offer's wait is a CMS number in seconds, 1 to 30, default 4, with 4 s in code as the
   fallback (§4; call 48).
5. The free block's new words change no rule: stage 1 stays free (§1; call 49).
6. The two unchanged threads are resolved on the deploy, not left open (§5).

## Where it lands

| Change | Lab | CMS (`revision`) | Standing docs | App phase (design §15) |
| --- | --- | --- | --- | --- |
| §1 Free block | Copy only, from the export | `programScreen.freeBlock` | D §9, §17 call 49; traceability §6.9 | 4 |
| §2 No intro line | `todayBody`; `first` section; a preset | `position.firstTimeIntro` retired | D §8.6, §12, §17 call 46 | 3 |
| §3 Done's order | `todayBody`; `.r1tail`, `.nextline` | None | D §8.1, §8.3, §17 calls 36, 47 | 3 |
| §4 Soft offer's wait | `softLater`, `SOFT_WAIT`; `LOOP.softOfferWait` | `variants.soft.waitSeconds` = 4 | D §11.3, §17 call 48; M §2.4, §3.1 | 5 |

## As built (2026-12-05)

Commit `aad1c83` on `feat/v1-round4`. As written above; nothing differs.

- **CMS:** the import's dry run planned `paywallPage` (variants) and `todayPage` (position,
  programScreen); applied in one transaction (`lKqDzsYlHtb2ygXHAdVIpx`); a second dry run plans
  nothing. The export's diff is exactly three values: `waitSeconds` 4 added, `firstTimeIntro` gone,
  `freeBlock` reworded.
- **Checks:** 56 rule tests (the soft offer's check now covers `softOfferWait`), the smoke run, the
  studio's parsers, `tsc` and schema validation, `design-gp`'s check, typecheck and build, and
  `check:content` with only its 8 known failures.
- **Looked at:** `program · locked form` and its two siblings, `today.first-time`, every Done still
  in light and the After Did it stills in dark, the live phone on action 1's Done, and For Valentin.
- **Not done:** no deploy, no reply or resolve. `docs/product/specs/today-spec.md` and
  `onboarding-spec.md` are Valentin's and still carry the old lines.

## Ready to send

To run by Calum from the repo root, **after** the lab is deployed (`cd design-gp && npm run build`,
then `vercel deploy --prod --yes` from the worktree root), then pull and commit the record (README
step 8). Each note is what he will now see.

```sh
node design-gp/scripts/feedback.mjs resolve v1-revision c_304ae2d1b2 \
  --note "The free block on the program screen now reads: “Complete 5 actions to get through Stage 1, one a day, at your own pace.”" \
  --ref "round 4 §1, commit aad1c83"

node design-gp/scripts/feedback.mjs resolve v1-revision c_f6e0d92737 \
  --note "The first Today has no intro line now: the card sits right under the tiles. We took your line on the program screen (“one a day, at your own pace”) as the word in onboarding; reopen this if you meant a line of its own." \
  --ref "round 4 §2, commit aad1c83"

node design-gp/scripts/feedback.mjs resolve v1-revision c_351c312ade \
  --note "Tomorrow is one line, with no stage and no “Together”, placed under your note: the Done card, the score, your note, “Next · tomorrow at 9:00”, then One more today and Add a note, which close the page." \
  --ref "round 4 §3, commit aad1c83"

node design-gp/scripts/feedback.mjs resolve v1-revision c_fc1cda64c2 \
  --note "The soft offer now rises after 4 seconds of stillness on the first Done card, half the wait. The number is in the CMS (Paywall, Variants, Soft offer, “Wait (seconds)”), so it can change without a build." \
  --ref "round 4 §4, commit aad1c83"

node design-gp/scripts/feedback.mjs resolve v1-revision c_86b9160025 \
  --note "Nothing is pinned on Done any more, so no button covers “39 → 40”. The buttons are the last thing on the page and you reach them by scrolling when the page is long. We will check it on a phone too." \
  --ref "round 3 §2, round 4 §3"

node design-gp/scripts/feedback.mjs resolve v1-revision c_b06f33abda \
  --note "Tap the time and type it on the number pad, on the 24-hour clock: “730” is 7:30, “1830” is 18:30. The same on Later today's Custom and the Me tab's two times." \
  --ref "round 2, design §10.2"

node design-gp/scripts/feedback.mjs pull v1-revision
```

No reply is needed: nothing in this round is a question.
