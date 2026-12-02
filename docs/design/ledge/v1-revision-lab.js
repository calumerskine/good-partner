// v1 revision lab: docs/superpowers/specs/2026-12-01-v1-revision-design.md on screen, before it is built in the app.
// TEMPORARY: it goes (with its CSS, HTML, data file and the entries in index.html and design-gp/src/content.json)
// once the revision ships and its screens move into screens-v2.js. v1-revision-loop.js outlives it: those rules
// become the app's modules.
//
// Two slices so far. Onboarding (design §7; the owner's docs/product/specs/onboarding-spec.md) is in
// v1-revision-onboarding.js, which this file calls once and hands the helpers the two share. The Today loop
// (design §8 and §9; docs/product/specs/today-spec.md) is here. One simulated user runs through both: Play it
// starts at Welcome and hands over to Today when the account step ends. The paywall, the Me tab and notifications
// in full are later slices; where the flow touches them the lab shows a marked stub.
//
// Nothing here is typed by hand that the CMS holds: actions, sequences, swaps, stage themes and every line of copy
// come from v1-revision-lab-data.js, exported from the Sanity `revision` dataset. The rules are LOOP
// (v1-revision-loop.js, checked by v1-revision-loop.check.mjs). URL flags: #dark, and #today to start Play it on
// the first Today and not at Welcome.

