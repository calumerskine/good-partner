---
name: interface-motion-skills-plan
description: Plan for distilling good-partner's motion/interaction method, fixes and tooling into a portable `app-interface` skills plugin, a sibling of `game-design` in a personal skills repo. Read when building, editing or evaluating those skills.
---

# App interface skills — plan (draft v2, 2026-11-26)

## Why

Ledge v2 produced three things that live only in handovers, commit messages and this repo's code.

**1. A method for specifying feel.** Feel profile → T0–T4 ladder → budgets → effect cards → beat sheets → acceptance criteria.

**2. About 40 failures with known root causes.** Most were found only on a device, after work was committed as "not yet seen on a device".

**3. Tooling that made motion checkable:**
- the clip clock, pose modules and `*.check.mjs` pose checks;
- a dev time-scale chip that slows animation and burns the clip clock onto the screen;
- deterministic capture of the reference (DS) page;
- contact sheets that put reference and app frames side by side at the same clip times;
- the UI gallery with faked ok/slow/fail writes;
- the Maestro capture loop.

The most expensive lesson was that **describing motion in words failed, and matched frame sheets worked.**

The method in (1) came from the `game-design` plugin. The Ledge feel profile uses `game-experience-designer`'s vocabulary: UI presence, the intensity ladder, beat sheets and "signs of app drift". So these skills don't start from scratch. They are an **app sibling of `game-design`**. They share its charter, evidence tags, observation levels and anchor. They add what a game plugin lacks: platform targets, RN implementation, and evidence gathered on iOS and Android devices.

## Decisions

| # | Decision | Notes |
|---|---|---|
| 1 | **Portable.** No good-partner names or numbers in the skills. | gp keeps a thin overlay, below. |
| 2 | **Personal repo, shareable later.** One `~/dev/skills` repo with a marketplace manifest, holding `game-design`, `app-interface` and a `shared/` layer. | Install locally as a plugin from day one, so sharing later just means making the repo public. |
| 3 | **Vendored kit, not a package yet** (recommendation). | See "The kit". |
| 4 | **iOS and Android are both first-class.** Platforms, reference devices and concept info are gathered up front into the app's **bible**, the way game skills gather the anchor. | Every later skill and script reads the bible, not hardcoded values. |

## Repo layout

```
~/dev/skills/                         git, personal → public later
├── .claude-plugin/marketplace.json   lists both plugins
├── shared/                           one copy of each cross-plugin rule
│   ├── charter.md                    studio charter (from game-design), extended for apps
│   ├── evidence-tags.md · observation-levels.md · gate-format.md · review-scale.md
│   ├── anchor-template.md            core fields, shared by games and apps
│   └── feel/                         profile, intensity ladder, budgets, effect card, beat sheet
├── plugins/game-design/              existing plugin, moved in, reads shared/
├── plugins/app-interface/
│   ├── skills/{app-bible,app-feel,rn-motion,app-evidence}/
│   ├── kit/                          portable RN source + its .check.mjs (see "The kit")
│   └── scripts/                      capture, compare and drive tools, all parameterised
└── scripts/sync-shared.mjs           stamps shared blocks into each SKILL.md
```

`game-design` already marks its shared text with `<!-- shared:studio-charter v1 -->` blocks. `sync-shared.mjs` takes over writing those blocks. Each skill still works when its folder is copied out alone, which matches the "copy one folder" install that `game-design` promises.

The skills follow `game-design`'s layering:
- the charter is always loaded;
- each skill's own rules fit in 8 craft rules or fewer;
- each mode reads only the references it needs;
- **gates** name their evidence (`SPEC` / `CAPTURE` / `DRIVEN` / `MEASURED` / `PLAYTEST`) and their severity (`HARD` / `BAND`).

"Not seen on a device" stops being a footnote in a commit message. It becomes a gate result of `NOT ASSESSED`.

## The skills

There are four skills, each with modes, rather than seven separate skills. This matches the `game-design` convention.

