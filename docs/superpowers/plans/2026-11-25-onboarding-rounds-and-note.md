# Onboarding Rounds and the Sealed Note Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The quiz's scored middle becomes six rounds (one dimension each: a plate, a hand of two cards, a token flown into a tray that replaces the progress bar), the open-text question becomes a note the player can seal, the tray's tokens become the score rows on results, and the sealed note comes back, unopened until the player opens it, at their first program's finale.

**Architecture:** Rounds are authored in Sanity (`quizStep.layout: "round"` + `dimension`) and annotated by `flattenSteps` (`FlatStep.round`). A pure `rounds.ts` derives the tray (`trayFor`) and the content rules (`checkRounds`). The tray lives in the onboarding HUD, written only by the wizard (as the bar's progress was). Tokens travel through the existing carry system, extended with a layer above the HUD, an ease-out flight, a stagger, a pre-flight hold and a snap. Every timing is a pure pose function (worklet-safe, `.check.mjs`-covered) fed by constants in a new import-free `motion-rounds.ts` that `Motion` spreads in. The note is stored on `profiles` and read back by its own query.

**Tech Stack:** Expo SDK 56 / RN 0.85 / React 19 (React Compiler), Reanimated + worklets, NativeWind, `@tanstack/react-query` v5, Supabase (Postgres + RLS), Sanity v5 Studio, `node --test` `.check.mjs` checks (no test framework, by design).

**Spec:** `docs/superpowers/specs/2026-11-25-onboarding-rounds-and-note-design.md` (read it with this plan; section numbers below are the spec's). The flow sheet `docs/design/ledge/feel/flows/onboarding.md` stays the source for everything the spec does not change. The lab, `docs/design/ledge/onboarding-lab.html`, draws the tray, plate, hand, note and envelope.

## Precondition (owner)

The spec builds on Ledge v2 Phase 4 **and** the 2026-11-24/25 motion-parity work, both still **uncommitted** on `feat/ledge-v2` (34 modified files, see `docs/superpowers/handovers/2026-11-24-ledge-v2-motion-parity.md`). Before Task 1, that work is committed (the owner's call, and their commit). Build on `feat/ledge-v2` in place: no worktree (this repo's rule).

## Decisions this plan makes (the spec leaves them open or contradicts itself)

1. **The note is optional** (spec §12 call 4; its §11 open question). `validateAnswer` returns null for the `isOpenText` question. Raise it with the owner at handoff; if they say "required", Task 9's footer loses "Skip" and nothing else changes.
2. **The tray's contents are the wizard's; the step only says whether it shows.** §5 says both "`showBar` becomes `tray: {filled, now}`" and "the wizard stays its only writer". The second matches the shipped pattern (steps publish `showBar`, the wizard writes `progress`), so: `StepHud.showBar` → `showTray: boolean`, `barLeaves` → `trayLeaves`, and the host holds `tray: TrayState` written by the wizard.
3. **Back from results to the note arrives in the writing state, text intact** (same rule as §6.9's relaunch: the sealed flag is never persisted).
4. **The note's seal time** lives in the answers blob as `openTextAt` (ISO string), beside `openText`. Skip clears it.
5. **"First completed program"** = the user has exactly one `user_programs` row with `status = 'completed'` when the finale plays (the column is `status`, value `'completed'`, from `20260521000001_initial_schema.sql`).
6. **The finale shows the note only if it was fetched by the time `ProgramEnd` mounts** (so its space is reserved from mount, §6.7). A later arrival is ignored this time.
7. **The envelope "slides under the top card"** (§6.6) as: it flies to the deck's centre, shrinking to the deck card's size, and fades out over its last 120 ms. Flights draw above the table, so a true z-tuck is not available without restructuring the deck.
8. **Back across rounds: the 250 ms cap is on the round's extras** (token back to the plate, ring, plate cross-fade), which is what acceptance 4 measures. The cards keep the shipped `undraw` / `unthrow`, as §6.4 names them.
9. **Back while sealed** goes through a new optional `StepHud.onBack`: when a step publishes one, the scene's back icon and Android back call it instead of the wizard's. Only the sealed note publishes it.

## Global Constraints

- Lint and typecheck stay at **zero errors and zero warnings**; `npm run check` stays green.
- No literal durations, springs or distances in components: every value comes from `Motion` (`src/constants/motion.ts`).
- Kebab-case files, `@/` aliases, NativeWind classes with dark variants; inline styles only in worklets.
- Hooks before any early return; never resolve a component into a render-scoped variable.
- Pure modules loaded by a `.check.mjs` use only relative imports and `import type` (Node cannot resolve `@/`).
- Haptics: `select` on a pick, `tap` on buttons, **nothing on arrivals** (token landings, the seal's contact, the envelope's arrival). Opening the note is a press: `tap`.
- Reduce Motion: same end states; card moves are the shipped 100 ms fades; nothing flies; no pops (§6.8).
- Input rule (§6): a touch-down during a move snaps every running move, flights included. A touch on an incoming card's option past halfway (≥ 120 ms into a turn, ≥ 385 ms into a draw) also selects it; earlier, it only snaps.
- Copy is drafted in Sanity with `Copy` fallbacks. No string names a day number; nothing uses "Kept".
- **Privacy:** the note never enters a notification, share image, analytics payload, log or error report.
- `database.ts` is hand-written: generate to a temp file, diff, hand-apply.
- Writes to the live Sanity dataset or a remote Supabase need the owner's go-ahead at the time.

## Review Focus

1. **A touch while a token is in the air** (round end, or the tray-to-rows exchange). Expected: the token is in its socket/row at once, its pop does not replay, the next card is live. Owned by Task 5 (carry snap) and Task 8 (wizard wiring); device step in Task 8.
2. **Back pressed mid round-end flight** (token still flying to socket *n*). Expected: socket *n* ends empty with no ring, token *n* is on the plate, no orphaned hold leaves a socket invisible later. Task 8, device step.
3. **Relaunch on round *n* card 2.** Expected: tray filled to *n*−1 with the ring on *n*, no pops, card 2 at the front with no peek. Pure test in Task 1 (`trayFor` at card 2), device step in Task 7.
4. **A note of only spaces or newlines.** Expected: footer stays "Skip", Skip stores `null`, no envelope ever. Pure tests in Task 6 (`noteFooter`, `noteFields`).
5. **The note's query is slow or fails at the finale.** Expected: the finale plays as shipped, CTA on its cue, no envelope, no reflow. Pure test in Task 11 (`noteForFinale`), device step there.

---

### Task 1: Rounds in the content model and the flat list

**Files:**
- Modify: `good-partner/src/utils/sanity/types/onboarding.ts` (`QuizStep`), `good-partner/src/utils/sanity/types/app-config.ts` (`AppDimension`)
- Modify: `good-partner/src/utils/sanity/queries/onboarding.ts` (quizStep projection), `good-partner/src/utils/sanity/queries/app-config.ts` (`dimensions[]` projection)
- Modify: `good-partner/src/components/onboarding/flatten-steps.ts`, `flatten-steps.check.mjs`
- Create: `good-partner/src/components/onboarding/rounds.ts`, `rounds.check.mjs`
- Modify: `good-partner/scripts/content.check.mjs`
- Modify: `studio-gp/schemaTypes/onboarding/quizStep.ts`, `studio-gp/schemaTypes/appConfig/config.ts`

**Interfaces:**
- Produces:
  - `QuizStep.layout?: "cards" | "round"`, `QuizStep.dimension?: string`; `AppDimension.summary?: string`.
  - `FlatStep.round?: RoundPos` where `type RoundPos = { index: number; card: number; of: number; dimension: string }` (`index` 0-based round number in flow order, `card` 0-based within the round, `of` cards in the round).
  - `rounds.ts`: `type TrayState = { filled: number; now: number | null }`; `trayFor(steps: FlatStep[], at: number): TrayState | null`; `roundEndAt(from: FlatStep, to: FlatStep): number | null`; `doneBefore(steps: FlatStep[], at: number): number | null`; `checkRounds(steps: OnboardingStep[], dimensions: { id: string; summary?: string }[]): string[]`.

- [ ] **Step 1: Write the failing tests**

In `flatten-steps.check.mjs` add (using a `round(key, dim, qKeys, extra)` fixture = `quiz(...)` with `layout: 'round', dimension: dim`):
```js
test('a round step flattens to one step per question, each knowing its place', () => {
  const flat = flattenSteps([round('r1', 'presence', ['p1', 'p2']), round('r2', 'expression', ['e1', 'e2'])], true)
  assert.deepEqual(flat.map(getStepId), ['r1:p1', 'r1:p2', 'r2:e1', 'r2:e2'])
  assert.deepEqual(flat.map((s) => s.round), [
    { index: 0, card: 0, of: 2, dimension: 'presence' },
    { index: 0, card: 1, of: 2, dimension: 'presence' },
    { index: 1, card: 0, of: 2, dimension: 'expression' },
    { index: 1, card: 1, of: 2, dimension: 'expression' },
  ])
})
test('a round with a preamble keeps it, and the preamble is not a round card', ...)   // ids ['r1:preamble','r1:p1','r1:p2'], preamble.round === undefined
test('cards steps carry no round', ...)                                               // quiz('q1',['a']) → round undefined
```
In `rounds.check.mjs` (flow fixture: `rel` cards step [3 qs] + round 1 with preamble + rounds 2–6 + `tail` cards step [blind, note] + results):
```js
test('the tray is six empty sockets with no ring before round 1', () => {
  for (const at of [0, 1, 2, 3 /* preamble */]) assert.deepEqual(trayFor(flat, at), { filled: 0, now: null })
})
test('on a round the ring is on it and earlier rounds are filled', () => {
  assert.deepEqual(trayFor(flat, idOf('r1:p1')), { filled: 0, now: 0 })
  assert.deepEqual(trayFor(flat, idOf('r4:c2')), { filled: 3, now: 3 })   // relaunch on card 2: Review Focus 3
})
test('after round 6 the tray is full with no ring', () => assert.deepEqual(trayFor(flat, idOf('tail:blind')), { filled: 6, now: null }))
test('no tray off the quiz', () => { assert.equal(trayFor(flat, idOf('results:scores')), null); assert.equal(trayFor(flat, 0 /* welcome when present */), null) })
test('roundEndAt: the last card of round n into anything next is round n', () => {
  assert.equal(roundEndAt(step('r2:e2'), step('r3:c1')), 1)
  assert.equal(roundEndAt(step('r6:x2'), step('tail:blind')), 5)
  assert.equal(roundEndAt(step('r2:e1'), step('r2:e2')), null)
})
test('doneBefore names the round just finished, for the plate/blind-spot label', () => {
  assert.equal(doneBefore(flat, idOf('r1:p1')), null); assert.equal(doneBefore(flat, idOf('r2:e1')), 0)
  assert.equal(doneBefore(flat, idOf('tail:blind')), 5); assert.equal(doneBefore(flat, idOf('r2:e2')), null)
})
test('checkRounds passes a good flow and names each broken round', () => {
  assert.deepEqual(checkRounds(flow, DIMS), [])
  const bad = withQuestionDimension(flow, 'r3', 1, 'presence')
  assert.match(checkRounds(bad, DIMS).join('\n'), /round "r3".*curiosity/)        // acceptance 14
  // also: a round with 1 or 3 scored questions; two rounds of one dimension; a missing dimension;
  // rounds not consecutive; rounds out of config order; an isOpenText not the last question before
  // the results step; two isOpenText questions; a dimension with no summary (pass dims as objects)
})
```

- [ ] **Step 2: Run to see them fail**

Run: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/flatten-steps.check.mjs src/components/onboarding/rounds.check.mjs`
Expected: FAIL (`round` undefined; `rounds.ts` not found).

- [ ] **Step 3: Implement**

- `flattenSteps`: for a `layout === "round"` quizStep, number rounds in flow order and set `round` on each question step (not on the preamble). `getStepId` and `resolveSavedStep` do not change.
- `rounds.ts` (import-free apart from `import type`): `trayFor` returns null for any non-`quizStep`; `filled` = rounds whose last card is before `at`; `now` = `steps[at].round?.index ?? null`. `roundEndAt` = `from.round` when `from.round.card === from.round.of - 1` and `to` is a different step, else null. `doneBefore(steps, at)` = the round index just finished when `steps[at]` is the first step after a round's last card, else null. `checkRounds` implements §8's four rules plus "in config order" (§3), each message naming the round's `_key` and its dimension.
- Types and GROQ: add `layout, dimension` to the quizStep projection; `summary` to `dimensions[]`.
- Studio: `quizStep` gets `layout` (string, list `cards`/`round`, initial `cards`) and `dimension` (string, list of the six ids, `hidden: ({parent}) => parent?.layout !== 'round'`, required when round via custom validation). Config dimension object gets `summary` (string, `Rule.max(40)`, description "The round's one line under the dimension name").
- `content.check.mjs`: import `checkRounds` from `../src/components/onboarding/rounds.ts` and `check()` each message. Keep the existing "exactly 1 open-text question" check.

- [ ] **Step 4: Run to see them pass**

Run: `npm run check && npm run typecheck && npm run lint` (from `good-partner/`), and `npx tsc --noEmit` in `studio-gp/`.
Expected: all green. (`check:content` fails against live content until Task 2 re-authors it; that is expected here.)

- [ ] **Step 5: Commit**

```bash
git add good-partner/src/utils/sanity good-partner/src/components/onboarding/flatten-steps.* good-partner/src/components/onboarding/rounds.* good-partner/scripts/content.check.mjs studio-gp/schemaTypes
git commit -m "feat(onboarding): rounds in the content model, the flat list and check:content"
```

---

### Task 2: Copy fields and the content re-author

**Files:**
- Modify: `studio-gp/schemaTypes/onboarding/onboardingFlow.ts` (`quizMessages`), `studio-gp/schemaTypes/pages/today/todayPage.ts`
- Modify: `good-partner/src/utils/sanity/queries/onboarding.ts` (`quizMessages`), `good-partner/src/utils/sanity/types/onboarding.ts`, `good-partner/src/utils/sanity/queries/pages.ts`, `good-partner/src/utils/sanity/types/pages.ts`, `good-partner/src/constants/copy.ts`
- Create: `studio-gp/scripts/author-rounds-plan.ts`, `studio-gp/scripts/author-rounds-plan.check.mjs`, `studio-gp/scripts/author-rounds.ts`

**Interfaces:**
- Produces: `quizMessages` fields and `Copy.quiz` fallbacks `noteSkip` "Skip", `noteSeal` "Seal it", `noteCounter` "{n} left", `noteSealedTitle` "Sealed", `noteEnvelope` "Opens on your last day", `noteNext` "See what we found", `trayA11y` "{done} of 6 rounds done", `trayDone` "{dimension} done"; today page `finaleNoteOpen` "Open your note", `finaleNoteOverline` "You wrote this on {date}" (with `Copy` fallbacks beside `finaleBookCaption`, read in `celebration-host.tsx`'s copy merge).
- Produces: `planRounds(flow, dimensions): { steps: unknown[]; summaries: Record<string, string> }` — pure.

- [ ] **Step 1: Write the failing test** — `author-rounds-plan.check.mjs` with a fixture of the live shape (3-question relationship step, one quizStep holding preamble + 12 scored `select_one` questions two per dimension in any order + blind spot + open text, then results):
```js
test('the scored step becomes six rounds in config order, then a cards step for the tail', () => {
  const { steps } = planRounds(flow, DIMS)
  const rounds = steps.filter((s) => s.layout === 'round')
  assert.deepEqual(rounds.map((s) => s.dimension), DIMS.map((d) => d.id))
  assert.ok(rounds.every((s) => s.questions.length === 2 && s.questions.every((q) => q.dimension === s.dimension)))
  assert.equal(rounds[0].showPreamble, true); assert.ok(rounds[0].preamble)
  assert.ok(rounds.slice(1).every((s) => !s.preamble && s.showPreamble === false))
  const tail = steps[steps.indexOf(rounds[5]) + 1]
  assert.deepEqual(tail.questions.map((q) => q.isBlindSpot ? 'blind' : q.isOpenText ? 'note' : 'other'), ['blind', 'note'])
})
test('every question key survives, and nothing else in the flow moves', ...)   // keys before === keys after; welcome/results/etc. deep-equal
test('each new step has a fresh unique _key', ...)
test('summaries come from the lab lines and fit 40 characters', ...)          // LINES from onboarding-lab.js, all ≤ 40
test('a flow already in rounds is returned unchanged', ...)                    // idempotent
```

- [ ] **Step 2: Run it to fail** — `cd studio-gp && node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/author-rounds-plan.check.mjs` → FAIL (module missing).

- [ ] **Step 3: Implement** `planRounds` (pure; `_key` via an injected `newKey()` so the check is deterministic) and `author-rounds.ts`, modelled on `import-library-v4.ts`: reads the `onboardingFlow` and `config` documents, prints a diff of the step list and summaries, and only with `--write` patches both (one transaction). Add the copy fields to schema, GROQ, types and `Copy`.

- [ ] **Step 4: Run it to pass**, then `npm run typecheck && npm run lint && npm run check` in `good-partner/`.

- [ ] **Step 5: Re-author the dataset (owner go-ahead).** Run `bun scripts/author-rounds.ts` (dry run), show the owner the diff, and on their go run it with `--write`. Then `cd ../good-partner && npm run check:content`. Expected: PASS, including Task 1's round rules.

- [ ] **Step 6: Commit**

```bash
git add studio-gp good-partner/src/utils/sanity good-partner/src/constants/copy.ts
git commit -m "feat(content): note and tray copy, and the six-round re-author script"
```

---

### Task 3: The turn, and when an incoming card takes a pick

**Files:**
- Modify: `good-partner/src/components/onboarding/step-transition.ts`, `step-transition.check.mjs`

**Interfaces:**
- Consumes: `FlatStep.round` (Task 1).
- Produces:
  - `StepShape` gains `round?: { index: number; card: number }`.
  - `Transition` gains `"turn" | "unturn"`; `LayerMove` gains `"turn-out" | "turn-in" | "unturn-out" | "unturn-in"`.
  - `type TurnShape = { outMs: number; inMs: number; backOutMs: number; backInMs: number; x: number; y: number; rz: number; peek: { x: number; y: number; rz: number } }`.
  - `turnPose(move: "turn-out" | "turn-in" | "unturn-out" | "unturn-in", t: number, s: TurnShape, ease: { in: Bezier; out: Bezier; inOut: Bezier }): { x: number; y: number; rz: number; opacity: number }` (worklet).
  - `transitionMs` takes `turnMs` and `unturnMs` too.
  - `takesPick(transition: Transition, t: number, live: { turn: number; draw: number }): boolean`.

- [ ] **Step 1: Write the failing tests**
```js
const r = (index, card) => ({ type: 'quizStep', round: { index, card } })
test('card to card in one round is the turn, and back is the unturn', () => {
  assert.equal(transitionFor(r(2, 0), r(2, 1), 'forward'), 'turn')
  assert.equal(transitionFor(r(2, 1), r(2, 0), 'back'), 'unturn')
})
test('across rounds it stays the deck', () => {
  assert.equal(transitionFor(r(2, 1), r(3, 0), 'forward'), 'deck')
  assert.equal(transitionFor(r(3, 0), r(2, 1), 'back'), 'deck')
})
test('layer moves for the turn', () => {
  assert.deepEqual(layerMoves('turn', 'forward'), { out: 'turn-out', in: 'turn-in' })
  assert.deepEqual(layerMoves('unturn', 'back'), { out: 'unturn-out', in: 'unturn-in' })
})
const TURN = { outMs: 180, inMs: 240, backOutMs: 200, backInMs: 240, x: -54, y: 22, rz: -6, peek: { x: 7, y: 10, rz: 2.2 } }
test('turn poses start and end where §6.2 and §6.4 put them', () => {
  assert.deepEqual(turnPose('turn-in', 0, TURN, E), { x: 7, y: 10, rz: 2.2, opacity: 1 })
  assert.deepEqual(turnPose('turn-in', 240, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
  assert.deepEqual(turnPose('turn-out', 180, TURN, E), { x: -54, y: 22, rz: -6, opacity: 0 })
  assert.deepEqual(turnPose('unturn-out', 200, TURN, E), { x: 7, y: 10, rz: 2.2, opacity: 1 })
  assert.deepEqual(turnPose('unturn-in', 0, TURN, E), { x: -54, y: 22, rz: -6, opacity: 0 })
  assert.deepEqual(turnPose('unturn-in', 240, TURN, E), { x: 0, y: 0, rz: 0, opacity: 1 })
})
test('a pick lands only past halfway', () => {
  const L = { turn: 120, draw: 385 }
  assert.equal(takesPick('turn', 119, L), false); assert.equal(takesPick('turn', 120, L), true)
  assert.equal(takesPick('deck', 384, L), false); assert.equal(takesPick('deck', 385, L), true)
  assert.equal(takesPick('draw', 385, L), true); assert.equal(takesPick('pan', 0, L), true)
})
test('the turn is the clip length §6.2 budgets', () => assert.equal(transitionMs('turn', { ...MS, turnMs: 240, unturnMs: 240 }), 240))
```
(`E` = the three beziers as literals; `MS` = the existing literal shape.)

- [ ] **Step 2: Run it to fail** — `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/onboarding/step-transition.check.mjs` → FAIL.

- [ ] **Step 3: Implement.** In `transitionFor`, test "same round, card to card" before the existing card-to-card `deck` rule. `turn-out` eases in, `turn-in` and `unturn-in` ease out, `unturn-out` eases in-out (spec §6.2, §6.4). `wizard.tsx`'s `shapeOf` passes `round` through. `takesPick` is true for any transition other than `turn`/`deck`/`draw`/`unthrow`. Add `turnMs` and `unturnMs` (both 240, as literals until Task 4 names them) to the wizard's `MOVE_MS` so typecheck stays green.

- [ ] **Step 4: Run it to pass**, plus `npm run typecheck`.

- [ ] **Step 5: Commit** — `git commit -m "feat(onboarding): the turn between a round's two cards"`

---

### Task 4: The round, seal and note-return numbers, and their poses

**Files:**
- Create: `good-partner/src/constants/motion-rounds.ts` (no imports)
- Modify: `good-partner/src/constants/motion.ts` (spread them in; `reveal` changes)
- Create: `good-partner/src/components/table/note-pose.ts`, `note-pose.check.mjs`, `good-partner/src/components/table/landing.check.mjs`

**Interfaces:**
- Produces (in `motion-rounds.ts`, exposed as `Motion.table.turn`, `Motion.table.round`, `Motion.table.trayToRows`, `Motion.table.trayLeave`, `Motion.note`):
  - `TURN` (Task 3's shape, values as its test) plus `live: { turn: 120, draw: 385 }`.
  - `ROUND = { throwMs: 200, flight: { full: 380, low: 280 }, lift: { full: 28, low: 16 }, popFrom: 0.55, pop: { full: { damping: 25, stiffness: 1000, mass: 1 }, low: { damping: 35, stiffness: 1000, mass: 1 } }, plate: { riseAt: 240, riseMs: 240, rise: 10, textOutMs: 150 }, ring: { at: 240, ms: 150 }, back: { ms: 250, tokenOut: 150, tokenIn: [100, 250] } }`.
  - `TRAY_TO_ROWS = { at: 450, ms: 420, lift: 24, apart: 60 }`; `TRAY_LEAVE = { at: 750, ms: 260, lift: 14 }`.
  - `NOTE = { max: 160, counterAt: 130, tilt: -1.2, straightenMs: 150, labelFadeMs: 150, seal: {...}, exchange: { ms: 360, fadeFrom: 240, rz: 9, giveAt: 360 }, arrive: { at: 540, ms: 320, dx: 40, dy: 40, rz: -6 }, open: {...} }` with `seal` (ending at `end: 860`) and `open` (ending at `end: 660`) holding every time in §6.5/§6.7's tables.
  - `Motion.reveal` becomes `{ barsAt: 870, washAt: 1470, starAfter: 100, rowApart: 60 }` (`staggerCap` removed).
  - `Motion.table.barLeave` removed (replaced by `trayLeave`).
- Produces (in `note-pose.ts`, worklets, shapes passed in):
  - `type EnvelopePose = { opacity: number; x: number; y: number; rz: number; scale: number; flap: number /* -1 open … 1 shut */; disc: { opacity: number; y: number; press: number /* 0 up … 1 down */ }; label: number }`
  - `sealPose(t: number, s: SealShape): { card: { scale: number; opacity: number; text: number; rz: number }; heading: { opacity: number; x: number }; envelope: EnvelopePose; titleAt: number }`
  - `exchangePose(t: number, s: ExchangeShape, to: { dx: number; dy: number; scale: number }): EnvelopePose`
  - `arrivePose(t: number, s: ArriveShape): EnvelopePose`
  - `openPose(t: number, s: OpenShape): { envelope: EnvelopePose; note: { y: number; scale: number; rz: number; opacity: number } }`

- [ ] **Step 1: Write the failing tests**

`landing.check.mjs` (imports `ROUND` from `motion-rounds.ts`, `springAt` from `deal-pose.ts`; sample every 1 ms over 1500 ms of `from + (1 - from) * springAt(spring, ms)`):
```js
test('rounds 1 and 6 land with a peak between 1.09 and 1.12', () => { const p = peak(ROUND.pop.full); assert.ok(p >= 1.09 && p <= 1.12, p) })
test('rounds 2-5 land at 1.06 or less', () => assert.ok(peak(ROUND.pop.low) <= 1.06))
test('both settle within 5% by 180 ms after landing', () => { assert.ok(settleMs(ROUND.pop.full) <= 180); assert.ok(settleMs(ROUND.pop.low) <= 180) })
test('the tray leaves after the last token departs', () => assert.equal(TRAY_LEAVE.at, TRAY_TO_ROWS.at + 5 * TRAY_TO_ROWS.apart))
test('bar i starts as token i lands', () => assert.equal(TRAY_TO_ROWS.at + TRAY_TO_ROWS.ms, 870 /* Motion.reveal.barsAt */))
```
(Measured on the analytic model: full {25, 1000} peaks 1.116 and settles at 150 ms; low {35, 1000} peaks 1.056, settles at 135 ms. The spec's peaks are targets to re-measure on device, §6.3.)

`note-pose.check.mjs` — the §6.5 and §6.7 tables at their key frames:
```js
test('the seal: folded by 220, flap shut by 360, disc up and still 510, pressed in at 600, turned and labelled by 860', () => {
  assert.equal(sealPose(0, S).card.scale, 1); assert.equal(sealPose(160, S).card.text, 0)
  assert.equal(sealPose(220, S).envelope.flap, -1); assert.equal(sealPose(360, S).envelope.flap, 1)
  assert.deepEqual(pick(sealPose(510, S).envelope.disc), { opacity: 1, press: 0 })
  assert.equal(sealPose(600, S).envelope.disc.press, 1); assert.equal(sealPose(860, S).envelope.disc.press, 1)  // stays down
  assert.equal(sealPose(860, S).envelope.rz, -6); assert.equal(sealPose(850, S).envelope.label, 1); assert.equal(sealPose(700, S).envelope.label, 0)
  assert.equal(sealPose(860, S).titleAt, 760)
})
test('the exchange: at the deck, deck-sized, turned 9 and gone by 360', ...)   // exchangePose(360).opacity 0, rz 9, scale = to.scale; opacity 1 at 240
test('the arrival slides 40 down-right and straightens in 320', ...)           // arrivePose(0) x -40,y -40,rz -6,opacity 0 → (320) 0,0,0,1, disc up, label 1
test('opening: press, break, flap, note out by 660', ...)                      // disc.press 1 at 0–90; disc opacity 0 by 210; flap -1 by 300; note y 0, scale 1, rz 1.6 at 660; envelope opacity 0 at 500
test('everything is at rest past its end', ...)                                // each pose at end+1000 equals its end
```

- [ ] **Step 2: Run them to fail** — `npm run check` → FAIL (modules missing).

- [ ] **Step 3: Implement** the constants and poses (piecewise on `bezierAt`, like `throwPose`). Update `ScoreRows` to `Motion.reveal.rowApart * index` with no cap (it is the one reader of `staggerCap`; per-row timing is otherwise unchanged until Task 10).

- [ ] **Step 4: Run to pass** — `npm run check && npm run typecheck && npm run lint`.

- [ ] **Step 5: Commit** — `git commit -m "feat(motion): round landings, the seal and the note's return as pure poses"`

---

### Task 5: Carry — above the HUD, ease-out, staggered, held and snappable

**Files:**
- Modify: `good-partner/src/components/stage/carry.tsx`, `good-partner/src/components/stage/stage.tsx`

**Interfaces:**
- Produces:
  - `CarrySpec` and `CarryBetween` gain `layer?: "table" | "hud"` (default `"table"`) and `easing?: "inOut" | "out"` (default `"inOut"`, travel only; height stays the sine).
  - `CarryBetween` gains `apart?: number`: name *i* starts `apart · i` ms after the call (each measured when it starts).
  - `useCarryHold(): (keys: readonly { scope: string; name: string }[]) => () => void` — hides those slots now; the returned release un-hides any still held. A flight ending also clears its keys (same set), so release after `await carryBetween(...)` is a safe no-op.
  - `useCarrySnap(): () => void` — lands every flight in the air on this frame (their `land` runs once).
  - `CarryFlights` takes `layer: "table" | "hud"`; `Stage` renders `<CarryFlights layer="hud" />` after the top HUD (the existing one becomes `layer="table"`).
  - `CarrySlot.onShow` keeps its meaning: it fires when the slot stops being hidden for any reason.

- [ ] **Step 1: Implement.** Flights carry their `layer`; `CarryFlights` filters by it. Snap: each `FlightView` registers a `snap` that sets `q` and `u` to 1 (cancelling the timings); the provider keeps them in a ref. A `hud` flight's `to` box is not passed through the stage's `toRest` (the HUD is outside the camera); a `hud` flight's `from` still is when it comes from a scope with a `ScopeFrame`.

- [ ] **Step 2: Verify nothing shipped changed.** `npm run typecheck && npm run lint && npm run check` → green. In the emulator's UI gallery (`scripts/motion/emu.sh`, handover §"Without the owner"): `onboarding.resultsStep.scores` → program pan still carries the tokens with the rim; the program card still shelves into the deck.

- [ ] **Step 3: Commit** — `git commit -m "feat(carry): a HUD layer, ease-out travel, stagger, holds and snap"`

---

### Task 6: The note's data — storage, write path, read path

**Files:**
- Create: `supabase/migrations/20261125000001_onboarding_note.sql`
- Modify: `good-partner/src/utils/supabase/types/database.ts`
- Create: `good-partner/src/utils/onboarding/note.ts`, `note.check.mjs`
- Modify: `good-partner/src/utils/supabase/api/onboarding.ts`
- Create: `good-partner/src/utils/supabase/api/onboarding-note.ts`, `good-partner/src/hooks/use-onboarding-note.ts`
- Modify: `good-partner/src/utils/analytics/redact.ts`, `redact.check.mjs`; `supabase/loop_smoke_test.sql`

**Interfaces:**
- Produces (`note.ts`, pure): `NOTE_AT_KEY = "openTextAt"`; `noteFooter(text: string, sealed: boolean): "skip" | "seal" | "next"`; `noteCounter(text: string, max: number, from: number): number | null`; `noteFields(answers: Record<string, unknown>): { onboarding_note: string | null; onboarding_note_at: string | null }`; `type OnboardingNote = { text: string; sealedAt: string; openedAt: string | null; firstProgram: boolean }`; `noteForFinale(note: OnboardingNote | null | undefined): OnboardingNote | null`.
- Produces (API/hook): `fetchOnboardingNote(userId: string): Promise<OnboardingNote | null>`; `markNoteOpened(userId: string): Promise<void>`; `onboardingNoteQueryKey = ["onboarding-note"] as const`; `useOnboardingNote(enabled: boolean): { data: OnboardingNote | null | undefined }`.

- [ ] **Step 1: Write the failing tests** — `note.check.mjs`:
```js
test('the footer follows the field', () => {
  assert.equal(noteFooter('', false), 'skip'); assert.equal(noteFooter('  \n ', false), 'skip')   // Review Focus 4
  assert.equal(noteFooter('we laugh less', false), 'seal'); assert.equal(noteFooter('we laugh less', true), 'next')
})
test('the counter appears at 130 and counts down to 160', () => {
  assert.equal(noteCounter('x'.repeat(129), 160, 130), null); assert.equal(noteCounter('x'.repeat(130), 160, 130), 30)
  assert.equal(noteCounter('x'.repeat(160), 160, 130), 0)
})
test('noteFields stores the note, trimmed, with its seal time', () => {
  assert.deepEqual(noteFields({ openText: ' we laugh less ', openTextAt: '2026-11-25T10:00:00Z' }), { onboarding_note: 'we laugh less', onboarding_note_at: '2026-11-25T10:00:00Z' })
})
test('a skipped or blank note stores nothing, whatever time is left over', () => {
  for (const openText of [undefined, null, '', '   ']) assert.deepEqual(noteFields({ openText, openTextAt: '2026-11-25T10:00:00Z' }), { onboarding_note: null, onboarding_note_at: null })
})
test('a note with no seal time is not stored (it was never sealed)', () => assert.deepEqual(noteFields({ openText: 'x' }), { onboarding_note: null, onboarding_note_at: null }))
test('the finale shows only an unopened note on the first program', () => {
  const n = { text: 'x', sealedAt: 't', openedAt: null, firstProgram: true }
  assert.equal(noteForFinale(n), n); assert.equal(noteForFinale(undefined), null)               // Review Focus 5: not resolved yet
  assert.equal(noteForFinale({ ...n, firstProgram: false }), null); assert.equal(noteForFinale({ ...n, openedAt: 't' }), null)
})
```
`redact.check.mjs`: a payload with `onboarding_note` and `note` keys comes out without them.

- [ ] **Step 2: Run to fail** — `npm run check` → FAIL.

- [ ] **Step 3: Implement.**
- Migration: `alter table public.profiles add column onboarding_note text, add column onboarding_note_at timestamptz, add column onboarding_note_opened_at timestamptz;` plus `check (onboarding_note is null or char_length(onboarding_note) <= 160)`. RLS is row-level and already owner-only; add no policy.
- `database.ts`: run `supabase gen types typescript --local > $SCRATCH/db.ts`, diff, hand-apply the three columns to `profiles` Row/Insert/Update.
- `saveOnboardingResults` gains `note` and writes `noteFields(answers)` (both callers already pass the answers blob; the account step and the bridge's commit both reach it).
- `fetchOnboardingNote`: one select of the three columns from `profiles`, one `count` (head) of the user's `user_programs` with `status = 'completed'`; null when there is no note. `markNoteOpened`: update `onboarding_note_opened_at = now` where it is null.
- `useOnboardingNote(enabled)`: `useQuery({ queryKey, queryFn, enabled, staleTime: 0 })` with the user id from `useAuth`. Not part of any profile shape; the app has no query persister, keep it that way for this key.
- `redact.ts`: add `note` to the free-text key pattern.
- `loop_smoke_test.sql`: user 2 selecting user 1's `onboarding_note` gets no row; user 1 can update their own.

- [ ] **Step 4: Run to pass** — `npm run check && npm run typecheck && npm run lint`; from the repo root `supabase db reset`, then `cd good-partner && npm run check:db` → PASS.

- [ ] **Step 5: Commit** — `git commit -m "feat(note): store the sealed note on the profile and read it back"`

---

### Task 7: The tray replaces the bar

**Files:**
- Create: `good-partner/src/components/ui/tray.tsx`
- Modify: `good-partner/src/components/onboarding/step-hud.tsx`, `good-partner/src/components/scenes/onboarding-scene.tsx`, `good-partner/src/components/onboarding/wizard.tsx`, every step's `useStepHud` call (`welcome`, `quiz`, `results`, `program-overview`, `account-creation`, `paywall`, `bridge`), `good-partner/src/components/dev/primitives-gallery.tsx`
- Delete: `good-partner/src/components/ui/quiz-bar.tsx`, `good-partner/src/components/onboarding/quiz-progress-context.ts`

**Interfaces:**
- Consumes: `trayFor`, `TrayState` (Task 1); `Motion.table.round`, `trayLeave` (Task 4); `CarrySlot`, `onShow` (Task 5).
- Produces:
  - `StepHud`: `showTray: boolean`, `trayLeaves?: boolean` (replacing `showBar`, `barLeaves`), and `onBack?: () => void` (Decision 9; published through a ref like `footer.onPress`).
  - `StepHudHost`: `tray: HostTray` and `setTray(t: HostTray): void`, where `type HostTray = TrayState & { landing: number | null }` (replacing `progress`). `useTrayWriter(): (t: HostTray) => void` for the wizard (replacing `useProgressWidth`).
  - `TRAY_SCOPE = "tray"`; `Tray({ tray, dimensions, leaving, a11yLabel }: { tray: HostTray; dimensions: AppDimension[]; leaving: boolean; a11yLabel: string })`. Socket *i* holds `CarrySlot name={"tok:" + dimensions[i].id} scope={TRAY_SCOPE}` with a 28 dp `DimensionToken`; it is drawn when `i < filled`.
  - The landing pop: a socket whose `CarrySlot.onShow` fires while `landing === i` scales from `ROUND.popFrom` on `ROUND.pop.full` when `i` is 0 or 5, else `ROUND.pop.low`; Reduce Motion fades it in over `Motion.reduce.fade` instead.

- [ ] **Step 1: Build the tray.** Pill `bg-card dark:bg-card-dark`, padding 5, gap 6, sockets 28 dp in `bg-track`; the ring (2.5 dp, dashed, lavender `action-face`) on `now`, and also on `landing` until that socket shows (the ring leaves on the landing frame, §6.3). A new `now` fades its ring in from `ROUND.ring.at` over `ROUND.ring.ms`; on the first ring (round 1) over `duration.fast` from 0. A socket that empties (back) fades its token out over `ROUND.back.tokenOut`. `leaving`: fades and lifts `TRAY_LEAVE.lift` from `TRAY_LEAVE.at` over `TRAY_LEAVE.ms` (`easing.in`). Width is natural, left-aligned after the back icon (no `flex-1`). Accessibility: hidden (`no-hide-descendants`, `accessibilityElementsHidden`) while `filled === 0 && now === null`; otherwise one element labelled `a11yLabel` (`trayA11y` filled with `done`).
- [ ] **Step 2: Wire the HUD.** `useStepHud` publishes `showTray`/`trayLeaves`. The scene renders `<Tray>` where `QuizBar` was, with the dimensions it already receives. Quiz steps publish `showTray: true` (preamble and every card, including relationship cards); every other step `false`; results' scores `trayLeaves: true`. `quiz.showProgressBar` is no longer read (leave the field in Sanity; note it in `onboarding.md` later).
- [ ] **Step 3: The wizard writes it.** Replace the `progress-spring` effect with a `useLayoutEffect` on the current step id that calls `setTray({ ...(trayFor(steps, currentStep) ?? last), landing })`, where `landing` is set by Task 8 and otherwise null; when `trayFor` is null (results), keep the last tray so the leaving pill still holds its tokens. A relaunch lands without pops (no `landing`).
- [ ] **Step 4: Verify.** `npm run typecheck && npm run lint && npm run check` → green. Gallery and emulator: relationship cards and the preamble show six empty sockets, no ring, nothing focusable with TalkBack; round 1 card 1 shows the ring on socket 1; a relaunch on round 4 card 2 (kill the app there) shows three filled sockets, the ring on 4, no pop, card 2 in front (Review Focus 3).
- [ ] **Step 5: Commit** — `git commit -m "feat(onboarding): the tray replaces the quiz bar"`

---

### Task 8: Rounds on the table — plate, hand, turn, round end, back

**Files:**
- Create: `good-partner/src/components/onboarding/round-plate.tsx`
- Modify: `good-partner/src/components/table/question-card.tsx`, `good-partner/src/components/onboarding/steps/quiz-step.tsx`, `good-partner/src/components/onboarding/step-motion.tsx`, `good-partner/src/components/onboarding/wizard.tsx`, `good-partner/src/components/onboarding/step-types.ts`, `good-partner/src/components/onboarding/rounds.ts` (+ check)

**Interfaces:**
- Consumes: Tasks 1, 3, 4, 5, 7.
- Produces:
  - `rounds.ts`: `plateCompact(window: { height: number }, fontScale: number): boolean` — true when `height < 700 || fontScale > 1.15`; `plateLabel(p: { done: string | null; name: string; summary: string }, copy: { done: string }): string` — "Presence done. Expression: saying what you feel and need." / "Expression: …" when `done` is null.
  - `StepScreenProps` gains `doneName?: string` (the dimension name of `doneBefore`, for the plate or the blind-spot heading label).
  - `StepMotion` gains `takesPick: () => boolean` (false once for a touch that started before `takesPick(transition, t, Motion.table.turn.live)`; true off the wizard).
  - `QuestionCard` gains `peek?: boolean` (a blank card behind the face at `TURN.peek`, inside the card's own transform so it is drawn with the hand; hidden from accessibility) and `pips?: { n: number; of: number }` (two 14 × 6 bars, filled `action-face` up to `n`, `bg-track` after; `n` fills with `dur-instant` on the turn), and plays `turn-out | turn-in | unturn-out | unturn-in` with `turnPose`.
  - `RoundPlate({ dimension, compact, label, motion })`: token 56 dp (32 compact) in `CarrySlot name={"tok:" + dimension.id}`, name `heading`, summary `caption` muted with `numberOfLines={2}` (omitted when compact), `accessibilityLabel={label}`, `accessible`.

- [ ] **Step 1: Write the failing tests** (in `rounds.check.mjs`):
```js
test('the plate is one line on short screens or large type, decided from both', () => {
  assert.equal(plateCompact({ height: 780 }, 1.15), false)   // the owner's phone keeps the full plate
  assert.equal(plateCompact({ height: 667 }, 1.0), true); assert.equal(plateCompact({ height: 900 }, 1.3), true)
})
test('the plate label carries the round just done', () => {
  assert.equal(plateLabel({ done: 'Presence', name: 'Expression', summary: 'Saying what you feel and need.' }, { done: '{dimension} done' }),
    'Presence done. Expression: Saying what you feel and need.')
  assert.equal(plateLabel({ done: null, name: 'Presence', summary: 'Being here, not just nearby.' }, C), 'Presence: Being here, not just nearby.')
})
```
Run `npm run check` → FAIL; implement both; run → PASS.

- [ ] **Step 2: The round screen.** In `QuizStepScreen`, a step with `round` renders `RoundPlate` above a `QuestionCard` with `peek={round.card < round.of - 1}` and `pips={{ n: round.card + 1, of: round.of }}` (no pips when `of === 1`, §6.9). `compact` is read once with `useState(() => plateCompact(...))` from `useWindowDimensions()` and `PixelRatio.getFontScale()`. The plate's motion, from `useStepMotion()`: incoming on a draw/deck forward → rises `plate.rise` and fades in from `plate.riseAt` over `plate.riseMs` (`ease-out`); incoming on `turn-in`/`unturn-in` → at rest; outgoing on `turn-out`/`unturn-out` → hidden (the incoming one is the same plate in the same place); outgoing on a round end → name and summary fade out over `plate.textOutMs`, the token is hidden by its carry; incoming on a back across rounds → cross-fades in over 150 with its token fading in over `ROUND.back.tokenIn`. On card 1 only, focus goes to the plate on arrival (`AccessibilityInfo.setAccessibilityFocus` after the move), then the question; on card 2, to the question. The first non-round card after round 6 (the blind spot) prefixes its heading's accessibility label with `trayDone` for `doneName`. A pick checks `motion.takesPick()` before `onAnswer`. The last card of a round, outgoing on a round end, throws with `{ ...Motion.table.throw, ms: ROUND.throwMs }` (200 ms, §6.3).
- [ ] **Step 3: The round end (wizard).** In the render-time move detection, compute `landing = roundEndAt(from, here)` for a forward move. In the existing `useLayoutEffect([run])`: when `landing !== null`, `hold([{ scope: TRAY_SCOPE, name: "tok:" + dim }])` and `setTray({ ...tray, landing })`. In a `useEffect([run])` (as the scores-to-program carry): one `requestAnimationFrame`, then `carryBetween({ from: scopeOf(leaving.id), to: TRAY_SCOPE, names: ["tok:" + dim], ms: full ? ROUND.flight.full : ROUND.flight.low, lift: full ? ROUND.lift.full : ROUND.lift.low, layer: "hud", easing: "out" })`, then release and `setTray({ ...tray, landing: null })`. `full` = round index 0 or 5. Cleanup (an unmount, a back) cancels the frame and releases.
- [ ] **Step 4: Touches and back.** The wizard's root `onTouchStart` also calls `useCarrySnap()` and records whether this touch may pick (`takesPick` on the move under way); `StepLayer` passes `takesPick` down. Back from round *n* card 1 to round *n*−1 card 2 is the existing `deck` back (`undraw` / `unthrow`, capped by `Motion.table.round.back.ms` = 250 for the round's extras); `trayFor` empties socket *n*−1 and moves the ring (the tray fades the token out). A back during a round-end flight snaps the flight first (it is a touch), then the tray empties the socket: no hold survives because the hold is released on the carry's settle.
- [ ] **Step 5: Verify.** `npm run typecheck && npm run lint && npm run check` → green. On the phone at ¼× (`t` readout; handover §"How to compare"), record:
  1. Round 1 card 2 pick → token in socket by `t` 380, visible pop; rounds 2–5 by 280, smaller pop; round 6 by 380. No haptic past the pick's `select`. (Acceptance 1)
  2. Card 1 pick → card 2 flat and live by 240, nothing drawn from the deck. (Acceptance 2)
  3. Tap an option of an incoming card at `t` < 120 (turn) → snaps only; ≥ 120 → snaps and selects. (Acceptance 3)
  4. Round 4 card 1 → back → token 3 on the plate, ring on 3, nothing flew, done by 250. (Acceptance 4)
  5. Tap during a round-end flight → token in socket at once, no second pop (Review Focus 1). Back during the flight → socket empty, plate token visible (Review Focus 2); continue forward again → that socket fills normally.
  6. 360 × 780 at font scale 1.15: every round's card 1 shows the full plate with no scroll; emulator at 375 × 667 (`adb shell wm size 750x1334; wm density 320`): one-line plate from the first frame. (Acceptance 10)
  7. TalkBack: no auto-advance; tray silent until round 1, then "{done} of 6 rounds done"; plate announced with "{previous} done"; the peek never focusable. (Acceptance 9)
  8. Reduce Motion: tokens appear in their sockets with a 100 ms fade, the turn is a 100 ms cross-fade. (Acceptance 8, rounds part)
- [ ] **Step 6: Commit** — `git commit -m "feat(onboarding): six rounds on the table — plate, hand, turn and the token's landing"`

---

### Task 9: The note card and the seal

**Files:**
- Create: `good-partner/src/components/ui/envelope.tsx`, `good-partner/src/components/onboarding/note-card.tsx`
- Modify: `good-partner/src/components/onboarding/steps/quiz-step.tsx`, `good-partner/src/components/table/question-card.tsx`

**Interfaces:**
- Consumes: `noteFooter`, `noteCounter`, `NOTE_AT_KEY` (Task 6); `sealPose`, `Motion.note` (Task 4); copy (Task 2).
- Produces:
  - `Envelope({ pose, label }: { pose: SharedValue<EnvelopePose>; label: string })` — 216 × 142 card stock, a darker flap (scaleY = `pose.flap`, origin top), the label, and the seal: a slab disc (46 dp face with the `pair` icon on a 4 dp slab, the app's press material; `press` moves the face down the slab). Shared by the note step and the finale.
  - `QuestionCard` gains `stock?: "card" | "note"` (note: white, lined at 19/34, one squared corner, resting at `NOTE.tilt`); a note card still draws, throws and unthrows like any card.
  - `NoteCard({ value, onChange, placeholder, editable, onFocusChange })` — multiline `TextInput`, `maxLength={NOTE.max}`, text on the lines, no autofocus; straightens to 0° over `straightenMs` on focus (and `field-focus`), back to `tilt` on blur.

- [ ] **Step 1: Writing state.** For the `isOpenText` question, `validateAnswer` returns null. The step renders the heading and a `stock="note"` card holding `NoteCard`; under it, `noteCounter` as "{n} left" when non-null. The footer label is `noteSkip` / `noteSeal` / `noteNext` from `noteFooter(text, sealed)`, cross-faded over `NOTE.labelFadeMs` (the footer is the HUD's: add an optional `labelKey` change cross-fade to the scene's footer `Button`, keyed on the label). Keyboard: wrap the step body in `KeyboardAvoidingView` as `account-creation-step.tsx` does, and scroll the caret line and counter into view on focus; `min-h` 220, 140 when `plateCompact` is true for the window. **Skip:** `onAnswer(question.key, "")`, `onAnswer(NOTE_AT_KEY, null)`, then `onNext()`.
- [ ] **Step 2: The seal.** "Seal it": `Keyboard.dismiss()`, `onAnswer(NOTE_AT_KEY, new Date().toISOString())`, field read-only, local `sealed = true` (footer is "See what we found" on the same render), and a local `useClip` of `NOTE.seal.end` (860) drives `sealPose` for the card, heading, envelope and the "Sealed" title (`content-rise` at `titleAt`). Reduce Motion: a 100 ms cross-fade to the sealed envelope with the disc pressed. A footer press before 860 snaps the clip and runs `onNext()`. Back while sealed (Decision 9: the step publishes `StepHud.onBack` only while `sealed`): `sealed = false`, a 150 ms cross-fade to the writing state, text intact; a second back is the wizard's, to the blind spot. No haptic of its own (`tap` is the footer's).
- [ ] **Step 3: Verify.** `npm run typecheck && npm run lint && npm run check` → green. Phone/emulator:
  1. Empty field → "Skip" → results with no envelope (Acceptance 5); spaces only → still "Skip" (Review Focus 4).
  2. "Seal it" → footer reads "See what we found" and is live on that frame; pressing it at `t` 100 goes straight on. (Acceptance 6)
  3. Keyboard open on 360 × 780 at 1.15 and on 375 × 667: caret line, counter and footer above it. (Acceptance 11)
  4. 160 characters stop input; the counter shows from 130.
  5. Kill on the sealed screen → relaunch → writing state with the text.
- [ ] **Step 4: Commit** — `git commit -m "feat(onboarding): the note card and the seal"`

---

### Task 10: To results — the exchange, then the tokens

**Files:**
- Modify: `good-partner/src/components/onboarding/wizard.tsx`, `good-partner/src/components/onboarding/steps/quiz-step.tsx` (the outgoing envelope), `good-partner/src/components/onboarding/steps/results-step.tsx`, `good-partner/src/components/ui/score-rows.tsx`, `good-partner/src/components/onboarding/step-motion.tsx`

**Interfaces:**
- Consumes: `exchangePose`, `TRAY_TO_ROWS`, `NOTE.exchange` (Task 4); carry `layer`, `apart`, `hold` (Task 5); `TRAY_SCOPE` (Task 7).
- Produces: `StepMotion.exchange?: boolean` — this move is the open-text step to the scores with a sealed note (`answers[NOTE_AT_KEY]` set and `answers.openText` non-blank at the move's start).

- [ ] **Step 1: The exchange.** Outgoing note step with `exchange`: instead of the throw, its envelope plays `exchangePose` on the wizard's `t`, aimed at its own `Deck`'s anchor (measured as `QuestionCard` measures `fromDeck`, scale = `DECK_CARD.w / 216`). Incoming scores with `exchange`: its `Deck` gets `give={{ t: clip.t, at: NOTE.exchange.giveAt }}`. Skip: no envelope, no give.
- [ ] **Step 2: Tokens to rows.** On any forward move into the scores: in the `[run]` layout effect, `hold` the six `tok:*` slots in the scores' scope; in the effect, `carryBetween({ from: TRAY_SCOPE, to: scopeOf(shown.id), names, ms: TRAY_TO_ROWS.ms, lift: TRAY_TO_ROWS.lift, apart: TRAY_TO_ROWS.apart, layer: "hud" })` started `TRAY_TO_ROWS.at` after the move (a timeout cleared on cleanup), then release. No pop on arrival. `ScoreRows` starts bar *i* at `barsAt + rowApart · i` (Task 4 already did this) — that is token *i*'s landing. The tray pill leaves per Task 7 (`trayLeaves`, `TRAY_LEAVE`). Back from scores to the note uses the shipped back move; the tray refills from `trayFor` with no flight.
- [ ] **Step 3: Verify.** `npm run typecheck && npm run lint && npm run check` → green. Phone at ¼×: the envelope reaches the deck and is gone by 360; the deck gives at 360; token *i* leaves its socket at 450 + 60·*i* and its bar starts as it lands (870 + 60·*i*); the empty tray is gone by ≈ 1010 (Acceptance 7). A touch during the tokens' flight lands them and the bars (Review Focus 1). Reduce Motion: the envelope fades, the tokens appear in their rows (Acceptance 8). Then the scores-to-program pan still carries the program card's tokens.
- [ ] **Step 4: Commit** — `git commit -m "feat(onboarding): the envelope trades into the deck and the tray's tokens become the score rows"`

---

### Task 11: The last day — the player opens the note

**Files:**
- Modify: `good-partner/src/components/celebrations/program-end.tsx`, `good-partner/src/components/celebrations/celebration-host.tsx`, `good-partner/src/components/table/program-pose.ts`, `program-pose.check.mjs`

**Interfaces:**
- Consumes: `useOnboardingNote`, `noteForFinale`, `markNoteOpened`, `onboardingNoteQueryKey` (Task 6); `Envelope` (Task 9); `arrivePose`, `openPose`, `NOTE.arrive`, `NOTE.open` (Task 4); copy (Task 2).
- Produces: `ProgramEnd` prop `note?: { text: string; sealedAt: string; onOpen: () => void } | null`; `programCues(s, withNote: boolean)` adds `{ at: s.fin + NOTE.arrive.at, id: "note" }` when `withNote` (not a peak: a skip does not open it).

- [ ] **Step 1: Write the failing test** — in `program-pose.check.mjs`:
```js
test('the note arrives at fin + 540, after the CTA, only with a note', () => {
  assert.ok(!programCues(SHAPE, false).some((c) => c.id === 'note'))
  const cues = programCues(SHAPE, true)
  assert.equal(cues.find((c) => c.id === 'note').at, SHAPE.fin + 540)
  assert.equal(cues.find((c) => c.id === 'cta').at, SHAPE.fin + SHAPE.cta)   // the CTA's cue does not move
})
```
Run `npm run check` → FAIL; implement; → PASS.

- [ ] **Step 2: Fetch.** In `celebration-host.tsx`, `useOnboardingNote(planHasProgramTier)` from the moment the plan is built (well before the finale mounts). Pass `note={noteForFinale(data) && { ..., onOpen }}` into `ProgramEnd`; `onOpen` calls `markNoteOpened` fire-and-forget and invalidates the key. `ProgramEnd` keeps the note it was mounted with (`useState(() => note)`): a later resolve shows nothing this time (Decision 6).
- [ ] **Step 3: Arrival and opening.** With a note: the area reserves the note card's measured height from mount (render it invisible in layout). At the `note` cue the `Envelope` slides out from behind the book into the caption slot (`arrivePose`; emblem style: from below the emblem), sealed, labelled `noteEnvelope`, as a `Pressable` with `accessibilityLabel={finaleNoteOpen}`, no idle motion. Press: `haptics.tap()`, a local clip runs `openPose`, the card shows `finaleNoteOverline` with the seal date (`toLocaleDateString(undefined, { day: "numeric", month: "long" })`) and the note in quotes, white stock, navy text in both themes, at most 6 lines at 17/26; focus moves to it at the end; `onOpen()`. Touch skip and `settle`: envelope at rest, sealed, CTA live; never opened by a skip. Reduce Motion: the envelope fades in at its cue; opening is the press then a 100 ms cross-fade.
- [ ] **Step 4: Verify.** `npm run typecheck && npm run lint && npm run check` → green. Gallery `celebration.program` with a seeded note (add `note` to `CelebrationCapture`): envelope at `fin` + 540, CTA live at `fin` + 440, nothing opens it but a press, opening sets `onboarding_note_opened_at` (check the row in local Supabase). Seed a slow query (a 4 s delay in the capture) → finale plays as shipped, no envelope, no reflow (Review Focus 5). Font scale 1.15 at 360 dp: record whether the book must shrink (spec §11's builder question) and report it. (Acceptance 12)
- [ ] **Step 5: Privacy sweep (Acceptance 13).** `rtk proxy grep -rn "onboarding_note\|openText\|NOTE_AT_KEY" good-partner/src supabase` → only `note.ts`, `onboarding.ts`, `onboarding-note.ts`, the hook, `program-end.tsx`, `celebration-host.tsx`, `quiz-step.tsx`, `calculate-scores.ts`, `redact.ts`, `database.ts`, the migration and the smoke test. None in `utils/analytics` payload builders, notification builders (`utils/notifications`, the reminder), `console.*` or error reporting.
- [ ] **Step 6: Commit** — `git commit -m "feat(finale): the sealed note returns, and the player opens it"`

---

### Task 12: Gallery, docs and the lab's retirement

**Files:**
- Modify: `good-partner/src/components/dev/capture-scenarios.tsx`
- Modify: `docs/design/ledge/feel/flows/onboarding.md` (§4.4, §4.5), `docs/design/ledge/feel/feel-profile.md` §4 (the spec's intensity ladder rows), `docs/product-gaps.md` (C1, D5 → done), `docs/status.md`, `docs/design/ledge/screens-v2.js`
- Delete: `docs/design/ledge/onboarding-lab.html`, `onboarding-lab.css`, `onboarding-lab.js`

- [ ] **Step 1: Gallery scenarios.** `pickUniqueSteps` adds `quiz-round-1` (a round's card 1, with plate and peek), `quiz-round-2` (its card 2), `quiz-note` and `quiz-note-sealed` (seeded `answers` with `openText` and `openTextAt`; a capture prop opens it sealed), so every new state is capturable without an account.
- [ ] **Step 2: Docs.** Flow sheet: the tray, the rounds, the turn, the note and the seal replace the bar and the open-text card; `showProgressBar` is no longer read. Feel profile: the ladder rows and the results-settle exception (§5). Status: what was built and what still needs the phone (Task 8 step 5, Task 10 step 3, Task 11 step 4 items not yet run on device).
- [ ] **Step 3: DS.** Port the lab's tray, plate, hand (peek, pips), note card and envelope into `screens-v2.js` as the shipped look, then delete the lab files (its header asks for this). Open `docs/design/ledge/index.html` and confirm nothing links to the lab.
- [ ] **Step 4: Full verification.** From `good-partner/`: `npm run check:all` (local Supabase running) → PASS.
- [ ] **Step 5: Commit** — `git commit -m "docs: rounds and the sealed note in the flow sheet, the feel profile and the DS; retire the lab"`