(() => {
const R = R1_DATA, C = R.today, L = LOOP, D = dimById;
const fmt = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const act = (name, arg = "") => `data-act="${name}"${arg === "" ? "" : ` data-arg="${arg}"`}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const programOf = (s) => R.programs.find((p) => p.id === s.programId);
const stageOf = (s, n) => programOf(s).stages[n - 1];
const stageLabel = (s, n) => fmt(R.config.formats.stageLine, { n, theme: stageOf(s, n).theme });
const metaOf = (a) => metaRow(fmt(R.config.formats.meta, { minutes: a.m, moment: C.moments[a.mo] }), a.i);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateOf = (ms) => { const d = new Date(ms); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
/** A seeded pick, so a scenario reads the same on every load. */
const picker = (seed) => (list) => list[Math.floor(((seed = (seed * 16807) % 2147483647) / 2147483647) * list.length)];

// ── the simulated user ───────────────────────────────────────────────────
// 1 December 2026 is a Tuesday. Onboarding ends in the evening, which is why action 1 must work at any hour.
const START = Date.UTC(2026, 11, 1, 19, 40);
const LIVING = [["cohabitants", "Together"], ["separated", "Apart"], ["ldr", "Long distance"]];
const STATES = [["thriving", "Thriving"], ["drifting", "Drifting"], ["strained", "Strained"]];
const ACCESS = [["free", "Free"], ["oneshot", "This program"], ["premium", "Subscriber"], ["loading", "Store loading"]];

/** A quiz result that would have led to this program: its primary dimension is the lowest score. */
function baselineFor(p) {
  const b = { presence: 61, expression: 57, initiative: 54, resilience: 63, curiosity: 66, reliability: 58 };
  b[p.supporting] = 47; b[p.primary] = 38;
  return b;
}
function enrol(s) {
  const has = (k) => !!R.sequences[`${s.programId}-${k}`];
  s.profile = L.profileKey(s.living, s.rel, has);
  const entries = R.sequences[`${s.programId}-${s.profile}`];
  s.baseline ??= baselineFor(programOf(s)); // onboarding hands over the quiz's own scores
  s.run = { programId: s.programId, enrolledOn: L.keyOf(s.now), sequence: entries.map((e) => R.actions[e[0]]), entries, swapped: {}, swapsUsed: 0, swapLog: [], completions: [], lines: [] };
  s.days = {}; s.outbox = [];
  s.flags = { notToday: false, softOffer: false, paywallSeenOn: null, paywallVariant: null, imOnIt: false };
  s.ui = { view: "today", sheet: null, arg: null, flipped: false, notice: null, fx: null, pending: null, reason: null, noteOpen: false, pickTime: null };
  return s;
}
const newSim = (o = {}) => enrol({ programId: 2, living: "cohabitants", rel: "strained", ent: "free", launch: true, notif: "unasked", asks: 0, offers: false,
  settings: { morning: C.notifications.morningDefault, evening: C.notifications.eveningDefault }, now: START, pick: picker(o.seed ?? 11), ...o });

function derive(s) {
  const key = L.dayKey(s.now, s.settings, s.run.enrolledOn);
  const entitlements = { loading: s.ent === "loading", premium: s.ent === "premium", programs: s.ent === "oneshot" ? [s.programId] : [] };
  const access = (slot) => L.resolveAccess({ slot, programId: s.programId, entitlements });
  const view = L.today({ run: s.run, days: s.days, key, access });
  const pos = L.position({ view, run: s.run, key, target: C.position.weeklyTarget });
  const done20 = s.run.completions.length >= 20;
  const scores = L.scores({ baseline: s.baseline, completions: s.run.completions, steps: R.config.scoreSteps, completedPrimaries: done20 ? [programOf(s).primary] : [] });
  const row = s.days[key] ?? { state: "waiting" };
  const sentToday = s.outbox.filter((n) => n.key === key).length;
  const plan = L.notificationPlan({ now: s.now, key, view, row, settings: s.settings, enrolledOn: s.run.enrolledOn, allowed: s.notif === "allowed", sentToday });
  return { key, view, pos, scores, row, access, plan, sentToday };
}
const rowOf = (s, key) => (s.days[key] ??= { state: "waiting" });

// ── what the user can do (each is one line of the Today spec) ────────────
function complete(s) {
  const d = derive(s), v = d.view;
  if (v.kind !== "card") return;
  const a = s.run.sequence[v.slot - 1];
  const { line, pool } = L.celebrationLine({ slot: v.slot, carried: v.carried, action: a, pools: C.celebrationLines, recent: s.run.lines, noRepeat: C.celebrationLines.noRepeatWithin, pick: s.pick });
  s.run.completions.push({ slot: v.slot, dayKey: d.key, at: s.now, dimension: a.d, feedback: null, note: "", line, pool, carried: v.carried, from: d.scores[a.d] });
  s.run.lines.push(line);
  rowOf(s, d.key).remindAt = null;
}
function goActive(s, at) {
  const d = derive(s), row = rowOf(s, d.key);
  row.state = "active";
  row.remindAt = at && s.notif === "allowed" ? at : null;
  s.flags.imOnIt = true;
  if (at && s.notif !== "allowed") s.ui.notice = C.states.notificationsOff;
}
function notToday(s, { quiet = false } = {}) {
  const d = derive(s), row = rowOf(s, d.key);
  row.state = "closed"; row.remindAt = null;
  if (!s.flags.notToday && !quiet) s.ui.notice = C.states.firstNotToday;
  s.flags.notToday = true;
}
function pullOneMore(s) {
  const d = derive(s);
  s.days[d.key] = { ...rowOf(s, d.key), state: "waiting", oneMore: true, remindAt: null };
}
function swap(s, reason) {
  const d = derive(s), slot = d.view.slot, [, b, x] = s.run.entries[slot - 1];
  const ids = s.run.sequence.map((a) => a.id);
  const target = L.swapTarget({ backup: R.actions[b].id, alternate: R.actions[x].id }, ids);
  if (!target) return false;
  s.run.swapLog.push({ slot, from: s.run.sequence[slot - 1].t, to: R.actions.find((a) => a.id === target).t, reason, profile: s.profile });
  s.run.sequence[slot - 1] = R.actions.find((a) => a.id === target);
  s.run.swapped[slot] = true; s.run.swapsUsed++;
  const row = rowOf(s, d.key); row.state = "waiting"; row.remindAt = null;
  return true;
}
const swapsLeft = (s) => C.swap.perProgram - s.run.swapsUsed;
/** Move the clock, delivering what was scheduled on the way. The plan is rebuilt at every morning, as on open. */
function advance(s, to) {
  for (let guard = 0; guard < 60 && s.now < to; guard++) {
    const d = derive(s), end = L.nextMorning(s.now, s.settings, s.run.enrolledOn), stop = Math.min(to, end);
    for (const n of d.plan) if (n.at > s.now && n.at <= stop) s.outbox.push(n);
    s.now = stop;
  }
}
function setMorning(s, time) {
  if (time === s.settings.morning) return;
  const key = L.dayKey(s.now, s.settings, s.run.enrolledOn);
  s.settings = { ...s.settings, morningPrev: L.morningInForce(s.now, s.settings), morningChangedOn: key, morning: time };
}

/** A user some way into the program: `done` actions, one a day, then today as described. */
function scenario({ done = 0, today = 0, state = "waiting", remind = null, gap = 0, time = "10:15", ui = {}, ...o } = {}) {
  const s = newSim(o);
  const tick = () => advance(s, L.nextMorning(s.now, s.settings, s.run.enrolledOn) + 75 * L.MIN);
  for (let i = 0; i < done - today; i++) { complete(s); s.run.completions.at(-1).feedback = feedbackFor(s, i); tick(); }
  for (let i = 0; i < gap; i++) tick();
  const key = L.dayKey(s.now, s.settings, s.run.enrolledOn);
  if (done || gap) s.now = L.msOfKey(key) + L.minutesOf(time) * L.MIN;
  for (let i = 0; i < today; i++) { if (i) pullOneMore(s); complete(s); s.run.completions.at(-1).feedback = feedbackFor(s, done - today + i); }
  if (state === "active") { s.notif = remind ? "allowed" : s.notif; goActive(s, remind ? L.msOfKey(L.keyOf(s.now)) + L.minutesOf(remind) * L.MIN : null); s.ui.notice = null; }
  if (state === "closed") { notToday(s, { quiet: true }); }
  if (done || today) s.flags.imOnIt = true;
  s.outbox = []; Object.assign(s.ui, ui);
  return s;
}
const feedbackFor = (s, i) => { const a = s.run.sequence[s.run.completions.at(-1).slot - 1]; const opts = a.f === "reaction" ? C.feedback.reactionOptions : C.feedback.feelingOptions; return opts[i % opts.length].value; };

// ── parts only this lab needs ────────────────────────────────────────────
const tag = (kind, label = kind) => `<span class="nf-tag ${kind}">${label}</span>`;
const mainBtn = (label, attrs, hue = "indigo") => `<button class="ledge solid r-button btn hue-${hue}" ${attrs}><span class="face t-button"><span>${label}</span></span></button>`;
const linkBtn = (label, attrs) => `<button ${attrs}>${label}</button>`;
const choice = (label, attrs, sub = "") => `<button class="ledge soft option hue-gray" ${attrs}><span class="face"><span class="t-label grow">${label}</span>${sub ? `<span class="t-meta">${sub}</span>` : ""}${icon("chev")}</span></button>`;
const pick = (label, sel, attrs, kind = "radio") => `<button class="ledge soft option hue-gray ${sel ? "selected" : ""}" ${attrs}><span class="face"><span class="marker ${kind === "check" ? "box" : ""}">${icon("check")}</span><span class="t-label">${label}</span></span></button>`;
const stub = (text) => `<div class="stubnote">${tag("stub")}<span>${text}</span></div>`;
const scoredDims = (scores) => DIMS.map((d) => ({ ...d, score: scores[d.id] }));
const numberHtml = (n, first) => fmt(first ? C.position.actionNumberFirst : C.position.actionNumber, { n: `<b>${n}</b>`, total: 20 });
const feedbackOf = (a) => (a.f === "reaction" ? { q: C.feedback.reactionQuestion, opts: C.feedback.reactionOptions, prompt: C.feedback.notePromptReaction } : { q: C.feedback.feelingQuestion, opts: C.feedback.feelingOptions, prompt: C.feedback.notePromptFeeling });

// ── Today ────────────────────────────────────────────────────────────────
function head(s, d, { first = false } = {}) {
  const p = programOf(s), st = d.pos.stage, just = s.ui.fx === "step" || s.ui.fx === "stamp";
  const dots = stageDots(d.pos.dots).replace(/class="done"(?!.*class="done")/, `class="done ${just ? "just" : ""}"`);
  return `<div class="r1top"><button class="eyelink t-overline" ${act("program")}><span class="ell">${p.name}</span>${icon("chev")}</button>${weeklyCount(fmt(C.position.weeklyCount, { n: d.pos.thisWeek, target: d.pos.target }))}</div>
    <div class="r1head">${actionNumber(numberHtml(d.pos.n, first))}
      <button class="stageline" ${act("program")}><span class="t-subhead">${stageLabel(s, st)}</span>${dots}</button>
      <p class="t-body muted intent">${stageOf(s, st).intent}</p></div>`;
}
function nextCard(s, d) {
  const slot = d.view.kind === "done" ? d.view.nextSlot : d.view.slot + 1;
  if (!slot || slot > 20) return "";
  const a = s.run.sequence[slot - 1];
  const time = `<u>${L.clock(s.settings.morning)}</u>`;
  return nextCardR1({ label: fmt(C.nextCard.label, { time }), stage: stageLabel(s, Math.ceil(slot / 5)), meta: metaOf(a), act: act("time") });
}
const cardCopy = () => ({ flip: C.flipHint, back: C.backHint, badge: C.states.activeBadge, closed: C.states.closed });

function todayBody(s, d = derive(s)) {
  const v = d.view, u = s.ui;
  const notice = u.notice ? noticeR1(u.notice) : "";
  if (v.kind === "pending") return { foot: "", body: `<div class="stack g16 pulse">${skel("46%", 20, 8)}${skel("52%", 48, 12)}${skel("70%", 26, 8)}</div><div class="pulse">${skel("100%", 300, 20)}</div><div class="pulse">${skel("100%", 56, 24)}</div>` };

  if (v.kind === "card") {
    const a = s.run.sequence[v.slot - 1], first = v.slot === 1 && !s.flags.imOnIt;
    const above = first ? C.position.firstTimeIntro : v.carried && v.state !== "closed" ? C.position.carriedOver : "";
    const left = swapsLeft(s), canSwap = left > 0 && !s.run.swapped[v.slot];
    const swapLink = canSwap ? linkBtn(fmt(C.swap.link, { n: left }), act("swap")) : "";
    const reminder = v.remindAt ? fmt(C.states.reminderSet, { time: L.clockOf(v.remindAt) }) : "";
    const card = actionCardR1(a, D(a.d), { state: v.state, flipped: u.flipped, reminder, meta: metaOf(a), copy: cardCopy(), fx: u.fx === "deal" ? "fx-deal" : u.fx === "swap" ? "fx-swap" : "" });
    const controls = v.state === "waiting" ? `${mainBtn(C.states.imOnIt, act("imOnIt"))}<div class="r1links">${linkBtn(C.states.notToday, act("notToday"))}${swapLink}</div>`
      : v.state === "active" ? `${mainBtn(C.states.didIt, act("didIt"), "green")}<div class="r1links">${linkBtn(C.states.remindMe, act("remind"))}${linkBtn(C.states.notToday, act("notToday"))}${swapLink}</div>`
      : `<div class="r1links">${linkBtn(C.states.didItAfterAll, act("didIt"))}</div>`;
    return { body: `${head(s, d, { first })}${above ? `<p class="aboveline">${above}</p>` : ""}${card}${nextCard(s, d)}`, foot: `${notice}${controls}` };
  }

  if (v.kind === "done") {
    const c = s.run.completions.find((x) => x.slot === v.slot), a = s.run.sequence[v.slot - 1], dim = D(a.d);
    const to = d.scores[a.d], milestone = v.slot % 5 === 0;
    const reward = milestone
      ? `<div class="stagemoment">${spiderR1(scoredDims(d.scores), { size: 290, scores: true, ghost: s.baseline, draw: u.fx === "step" })}${v.final ? `<span class="t-meta">${fmt(C.celebrationLines.programEndStats, { n: 20, days: L.daysTaken(s.run) })}</span>` : ""}</div>`
      : `<div class="scorestrip ${u.fx === "step" ? "fx-step" : ""}">${spiderR1(scoredDims(d.scores), { size: 92, labels: false, step: { id: a.d, from: c.from, to } })}
          <div class="stack g4"><span class="t-meta">${dim.name}</span><span class="delta"><span class="was">${c.from}</span><span class="arrow">→</span><span class="now">${to}</span></span></div></div>`;
    const note = c.note ? `<div class="card-flat stack g4 notecardlet"><div class="between"><span class="t-meta">${C.feedback.yourNote}</span><button class="link" ${act("note")}>Edit</button></div><p class="t-body">${esc(c.note)}</p></div>` : "";
    const more = v.final ? stub("Action 20 goes on to the program moment, the sealed letter and the next program. That is the last slice of this lab.")
      : v.canOneMore ? mainBtn(C.states.oneMoreToday, act("oneMore")) : "";
    return { body: `${head(s, d)}${doneCardR1(a, { line: c.line, status: C.states.doneStatus, fx: u.fx === "stamp" ? "fx-stamp" : "" })}${reward}${note}${v.final ? more : nextCard(s, d)}`,
      foot: `${notice}${v.final ? "" : more}${c.note ? "" : `<div class="r1links">${linkBtn(C.feedback.addNote, act("note"))}</div>`}` };
  }

  if (v.kind === "locked") {
    const st = Math.ceil(v.slot / 5);
    return { body: `${head(s, d)}${lockedCardR1({ stage: stageLabel(s, st), intent: stageOf(s, st).intent, cta: C.locked.cta, act: act("paywall") })}`, foot: notice };
  }

  // The run is complete: Today rests on the finished program (design §12).
  return { body: `${head(s, d)}<div class="donecard"><span class="stampring">${icon("check")}</span><div class="stack g4"><span class="t-meta">${programOf(s).name}</span><span class="t-subhead">${C.celebrationLines.programEnd[0]}</span></div>
    <span class="t-meta donetitle">${fmt(C.celebrationLines.programEndStats, { n: 20, days: L.daysTaken(s.run) })}</span></div>`, foot: `${notice}${mainBtn(C.locked.nextProgramCta, act("stubNext"))}` };
}

// ── the program screen, live form (design §9) ────────────────────────────
function programBody(s, d = derive(s)) {
  const p = programOf(s), done = s.run.completions.length, open = d.view.kind === "card" ? d.view.slot : 0;
  const rows = p.stages.map((st, i) => {
    const first = i * 5 + 1, locked = first >= 6 && d.access(first) === "locked";
    const tiles = Array.from({ length: 5 }, (_, j) => { const n = first + j; return { n, state: n <= done ? "done" : n === open ? "current" : "later", act: act("tile", n) }; });
    return stageRowR1({ label: stageLabel(s, i + 1), intent: st.intent, intensity: st.intensity, tiles, locked });
  }).join("");
  const anyLocked = d.access(6) === "locked";
  return { body: `<div class="between"><button class="iconbtn" aria-label="Back to Today" ${act("back")}>${icon("back")}</button></div>
    <div class="stack g4"><span class="t-overline">${C.programScreen.eyebrow}</span><h3 class="t-display">${p.name}</h3></div>
    <div class="stack g24" style="gap:20px">${rows}</div>`, foot: anyLocked ? mainBtn(C.locked.cta, act("paywall")) : "" };
}

// ── sheets ───────────────────────────────────────────────────────────────
function sheetFor(s, d = derive(s)) {
  const u = s.ui, close = act("close");
  if (!u.sheet) return "";
  if (u.sheet === "when")
    return sheetR1(C.whenSheet.title, `<div class="stack">${choice(C.whenSheet.now, act("when", "now"))}${choice(C.whenSheet.laterToday, act("when", "later"))}</div>`, { close });

  if (u.sheet === "later") {
    const opts = L.laterOptions({ now: s.now, settings: s.settings, enrolledOn: s.run.enrolledOn, sheet: C.whenSheet });
    const rows = opts.map((o) => choice(C.whenSheet[o.id], act("later", o.at), L.clockOf(o.at))).join("");
    const end = L.nextMorning(s.now, s.settings, s.run.enrolledOn);
    const custom = end - s.now > 45 * L.MIN ? choice(C.whenSheet.custom, act("later", "custom")) : "";
    return sheetR1(C.whenSheet.laterToday, `<div class="stack">${rows}${custom}</div>${rows || custom ? "" : `<p class="t-body muted">Nothing later today is left before the next morning. (Lab note: the app would not offer Later today here.)</p>`}`, { close });
  }
  if (u.sheet === "custom") {
    const t = u.pickTime;
    return sheetR1(C.whenSheet.custom, `${timeStepR1(L.clockOf(t), { minus: act("step", -15), plus: act("step", 15) })}${mainBtn(fmt(C.notifications.askCta, { time: L.clockOf(t) }), act("later", t))}`, { close, sub: dateOf(t) === dateOf(s.now) ? "" : "Tomorrow, before your next action opens" });
  }
  if (u.sheet === "ask" || u.sheet === "morning") {
    const t = u.pickTime ?? s.settings.morning, asking = u.sheet === "ask";
    const cta = asking || s.notif === "allowed" ? fmt(C.notifications.askCta, { time: L.clock(t) }) : C.feedback.noteSave;
    return sheetR1(C.notifications.askTitle, `${timeStepR1(L.clock(t), { minus: act("stepMorning", -15), plus: act("stepMorning", 15) })}
      ${asking ? `${pick(C.notifications.askOffers, s.offers, act("offers"), "check")}<p class="t-meta center">${C.notifications.permissionLine}</p>` : ""}
      ${mainBtn(cta, act(asking ? "askYes" : "saveMorning"))}${asking ? `<div class="r1links sheetlinks">${linkBtn(C.notifications.askNotNow, act("askNo"))}</div>` : ""}`, { close: asking ? "" : close });
  }
  if (u.sheet === "system")
    return `<div class="sheet-scrim"></div><div class="sysprompt" role="alertdialog"><b>“The Good Partner” Would Like to Send You Notifications</b><p>Notifications may include alerts, sounds and icon badges. These can be configured in Settings.</p>
      <div><button ${act("sys", "deny")}>Don’t Allow</button><button ${act("sys", "allow")}>Allow</button></div></div>`;

  if (u.sheet === "feedback" || u.sheet === "note") {
    const c = s.run.completions.find((x) => x.slot === (u.arg ?? s.run.completions.at(-1).slot)), a = s.run.sequence[c.slot - 1], f = feedbackOf(a);
    const field = `<div class="stack g4"><textarea class="field notefield" id="notefield" maxlength="${C.feedback.noteLimit}" placeholder="${f.prompt}">${esc(c.note)}</textarea><span class="t-meta">${C.feedback.notePrivacy}</span></div>`;
    if (u.sheet === "note") return sheetR1(c.note ? C.feedback.yourNote : C.feedback.addNote, `${field}${mainBtn(C.feedback.noteSave, act("saveNote", c.slot))}`, { close });
    const opts = f.opts.map((o) => pick(o.label, c.feedback === o.value, act("fb", o.value))).join("");
    return sheetR1(f.q, `<div class="stack">${opts}</div>${u.noteOpen ? `${field}${mainBtn(C.feedback.noteSave, act("saveNote", c.slot))}` : ""}
      <div class="r1links sheetlinks">${u.noteOpen ? "" : linkBtn(C.feedback.addNote, act("openNote"))}${linkBtn(C.feedback.skip, act("fbSkip"))}</div>`, { fx: u.fx === "stamp" ? "rise late" : "rise" });
  }
  if (u.sheet === "swap") {
    const reasons = C.swap.reasons.map((r) => `<button class="pill t-label ${u.reason === r.value ? "selected" : ""}" ${act("reason", r.value)}>${r.label}</button>`).join("");
    return sheetR1(C.swap.title, `<div class="wrap">${reasons}</div>${mainBtn(C.swap.cta, act("swapGo"))}`, { close });
  }
  if (u.sheet === "action") {
    const c = s.run.completions.find((x) => x.slot === u.arg), a = s.run.sequence[u.arg - 1], f = feedbackOf(a), dim = D(a.d);
    const answer = f.opts.find((o) => o.value === c.feedback);
    return sheetR1(a.t, `<div class="between">${metaOf(a)}<button class="iconbtn" aria-label="Close" ${close}>${icon("x")}</button></div>
      <p class="t-body">${a.b}</p>
      <div class="card-flat stack g4 flatpaper"><span class="t-meta">${f.q}</span><span class="t-label">${answer ? answer.label : "No answer"}</span></div>
      <div class="card-flat stack g4 flatpaper"><div class="between"><span class="t-meta">${C.feedback.yourNote}</span><button class="link" ${act("note", c.slot)}>${c.note ? "Edit" : C.feedback.addNote}</button></div>${c.note ? `<p class="t-body">${esc(c.note)}</p>` : ""}</div>
      <div class="stack g8"><span class="hrow" style="gap:10px">${tokenX(dim, 28)}<span class="t-meta">${C.programScreen.whyLabel} · ${dim.name}</span></span><p class="t-body">${a.why}</p></div>`,
      { close, sub: `${fmt(C.position.actionNumber, { n: c.slot, total: 20 })} · ${stageLabel(s, Math.ceil(c.slot / 5))}` });
  }
  if (u.sheet === "paywall") {
    const variant = u.arg, pv = R.paywall.variants[variant] ?? R.paywall.variants.launch, base = variant === "soft" ? R.paywall.variants[s.launch ? "launch" : "standard"] : pv;
    const stage = Math.ceil((s.run.completions.length + 1) / 5);
    return sheetR1(pv.headline, `${stub(`The <b>${variant}</b> paywall. Its layout is the paywall slice of this lab; this stub is here so the routing can be played.`)}
      <div class="card-flat stack g4 flatpaper"><span class="t-label">${programOf(s).name}</span><span class="t-meta">${fmt(R.paywall.body.programChip, { n: Math.max(2, stage) })}</span></div>
      ${mainBtn(R.paywall.body.cta, act("buy", "premium"))}
      <div class="r1links sheetlinks">${linkBtn("Buy this program only", act("buy", "oneshot"))}${linkBtn(variant === "soft" ? pv.dismiss : "Not now", act("close"))}</div>`, { close, sub: pv.subhead ?? base.subhead ?? "" });
  }
  return "";
}

// ── the live phone ───────────────────────────────────────────────────────
// `sim` is one person. Before the account exists it is { onb } (the onboarding half's state); after, the user above.
let sim, softTimer = 0, waitTimer = 0;
/** Something that happens on its own a moment later (the analysis arriving): dropped if the user has moved on. */
const later = (ms, fn) => { const mine = sim; clearTimeout(waitTimer); waitTimer = setTimeout(() => { if (sim === mine) { fn(); renderLive(); } }, ms); };
const presetsHtml = () => `<div class="nf-presets">${PRESETS.map(([t, why], i) => `<button class="nf-preset" ${act("preset", i)}><span><span class="t-label" style="font-weight:700">${t}</span><br><span class="nf-why">${why}</span></span></button>`).join("")}</div>`;
const ONB = R1_ONBOARDING({ R, C, L, fmt, act, esc, mainBtn, linkBtn, pick, tag, later, presets: presetsHtml });
sim = location.hash.includes("today") ? newSim() : ONB.start();
const tabs = (on) => tabbar(on).replace(">Profile<", ">Me<");
function phoneHtml(s, id, file, { live = false } = {}) {
  const d = derive(s), { body, foot } = s.ui.view === "program" ? programBody(s, d) : todayBody(s, d);
  return `<div class="shot" id="s-${id.replace(/[^a-z0-9]+/gi, "-")}"><header><b>${id}</b><small>${file}</small></header>
    <div class="phone tabs r1phone ${live ? "live" : "still"}">${sheetFor(s, d)}<div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}${tabs("today")}</div></div>`;
}
const T = "scenes/home/today-region.tsx", B = "scenes/home/board-region.tsx";

function renderLive() {
  if (sim.onb) {
    document.getElementById("live").innerHTML = ONB.phone(sim.onb, { live: true });
    document.getElementById("panel").innerHTML = ONB.panel(sim.onb);
    sim.onb.fx = null;
    return;
  }
  document.getElementById("live").innerHTML = phoneHtml(sim, "today (live)", T, { live: true });
  document.getElementById("panel").innerHTML = panel(sim);
  sim.ui.fx = null; // an effect plays once: the next render is at rest
}
/** What an onboarding hand can end in: the account step hands a new user to Today, a sign-in opens an old one. */
function leaveOnboarding(out) {
  if (out.enrol) { sim = newSim(out.enrol); sim.ui.fx = "deal"; }
  if (out.signedIn) { sim = scenario({ done: 3, notif: "allowed" }); sim.ui.fx = "deal"; sim.ui.notice = "Signed in (lab). This account was already three actions into its program."; }
}

function clockRow(s, d) {
  const end = L.nextMorning(s.now, s.settings, s.run.enrolledOn);
  const eveningAt = L.msOfKey(L.keyOf(s.now)) + L.minutesOf(s.settings.evening) * L.MIN;
  return `<div class="simclock"><div class="stack g4"><span class="lbl">The phone's clock</span><b>${dateOf(s.now)} · ${hhmm(s.now)}</b><span class="nf-why">Day ${Math.round((L.msOfKey(d.key) - L.msOfKey(s.run.enrolledOn)) / L.DAY) + 1} of the run. The next action opens ${dateOf(end)} at ${L.clockOf(end)}.</span></div>
    <div class="nf-row"><button class="nf-pill" ${act("clock", 60)}>+1 hour</button><button class="nf-pill" ${act("clock", 180)}>+3 hours</button>
      <button class="nf-pill" ${act("clockTo", eveningAt + 5 * L.MIN)} ${eveningAt + 5 * L.MIN <= s.now || eveningAt >= end ? "disabled" : ""}>To this evening</button>
      <button class="nf-pill on" ${act("clockTo", end + 5 * L.MIN)}>Next morning</button></div></div>`;
}
const NOTE = { morning: C.notifications.morning, reminder: C.notifications.reminder, evening: C.notifications.evening };
function lockScreen(s, d) {
  if (s.notif !== "allowed") return `<p class="nf-why">${s.notif === "refused" ? "Notifications are refused: nothing is sent, and the morning time still decides when a day starts." : "Not asked yet. The ask comes at the first “I’m on it”."}</p>`;
  const sent = s.outbox.filter((n) => n.key === d.key || n.at > s.now - L.DAY).slice(-3);
  const lastEvening = sent.at(-1)?.type === "evening" && sent.at(-1).key === d.key && d.view.kind === "card" && d.view.state === "active";
  const banner = (n, when) => `<div class="banner ${when}"><span class="t-meta">${when === "due" ? "Scheduled" : "Delivered"} · ${dateOf(n.at)} ${L.clockOf(n.at)} · ${n.type}</span><b>${NOTE[n.type]}</b>
    ${n.type === "evening" && when === "sent" && lastEvening && n === sent.at(-1) ? `<span class="nf-row"><button class="nf-pill" ${act("didIt")}>${C.notifications.eveningDidIt}</button><button class="nf-pill" ${act("notTodayQuiet")}>${C.notifications.eveningNotToday}</button></span>` : n.type === "evening" ? `<span class="nf-why">Actions: ${C.notifications.eveningDidIt} · ${C.notifications.eveningNotToday}</span>` : ""}</div>`;
  return `${sent.map((n) => banner(n, "sent")).join("")}${d.plan.map((n) => banner(n, "due")).join("")}${sent.length + d.plan.length ? "" : `<p class="nf-why">Nothing sent, nothing scheduled.</p>`}
    <p class="nf-why">${d.sentToday} of at most 2 delivered for this day. None of them names the action, the program, the stage or the partner.</p>`;
}
function sequenceTable(s, d) {
  const done = s.run.completions.length;
  const rows = s.run.sequence.map((a, i) => { const n = i + 1, e = s.run.entries[i], st = n % 5 === 1 ? `<tr class="st"><td colspan="5">${stageLabel(s, Math.ceil(n / 5))} · ${stageOf(s, Math.ceil(n / 5)).intensity}</td></tr>` : "";
    return `${st}<tr class="${n <= done ? "isdone" : d.view.slot === n && d.view.kind === "card" ? "isopen" : ""}"><td>${n}</td><td>${a.t}${s.run.swapped[n] ? " <i>(swapped in)</i>" : ""}</td><td>${C.moments[a.mo]} · ${a.i}</td><td>${a.f}</td><td>${R.actions[e[1]].t}</td></tr>`; }).join("");
  return `<details class="seq"><summary>The 20 actions this user is dealt <span class="nf-why">(${programOf(s).name}, profile <code>${s.profile}</code>)</span></summary>
    <table class="lab-t"><tr><th>#</th><th>Action</th><th>Meta</th><th>Feedback</th><th>A swap gives</th></tr>${rows}</table></details>`;
}
const PRESETS = [
  ["Onboarding, from Welcome", "A new user. Answer as you like, or use Answer for me; the program and the profile follow the answers.", () => ONB.start()],
  ["First time on Today", "Onboarding just ended, 19:40. One intro line, “1 of 20 actions”, the ask at the first “I’m on it”.", () => newSim()],
  ["2 of 20, morning", "Action 1 done yesterday. Notifications allowed.", () => scenario({ done: 1, notif: "allowed" })],
  ["On it, with a reminder", "Active, reminder at 18:30. Move the clock to see it arrive.", () => scenario({ done: 2, state: "active", remind: "18:30", notif: "allowed" })],
  ["Carried over", "Two days away. The same action waits; completing it earns the back-after-a-gap line.", () => scenario({ done: 2, gap: 2, notif: "allowed" })],
  ["One more is not offered", "Action 3 done; action 4 (Identify Your Part) is vulnerable.", () => scenario({ done: 3, today: 1, notif: "allowed" })],
  ["Action 5 next: stage end", "Do it for the stage moment. Free user, so One more then opens the paywall.", () => scenario({ done: 4, state: "active", notif: "allowed" })],
  ["Stage 2, locked", "A free user the morning after action 5.", () => scenario({ done: 5, notif: "allowed" })],
  ["Mid program, subscriber", "12 of 20 in Saying it out loud, long distance and drifting.", () => scenario({ programId: 3, living: "ldr", rel: "drifting", ent: "premium", done: 11, notif: "allowed" })],
  ["Action 20 next", "The last action. What follows it is the last slice.", () => scenario({ ent: "premium", done: 19, state: "active", notif: "allowed" })],
];
function panel(s) {
  const d = derive(s), v = d.view;
  const pill = (name, arg, label, on, off = false) => `<button class="nf-pill ${on ? "on" : ""}" ${act(name, arg)} ${off ? "disabled" : ""}>${label}</button>`;
  const state = v.kind === "card" ? `${v.state[0].toUpperCase()}${v.state.slice(1)}${v.carried ? ", carried over" : ""}${v.pulled ? ", pulled forward" : ""}` : { done: "Done", locked: "Locked", complete: "Program complete", pending: "Waiting for the store" }[v.kind];
  const last = s.run.completions.at(-1);
  return `<div class="panel nf-ctl">
    <h4>Start from</h4>${presetsHtml()}
    ${clockRow(s, d)}
    <div class="readout"><span><b>${state}</b>day state</span><span><b>${s.run.completions.filter((c) => c.dayKey === d.key).length} of 2</b>done today</span><span><b>${swapsLeft(s)}</b>swaps left</span><span><b>${last ? last.pool : "none"}</b>last line's pool</span></div>
    <div class="nf-row"><span class="lbl">Access</span>${ACCESS.map(([k, l]) => pill("ent", k, l, s.ent === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">Notifications</span>${[["unasked", "Not asked"], ["allowed", "Allowed"], ["refused", "Refused"]].map(([k, l]) => pill("notif", k, l, s.notif === k)).join("")}</div>
    <h4>On the lock screen</h4><div class="lockscreen">${lockScreen(s, d)}</div>
    <h4>Who this is <span class="nf-why">(changing it starts the program again)</span></h4>
    <div class="nf-row"><span class="lbl">Program</span>${R.programs.map((p) => pill("program2", p.id, `${p.id}. ${p.name}`, s.programId === p.id, !p.eligibility.includes(s.rel))).join("")}</div>
    <div class="nf-row"><span class="lbl">They live</span>${LIVING.map(([k, l]) => pill("living", k, l, s.living === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">It feels</span>${STATES.map(([k, l]) => pill("rel", k, l, s.rel === k)).join("")}</div>
    ${sequenceTable(s, d)}
    ${s.run.swapLog.length ? `<p class="nf-why">Swaps logged: ${s.run.swapLog.map((x) => `slot ${x.slot}, ${x.from} → ${x.to}${x.reason ? ` (${x.reason})` : ""}`).join("; ")}.</p>` : ""}
  </div>`;
}