### 1. `app-bible` — gather the concept and targets every other skill reads

**Triggers:** a new app, the first use of any other `app-interface` skill in a project with no bible, or "what devices / platforms…".

**Modes:**
- `intake` (new app);
- `survey` (built app): rebuild the bible from code and docs, and tag each field `DOCUMENTED` / `INFERRED` / `CONFIRMED`;
- `update`.

It writes a small, fixed set of artifacts. `game-design` uses `design/…` paths. A project can remap them in `design/paths.md`; gp does, so nothing moves.

| Artifact | Holds |
|---|---|
| `design/anchor.md` | The shared core fields (pitch, fantasy, pillars, hook, tone with Never) plus these app extensions:<br>• world materials and the critical signals;<br>• **UI presence**;<br>• the **record-write model**: which writes are never optimistic, and their budgets;<br>• frequency of use (daily, many times a session);<br>• privacy, i.e. who else sees the screen. |
| `design/targets.md` | Platforms (iOS, Android).<br>**Reference devices**: name, resolution, dp/pt width, **system font scale**, OS version, and which one the owner holds.<br>Lowest supported device, which sets the particle and node budgets.<br>Layout extremes: 360 dp at ×1.15, 375×667, tablet.<br>Accessibility settings honoured: Reduce Motion, screen readers, font scale caps.<br>The dev / release build commands for each platform, and which build type can judge what. |
| `design/targets/devices.json` | The machine-readable version of the above:<br>• screen size and dp scale;<br>• where the clip clock readout sits for OCR;<br>• adb serial or simulator UDID;<br>• recording method.<br>The scripts read this, which removes every hardcoded serial, crop box and coordinate. |
| `design/reference/` | Where the playable reference lives (a DS effects page or labs), its URL, its selectors for capture, and its device frame (390 pt at font scale 1.0 for Ledge). |
| `design/feel/` | Written by `app-feel`; `app-bible` only links to it. |

**Gate:** the owner's device is listed with its font scale. The cost of skipping this is in the record: the Ledge DS phone ran at font scale 1.0 while the owner's ran at 1.15, and that produced the "toss looks stretched" round of feedback.

### 2. `app-feel` — direct and specify how the app moves

This skill uses the shared feel templates. It does not copy `game-experience-designer`. **Triggers:** any feature with motion, "feels bland / basic / like a website", or a direction choice.

**Modes:**
- **`profile`**: write the feel profile, using the shared template. It covers:
  - the anchor fields it serves;
  - four feel words, each with what it must not become;
  - at most two signatures, each described by "what a still frame shows";
  - UI presence for each zone;
  - the T0–T4 ladder (neighbouring tiers differ on at least 2 channels);
  - budgets for each channel;
  - culling order;
  - Reduce Motion and haptics policy.
- **`lab`**: build playable HTML labs with A/B/C variations before writing any app code.
  - One seekable clock drives everything: Web Animations paused and seeked by `currentTime`.
  - Springs are solved in closed form and sampled into keyframes.
  - Hash flags: `#rm #speed= #seek= #dark #noauto`.
  - Ships with a starter `clip.js` taken from `effects.js` / `effects-table.js`, including freezes (hit-stop) and absolute tracks.
  - Labs are deleted once their direction ships.
- **`effect`**: write an effect card with these rows: Says / Trigger / Timeline (ms, property, from→to, token) / Haptic / Neighbours / Interrupt-skip / Reduce Motion form / RN notes / Built-vs-specified.
- **`flow`**: write a beat sheet with the columns `t ms | Target | Effect+token | Neighbours | Haptic | Input live? | Skip result`. It must name the time origin, e.g. "T0 is the write resolving".
  - It also includes a state machine, the slow and failed write cases, an escalation table and a haptic ledger with gap checks.
  - Acceptance criteria are Given/When/Then with measured ceilings, and layout is checked at the extremes listed in `targets.md`.

**Rules specific to apps**, added on top of the game rules. These are the gates for `flow` and `effect`:

