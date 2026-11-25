// Next program lab: the screens and flows docs/superpowers/plans/2026-11-25-next-program-and-locks.md adds or
// changes. TEMPORARY: delete this file, its CSS and its HTML (and the entries in index.html and
// design-gp/src/content.json) once the `next` region ships and its screens move into screens-v2.js.
// The offer logic below mirrors the plan's rankPrograms + programOffer + matchCoverage (Task 2), run on the eight
// programs as published in Sanity (2026-11-25) with the plan's minCompletedPrograms and nextPrograms. Copy is the
// plan's string table (Task 6, after the game-ux-writer pass). URL flag: #dark.

(() => {
const D = dimById;
const nm = (id) => D(id).name;

// The eight programs, as published, plus the plan's lock and the owner's recommended transitions (Task 1).
const PROGS = [
  { id: 1, name: "Showing up fully", p: "presence", s: "initiative", elig: ["thriving", "drifting"], lock: 0, next: [5, 6] },
  { id: 2, name: "Getting through this", p: "resilience", s: "presence", elig: ["strained", "drifting"], lock: 0, next: [3, 1] },
  { id: 3, name: "Saying it out loud", p: "expression", s: "presence", elig: ["thriving", "drifting"], lock: 0, next: [5] },
  { id: 4, name: "Taking ownership", p: "initiative", s: "reliability", elig: ["thriving", "drifting"], lock: 0, next: [5] },
  { id: 5, name: "Staying curious", p: "curiosity", s: "expression", elig: ["thriving", "drifting"], lock: 0, next: [8] },
  { id: 6, name: "Someone they can count on", p: "reliability", s: "initiative", elig: ["thriving", "drifting"], lock: 0, next: [] },
  { id: 7, name: "Warmth under pressure", p: "resilience", s: "expression", elig: ["strained", "drifting"], lock: 0, next: [] },
  { id: 8, name: "Going further together", p: "curiosity", s: "reliability", elig: ["thriving"], lock: 2, next: [] },
];
const prog = (id) => PROGS.find((p) => p.id === id);
// The live question (onboardingFlow, key relationship_state). The labels are the CMS's; the values are the enum.
const STATES = [["thriving", "Thriving"], ["drifting", "Drifting"], ["strained", "In Difficulty"]];
const stateLabel = (v) => STATES.find(([k]) => k === v)[1];

// ── the offer (plan Task 2) ──────────────────────────────────────────────
/** rankPrograms with completed/locked flags. low = the two lowest dimension ids, lowest first. */
function rank({ low, state, done }) {
  const [w1, w2] = low;
  return PROGS.map((p) => {
    const eligible = p.elig.includes(state);
    let score = eligible ? 0 : -10;
    if (w1) { if (p.p === w1) score += 2; else if (p.s === w1) score += 1; }
    if (w2 && p.p === w2) score += 1;
    return { p, score, eligible, completed: done.includes(p.id), locked: p.lock > done.length };
  }).sort((a, b) => b.score - a.score); // stable: programId breaks ties
}
/** programOffer: the finished program's transitions first (best score, ties in the owner's order), then the rest. */
function offer(ranked, { alternatives = 1, after = [] } = {}) {
  const avail = ranked.filter((r) => r.eligible && !r.locked && !r.completed);
  const cand = after.map((id) => avail.find((r) => r.p.id === id)).filter(Boolean).sort((a, b) => b.score - a.score);
  const best = cand[0] ?? avail[0];
  const rest = [...cand.slice(1), ...avail.filter((r) => !cand.includes(r))].filter((r) => r !== best);
  return { best, alternatives: rest.slice(0, alternatives), locked: ranked.filter((r) => r.eligible && r.locked && !r.completed), fromTransition: !!cand[0] };
}
const coverage = (p, low) => { const n = low.filter((id) => id === p.p || id === p.s).length; return n === 2 ? "both" : n ? "one" : "none"; };
/** The next-program screen's inputs: the transitions of the most recently finished program (last in `done`). */
const afterOf = (done) => (done.length ? prog(done.at(-1)).next : []);
const nextOffer = (u) => offer(rank(u), { alternatives: 2, after: afterOf(u.done) });

// ── copy: the plan's string table (Task 6), and the live CMS strings it reuses ──
// matchReason, fixed (Decision 14): "your lowest score" only for the lowest.
const reason = (p, low) => (p.p === low[0] ? `Works ${nm(p.p)}, your lowest score, with ${nm(p.s)}.` : `Built around ${nm(p.p)} and ${nm(p.s)}.`);
function subtitle(p, low) {
  const c = coverage(p, low);
  if (c === "both") return `Built around ${nm(low[0])} and ${nm(low[1])}, your two lowest.`;
  if (c === "one") return `Built around ${nm(low.find((id) => id === p.p || id === p.s))}, one of your two lowest.`;
  return "Matched to your relationship now, not your two lowest.";
}
const NEXT = {
  cta: "Choose your next program", over: (name) => `After ${name}`, title: "Your next program", stateLabel: "Your relationship now",
  chooseCta: "Start this program", alts: "Or start with",
  locked: (n) => (n === 1 ? "Unlocks after 1 more program" : `Unlocks after ${n} more programs`),
  startError: (name) => `Couldn't start ${name}. Try again.`, empty: ["Every program that fits is done", "Back to Today"],
};

// ── parts ────────────────────────────────────────────────────────────────
const tag = (kind, label = kind) => `<span class="nf-tag ${kind}">${label}</span>`;
/** A phone with a NEW / CHANGED tag beside its name. */
const shot = (kind, id, file, body, opts) => phone(id, file, body, opts).replace(`<b>${id}</b>`, `<b>${id}${tag(kind)}</b>`);
const hd = (title, sub, over) => `<div class="stack">${over ? `<span class="t-overline muted">${over}</span>` : ""}<div class="t-display">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>`;
const hero = (p, low, cta, { preview = true, loading = false } = {}) => navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(D(p.p), 30)}${tokenX(D(p.s), 30)}</div>
  <div class="stack g4"><div class="t-heading">${p.name}</div><div class="t-body">${reason(p, low)}</div></div><div class="wrap" style="gap:14px">${meta()}</div>
  <div class="stack g4" style="margin-top:4px">${btn(cta, "indigo", loading ? "loading" : "")}${preview ? btnText("Preview") : ""}</div>`, "hero");
const altRowP = (p, low) => `<button class="ledge soft bordered hue-gray altrow"><span class="face">${tokenX(D(p.p), 36)}<span class="grow stack g4"><span class="t-label">${p.name}</span><span class="t-caption muted">${reason(p, low)}</span></span>${icon("chev")}</span></button>`;
/** LockedRow (plan Task 5): token, name, "Unlocks after N more", lock. The system's existing lockrow. */
const lockRow = (p, done) => `<div class="ledge soft bordered hue-gray altrow lockrow" aria-disabled="true"><span class="face">${tokenX(D(p.p), 36)}<span class="grow stack g4"><span class="t-label">${p.name}</span><span class="t-caption muted">${NEXT.locked(p.lock - done)}</span></span>${icon("lock")}</span></div>`;
/** The state control: the onboarding question's options as a three-way segment (lab-seg, from onboarding-lab.css). */
const stateSeg = (state, disabled = false) => `<div class="lab-block"><span class="t-label" style="font-weight:700">${NEXT.stateLabel}</span><div class="lab-seg ${disabled ? "nf-off" : ""}" data-group>${STATES.map(([v, l]) => `<button class="ledge soft option hue-gray ${v === state ? "selected" : ""}"><span class="face">${l}</span></button>`).join("")}</div></div>`;

// ── screens ──────────────────────────────────────────────────────────────
const R = "components/onboarding/steps/results-step.tsx";
const N = "scenes/home/next-program-region.tsx";
const T = "scenes/home/today-region.tsx";

function resultsProgram(u, id = "results.program") {
  // Decision 7: results never count completed programs; a user here has done none.
  const o = offer(rank({ ...u, done: [] }), { alternatives: 1 });
  const alt = o.alternatives[0];
  return shot("changed", id, R, `${iconBack()}${hd("Your program", subtitle(o.best.p, u.low))}${hero(o.best.p, u.low, "Choose this program")}
    ${alt ? `<div class="stack g12"><span class="t-overline muted">Or start with</span>${altRowP(alt.p, u.low)}</div>` : ""}`);
}

/** The one-screen next-program region (Decision 3). */
function nextScreen(u, { id = "next", loading = false, error = false } = {}) {
  const o = nextOffer(u);
  const top = `<button class="iconbtn" aria-label="Back to Today">${icon("back")}</button>${hd(NEXT.title, "", NEXT.over(prog(u.done.at(-1)).name))}${stateSeg(u.state, loading)}`;
  if (!o.best) return shot("new", id, N, top + `<div class="card-flat">${stateView("sparkle", NEXT.empty[0], "", btnOutline(NEXT.empty[1]))}</div>`);
  const err = error ? `<span class="t-caption danger nf-err">${icon("warn")}${NEXT.startError(o.best.p.name)}</span>` : "";
  const alts = o.alternatives.length ? `<div class="stack g12"><span class="t-overline muted">${NEXT.alts}</span>${o.alternatives.map((r) => altRowP(r.p, u.low)).join("")}</div>` : "";
  const locks = o.locked.length ? `<div class="stack g12">${o.locked.map((r) => lockRow(r.p, u.done.length)).join("")}</div>` : "";
  return shot("new", id, N, top + hero(o.best.p, u.low, NEXT.chooseCta, { preview: false, loading }) + err + alts + locks);
}

function todayComplete() {
  return shot("changed", "today.program-complete", T, masthead(20, 20, board(21)) + keptCard("Program complete", `Every day of ${PROGRAM.name}, kept. That's what showing up looks like.`),
    { tabs: "today", foot: btn(NEXT.cta) });
}