// ── the user's hands ─────────────────────────────────────────────────────
/** After Now or Later today is picked: the ask comes first, the first time and once more after "Not now". */
function proceed(at) {
  if (sim.notif === "unasked" && sim.asks < 2) { sim.ui.pending = { at }; sim.ui.pickTime = sim.settings.morning; sim.ui.sheet = "ask"; }
  else { goActive(sim, at); sim.ui.sheet = null; }
}
function finishAsk() { const p = sim.ui.pending; sim.ui.pending = null; sim.ui.sheet = null; goActive(sim, p?.at ?? null); }
function openPaywall() {
  const key = derive(sim).key, f = sim.flags;
  const variant = f.paywallSeenOn && f.paywallSeenOn !== key ? "return" : (f.paywallVariant ?? (sim.launch ? "launch" : "standard"));
  if (!f.paywallSeenOn) { f.paywallSeenOn = key; f.paywallVariant = variant; }
  sim.ui.sheet = "paywall"; sim.ui.arg = variant;
}
function afterFeedback() {
  sim.ui.sheet = null; sim.ui.noteOpen = false; sim.ui.fx = "step";
  // The soft offer: once, after the Done state of action 1 has played (design §11.3).
  if (sim.run.completions.at(-1).slot === 1 && !sim.flags.softOffer && sim.ent === "free") {
    sim.flags.softOffer = true; const mine = sim;
    clearTimeout(softTimer);
    softTimer = setTimeout(() => { if (sim === mine && !sim.ui.sheet && derive(sim).view.kind === "done") { sim.ui.sheet = "paywall"; sim.ui.arg = "soft"; renderLive(); } }, 2600);
  }
}
const HANDS = {
  preset: (i) => { clearTimeout(softTimer); clearTimeout(waitTimer); sim = PRESETS[i][2](); if (sim.ui) sim.ui.fx = "deal"; },
  program2: (id) => { sim = newSim({ programId: +id, living: sim.living, rel: sim.rel, ent: sim.ent }); },
  living: (v) => { sim = newSim({ programId: sim.programId, living: v, rel: sim.rel, ent: sim.ent }); },
  rel: (v) => { const ok = R.programs.find((p) => p.id === sim.programId).eligibility.includes(v); sim = newSim({ programId: ok ? sim.programId : R.programs.find((p) => p.eligibility.includes(v) && !p.minCompleted).id, living: sim.living, rel: v, ent: sim.ent }); },
  ent: (v) => { sim.ent = v; },
  notif: (v) => { sim.notif = v; if (v === "unasked") sim.asks = 0; if (v !== "allowed") for (const k in sim.days) sim.days[k].remindAt = null; },
  clock: (m) => { advance(sim, sim.now + m * L.MIN); settle(); },
  clockTo: (t) => { advance(sim, +t); settle(); },
  program: () => { sim.ui.view = "program"; }, back: () => { sim.ui.view = "today"; },
  close: () => { sim.ui.sheet = null; sim.ui.pending = null; sim.ui.noteOpen = false; },
  imOnIt: () => { const d = derive(sim); sim.ui.notice = null;
    // A pulled card with two notifications already set for the day gets none: straight to Active (design §10.1).
    if (d.view.pulled && sim.notif === "allowed" && !L.canRemindLater({ sentToday: d.sentToday, scheduledToday: d.plan.filter((n) => n.key === d.key).length })) return goActive(sim, null);
    sim.ui.sheet = "when"; },
  when: (v) => { if (v === "now") proceed(null); else sim.ui.sheet = "later"; },
  remind: () => { sim.ui.sheet = "later"; },
  later: (v) => { if (v === "custom") { sim.ui.pickTime = Math.ceil((sim.now + 30 * L.MIN) / (15 * L.MIN)) * 15 * L.MIN; sim.ui.sheet = "custom"; } else proceed(+v); },
  step: (m) => { const end = L.nextMorning(sim.now, sim.settings, sim.run.enrolledOn) - 15 * L.MIN; sim.ui.pickTime = Math.min(end, Math.max(Math.ceil((sim.now + L.MIN) / (15 * L.MIN)) * 15 * L.MIN, sim.ui.pickTime + m * L.MIN)); },
  stepMorning: (m) => { const t = (L.minutesOf(sim.ui.pickTime ?? sim.settings.morning) + +m + 1440) % 1440; sim.ui.pickTime = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`; },
  offers: () => { sim.offers = !sim.offers; },
  askYes: () => { setMorning(sim, sim.ui.pickTime); sim.ui.sheet = "system"; },
  askNo: () => { sim.asks++; finishAsk(); },
  sys: (v) => { sim.notif = v === "allow" ? "allowed" : "refused"; finishAsk(); },
  time: () => { sim.ui.pickTime = sim.settings.morning; sim.ui.sheet = "morning"; },
  saveMorning: () => { setMorning(sim, sim.ui.pickTime); sim.ui.sheet = null; },
  didIt: () => { sim.ui.notice = null; sim.ui.view = "today"; complete(sim); sim.ui.flipped = false; sim.ui.fx = "stamp"; sim.ui.sheet = "feedback"; sim.ui.arg = null; },
  fb: (v) => { sim.run.completions.at(-1).feedback = v; if (!sim.ui.noteOpen) afterFeedback(); },
  fbSkip: () => afterFeedback(),
  openNote: () => { sim.ui.noteOpen = true; },
  note: (slot) => { sim.ui.sheet = "note"; sim.ui.arg = slot ? +slot : sim.run.completions.at(-1).slot; },
  saveNote: (slot) => { const c = sim.run.completions.find((x) => x.slot === +slot); c.note = document.getElementById("notefield")?.value.trim() ?? ""; if (sim.ui.sheet === "feedback") afterFeedback(); else { sim.ui.sheet = sim.ui.view === "program" ? "action" : null; sim.ui.arg = +slot; } },
  oneMore: () => { if (derive(sim).view.opensPaywall) return openPaywall(); pullOneMore(sim); sim.ui.fx = "deal"; sim.ui.notice = null; },
  notToday: () => { sim.ui.notice = null; notToday(sim); },
  notTodayQuiet: () => notToday(sim, { quiet: true }),
  swap: () => { sim.ui.reason = null; sim.ui.sheet = "swap"; },
  reason: (v) => { sim.ui.reason = sim.ui.reason === v ? null : v; },
  swapGo: () => { const ok = swap(sim, sim.ui.reason); sim.ui.sheet = null; sim.ui.flipped = false; sim.ui.fx = "swap"; sim.ui.notice = !ok ? "No other action fits this slot." : swapsLeft(sim) > 0 ? C.swap.leftOne : C.swap.leftNone; },
  tile: (n) => { sim.ui.sheet = "action"; sim.ui.arg = +n; },
  paywall: () => openPaywall(),
  buy: (v) => { sim.ent = v; sim.ui.sheet = null; sim.ui.notice = "Purchased (lab). The sealed letter comes next in the app, then the action opens."; },
  stubNext: () => { sim.ui.notice = "The next-program screen is part of the last slice."; },
};
/** After the clock moves: a new morning closes what was open and clears the moment's leftovers. */
function settle() { sim.ui.sheet = null; sim.ui.notice = null; sim.ui.flipped = false; sim.ui.pending = null; sim.ui.fx = "deal"; }

/** One press. Before the account exists the hands are the onboarding half's; "Start from" works in both. */
function run(name, arg) {
  if (!sim.onb || name === "preset") return HANDS[name]?.(arg);
  const out = ONB.HANDS[name]?.(sim.onb, arg);
  if (out) leaveOnboarding(out);
}
/** What the live phone is showing, in words: lab-feedback.js records it with a note pinned to the phone. */
globalThis.LAB_CONTEXT = () => {
  if (sim.onb) { const o = sim.onb; return { label: `onboarding · ${ONB.idOf(o)}${o.sheet ? ` · sheet ${o.sheet}` : ""}`, state: { living: o.living, rel: o.rel, togetherMonths: o.years * 12 + o.months, answered: Object.keys(o.answers).length, program: R.programs.find((p) => p.id === o.programId)?.name ?? null } }; }
  const d = derive(sim), v = d.view, u = sim.ui;
  const slot = v.slot ?? v.nextSlot ?? sim.run.completions.length;
  const label = `today · ${v.kind === "card" ? v.state : v.kind}${slot ? ` · action ${slot}` : ""}${u.view === "program" ? " · program screen" : ""}${u.sheet ? ` · sheet ${u.sheet}${u.sheet === "paywall" ? ` (${u.arg})` : ""}` : ""}`;
  return { label, state: { program: programOf(sim).name, profile: sim.profile, living: sim.living, rel: sim.rel, access: sim.ent, notifications: sim.notif, clock: `${dateOf(sim.now)} ${hhmm(sim.now)}`, done: sim.run.completions.length, swapsLeft: swapsLeft(sim) } };
};

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { const [k, v] = set.dataset.set.split(":"); document.body.dataset[k] = v; return syncSet(); }
  const flip = e.target.closest("[data-flip]");
  const a = e.target.closest("[data-act]");
  if (a && a.closest("#live, #panel")) {
    if (a.disabled) return;
    run(a.dataset.act, a.dataset.arg);
    return renderLive();
  }
  if (flip) { const deal = flip.closest(".deal"); deal.classList.toggle("flipped"); if (deal.closest("#live")) sim.ui.flipped = deal.classList.contains("flipped"); }
});
document.addEventListener("input", (e) => { if (sim.onb && e.target.closest?.("#live")) ONB.onInput(sim.onb, e.target); });
// A stepper held down runs, as the app's will: the lab's stand-in for twenty taps to reach twenty years.
let hold = 0;
document.addEventListener("pointerdown", (e) => { const a = e.target.closest?.("#live [data-hold]"); clearInterval(hold); if (!a) return;
  const { act: name, arg } = a.dataset; let n = 0; hold = setInterval(() => { if (++n > 4) { run(name, arg); renderLive(); } }, 70); });
for (const up of ["pointerup", "pointercancel"]) document.addEventListener(up, () => clearInterval(hold));
const syncSet = () => document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });

// ── the gallery: every state, still ──────────────────────────────────────
const shot = (kind, id, file, s) => phoneHtml(s, id, file).replace(`<b>${id}</b>`, `<b>${id}${tag(kind)}</b>`);
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const withFeedback = (s, { note = "" } = {}) => { const c = s.run.completions.at(-1); if (note) c.note = note; return s; };

function gallery() {
  const base = { notif: "allowed" };
  const states = [
    shot("changed", "today.waiting", T, scenario({ ...base, done: 1 })),
    shot("new", "today.active", T, scenario({ ...base, done: 1, state: "active" })),
    shot("new", "today.active · reminder set", T, scenario({ ...base, done: 1, state: "active", remind: "18:30" })),
    shot("changed", "today.done", T, scenario({ ...base, done: 2, today: 1 })),
    shot("new", "today.closed", T, scenario({ ...base, done: 1, state: "closed" })),
    shot("new", "today.carried-over", T, scenario({ ...base, done: 1, gap: 2 })),
  ].join("");
  const first = [
    shot("changed", "today.first-time", T, newSim()),
    shot("new", "sheet.when", T, scenario({ ui: { sheet: "when" } })),
    shot("new", "sheet.later-today", T, scenario({ ...base, done: 1, ui: { sheet: "later" } })),
    shot("new", "sheet.notification-time", T, scenario({ ui: { sheet: "ask", pickTime: "09:00" } })),
    shot("new", "today.active · notifications refused", T, (() => { const s = scenario({ done: 1 }); s.notif = "refused"; goActive(s, s.now + 120 * L.MIN); return s; })()),
  ].join("");
  const after = [
    shot("new", "sheet.feedback · feeling", T, (() => { const s = scenario({ ...base, done: 2, today: 1 }); s.run.completions.at(-1).feedback = null; s.ui.sheet = "feedback"; return s; })()),
    shot("new", "sheet.feedback · reaction, with a note", T, (() => { const s = scenario({ ...base, programId: 3, rel: "thriving", done: 2, today: 1 }); s.run.completions.at(-1).feedback = "smiled"; s.run.completions.at(-1).note = "She read it twice, then sent back a photo of her lunch."; s.ui.sheet = "feedback"; s.ui.noteOpen = true; return s; })()),
    shot("changed", "today.done · with a note", T, withFeedback(scenario({ ...base, seed: 5, programId: 3, rel: "thriving", done: 2, today: 1 }), { note: "She read it twice, then sent back a photo of her lunch." })),
    shot("new", "today.done · stage end", T, scenario({ ...base, ent: "premium", done: 5, today: 1 })),
    shot("new", "today.one-more · dealt", T, (() => { const s = scenario({ ...base, done: 2, today: 1 }); pullOneMore(s); return s; })()),
    shot("new", "today.done · two today", T, scenario({ ...base, done: 3, today: 2 })),
    shot("new", "today.done · next is vulnerable", T, scenario({ ...base, done: 3, today: 1 })),
  ].join("");
  const swaps = [
    shot("new", "sheet.swap", T, scenario({ ...base, done: 1, ui: { sheet: "swap", reason: "too_much" } })),
    shot("new", "today.waiting · after a swap", T, (() => { const s = scenario({ ...base, done: 1 }); swap(s, "too_much"); s.ui.notice = C.swap.leftOne; return s; })()),
    shot("changed", "card.back · why this works", T, scenario({ ...base, done: 1, ui: { flipped: true } })),
  ].join("");
  const locked = [
    shot("new", "today.locked", T, scenario({ ...base, done: 5 })),
    shot("changed", "program.live", B, scenario({ ...base, ent: "premium", done: 7, ui: { view: "program" } })),
    shot("changed", "program.live · stages locked", B, scenario({ ...base, done: 5, ui: { view: "program" } })),
    shot("changed", "sheet.done-action", B, (() => { const s = scenario({ ...base, ent: "premium", done: 7, ui: { view: "program", sheet: "action", arg: 5 } }); s.run.completions[4].note = "He noticed the tea before I said anything."; return s; })()),
    shot("changed", "today.program-complete", T, (() => { const s = scenario({ ...base, ent: "premium", done: 20 }); advance(s, L.nextMorning(s.now, s.settings, s.run.enrolledOn) + 60 * L.MIN); return s; })()),
  ].join("");
  return { states, first, after, swaps, locked };
}

// ── the page ─────────────────────────────────────────────────────────────
const TYPE_R1 = [
  ["Display", "t-numeral", "numeral", "44 / 48 · Black", "64 / 60", "2 of 20", "The action number on Today, nowhere else"],
  ["Screen title", "t-display", "display", "32 / 38 · ExtraBold", "40 / 44", "Getting through this", "One per screen"],
  ["Section title", "t-subhead", "subhead", "20 / 26 · ExtraBold", "20 / 26 · SemiBold", "Stage 1 · Stabilise", "Stage theme, action title, Done for today"],
  ["Eyebrow", "t-overline", "overline", "14 / 20 · Medium · muted", "14 / 20 · SemiBold", "Your program", "Program name above Today, “Your program”"],
  ["Body", "t-body", "body", "16 / 24 · Regular", "unchanged", "Get your own footing back before you try to fix anything.", "Stage intent, descriptions, Why this works"],
  ["Meta", "t-meta", "meta (new)", "13 / 18 · Medium · muted", "none", "5 min · On your own", "“4 stages · 20 actions”, the meta row, tile captions"],
];
const P0 = C.programScreen;
const sec = (id, title, small, lead, body, kind = "") => `<section class="lab-sec" id="${id}"><header><h2>${title}<small>${small}</small></h2>${kind}</header><p class="lead">${lead}</p>${body}</section>`;

function renderLab() {
  applyTokens();
  const g = gallery(), ob = ONB.gallery(), O = R.onboarding;
  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>v1 revision lab: onboarding and the Today loop</h1>
    <p>What the 1 December revision does to the app, playable before any of it is built. <b>A program is 20 actions, done at the user's own pace, and nothing is ever lost or failed.</b> Onboarding gets a new user to the first of them with no payment and no commitment ritual on the way. On Today, saying you will is separate from saying you did: “${C.states.imOnIt}”, then “${C.states.didIt}”.</p></div>
  <div class="lab-cols">
    <div class="panel"><h3>In the lab so far</h3>${list(["<b>Onboarding</b> (new in this round): Welcome, the setup screen, the 13 questions and their count, the free text, Results, the program screen in its locked form, the account and sign-in", "<b>The Today loop</b>: every day state and its sheets, the Feedback, the Done card, One more today, swaps, the locked card, the program screen (live form)", "The six text styles and the new parts, in the design system"])}</div>
    <div class="panel"><h3>How to read it</h3>${list([`<b>Play it</b> is one phone running the real rules on the real content: the 13 questions and their scores, all 107 actions, the 45 sequences and the copy are read from the CMS (<code>${R.dataset}</code>).`, `${tag("new")} a screen or state the build does not have. ${tag("changed")} one that changes. ${tag("stub")} a later slice, shown only so the flow can be played.`, "The phones under Play it are still: the same renderer, frozen in one state each."])}</div>
    <div class="panel"><h3>Later slices</h3>${list(["The paywall's five variants and the sealed letter", "The end of a program", "The Me tab", "Notifications in full: the purchase sequence"])}</div>
  </div>

  ${sec("play", "Play it", "one user, the real rules", "Press the phone as a user would, from Welcome to the first action and on through the days. The panel on the right holds what a user cannot do: answer the whole quiz at once, make the analysis slow, and, once on Today, move the clock to see a reminder arrive or the next morning open the next action.", `<div class="simgrid"><div id="live"></div><div id="panel"></div></div>`)}

  ${sec("ob-start", "Welcome, setup, intro", "onboarding steps 1 to 3", `Onboarding is eleven steps, each with one main button, and about four minutes. It asks for less than the build did and shows value before it asks for anything. The three setup questions share one screen, and from there to the last question a count top right says what is left. Replaces #1 to #5.`, `<div class="flow">${ob.start}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list([`<b>Welcome.</b> The tagline is “${O.welcome.tagline}”. The background is built from the six dimension glyphs in their own colours, so the first screen already shows what the app works on.`, "<b>Setup.</b> Living situation, state and time together are one screen. Each choice is three pieces side by side, so all three inputs fit without scrolling and it is plain why Continue is not live yet.", `<b>Time together</b> is two steppers. Years stop at ${O.setup.maxYears} and months at 11, and the value is stored as months: the Me tab cannot read “120 years” again.`, "<b>The count</b> is one rule over the list of screens: 15 on Setup (the intro, 13 questions and the free text), 1 on the last question, hidden on the free text. It replaces the six dots that never filled and the “6 left” that was wrong.", "<b>The intro</b> keeps its content. Its “4-6 minutes” is a CMS field, to time again on the shorter flow."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["The glyphs drift and come and go on the live phone, about two thirds of them showing at a time. The still phone shows them all at rest, which is also its Reduce Motion form.", "Hold a stepper down in Play it and it runs, as it will in the app."])}</div></div>`)}

  ${sec("ob-quiz", "The questions and the free text", "steps 4 and 5", `Thirteen questions, one plain card each. Continue goes live on a pick and nothing moves until it is pressed. The round plate, the hand of two cards and the tray of six sockets are gone, and so is the envelope: the sealed letter moves to after payment. Replaces #6 to #20.`, `<div class="flow">${ob.quiz}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list(["<b>No auto-advance.</b> The build moved on 350 ms after a tap. Now an answer can be changed before Continue.", "<b>The swap between questions</b> is a short cross-slide and nothing else: it is seen thirteen times in a row. Motion is kept for where something is earned, the graph drawing on Results and the card dealt on Today.", "<b>No dimension on a question.</b> Dimensions appear on the intro, on Results, on the Me tab and on the back of an action card.", `<b>The free text</b> is a lined field. “${O.freeText.skip}” shows while it is empty; once something is typed Continue is live and Skip steps aside. It feeds the analysis and is shown nowhere else.`])}</div>
      <div class="panel"><h4>The 13th question</h4>${list(["The blind spot has six answers, one per dimension. It is the last card and counts as “1 left”.", "It still takes 15 off that dimension's starting score, as the build does. See For Valentin."])}</div></div>`)}

  ${sec("ob-results", "Results", "step 6", `“${O.results.title}”: the same spider graph as the Me tab, with each starting score printed at its point. This is the baseline every later change is measured from. One Start here marker, always on the recommended program's primary dimension, and the analysis under it. The bars and the second star are gone. Replaces #20 and #21.`, `<div class="flow">${ob.results}</div>
    <div class="lab-notes"><div class="panel"><h4>The analysis</h4>${list(["The graph shows at once and the analysis arrives in a skeleton. “See your program” is live throughout: the user is never held.", `After ${O.results.analysisTimeout} seconds, or on any error, the fallback sentence takes its place. The seconds are a CMS field.`, "Whatever the model writes is checked before it is shown: two or three sentences, under 60 words, no number, no em dash. Anything else is replaced by the fallback.", `${tag("stub")} The three texts here are written by hand to the spec's rules, one per state. The app's are written by the model from the scores, the state, the living situation and the free text.`])}</div>
      <div class="panel"><h4>One reason, one marker</h4>${list(["A strained user's program is picked by the state, so Results leads with the state and Start here sits on what that program works on.", "Everyone else: Start here is the lowest score among the dimensions their programs are built on.", "The strength named first is never the dimension the program works on, so a flat profile cannot read as “strong and weak in the same thing”."])}</div></div>`)}

  ${sec("ob-program", "The program screen, locked form", "step 7", `One recommended program, shown on the same screen the user will live on later: “${P0.eyebrow}” as an eyebrow, the name as the title, its one reason, and the four stage rows. Stage 1 is open; stages 2 to 4 are locked but readable, and only here does the intensity carry its word. No price and no offer. Replaces #22 to #24 and #27.`, `<div class="flow">${ob.program}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list(["<b>One program.</b> The “Or start with” card is a text link, “See other programs”, for a user who rejects the recommendation. It lists the programs open to their state, each with its own one reason; picking one replaces the program on the screen.", "<b>The reason never cites a dimension the program does not work on.</b> It is the state for a strained user and the program's primary dimension for everyone else.", "<b>The free block</b> replaces “Ready to commit?” and the trial timeline. It is pinned with the button: under four stage rows it fell below the fold.", "<b>The vertical timeline is gone.</b> The four rows are the ones on Today's program screen, so there is one component to learn."])}</div>
      <div class="panel"><h4>Who is offered what</h4>${list(["Strained: Getting through this, or Warmth under pressure.", "Thriving: the five everyday programs, ranked by the lowest score on each one's primary dimension.", "Drifting: all seven, ranked the same way.", "The table beside the live phone shows the ranking for whoever is playing."])}</div></div>`)}

  ${sec("ob-account", "Account and sign-in", "step 8", `“${O.account.title}” comes after the program, and everything answered before it carries over. Apple, Google, or an email: no password. Entering an email creates the account and goes straight on to Today; the emailed link confirms the address later. Steps 9 to 11 (the first Today, the notification time and the soft offer) are under First time below. Replaces #25 and #26.`, `<div class="flow">${ob.account}</div>
    <div class="lab-notes"><div class="panel"><h4>Signing in</h4>${list(["“Already have an account? Sign in” is on Welcome and on this step. It offers Apple, Google and an emailed link.", "The email carries a 6-digit code as well as the link, and the waiting screen has a field for it: a link opened on a laptop cannot sign in a phone.", "An email that already has an account is not turned into a second one. The step sends the code and signs in to the account that exists; its program wins."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["Apple and Google go straight through here. In the app each raises its system sheet.", "In Play it any six digits sign in, and 000000 shows the error."])}</div></div>`)}

  ${sec("states", "Day states", "four states, one main button each", `Every day moves through Waiting, Active, Done or Closed, and the next morning always starts fresh with the same action or the next one. One main button per state; everything else is a quiet text link. Replaces #28, #30, #33 and #34.`, `<div class="flow">${g.states}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed on the screen</h4>${list(["<b>The number</b> is the action's, “2 of 20”, never a day. It belongs to the card on screen, so a Done card keeps its own number.", "<b>The stage line</b> and five dots replace the week track and its tiles. Done is filled, the open card is ringed.", "<b>“3 of 5 this week”</b> replaces the streak. It resets on Monday and is never shown as lost.", "<b>No dimension on the front of the card.</b> The corner figure is lavender, not a dimension's colour: a colour that changed from day to day would expose the mix the copy no longer explains. The dimension is on the back.", "<b>The line under the stage</b> is the stage's intent. It replaces “Why this one”, which cited a score.", "<b>Tomorrow's card</b> says when, which stage, how long and with whom. Never the action."])}</div>
      <div class="panel"><h4>Closed and carried over</h4>${list(["“Not today” closes the day. The card lies flat: no slab, nothing to press but “I did it after all”.", "A card left Waiting or Active when the next morning passes is simply yesterday's. It returns with one neutral line and no notification mentions it.", "Nothing here is red, struck through or counted down."])}</div></div>`)}

  ${sec("first", "First time, and the ask", "onboarding steps 9 to 11: the commit screen is gone", `The user lands on the real Today. Three differences: one intro line above the card, “1 of 20 actions” so the unit is clear once, and the notification ask at the first “${C.states.imOnIt}”, after Now or Later today is picked and before the card turns Active. Replaces #27 and #28.`, `<div class="flow">${g.first}</div>
    <div class="lab-notes"><div class="panel"><h4>The ask</h4>${list(["The time picked is when a day starts, whether or not notifications are allowed.", "“Not now” is offered once more at the next “I’m on it”, then never. The system prompt only comes after a yes.", "A choice under Later today is hidden once its time has passed or falls after the next morning."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["The time is stepped in quarter hours here; the app uses the platform's wheel.", "The system prompt is a drawing. In Play it, both of its answers work."])}</div></div>`)}

  ${sec("after", "After Did it", "the Feedback, then Done", `The stamp lands and the completion is written. The Feedback rises: one question chosen by the action, one tap, a note if wanted. It closes onto the Done card: the celebration line, the stage dot filling, and the score stepping outward. At the end of a stage the small graph gives way to the full one. Replaces #33 to #39.`, `<div class="flow">${g.after}</div>
    <div class="lab-notes"><div class="panel"><h4>One more today</h4>${list(["It deals the next action of the program, in Waiting, and it counts. Once a day.", "Not offered when the next action is vulnerable.", "If the pulled card is not done it is simply tomorrow's.", "After action 5, for a user without access, it opens the paywall. The paywall never covers “Stage 1, done.”"])}</div>
      <div class="panel"><h4>The line</h4>${list(["First match wins: program end, stage end, first action, back after a gap, vulnerable, then the action's pool mixed with the everyday pool.", `Never one of the last ${C.celebrationLines.noRepeatWithin} shown.`, "The panel beside the live phone names the pool the last line came from."])}</div></div>`)}

  ${sec("swaps", "Swaps and the card's back", "2 per program", `“Swap this one” is for an action the user does not want to do at all. The replacement is the slot's backup from the owner's sheet, so nothing is computed. A swapped card cannot be swapped again. This replaces the Shuffle.`, `<div class="flow">${g.swaps}</div>`)}

  ${sec("locked", "The locked card and the program screen", "stage 1 is free; the first paid thing is action 6", `When the next action is 6 or later and the user has no access, Today shows the done stage above a locked card: no swap, no Not today, no One more, because there is no open action. The program screen is one component with the same four rows everywhere; a done tile opens the only place past actions are read. Replaces #31, #32, #36, #40 and #41.`, `<div class="flow">${g.locked}</div>
    <div class="lab-notes"><div class="panel"><h4>The program screen</h4>${list(["Its title is the program's name. “Your program” is an eyebrow only. “The board” is gone as a name.", "Upcoming actions are numbered and inert: an action is never shown before its day.", "The intensity is three bars. The word appears only on the onboarding form of this screen (a later slice)."])}</div>
      <div class="panel"><h4>Gone with it</h4>${list(["The week sheet, the diary and the history list", "W1 to W4, “Week 1 of 4”, the dot and “now”", "The reflection words on a past day"])}</div></div>`)}

  ${sec("type", "Text styles and parts", "what changed in the design system for this", `FB 9's six roles become the whole content scale, in one family. They are in <code>ledge.css</code> behind <code>body[data-type="r1"]</code>, which this page sets and the system page does not yet: sign them off here and the attribute goes. The parts are in <code>parts.js</code> under “v1 revision parts”.`, `<div class="lab-notes"><div class="panel"><table class="lab-t typet"><tr><th>Role</th><th>Becomes</th><th>Was</th><th>Looks like</th><th>Used for</th></tr>
      ${TYPE_R1.map(([role, cls, , now, was, sample, use]) => `<tr><td>${role}</td><td>${now}</td><td>${was}</td><td><span class="${cls}">${sample}</span></td><td>${use}</td></tr>`).join("")}</table>
      <p class="nf-why">Heading (24) and caption (14 regular) are retired. Until every screen is converted they fall to Section title and Meta, so nothing renders in a seventh style.</p></div>
      <div class="panel"><h4>New parts</h4>${list(["<code>actionNumber</code>, <code>stageLine</code>, <code>stageDots</code>, <code>weeklyCount</code>: position", "<code>metaRow</code>, <code>effortBars</code>: “5 min · On your own” and the bars, with no word", "<code>actionCardR1</code>: waiting, active, closed; no dimension on the front", "<code>doneCardR1</code>: the card, stamped", "<code>spiderR1</code>: one chart, with printed scores, the starting outline and a stepping point", "<code>lockedCardR1</code>, <code>nextCardR1</code>, <code>stageRowR1</code>", "<code>sheetR1</code>, <code>noticeR1</code>, <code>timeStepR1</code>"])}</div></div>`)}

  ${sec("open", "For Valentin", "what each slice had to decide or draft", "Each of these is a default built so the work is not blocked. The copy drafts are fields in the CMS, so changing one needs no build.", `<div class="lab-notes"><div class="panel"><h4>Onboarding: decide by looking</h4>${list([
      "<b>Setup is three choices side by side,</b> not three rows each. Rows pushed the steppers below the fold, under a Continue that was off for no visible reason.",
      "<b>Time together counts as set once it is above zero.</b> The steppers start at 0 years, 0 months, and Continue waits for the two choices and this.",
      "<b>The intro shows the count too</b> (“14 left”). The spec names it on Setup and on the questions; a count that vanished for one screen read as a mistake.",
      "<b>Start here</b> is a flag by the dimension's name and a ring on its point.",
      "<b>The free block is pinned with “Start this program”</b>, where the spec lists it after the rows.",
      "<b>“See other programs” is a sheet.</b> Results is behind the user by then, so Start here stays on the first recommendation.",
      "<b>Results has no Back,</b> as the spec says. So answers cannot be changed after the free text.",
      "<b>The welcome field:</b> the glyphs keep their dimension colours, smaller ones brighter. The logo and its glow stay.",
    ])}<h4>Onboarding: rules that need your yes</h4>${list([
      "<b>A thriving user whose lowest score is Resilience.</b> No program open to them is built on it (programs 2 and 7 are for strained and drifting users), so Start here and the reason sit on their lowest score that a program does cover. Try it: Thriving, with both Resilience questions on the first answer.",
      "<b>The blind spot still takes 15 points off.</b> The build's scoring is kept as it is. Now that Results prints the scores, the user who named Curiosity as a blind spot sees Curiosity drop. Keep, soften or drop?",
      `<b>A program that is not the recommended one</b> cannot honestly say “where you have the most room to grow”. In the list, and once picked, it reads “${fmt(P0.otherReason, { dimension: "Reliability" })}”. A program built on an equally low score keeps the full line.`,
      `<b>The fallback for a strained user.</b> The spec's sentence ends “where you have the most room to grow”, but their program is picked by the state. Theirs reads: “${fmt(O.results.analysisFallbackInDifficulty, { reason: R.programs[1].reason, top: "Reliability" })}”`,
      "<b>An email that is already registered</b> goes to the code screen and signs in to that account, whose program wins over the quiz just taken.",
      `<b>The intensity words are now on show.</b> Each stage's level is one CMS field, carried over from the old weeks. Your arc says stages 3 and 4 are moderate to vulnerable, but these read Easy: ${R.programs.flatMap((p) => p.stages.map((st, i) => (i >= 2 && st.intensity === "easy" ? `${p.name}, stage ${i + 1}` : "")).filter(Boolean)).join("; ") || "none"}. Right as they are, or to correct?`,
    ])}</div><div class="panel"><h4>Onboarding: copy with no source line (drafts)</h4>${list([
      `Under “${O.account.title}”: “${O.account.body}”`,
      `The buttons “${O.account.appleCta}” and “${O.account.googleCta}” on the account step; sign-in keeps “${O.signIn.appleCta}”`,
      `The sign-in screen: “${O.signIn.title}”, “${O.signIn.emailCta}”`,
      `The code screen: “${fmt(O.signIn.codeBody, { email: "sam@example.com" })}” / “${O.signIn.codeCta}” / “${O.signIn.resend}” / “${O.signIn.codeError}”`,
      `The same screen for an email that is taken: “${fmt(O.signIn.codeExisting, { email: "sam@example.com" })}”`,
      `The list behind See other programs: “${P0.otherProgramsTitle}”`,
    ])}<h4>Open in the spec, built as a default</h4>${list([
      "<b>The setup counter:</b> 15, from the rule above.",
      `<b>Intro length:</b> “${O.intro.timeChip}” is unchanged and is a CMS field.`,
      `<b>The analysis:</b> ${O.results.analysisTimeout} seconds before the fallback (a CMS field). Which model, and the language once the app is translated, are still yours.`,
      "<b>Account before confirmation:</b> played as proposed. Whether the auth provider allows it is checked before the build.",
      `<b>Free text:</b> up to ${O.freeText.limit} characters, the same as a note. Where it is stored and whether it can be deleted are still open.`,
    ])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>The Today loop: decide by looking</h4>${list([
      "<b>“Toast”.</b> The spec asks for two toasts (the first Not today, after a swap). Ledge has no floating toast, so they are shown as a line that rises in place above the button. Keep, or add a toast to the system.",
      "<b>The Feedback and the note.</b> One tap answers and closes. “Add a note” opens the field first; then Save closes. The note can also be added from the Done card afterwards.",
      "<b>“Conversation” reads “Together”</b> on the meta row, as the spec's two values imply. Three actions that work either way read “On your own or together”.",
      "<b>The card's corner</b> is lavender on every card (see Day states).",
      "<b>Score steps</b> are 1 per action and 5 on completion, the placeholder for the open decision.",
      "<b>The vulnerable pool has two lines</b> and the rule forbids the last five. When both are recent the one shown longest ago returns. More lines would avoid it.",
    ])}</div><div class="panel"><h4>The Today loop: copy with no source line (drafts)</h4>${list([
      `Reminder on an Active card: “${fmt(C.states.reminderSet, { time: "18:30" })}”`,
      `After the last swap: “${C.swap.leftNone}”`,
      `Leaving the Feedback: “${C.feedback.skip}”, and the note's “${C.feedback.noteSave}”`,
      `An action that works either way: “${C.moments.all}”`,
      "“Edit” on a saved note, and “No answer” when the Feedback was skipped (lab only, not yet in the CMS)",
    ])}<h4>Not in this slice</h4>${list(["Motion as it will feel: these are CSS stand-ins for the springs and haptics. Layout, order, copy and states can be signed off here; feel needs a device.", "Before and after side by side with the 26 November screenshots."])}</div></div>`)}`;
  renderLive();
  syncSet();
}

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
})();