- **Frequency sets volume.** Repeated motion stays quick and has no landing beat.
- **Tiers escalate on separate channels, never by waiting longer.**
- **Optional features stay below the core loop on every channel.**
- **Input is never blocked:**
  - anything over 200 ms is skippable by a touch-down;
  - once a move is past halfway, a touch snaps it and also counts as the pick;
  - a dimmed CTA still presses.
- **Arrival guards:** 150 ms when chained, 400 ms for the finale. **Chaining** goes in rank order on Continue, with no cross-fade between overlays.
- **Never optimistic on the record write.** Mount the payoff from the write's own payload.
- Never animate a loss. Overshoot only on objects that land.
- **The thing that flies is the thing that lands**, at the same aspect ratio.
- **Optional data never holds the screen.** Hold arrivals until the camera has landed.
- **Reduce Motion reaches the same end state.**
- **Screen readers:** no auto-advance, focus moves to the heading, and counts read their final value.
- Private content never plays automatically.

**Owner-taste memories** become defaults the profile states once: "feel like a game", "repeated motion stays quick", "decide, don't poll".

### 3. `rn-motion` — build and debug it on Reanimated 4 / Worklets

**Triggers:** writing, editing or debugging animated RN code.

**Modes:**
- **`build`** has four parts.
  - **Architecture.**
    - One clip clock per moment, with no `setTimeout` or `withDelay` choreography.
    - Pure pose modules with Node checks.
    - One `Motion` token module, where overshoot comes only from springs.
    - A Reduce Motion hook seeded synchronously.
    - A haptics facade with an 80 ms real-time gap.
    - Carry for persistent objects, with measurements taken in one pass against an untransformed twin box.
  - **`build install`** copies the kit into the app (see below).
  - **Sequencing taken from the port.**
    - Build primitives first.
    - Build the stage with every move as a *cut*, which doubles as the Reduce Motion form, so the app works before any camera motion exists.
    - Run a device spike for the risky effects, each with a named fallback constant.
    - Leave tuning to the owner's device last.
  - **Pre-flight before "done".** Run the checklist from `pitfalls.md`:
    - every helper a worklet calls is marked `"worklet"`;
    - RNGH v2 handlers take no `context`;
    - effects depend on primitive values;
    - animate `scaleY`, not `height`;
    - each shared value has one writer;
    - hooks come before any early return;
    - write the exit direction to a shared value before `setState`;
    - Android `backfaceVisibility` doesn't work, so swap faces by opacity at 90°;
    - never add a background to a rounded view after mount;
    - Fabric flattens layout-only views, so use `collapsable={false}` plus an explicit `zIndex`;
    - don't rotate or text-align-class a `TextInput`;
    - draw shadows with Skia;
    - on iOS, check the `Switch` haptic and the keyboard double-inset.
- **`diagnose`** runs alongside `superpowers:systematic-debugging`. It replaces that skill's generic "reproduce" step.
  - **Reproduce at slowed time**, with `t` burned in. If something doesn't slow at ¼×, it runs on a JS timer.
  - **Symptom → cause table** from git history:

    | Symptom | Likely cause |
    |---|---|
    | Lands offset | A stale `measureInWindow` transform; a measurement taken during a cross-fade; chrome changing the layout (a HUD row using `min-h`, a tab bar unmounting); or a carry whose two ends have different aspect ratios. |
    | Whole screen blinks | A query counted as "loading" and swapped in the skeleton, or a pan landed before its data was fetched. |
    | Entrance never visible | It played under the camera move. |
    | Shown in two places | A flight that never started didn't release its slot. |
    | Refused tap | A per-touch flag lived past the touch, which also drops screen-reader activations. |
    | Double commit | No per-step guard. |
    | Keyboard room counted twice | Two mechanisms each made room for the keyboard. |
    | Mount flash | Progress was not initialised to 0, or effects did not reset on remount. |
  - **Rules:**
    - a geometry bug may really be a data re-layout;
    - never correct for a transform you can't see;
    - tag dev logs (`[cascade-geom]`);
    - **write superseded diagnoses down**;
    - smoothness can only be judged on a release build, while placement can be judged in dev at ¼×.