function todayFirstRun(p) {
  const mast = `<div class="stack g16"><div class="between" style="align-items:flex-end">${dayNumeral(1, p.name)}</div>${weekTrack(1, { caption: "Week 1 · Follow up" })}</div>`;
  // Program 5's live day 1 (Sanity, 2026-11-25).
  const a = { title: "Ask One Follow-Up Question", body: "In your next real conversation with your partner, ask one genuine follow-up question after they answer something. Not a new topic. A question that goes one level deeper into what they just said.",
    why: "Follow-up questions signal that you are genuinely curious about what your partner is saying, not just waiting for your turn to speak." };
  return shot("changed", "today.first-run · new program", T, mast + dealtCard(D(p.p), a), { tabs: "today", foot: `${btn("Begin day 1", "green")}<span class="t-caption muted center">Your first tile fills when you finish.</span>` });
}

// ── page furniture ───────────────────────────────────────────────────────
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const beats = (rows) => `<table class="lab-t"><tr><th>When</th><th>Object</th><th>Motion</th><th>Haptic</th></tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const anchor = (id) => `#s-${id.replace(/[^a-z0-9]+/gi, "-")}`;
const node = (id, label, sub, kind = "") => `<a class="nf-node ${kind}" href="${anchor(id)}">${label}<small>${sub}</small></a>`;
const arrow = (label = "") => `<span class="nf-arrow">${label}</span>`;