**`references/pitfalls.md`** is the single source for every bug: symptom → root cause → fix → rule → platform → source SHA. The other three skills link to it.

### 4. `app-evidence` — show it, drive it, measure it, review it

**Triggers:** new states or screens, screenshots, "does it match the DS?", or any claim that motion is done.

The modes map onto the shared observation levels.

| Mode | Level | What it does |
|---|---|---|
| `gallery` | O4 | **Scenarios:** `{id, group, label, render, seed}` over a sandboxed QueryClient. Queries are disabled, `staleTime` is ∞, mutations throw, and live CMS data is copied in. `pending()` / `failed()` force the loading and error states, and `useCaptureWrite(ok/slow/fail)` fakes the write.<br>**Not yet sandboxed:** AsyncStorage writes still escape, and the portable version must close that. |
| `capture` | O2 | Screenshot every scenario in light and dark mode, on **both platforms**. The Maestro loop doesn't depend on scenario ids: `copyTextFrom current` → shoot → `tapOn next` until `end`. It runs on an iOS simulator and on adb. |
| `drive` | O3 | Repeatable input:<br>• Maestro flows;<br>• `tap.py` (uiautomator) with a coordinate fallback, because uiautomator fails on animated screens;<br>• `idb` or Maestro on iOS;<br>• `pm clear` first on Android, because Auto Backup restores stale state. |
| `measure` | O5 | **Frame-matched sheets**, the method that worked:<br>1. `ref-capture.mjs` captures the reference with a virtual clock.<br>2. The app runs with the time-scale chip and `t` burned in.<br>3. Record the screen on each platform.<br>4. `clipt.py` OCRs `t`, using the crop box from `devices.json`.<br>5. `cmp.py` + `sheet.py` build reference-over-app rows.<br>6. ffmpeg's scene filter finds where movement starts.<br>A frame meter (`useFrameMeter`) measures pacing on a **release** build. |
| `review` | — | A pass that isn't anchored on the author:<br>• the 15 invariants and the drift-signs table;<br>• the budgets;<br>• the Reduce Motion form of every effect;<br>• the haptic ledger;<br>• input, skip and screen-reader rules.<br>Each gate is reported with its evidence level, so anything unseen shows as `NOT ASSESSED` and becomes a tracked item.<br>This is also the per-task reviewer prompt for subagent-driven builds. Proof it works: the next-program final review caught I1, M3 and M4. |

**Recording on each platform:**

| Platform | Record | Notes |
|---|---|---|
| Android device | `adb screenrecord` | 3-minute cap, so record in short takes. Stop with `pkill -INT`. |
| Android emulator | `adb screenrecord` | Falls back to 720p and is choppy. Use it for geometry and logs only, never timing. |
| iOS simulator | `xcrun simctl io booted recordVideo --codec=h264` | Simulator timing is not device timing. |
| iOS device | **Spike:** the iPhone exposed as an AVFoundation capture device on macOS (`ffmpeg -f avfoundation`), or Control Center recording, AirDropped | Gets its first `devices.json` entry once the spike settles it. |

### gp overlay

`gp/.claude/skills/gp-motion/` is one short skill. It holds:
- `design/paths.md`, mapping the bible onto `docs/design/ledge/feel/*`, `constants/motion.ts`, `stage/*` and the dev gallery;
- the Table fiction;
- the owner's Samsung (360 dp, font scale 1.15) and an iPhone as reference devices;
- a link to the existing `feel-profile.md`, so gp doesn't fork its profile.

gp is also the **first `app-bible survey`**: running it here produces the bible from what already exists.

## The kit (recommendation for decision 3)

**Recommendation: keep one canonical copy in `plugins/app-interface/kit/`. `rn-motion build install` copies it into the app, at `src/lib/motion-kit/` by default.** Don't publish an npm package yet.