function flowMap() {
  const rail = (title, parts) => `<div class="nf-rail"><span class="nf-railhead">${title}</span>${parts.join("")}</div>`;
  return `<div class="panel nf-map" id="map">
    ${rail("After day 20", [`<a class="nf-node" href="index.html#sc-celebrations">Finale<small>unchanged</small></a>`, arrow("See how you've changed"), node("today.program-complete", "Today · complete", "gains a footer", "changed"), arrow("pan up"), node("next", "Your next program", "state + offer, one screen", "new"), arrow("Start, pan down"), node("today.first-run · new program", "Today · first-run", "the new program", "changed")])}
    ${rail("Not now", [node("next", "Your next program", "", "new"), arrow("back, pan down"), node("today.program-complete", "Today · complete", "nothing written", "changed")])}
    ${rail("Nothing left for that answer", [node("next.empty", "Your next program · empty", "state control stays", "new"), arrow("change the answer"), node("next", "Your next program", "offer re-deals", "new")])}
    ${rail("The write fails", [node("next.starting", "Starting", "button loading", "new"), arrow("error"), node("next.error", "Error", "choice kept, press again", "new"), arrow("retry is safe"), node("today.first-run · new program", "Today · first-run", "", "changed")])}
    ${rail("Every quiz (no retake exists for a user with scores)", [`<span class="nf-node">Quiz<small>unchanged</small></span>`, arrow(), node("results.program · both", "Results · program", "available only; 3 subtitles", "changed"), arrow("Choose"), `<span class="nf-node">Overview, account, paywall<small>unchanged</small></span>`])}
    <div class="nf-key"><span>${tag("new")} a screen the plan adds</span><span>${tag("changed")} an existing screen that changes</span></div>
  </div>`;
}

function stageMap() {
  return `<div class="nf-stage" role="img" aria-label="Stage regions: next sits above Today">
    <i></i><span class="new">next</span><i></i>
    <span>wizard</span><span>today</span><span>profile</span>
    <i></i><span>board</span><i></i></div>`;
}

// ── try a user ───────────────────────────────────────────────────────────
const PRESETS = [
  ["1", "After program 1", "Thriving, presence then initiative lowest. The owner's 1 → 5, 6 beat P3 and P4, which repeat 8 and 9 of P1's actions.", { state: "thriving", low: ["presence", "initiative"], done: [1], where: "next" }],
  ["2", "Strained, done 2 and 7", "Nothing left for that answer: the empty state, state control above it.", { state: "strained", low: ["resilience", "expression"], done: [2, 7], where: "next" }],
  ["5", "The tie that started this", "Thriving, curiosity lowest, new user. P5 and P8 both score 2; P8 must not show.", { state: "thriving", low: ["curiosity", "reliability"], done: [], where: "results" }],
  ["6", "A locked transition", "P5 done alone: 5 → 8 is locked, so scores pick; P8 shows as 1 more program.", { state: "thriving", low: ["curiosity", "reliability"], done: [5], where: "next" }],
  ["", "2 → 3, the owner's transition", "Finished P2 while drifting; now thriving.", { state: "thriving", low: ["resilience", "expression"], done: [2], where: "next" }],
  ["", "Still strained after 2", "3 and 1 don't fit, so it falls back to P7 (12 of 20 actions shared).", { state: "strained", low: ["resilience", "expression"], done: [2], where: "next" }],
  ["", "Two done, P8 unlocks", "After 1 then 5: 5 → 8 is open.", { state: "thriving", low: ["curiosity", "presence"], done: [1, 5], where: "next" }],
  ["", "A content gap", "Strained, initiative lowest, new user: P2 at score 0.", { state: "strained", low: ["initiative", "curiosity"], done: [], where: "results" }],
];
const sim = { ...PRESETS[0][3], low: [...PRESETS[0][3].low], done: [...PRESETS[0][3].done], preset: 0 };

function shownAs(r, o, where) {
  if (o.best === r) return [o.fromTransition ? "Best match (transition)" : "Best match", "r-best"];
  if (o.alternatives.includes(r)) return ["Or start with", ""];
  if (r.completed) return ["Hidden: done", "r-hidden"];
  if (!r.eligible) return [`Hidden: not for ${stateLabel(sim.state).toLowerCase()}`, "r-hidden"];
  if (r.locked) return where === "next" ? ["Locked row", ""] : ["Hidden: locked", "r-hidden"];
  return ["Hidden: past the cut", "r-hidden"];
}