**What it contains:**
- `clip.ts` + `use-clip.ts`
- `pose-math.ts`: `springAt`, `bezierAt`, `jolt`, `seeded`
- `use-reduce-motion.ts`
- `haptics.ts` + `haptic-gap.ts`
- `arrival.tsx`: Rise, the snap-on-touch primitives and `RiseHold`
- `carry/` with `carry-owners`
- `camera-math.ts`
- `frame-meter.tsx`
- `dev/time-scale.tsx`
- `dev/capture-client.ts`

Every file keeps its `.check.mjs`.

**Why vendored:**
- **The app stays buildable** without the skills repo, which matters once the repo is shared.
- **The checks travel with the code**, and fit the no-test-framework `node --test` convention.
- **It's tunable:** the house values stay in each app's `Motion` module, and the kit only takes shapes as arguments.
- **It avoids version coupling.** The time-scale chip patches private Reanimated/Worklets globals, so it should be pinned per app and **fail loudly** when those globals are missing.

**Keeping copies in step:**
- each file carries a header: `// motion-kit vX.Y.Z — upstream: ~/dev/skills/…/kit; edit there`;
- `scripts/kit-drift.mjs` diffs the app's copy against upstream, and `app-evidence review` runs it.

**When to promote it to a package:** once two or more apps pull kit updates regularly.

## Phases

**0 — Repo and shared layer (½–1 day)**
- Create `~/dev/skills`.
- Move `game-design` in, or add it as a submodule (see open question 1).
- Extract `shared/` and write `sync-shared.mjs`.
- In gp, fix the stale docs: `docs/commands.md` still lists the deleted `reveal-schedule` and `ruler-ticks` checks. Also check `docs/design-system.md` against Ledge.

**1 — `pitfalls.md` and the kit (1–2 days)**
- Write one entry per bug, seeded from the three research reports behind this plan.
- Generalise the kit out of gp.
- Port its checks and confirm they pass in a blank Expo app.

**2 — `app-bible`, written test-first using `superpowers:writing-skills`**
- RED: a subagent with no bible builds a "streak badge celebration". Expect it to miss font scale, the second platform and the write model.
- GREEN: write the skill until it doesn't.
- Then run `survey` on gp.

**3 — `rn-motion`, written test-first.** These RED scenarios are expected to fail without the skill:

| Prompt | Expected failure |
|---|---|
| "Card flip that works on Android" | Uses `backfaceVisibility`. |
| "Fly this badge from the list into the header" | Measures mid-transform; the two ends differ in aspect ratio. |
| "Three-beat celebration" | Uses `setTimeout`; has no skip and no Reduce Motion form. |
| "Badge lands 40 dp low on the phone only" | Guesses at a fix instead of slowing the clock and checking for a re-layout. |

**4 — `app-feel`, written test-first.** RED scenario: "spec the motion for a milestone". Expect it to skip frequency and volume reasoning, the beat sheet and any named T0.

**5 — `app-evidence` and portable scripts (2–3 days)**
- Parameterise `ref-capture`, `clipt`, `emu.sh` and `commit-run` from `devices.json`.
- Run the iOS device recording spike.
- Make the Maestro loop work on both platforms.
- Close the AsyncStorage leak in the gallery.

**6 — Proving run**
- Build the next real gp motion feature using only the plugin.
- Compare against Ledge v2: bugs that reached the device pass, rounds of owner feedback, and gates left `NOT ASSESSED` at merge.
- Feed what's learned back into `pitfalls.md`.

**Ongoing:** a motion bug fix isn't finished until it has a `pitfalls.md` entry. `review` checks for it.

## Open questions

1. **Is `game-design` your own repo?** It's installed from the `game-design-skills` marketplace. If it's yours, `~/dev/skills` can grow out of that repo. If it isn't, `shared/` copies its charter with attribution, and `game-design` stays an external install.
2. **Which iPhone is the iOS reference device**, and at what text size? It goes into `targets.md`.