function renderSim() {
  const u = sim, isNext = u.where === "next" && u.done.length > 0;
  const view = isNext ? u : { ...u, done: [] };
  const ranked = rank(view), o = isNext ? nextOffer(u) : offer(ranked, { alternatives: 1 });
  const after = isNext ? afterOf(u.done) : [];
  const pill = (attr, val, label, on, off = false) => `<button class="nf-pill ${on ? "on" : ""}" data-sim="${attr}:${val}" ${off ? "disabled style=\"opacity:.45\"" : ""}>${label}</button>`;
  const ctl = `<div class="panel nf-ctl">
    <h4>Review Focus cases (numbered as in the plan) and a few more</h4>
    <div class="nf-presets">${PRESETS.map(([n, t, d], i) => `<button class="nf-preset ${sim.preset === i ? "on" : ""}" data-preset="${i}">${n ? `<b>${n}</b>` : ""}<span><span class="t-label" style="font-weight:700">${t}</span><br><span class="nf-why">${d}</span></span></button>`).join("")}</div>
    <div class="nf-row"><span class="lbl">Screen</span>${pill("where", "results", "Quiz results", u.where === "results")}${pill("where", "next", "Your next program", u.where === "next")}</div>
    <div class="nf-row"><span class="lbl">State now</span>${STATES.map(([v, l]) => pill("state", v, l, u.state === v)).join("")}</div>
    <div class="nf-row"><span class="lbl">Lowest</span>${DIMS.map((d) => pill("low0", d.id, `${tokenX(d, 20)}${d.name}`, u.low[0] === d.id)).join("")}</div>
    <div class="nf-row"><span class="lbl">Second lowest</span>${DIMS.map((d) => pill("low1", d.id, `${tokenX(d, 20)}${d.name}`, u.low[1] === d.id)).join("")}</div>
    <div class="nf-row"><span class="lbl">Done, in order</span>${PROGS.map((p) => pill("done", p.id, `P${p.id}`, u.done.includes(p.id), u.where === "results")).join("")}<span class="nf-why">${u.where === "results" ? "Ignored: a user at results has done none." : u.done.length ? `Order: ${u.done.map((x) => `P${x}`).join(" → ")}. From P${u.done.at(-1)}: ${after.length ? after.map((x) => `P${x}`).join(", ") : "no transitions, scores pick"}.` : "Pick at least one: this screen only opens after a program."}</span></div>
    <table class="lab-t nf-rank"><tr><th>Program</th><th>Works</th><th>Score</th><th>For</th><th>Lock</th><th>Shown as</th></tr>
      ${ranked.map((r) => { const [s, cls] = shownAs(r, o, isNext ? "next" : "results"); return `<tr class="${cls === "r-hidden" ? "dim" : ""}"><td>P${r.p.id} ${r.p.name}${after.includes(r.p.id) ? " ↪" : ""}</td><td>${nm(r.p.p)} + ${nm(r.p.s)}</td><td>${r.score}</td><td>${r.p.elig.join(", ")}</td><td>${r.p.lock ? `${r.p.lock} done${r.locked ? " ✕" : " ✓"}` : "—"}</td><td class="${cls}">${s}</td></tr>`; }).join("")}</table>
    <p class="nf-why">Score: +2 if the program's primary is your lowest, +1 if its supporting is; +1 if its primary is your second lowest; −10 if it isn't for your state; ties fall to program number. ↪ marks the finished program's recommended next programs: the best-scoring available one wins, then the rest follow by score. ${u.where === "results" ? `Subtitle: coverage <b>${coverage(o.best.p, u.low)}</b>.` : ""}</p>
  </div>`;
  const ph = isNext ? nextScreen(u, { id: "next (live)" }) : u.where === "next" ? `<div class="panel nf-ctl"><span class="nf-why">Mark a program done to open this screen.</span></div>` : resultsProgram(u, "results.program (live)");
  document.getElementById("nf-sim").innerHTML = ctl + `<div id="nf-sim-phone">${ph}</div>`;
}

// ── coverage ─────────────────────────────────────────────────────────────
function coverageTable() {
  const cell = (low, state) => { const o = offer(rank({ low, state, done: [] })); return { id: o.best.p.id, score: o.best.score }; };
  const head = `<tr><th>Lowest</th>${STATES.map(([v]) => `<th>${v}</th>`).join("")}</tr>`;
  const rows = DIMS.map((d) => `<tr><td>${chip(d)}</td>${STATES.map(([v]) => {
    const a = cell([d.id], v); // the lowest only (Decision 15)
    const b = cell([d.id, DIMS.find((x) => x.id !== d.id).id], v); // "others at 100": config order picks a second
    const diff = a.id !== b.id || a.score !== b.score;
    return `<td class="${a.score === 0 ? "gap" : ""} ${diff ? "diff" : ""}">P${a.id} (${a.score})<small>${prog(a.id).name}</small>${diff ? `<small>others at 100: P${b.id} (${b.score})</small>` : ""}</td>`;
  }).join("")}</tr>`).join("");
  return `<table class="lab-t nf-cov">${head}${rows}</table>`;
}

// ── the page ─────────────────────────────────────────────────────────────
function renderLab() {
  applyTokens();
  const u = { state: "thriving", low: ["curiosity", "presence"], done: [1] };
  const p5 = nextOffer(u).best.p;

  const nextShots = [
    todayComplete(),
    nextScreen(u),
    nextScreen(u, { id: "next.starting", loading: true }),
    nextScreen(u, { id: "next.error", error: true }),
    nextScreen({ state: "strained", low: ["resilience", "expression"], done: [2, 7] }, { id: "next.empty" }),
    todayFirstRun(p5),
  ].join("");

  const resultsShots = [
    resultsProgram({ state: "thriving", low: ["curiosity", "expression"] }, "results.program · both"),
    resultsProgram({ state: "thriving", low: ["presence", "curiosity"] }, "results.program · one"),
    resultsProgram({ state: "strained", low: ["initiative", "curiosity"] }, "results.program · none"),
  ].join("");

  const decisions = [
    "<b>No quiz retake.</b> The app has none for a user with scores. The next choice uses the day-1 scores, the finished program, and one fresh answer.",
    "<b>A choice with the pick made, not direct enrolment.</b> The state can change (2 → 3 crosses states), the user may want a break, and one tap every four weeks costs little.",
    "<b>One screen.</b> The state control sits above the offer; changing it re-deals the offer. No phases, no Change chip.",
    "<b>A way out.</b> Back, top-left, pans to Today and writes nothing.",
    "<b>Transitions first.</b> The finished program's <code>nextPrograms</code> (the owner's 1b) win if any is available; best score among them, ties in the owner's order. Otherwise scores pick.",
    "<b>\"From\"</b> is the most recently completed program, by <code>completed_at</code>.",
    "<b>Results never count completions.</b> A user there has done none. No new fetch; Task 3's availability check guarantees a best match.",
    "<b>Locks only on the next-program screen</b>, where \"1 more program\" means something.",
    "<b>No Preview</b> on the next-program card; <code>ProgramHero</code>'s preview props become optional.",
    "<b>Empty state under the state control</b>, so changing the answer is in place. One action: Back to Today.",
    "<b>No Pro check.</b> Access is app-wide: anyone on day 20 is entitled, and a lapse hits the same gate.",
    "<b>Still strained after 2 → offer 7</b>, despite 12 shared actions: the only strained content beats a dead end (owner question 4).",
    "<b>Overline names the finished program</b> (\"After Showing up fully\"); \"1 of 8\" was never reachable for most users.",
    "<b>\"Your lowest score\" only for the lowest.</b> <code>matchReason</code> used to say it for the second lowest too.",
    "<b>Coverage report scores the lowest only</b> (<code>{ [dim]: 0 }</code>); \"others at 100\" changes three cells (dashed above).",
  ];

  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>Next program lab</h1>
    <p>What <code>2026-11-25-next-program-and-locks.md</code> puts on screen, after its holes were decided. <b>One new screen</b>, "Your next program", in the <code>next</code> region above Today: the relationship state and the offer together, plus starting, error and empty. <b>Two screens change</b>: Today's finished program gains a way forward, and the quiz's program results offer only what a new user can start, with a subtitle that admits a partial match. The offer is computed live from the eight published programs and the owner's recommended transitions.</p></div>
  <div class="lab-cols">
    <div class="panel"><h3>New</h3>${list(["<b>next</b>: back, \"After {program}\", the state as a three-way control, then the best match, up to two under \"Or start with\", and locked rows.", "<b>next.empty</b>: every program that fits the answer is done. The control stays, so a different answer is one tap.", "<b>LockedRow</b>: token, name, \"Unlocks after 1 more program\", lock. Muted, not pressable."])}</div>
    <div class="panel"><h3>Changed</h3>${list(["<b>today.program-complete</b>: footer \"Choose your next program\".", "<b>results.program</b>: locked programs never offered; the alternative must be eligible (A4); three subtitles (A5); \"your lowest score\" fixed.", "<b>today.first-run</b>: plays again for the new program (Review Focus 3)."])}</div>
    <div class="panel"><h3>Unchanged</h3>${list(["The quiz, the finale, the overview, account and paywall.", "Scores never move between programs (A1). Completion routes the next pick; it is not taken as improvement."])}</div>
  </div>
  ${flowMap()}

  <section class="lab-sec" id="next"><header><h2>Your next program<small>the new region, after day 20</small></h2>${tag("new")}</header>
    <p class="lead">Finished <b>Showing up fully</b> (P1), answers Thriving, curiosity then presence lowest. The owner recommends 1 → 5 and 1 → 6; <b>${p5.name}</b> scores higher, so it leads and P6 heads the alternatives. P8 is one program away. Press any option; the phones are static.</p>
    <div class="flow">${nextShots}</div>
    <div class="lab-notes">
      <div class="panel"><h4>Beats</h4>${beats([
        ["Press", "Choose your next program", "Camera pans up to <code>next</code> (<code>Motion.camera.tabPan</code>)", "tap"],
        ["Enter", "Offer", "Dealt in the results step's program-part <code>Rise</code> order. Once per program: the full show", "none"],
        ["Change state", "Segment, offer", "<code>select-mark</code>; the offer re-deals in 300 ms or less, no landing beat (it can repeat)", "select"],
        ["Start", "Hero button", "<code>loading</code>; the state control disables while <code>startNextProgram</code> writes", "tap"],
        ["Success", "Camera", "Pans down to Today, which plays first-run: the ruler draws, the eyebrow, Begin day 1", "none"],
        ["Failure", "Error line", "Rises under the card. Choice kept; pressing again retries", "none"],
        ["Back", "Camera", "Pans down to Today. Nothing written", "none"],
      ])}</div>
      <div class="panel"><h4>Where it sits</h4><div class="hrow" style="gap:18px;align-items:flex-start">${stageMap()}<div class="stack g8" style="font:400 14px/20px Gabarito">${list(["<code>next: { col: 0, row: -1 }</code>: above Today, so reaching it is a pan up, and Start or Back pans down.", "The board is below Today: the finished program's board and the next program are opposite moves from the same place."])}</div></div>
        <h4>Strings (plan Task 6, after the ux-writer pass)</h4>${list([`Today footer "${NEXT.cta}"`, `overline <code>After {program}</code>, title "${NEXT.title}", label "${NEXT.stateLabel}"`, `button "${NEXT.chooseCta}", alternatives "${NEXT.alts}" (reused from results)`, `<code>Unlocks after 1 more program</code> / <code>Unlocks after {count} more programs</code>`, `error <code>Couldn't start {program}. Try again.</code>`, `empty "${NEXT.empty[0]}" + "${NEXT.empty[1]}"`, "Cut: the state subtitle, \"See programs\", the empty body, \"{done} of {total}\""])}</div>
    </div></section>

  <section class="lab-sec" id="results"><header><h2>Results: program<small>every quiz</small></h2>${tag("changed")}</header>
    <p class="lead">The navy card and the single "Or start with" row stay. What changes is which programs fill them and the line under "Your program". Locked programs never appear here.</p>
    <div class="flow">${resultsShots}</div>
    <div class="lab-notes"><div class="panel"><h4>The three subtitles</h4><table class="lab-t"><tr><th>Coverage</th><th>String</th><th>When</th></tr>
      <tr><td>both</td><td>Built around {first} and {second}, your two lowest. <i>(live)</i></td><td>the best match works both lowest</td></tr>
      <tr><td>one</td><td>Built around {dimension}, one of your two lowest.</td><td>it works one of them</td></tr>
      <tr><td>none</td><td>Matched to your relationship now, not your two lowest.</td><td>neither: the content gaps below</td></tr></table></div>
      <div class="panel"><h4>Check against the plan</h4>${list(["<b>both</b>: thriving, curiosity then expression. P5 best; P8 (also curiosity) absent; P3 the alternative.", "<b>one</b>: thriving, presence then curiosity. P1 best, works presence only. The alternative, P5, now reads \"Built around Curiosity and Expression\": curiosity is the second lowest, so \"your lowest score\" was wrong there.", "<b>none</b>: strained, initiative lowest. P2 at score 0, the honest subtitle."])}</div></div>
  </section>

  <section class="lab-sec" id="try"><header><h2>Try a user<small>the offer, live</small></h2></header>
    <p class="lead">Pick a state, the two lowest dimensions and the programs already done, in the order they were finished. The table is <code>rankPrograms</code> with the plan's flags; the phone is what the quiz's results or the next-program screen would show.</p>
    <div class="nf-try" id="nf-sim"></div></section>

  <section class="lab-sec" id="coverage"><header><h2>Coverage at onboarding<small>nothing done, lowest dimension only</small></h2></header>
    <p class="lead">Red cells match at score 0: the user gets a program for their state, not their weakness (owner question 3: content, not code). Dashed cells are where "lowest at 0, others at 100" would print something else, which is why Task 3 now scores the lowest only.</p>
    <div class="panel" style="padding:16px 18px;max-width:900px">${coverageTable()}</div></section>

  <section class="lab-sec" id="gaps"><header><h2>Decisions<small>the holes, filled (plan, Decisions 1–15)</small></h2></header>
    <div class="lab-notes">
      <div class="panel"><ol style="padding-left:18px;display:flex;flex-direction:column;gap:6px">${decisions.map((d) => `<li>${d}</li>`).join("")}</ol></div>
      <div class="panel"><h4>For the owner (defaults are built)</h4>${list(["<b>\"Available from program 1\"</b> read as lock 0.", "<b>Transitions out of 6, 7, 8.</b> None in 1b; scores pick. Draft: 6 → 5, 7 → 3, 8 → none.", "<b>Score-0 cells</b> (red above) need content.", "<b>Still strained after 2</b> → 7 shares 12 of 20 actions; about 6 more Resilience actions would separate them."])}
        <h4>Not verified</h4>${list(["A device, Reduce Motion, font scale 1.15 with two alternatives and a locked row.", "Every interaction in this page by hand: it was checked headless (renders, no script errors)."])}</div>
    </div></section>`;

  renderSim();
  syncSet();
}

const syncSet = () => document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { const [k, v] = set.dataset.set.split(":"); document.body.dataset[k] = v; return syncSet(); }
  const pre = e.target.closest("[data-preset]");
  if (pre) { const i = +pre.dataset.preset, p = PRESETS[i][3]; Object.assign(sim, { ...p, low: [...p.low], done: [...p.done], preset: i }); return renderSim(); }
  const s = e.target.closest("[data-sim]");
  if (s) {
    const [k, v] = s.dataset.sim.split(":");
    sim.preset = -1;
    if (k === "where" || k === "state") sim[k] = v;
    else if (k === "low0" || k === "low1") { const i = +k.at(-1), o = 1 - i; if (sim.low[o] === v) sim.low[o] = sim.low[i]; sim.low[i] = v; }
    else if (k === "done") { const id = +v; sim.done = sim.done.includes(id) ? sim.done.filter((x) => x !== id) : [...sim.done, id]; }
    return renderSim();
  }
  // The live phone's state control drives the sim, as the real control re-deals the offer.
  const seg = e.target.closest("#nf-sim-phone .lab-seg > *");
  if (seg) { sim.state = STATES[[...seg.parentElement.children].indexOf(seg)][0]; sim.preset = -1; return renderSim(); }
  const pick = e.target.closest("[data-group] > *");
  if (pick) [...pick.parentElement.children].forEach((c) => c.classList.toggle("selected", c === pick));
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
})();
