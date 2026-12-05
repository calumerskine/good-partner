// v1 revision lab: docs/superpowers/specs/2026-12-01-v1-revision-design.md on screen, before it is built in the app.
// TEMPORARY: it goes (with its CSS, HTML, data file and the entries in index.html and design-gp/src/content.json)
// once the revision ships and its screens move into screens-v2.js. v1-revision-loop.js outlives it: those rules
// become the app's modules.
//
// Six slices. Onboarding (design §7; the owner's docs/product/specs/onboarding-spec.md) is in
// v1-revision-onboarding.js, the paywall and the sealed letter (design §11; paywall-and-pricing.md) are in
// v1-revision-offer.js, the end of a program (design §12; core loop doc §10) is in v1-revision-ending.js, and the Me tab
// (design §13) is in v1-revision-me.js: this file calls each once and hands it the helpers they share. The Today loop (design §8 and §9;
// docs/product/specs/today-spec.md) is here, with the routing into the paywall, what a purchase does, what follows
// action 20 and the start of a second program. One simulated user runs through all of it: Play it starts at Welcome,
// hands over to Today when the account step ends, and goes on into a second program; the tab bar opens the Me tab on
// the same user at any point. Notifications (design §10) are drawn by v1-revision-notifications.js: the planner runs
// here, on that same user, and what it has set on the device is frozen between two uses of the app (`s.planned`), so
// moving the clock is the phone in a pocket and a press on it is the app running again.
//
// Nothing here is typed by hand that the CMS holds: actions, sequences, swaps, stage themes and every line of copy
// come from v1-revision-lab-data.js, exported from the Sanity `revision` dataset. The rules are LOOP
// (v1-revision-loop.js, checked by v1-revision-loop.check.mjs). URL flags: #dark, and #today to start Play it on
// the first Today and not at Welcome.

(() => {
const R = R1_DATA, C = R.today, L = LOOP, D = dimById;
/** The soft offer's wait, from the CMS (round 4: 4 s, "halfway" from round 3's 8). */
const SOFT_WAIT = L.softOfferWait(R.paywall.variants.soft.waitSeconds), SOFT_SECONDS = `${SOFT_WAIT / 1000} second${SOFT_WAIT === 1000 ? "" : "s"}`;
const fmt = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const act = (name, arg = "") => `data-act="${name}"${arg === "" ? "" : ` data-arg="${arg}"`}`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const programById = (id) => R.programs.find((p) => p.id === id);
const programOf = (s) => programById(s.programId);
const stageOf = (s, n) => programOf(s).stages[n - 1];
const stageLabel = (s, n) => fmt(R.config.formats.stageLine, { n, theme: stageOf(s, n).theme });
const metaOf = (a) => metaRow(fmt(R.config.formats.meta, { minutes: a.m, moment: C.moments[a.mo] }), a.i);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateOf = (ms) => { const d = new Date(ms); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (ms) => { const d = new Date(ms); return `${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]}`; };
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
/** A run: one program, its frozen sequence for this user's profile, and a clean day. The first and every later one. */
function beginRun(s) {
  const has = (k) => !!R.sequences[`${s.programId}-${k}`];
  s.profile = L.profileKey(s.living, s.rel, has);
  const entries = R.sequences[`${s.programId}-${s.profile}`];
  // momentSeen: the program moment has played (it replays from the event queue if the app was killed in front of it).
  s.run = { programId: s.programId, enrolledOn: L.keyOf(s.now), sequence: entries.map((e) => R.actions[e[0]]), entries, swapped: {}, swapsUsed: 0, swapLog: [], completions: [], lines: [], momentSeen: false };
  s.run.startScores = scoresOf(s); // where this program starts: the dashed outline on its stage moments and its end
  s.days = {}; s.planned = null;
  // screen: a full screen over Today (the paywall, the letter, the four that follow action 20); variant: which paywall;
  // afterBuy: what the purchase resumes; nextRel and pick: the state answered and the program picked on the next-program screen.
  // view: "today", "program" or "me". resent and empty are the Me tab's: the confirmation link sent again, and the
  // still-only state with no scores to read.
  s.ui = { view: s.ui?.view === "me" ? "me" : "today", resent: false, empty: false, sheet: null, arg: null, flipped: false, notice: null, fx: null, pending: null, reason: null, noteOpen: false, noteFrom: null, pickTime: null, screen: null, variant: null, afterBuy: null, nextRel: null, pick: null };
  return s;
}
function enrol(s) {
  s.baseline ??= baselineFor(programOf(s)); // onboarding hands over the quiz's own scores
  s.history = []; s.outbox = []; s.launchEnds ??= null; // launchEnds: the date in the store offering's metadata, when there is one
  // For the Me tab: the day the account was made, and the blind spot named in the quiz (onboarding hands over its own).
  s.joinedOn = L.keyOf(s.now); if (s.blind === undefined) s.blind = programOf(s).primary;
  s.owned ??= s.ent === "oneshot" ? [s.programId] : []; // programs bought on their own: program_1 to program_8
  // paywallSeenOn is paywall_first_seen_at as a day key; letterAsked is sealed_letter_asked_at (data-model §3).
  s.flags = { notToday: false, softOffer: false, paywallSeenOn: null, letterAsked: false, imOnIt: false };
  s.letter = { text: "", sealed: false, opened: false, sealedOn: null };
  return beginRun(s);
}
/** The next program: the finished run joins the history, and a new one starts from where the scores are now
 *  (data-model §4.4). Swaps, the sequence and the day are the new run's; what the user has seen and bought is kept. */
function startNext(s, programId, rel = s.rel) {
  s.history.push({ programId: s.programId, completions: s.run.completions, actionIds: s.run.sequence.map((a) => a.id), days: L.daysTaken(s.run) });
  s.programId = programId; s.rel = rel;
  beginRun(s); s.ui.fx = "deal";
  return s;
}
const pastOf = (s) => s.history.flatMap((h) => h.completions);
const completedIds = (s) => [...s.history.map((h) => h.programId), ...(s.run.completions.length >= 20 ? [s.programId] : [])];
const doneActionIds = (s) => [...s.history.flatMap((h) => h.actionIds), ...s.run.completions.map((c) => s.run.sequence[c.slot - 1].id)];
/** Scores count every action of every run, and one bonus per finished program (data-model §4.4). */
function scoresOf(s, { bonus = true } = {}) {
  const finished = s.history.map((h) => programById(h.programId).primary);
  return L.scores({ baseline: s.baseline, completions: [...pastOf(s), ...s.run.completions], steps: R.config.scoreSteps,
    completedPrimaries: s.run.completions.length >= 20 && bonus ? [...finished, programOf(s).primary] : finished });
}
/** After a finished program: who is offered what, on today's scores, for the state given (data-model §4.6). */
const nextList = (s, scores, rel = s.rel) => L.nextPrograms({ programs: R.programs, state: rel, scores, completedIds: completedIds(s), after: programOf(s).next ?? [] });
// offer: what the store and the CMS hold that the paywall waits on (design §11.3). All absent, as it will ship.
// togetherMonths and account are what onboarding hands over besides the scores: 76 months is 6 years and 4 months.
const newSim = (o = {}) => enrol({ programId: 2, living: "cohabitants", rel: "strained", ent: "free", launch: true, offer: { monthly: false, upgrade: false, quotes: false }, notif: "unasked", asks: 0, offers: false,
  togetherMonths: 76, account: { via: "apple", email: "sam@icloud.com", confirmed: true },
  settings: { morning: C.notifications.morningDefault, evening: C.notifications.eveningDefault }, now: START, pick: picker(o.seed ?? 11), ...o });

// The access word is the panel's switch; `owned` is the list a one-shot holder holds, since the next program can be
// bought on its own too.
const entitlementsOf = (s) => ({ loading: s.ent === "loading", premium: s.ent === "premium", programs: s.ent === "oneshot" ? s.owned : [] });
/** Whether this user has ever bought anything: the app reads it from the store's purchase history. Here it follows
 *  from where they are, since nobody gets past action 5 or into a second program without paying. */
const paidBefore = (s) => s.ent === "premium" || s.ent === "oneshot" || s.owned.length > 0 || s.run.completions.length > 5 || s.history.length > 0;
function derive(s) {
  const key = L.dayKey(s.now, s.settings, s.run.enrolledOn);
  const entitlements = entitlementsOf(s);
  const access = (slot) => L.resolveAccess({ slot, programId: s.programId, entitlements });
  const view = L.today({ run: s.run, days: s.days, key, access });
  const pos = L.position({ view, run: s.run, key, target: C.position.weeklyTarget, earlier: pastOf(s) });
  const done20 = s.run.completions.length >= 20;
  const scores = scoresOf(s), beforeBonus = done20 ? scoresOf(s, { bonus: false }) : scores;
  // Once the run is complete: which step of the ending is next (design §12), and whether a program may be started.
  const end = done20 ? L.programEndStep({ momentSeen: s.run.momentSeen, letter: s.letter, entitlements, completedIds: completedIds(s) }) : null;
  const canStart = (id) => L.canStart({ programId: id, priorRuns: s.history.length + 1, entitlements });
  const row = s.days[key] ?? { state: "waiting" };
  const sentToday = s.outbox.filter((n) => n.key === key).length;
  // Locked out without ever having paid: the purchase sequence, counted from the day action 5 was done (design §10.3).
  const anchorKey = L.sequenceAnchor({ view, completions: s.run.completions, everPurchased: paidBefore(s) });
  const lock = anchorKey ? { anchorKey, offers: s.offers, launch: s.launch, launchEnds: s.launchEnds, sent: s.outbox.map((n) => n.type) } : null;
  const plan = L.notificationPlan({ now: s.now, key, view, row, settings: s.settings, enrolledOn: s.run.enrolledOn, allowed: s.notif === "allowed", sentToday, lock });
  return { key, view, pos, scores, beforeBonus, end, canStart, row, access, plan, sentToday, lock };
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
  rowOf(s, d.key).remindAt = null; s.planned = null;
}
function goActive(s, at) {
  const d = derive(s), row = rowOf(s, d.key);
  row.state = "active"; row.onItAt = s.now; // when it was said: the evening check keeps an hour's distance from it
  row.remindAt = at && s.notif === "allowed" ? at : null;
  s.flags.imOnIt = true; s.planned = null;
  if (at && s.notif !== "allowed") s.ui.notice = C.states.notificationsOff;
}
function notToday(s, { quiet = false } = {}) {
  const d = derive(s), row = rowOf(s, d.key);
  row.state = "closed"; row.remindAt = null; s.planned = null;
  if (!s.flags.notToday && !quiet) s.ui.notice = C.states.firstNotToday;
  s.flags.notToday = true;
}
function pullOneMore(s) {
  const d = derive(s);
  s.days[d.key] = { ...rowOf(s, d.key), state: "waiting", oneMore: true, remindAt: null }; s.planned = null;
}
function swap(s, reason) {
  const d = derive(s), slot = d.view.slot, [, b, x] = s.run.entries[slot - 1];
  const ids = s.run.sequence.map((a) => a.id);
  const target = L.swapTarget({ backup: R.actions[b].id, alternate: R.actions[x].id }, ids);
  if (!target) return false;
  s.run.swapLog.push({ slot, from: s.run.sequence[slot - 1].t, to: R.actions.find((a) => a.id === target).t, reason, profile: s.profile });
  s.run.sequence[slot - 1] = R.actions.find((a) => a.id === target);
  s.run.swapped[slot] = true; s.run.swapsUsed++;
  const row = rowOf(s, d.key); row.state = "waiting"; row.remindAt = null; s.planned = null;
  return true;
}
const swapsLeft = (s) => C.swap.perProgram - s.run.swapsUsed;
/** What the device holds: the plan as it stood the last time the app ran. Everything the user does in the app
 *  clears it (`s.planned = null`) and it is made again; the clock alone never does, because a local notification
 *  is set ahead and nothing rebuilds it while the app is closed. */
const plannedOf = (s) => (s.planned ??= derive(s).plan);
/** Move the clock with the app closed, delivering what was set on the way. A user who stays away runs the plan dry. */
function advance(s, to) {
  if (to <= s.now) return;
  for (const n of plannedOf(s)) if (n.at > s.now && n.at <= to) s.outbox.push(n);
  s.now = to;
}
function setMorning(s, time) {
  if (time === s.settings.morning) return;
  const key = L.dayKey(s.now, s.settings, s.run.enrolledOn);
  s.settings = { ...s.settings, morningChangedOn: key, morning: time }; s.planned = null;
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
  // A scenario starts with a clean lock screen, except the purchase reminders: each goes out once, so the ones
  // already delivered are part of who this user is.
  s.outbox = s.outbox.filter((n) => NOTIFY.isSequence(n.type)); s.planned = null; Object.assign(s.ui, ui);
  return s;
}
const feedbackFor = (s, i) => { const a = s.run.sequence[s.run.completions.at(-1).slot - 1]; const opts = a.f === "reaction" ? C.feedback.reactionOptions : C.feedback.feelingOptions; return opts[i % opts.length].value; };

// ── parts only this lab needs ────────────────────────────────────────────
const tag = (kind, label = kind) => `<span class="nf-tag ${kind}">${label}</span>`;
const mainBtn = (label, attrs, hue = "indigo") => `<button class="ledge solid r-button btn hue-${hue}" ${attrs}><span class="face t-button"><span>${label}</span></span></button>`;
/** The main button, off until its condition holds. */
const ctaBtn = (label, attrs, on = true) => (on ? mainBtn(label, attrs) : mainBtn(label, `${attrs} aria-disabled="true"`).replace('class="ledge ', 'class="ledge disabled '));
const linkBtn = (label, attrs) => `<button ${attrs}>${label}</button>`;
const choice = (label, attrs, sub = "") => `<button class="ledge soft option hue-gray" ${attrs}><span class="face"><span class="t-label grow">${label}</span>${sub ? `<span class="t-meta">${sub}</span>` : ""}${icon("chev")}</span></button>`;
const pick = (label, sel, attrs, kind = "radio") => `<button class="ledge soft option hue-gray ${sel ? "selected" : ""}" ${attrs}><span class="face"><span class="marker ${kind === "check" ? "box" : ""}">${icon("check")}</span><span class="t-label">${label}</span></span></button>`;
const stub = (text) => `<div class="stubnote">${tag("stub")}<span>${text}</span></div>`;
const scoredDims = (scores) => DIMS.map((d) => ({ ...d, score: scores[d.id] }));
const feedbackOf = (a) => (a.f === "reaction" ? { q: C.feedback.reactionQuestion, opts: C.feedback.reactionOptions, prompt: C.feedback.notePromptReaction } : { q: C.feedback.feelingQuestion, opts: C.feedback.feelingOptions, prompt: C.feedback.notePromptFeeling });

// ── Today ────────────────────────────────────────────────────────────────
// The header is the same in every state (feedback round 2, §1): the program as a pill, the stage as the title, and
// the stage's five tiles. The pill is the one way to the program screen; a done tile opens that action's sheet.
function head(s, d) {
  const st = d.pos.stage, u = s.ui;
  return todayHeadR1({ program: programOf(s).name, programAct: act("program"), title: stageLabel(s, st), intent: stageOf(s, st).intent,
    tiles: d.pos.tiles.map((t) => ({ ...t, act: act("tile", t.n) })), just: u.fx === "stamp", // the tile turns once, on the beat: not again when the Feedback closes
    fx: u.fx === "deal" ? "fx-arrive" : u.fx === "stamp" ? `beat ${beatOf(d) === "short" ? "short" : ""} ${u.hold ? "fx-hold" : ""}` : "" });
}
/** Which beat Did it plays: the full one, or the short form for the day's second completion (round 3, §3). */
const beatOf = (d) => L.beatOf({ oneMore: !!d.row.oneMore });
/** Tomorrow, as one line (round 3, §4): when the next action arrives, and nothing about it. Shown once today's action
 *  is done, and in no other state (round 2, §1.5). The whole line opens the morning time. */
function nextLine(s, d) {
  const slot = d.view.nextSlot;
  if (!slot || slot > 20) return "";
  const time = L.clock(s.settings.morning);
  return nextLineR1({ label: fmt(C.nextCard.label, { time: `<u>${time}</u>` }), aria: esc(fmt(C.nextCard.a11y, { time })), act: act("time") });
}
const cardCopy = () => ({ flip: C.flipHint, back: C.backHint, badge: C.states.activeBadge, closed: C.states.closed });

function todayBody(s, d = derive(s)) {
  const v = d.view, u = s.ui;
  const notice = u.notice ? noticeR1(u.notice) : "";
  // The store has not answered: the header's shapes (a pill, a title, five tiles), a card and a button.
  if (v.kind === "pending") return { pre: todayCornerR1(), foot: "", body: `<div class="r1head pulse">${skel("52%", 46, 16)}<div class="stack g8">${skel("64%", 30, 8)}${skel("92%", 20, 8)}</div><div class="wt lg">${skel("100%", 60, 16).repeat(5)}</div></div><div class="pulse">${skel("100%", 300, 20)}</div><div class="pulse">${skel("100%", 56, 24)}</div>` };

  if (v.kind === "card") {
    const a = s.run.sequence[v.slot - 1];
    // The first Today has no intro line (round 4): the program screen's free block says the rhythm, one screen before.
    const above = v.carried && v.state !== "closed" ? C.position.carriedOver : "";
    const left = swapsLeft(s), canSwap = left > 0 && !s.run.swapped[v.slot];
    const swapLink = canSwap ? linkBtn(fmt(C.swap.link, { n: left }), act("swap")) : "";
    const reminder = v.remindAt ? fmt(C.states.reminderSet, { time: L.clockOf(v.remindAt) }) : "";
    const card = actionCardR1(a, D(a.d), { state: v.state, flipped: u.flipped, reminder, meta: metaOf(a), copy: cardCopy(), fx: u.fx === "deal" ? "fx-deal" : u.fx === "swap" ? "fx-swap" : "" });
    const controls = v.state === "waiting" ? `${mainBtn(C.states.imOnIt, act("imOnIt"))}<div class="r1links">${linkBtn(C.states.notToday, act("notToday"))}${swapLink}</div>`
      : v.state === "active" ? `${mainBtn(C.states.didIt, act("didIt"), "green")}<div class="r1links">${linkBtn(C.states.remindMe, act("remind"))}${linkBtn(C.states.notToday, act("notToday"))}${swapLink}</div>`
      : `<div class="r1links">${linkBtn(C.states.didItAfterAll, act("didIt"))}</div>`;
    return { pre: todayCornerR1(), body: `${head(s, d)}${above ? `<p class="aboveline">${above}</p>` : ""}${card}`, foot: `${notice}${controls}` };
  }

  if (v.kind === "done") {
    const c = s.run.completions.find((x) => x.slot === v.slot), a = s.run.sequence[v.slot - 1], dim = D(a.d);
    if (v.final) return restBody(s, d, notice); // action 20's Done state is the program moment; Today rests behind it
    const to = d.scores[a.d], milestone = v.slot % 5 === 0;
    const reward = milestone
      ? `<div class="stagemoment">${spiderR1(scoredDims(d.scores), { size: 290, scores: true, ghost: s.run.startScores, draw: u.fx === "step" })}</div>`
      : `<div class="scorestrip ${u.fx === "step" ? "fx-step" : ""}">${spiderR1(scoredDims(d.scores), { size: 92, labels: false, step: { id: a.d, from: c.from, to } })}
          <div class="stack g4"><span class="t-meta">${dim.name}</span><span class="delta"><span class="was">${c.from}</span><span class="arrow">→</span><span class="now">${to}</span></span></div></div>`;
    const note = c.note ? `<div class="card-flat stack g4 notecardlet"><div class="between"><span class="t-meta">${C.feedback.yourNote}</span><button class="link" ${act("note")}>${C.feedback.editNote}</button></div><p class="t-body">${esc(c.note)}</p></div>` : "";
    const more = v.canOneMore ? mainBtn(C.states.oneMoreToday, act("oneMore")) : "";
    // Done only (round 3, §2): nothing is pinned, so the buttons cover nothing and scroll with the page. Round 4: the
    // order is the card, the score, the note, tomorrow's line, then the button section, which closes the page. On a
    // page shorter than the screen the section rests at the bottom (`margin-top: auto`); on a longer one it follows.
    const tail = `${notice}${more}${c.note ? "" : `<div class="r1links">${linkBtn(C.feedback.addNote, act("note"))}</div>`}`;
    return { pre: todayCornerR1(), foot: "",
      body: `${head(s, d)}${doneCardR1(a, { line: c.line, status: C.states.doneStatus, fx: u.fx === "stamp" ? "fx-stamp" : "", beat: beatOf(d), hold: !!u.hold })}${reward}${note}${nextLine(s, d)}${tail ? `<div class="r1tail">${tail}</div>` : ""}` };
  }

  if (v.kind === "locked") {
    const st = Math.ceil(v.slot / 5);
    return { pre: todayCornerR1(), body: `${head(s, d)}${lockedCardR1({ stage: stageLabel(s, st), intent: stageOf(s, st).intent, cta: C.locked.cta, act: act("paywall") })}`, foot: notice };
  }

  return restBody(s, d, notice);
}
/** The run is complete: Today rests on the finished program, from the moment action 20 is done until the next one
 *  is started (design §12). Its one button goes on from wherever the ending was left; it waits while the store has
 *  not answered, since what it opens depends on what the user holds. */
function restBody(s, d, notice) {
  return { pre: todayCornerR1(), body: `${head(s, d)}${finishedCardR1({ program: programOf(s).name, line: C.celebrationLines.programEnd[0], stats: ENDING.statsOf(s) })}
    <div class="stagemoment">${spiderR1(scoredDims(d.scores), { size: 290, scores: true, ghost: s.run.startScores })}</div>`,
    foot: `${notice}${ctaBtn(C.locked.nextProgramCta, act("next"), d.end.step !== "pending")}` };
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
  // A button that names the time on the stepper above it follows the time as it is typed (round 2, §6).
  const follow = `data-follow="${esc(C.notifications.askCta)}"`;
  if (!u.sheet) return "";
  const mine = ME.sheet(s);
  if (mine) return mine;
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
    return sheetR1(C.whenSheet.custom, `${timeStepR1(L.clockOf(t), { minus: act("step", -15), plus: act("step", 15), typed: 'data-typed="typeLater"' })}${mainBtn(fmt(C.notifications.askCta, { time: L.clockOf(t) }), `${act("laterGo")} ${follow}`)}`, { close, sub: dateOf(t) === dateOf(s.now) ? "" : "Tomorrow, before your next action opens" });
  }
  if (u.sheet === "ask" || u.sheet === "morning") {
    const t = u.pickTime ?? s.settings.morning, asking = u.sheet === "ask";
    const named = asking || s.notif === "allowed", cta = named ? fmt(C.notifications.askCta, { time: L.clock(t) }) : C.feedback.noteSave;
    return sheetR1(C.notifications.askTitle, `${timeStepR1(L.clock(t), { minus: act("stepMorning", -15), plus: act("stepMorning", 15), typed: 'data-typed="typeMorning"' })}
      ${asking ? `${pick(C.notifications.askOffers, s.offers, act("offers"), "check")}<p class="t-meta center">${C.notifications.permissionLine}</p>` : ""}
      ${mainBtn(cta, `${act(asking ? "askYes" : "saveMorning")} ${named ? follow : ""}`)}${asking ? `<div class="r1links sheetlinks">${linkBtn(C.notifications.askNotNow, act("askNo"))}</div>` : ""}`, { close: asking ? "" : close });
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
      <div class="r1links sheetlinks">${u.noteOpen ? "" : linkBtn(C.feedback.addNote, act("openNote"))}${linkBtn(C.feedback.skip, act("fbSkip"))}</div>`, { fx: u.fx === "stamp" ? `rise beat ${beatOf(d)}` : "rise" });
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
      <div class="card-flat stack g4 flatpaper"><span class="t-meta">${f.q}</span><span class="t-label">${answer ? answer.label : C.feedback.noAnswer}</span></div>
      <div class="card-flat stack g4 flatpaper"><div class="between"><span class="t-meta">${C.feedback.yourNote}</span><button class="link" ${act("note", c.slot)}>${c.note ? C.feedback.editNote : C.feedback.addNote}</button></div>${c.note ? `<p class="t-body">${esc(c.note)}</p>` : ""}</div>
      <div class="stack g8"><span class="hrow" style="gap:10px">${tokenX(dim, 28)}<span class="t-meta">${C.programScreen.whyLabel} · ${dim.name}</span></span><p class="t-body">${a.why}</p></div>`,
      { close, sub: `${fmt(C.position.actionNumber, { n: c.slot, total: 20 })} · ${stageLabel(s, Math.ceil(c.slot / 5))}` });
  }
  if (u.sheet === "others") return ENDING.othersSheet(s, d);
  if (u.sheet === "otherOptions")
    return sheetR1(R.paywall.body.otherOptions, stub("The monthly price and what this screen holds are not decided (paywall doc, open question 2). The link shows only once the store has a monthly package."), { close });
  return "";
}

// ── the live phone ───────────────────────────────────────────────────────
// `sim` is one person. Before the account exists it is { onb } (the onboarding half's state); after, the user above.
let sim, softTimer = 0, waitTimer = 0;
/** Something that happens on its own a moment later (the analysis arriving): dropped if the user has moved on. */
const later = (ms, fn) => { const mine = sim; clearTimeout(waitTimer); waitTimer = setTimeout(() => { if (sim === mine) { fn(); renderLive(); } }, ms); };
const presetsHtml = () => `<div class="nf-presets">${PRESETS.map(([t, why], i) => `<button class="nf-preset" ${act("preset", i)}><span><span class="t-label" style="font-weight:700">${t}</span><br><span class="nf-why">${why}</span></span></button>`).join("")}</div>`;
const ONB = R1_ONBOARDING({ R, C, L, fmt, act, esc, mainBtn, linkBtn, pick, tag, later, presets: presetsHtml });
const OFFER = R1_OFFER({ R, L, fmt, act, esc, mainBtn, ctaBtn, linkBtn, tag, programOf, entitlementsOf, scoredDims, nextList });
const ENDING = R1_ENDING({ R, C, L, fmt, act, esc, mainBtn, ctaBtn, linkBtn, programOf, scoredDims, nextList, longDate });
const ME = R1_ME({ R, C, L, fmt, act, esc, mainBtn, linkBtn, stub, programOf, scoredDims, longDate });
const NOTIFY = R1_NOTIFY({ R, C, L, fmt, act, tag, dateOf, longDate });
const fullOf = (s) => (ENDING.owns(s.ui.screen) ? ENDING : OFFER);
sim = location.hash.includes("today") ? newSim() : ONB.start();
// The tab bar is the design system's, with the second tab renamed and both made to press.
const tabs = (on) => tabbar(on === "me" ? "profile" : "today").replace(">Profile<", ">Me<")
  .replace('<div class="tab ', `<div role="button" ${act("tab", "today")} class="tab `).replace(/<div class="tab /, `<div role="button" ${act("tab", "me")} class="tab `);
/** The soft offer on the live phone (round 3, §5): a layer that rises over a dimmed Today and slides back down onto
 *  it, so the user returns to the Done card they were reading. Every other paywall is asked for, and takes the screen. */
function softLayer(s, d) {
  const leaving = s.ui.screen !== "paywall", fx = leaving ? "fx-down" : s.ui.fx === "screen" ? "fx-up" : "";
  const p = OFFER.screen({ ...s, ui: { ...s.ui, screen: "paywall", variant: "soft", fx: null } }, d);
  return `<i class="r1dim ${fx}"></i><div class="r1over ${fx}" ${leaving ? 'aria-hidden="true" inert' : 'role="dialog" aria-modal="true"'}><div class="body">${p.body}</div><div class="foot">${p.foot}</div></div>`;
}
function phoneHtml(s, id, file, { live = false } = {}) {
  const d = derive(s), u = s.ui;
  // A full screen (the paywall, the sealed letter, what follows action 20) covers Today and its tab bar. The soft
  // offer alone does not replace Today on the live phone: it is drawn over it. A still shows it as the screen it is.
  const me = u.view === "me", over = live && ((u.screen === "paywall" && u.variant === "soft") || u.fx === "softDown");
  const full = u.screen && !over ? fullOf(s).screen(s, d) : null, { body, foot, pre = "" } = full ?? (u.view === "program" ? programBody(s, d) : me ? ME.body(s, d) : todayBody(s, d));
  return `<div class="shot" id="s-${id.replace(/[^a-z0-9]+/gi, "-")}"><header><b>${id}</b><small>${full ? full.file : file}</small></header>
    <div class="phone ${full ? full.cls : "tabs"} r1phone ${live ? "live" : "still"} ${me && !full ? `metab ${u.sheet ? "clip" : ""}` : ""}">${pre}${over ? softLayer(s, d) : ""}${sheetFor(s, d)}<div class="body ${full?.mid ? "mid" : ""}">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}${full ? "" : tabs(me ? "me" : "today")}</div></div>`;
}
const T = "scenes/home/today-region.tsx", B = "scenes/home/board-region.tsx";

function renderLive() {
  unrendered = false;
  if (sim.onb) {
    document.getElementById("live").innerHTML = ONB.phone(sim.onb, { live: true });
    document.getElementById("panel").innerHTML = ONB.panel(sim.onb);
    sim.onb.fx = null;
    return;
  }
  // The Me tab scrolls inside the phone: a press there must not send it back to the top.
  // The soft offer rises over Today and slides back onto it: the page under it must not move either.
  const onMe = sim.ui.view === "me" && !sim.ui.screen, soft = (sim.ui.screen === "paywall" && sim.ui.variant === "soft") || sim.ui.fx === "softDown";
  const kept = onMe ? "#live .metab > .body" : soft ? "#live .phone > .body" : "", at = kept ? document.querySelector(kept)?.scrollTop ?? 0 : 0;
  document.getElementById("live").innerHTML = onMe ? phoneHtml(sim, "me (live)", ME.FILE, { live: true }) : phoneHtml(sim, "today (live)", T, { live: true });
  if (at) { const body = document.querySelector(kept); if (body) body.scrollTop = at; }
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
  const due = plannedOf(s).find((n) => n.at > s.now);
  return `<div class="simclock"><div class="stack g4"><span class="lbl">The phone's clock</span><b>${dateOf(s.now)} · ${hhmm(s.now)}</b><span class="nf-why">Day ${Math.round((L.msOfKey(d.key) - L.msOfKey(s.run.enrolledOn)) / L.DAY) + 1} of the run. The next action opens ${dateOf(end)} at ${L.clockOf(end)}. Moving the clock is the phone in a pocket: nothing is planned again until the app is used.</span></div>
    <div class="nf-row"><button class="nf-pill" ${act("clock", 60)}>+1 hour</button><button class="nf-pill" ${act("clock", 180)}>+3 hours</button>
      <button class="nf-pill" ${act("clockTo", eveningAt + 5 * L.MIN)} ${eveningAt + 5 * L.MIN <= s.now || eveningAt >= end ? "disabled" : ""}>To this evening</button>
      <button class="nf-pill on" ${act("clockTo", end + 5 * L.MIN)}>Next morning</button>
      <button class="nf-pill" ${act("clockTo", (due?.at ?? 0) + 5 * L.MIN)} ${due ? "" : "disabled"}>Next notification</button><button class="nf-pill" ${act("clock", 7 * 1440)}>+1 week</button></div></div>`;
}
/** The lock screen beside the live phone: what has arrived, and what the device still holds. */
function lockScreen(s, d) {
  if (s.notif !== "allowed") return `<p class="nf-why">${s.notif === "refused" ? "Notifications are refused: nothing is sent, and the morning time still decides when a day starts." : "Not asked yet. The ask comes at the first “I’m on it”."}</p>`;
  const due = plannedOf(s).filter((n) => n.at > s.now), shown = due.slice(0, 4), rest = due.slice(4);
  const sent = s.outbox.slice(-3), last = sent.at(-1); // the newest three, each with its date: an old one is still on the lock screen
  const eveningLive = last?.type === "evening" && last.key === d.key && d.view.kind === "card" && d.view.state === "active";
  const actions = (n) => (n.type !== "evening" ? "" : n === last && eveningLive ? `<span class="nf-row"><button class="nf-pill" ${act("didIt")}>${C.notifications.eveningDidIt}</button><button class="nf-pill" ${act("notTodayQuiet")}>${C.notifications.eveningNotToday}</button></span>` : `<span class="nf-why">Actions: ${C.notifications.eveningDidIt} · ${C.notifications.eveningNotToday}</span>`);
  const lockedOut = d.view.kind === "locked" || (d.view.kind === "done" && d.view.opensPaywall), cardOpen = d.view.kind === "card" || (d.view.kind === "done" && !d.view.final && !lockedOut);
  const notice = !d.lock ? "" : !s.offers ? "No price notice: offers are not ticked." : !s.launch ? "No price notice: the price is already the standard one." : !s.launchEnds ? "No price notice: the store holds no end date for launch pricing." : `The price notice is for an end on ${longDate(L.msOfKey(s.launchEnds))}.`;
  const why = d.lock ? `The daily three stopped on ${dateOf(L.msOfKey(d.lock.anchorKey))}, the day stage 1 was finished. In their place: the mornings of days 1, 3, 7 and 30, then silence. ${notice} A purchase ends it for good.`
    : lockedOut ? "Locked out after having paid once: nothing is sent. The purchase sequence is only for someone who has never bought."
    : d.view.kind === "complete" ? "The program is finished: nothing is sent until the next one starts."
    : cardOpen && !due.length ? "Nothing left on the device. The plan was made the last time the app was used and ran for two weeks: nine mornings, then one last line. Any press on the phone uses the app, and it plans again."
    : "";
  return `${sent.map((n) => NOTIFY.banner(n, "sent", { tap: n === last, actions: actions(n) })).join("")}${shown.map((n) => NOTIFY.banner(n, "due", { actions: actions(n) })).join("")}
    ${rest.length ? `<p class="nf-why">${rest.at(-1).type === "stillHere" ? `And ${rest.length - 1} more mornings, further apart, then the last line on ${dateOf(rest.at(-1).at)}.` : `And ${rest.length} more ${rest.every((n) => n.type === "morning") ? "mornings" : "after these"}, the last on ${dateOf(rest.at(-1).at)}.`}</p>` : ""}${sent.length + due.length ? "" : `<p class="nf-why">Nothing sent, nothing scheduled.</p>`}
    ${why ? `<p class="nf-why">${why}</p>` : ""}
    <p class="nf-why">${d.sentToday} of at most 2 delivered for this day. None of them names the action, the program, the stage's theme or the partner.</p>`;
}
function sequenceTable(s, d) {
  const done = s.run.completions.length;
  const rows = s.run.sequence.map((a, i) => { const n = i + 1, e = s.run.entries[i], st = n % 5 === 1 ? `<tr class="st"><td colspan="5">${stageLabel(s, Math.ceil(n / 5))} · ${stageOf(s, Math.ceil(n / 5)).intensity}</td></tr>` : "";
    return `${st}<tr class="${n <= done ? "isdone" : d.view.slot === n && d.view.kind === "card" ? "isopen" : ""}"><td>${n}</td><td>${a.t}${s.run.swapped[n] ? " <i>(swapped in)</i>" : ""}</td><td>${C.moments[a.mo]} · ${a.i}</td><td>${a.f}</td><td>${R.actions[e[1]].t}</td></tr>`; }).join("");
  return `<details class="seq"><summary>The 20 actions this user is dealt <span class="nf-why">(${programOf(s).name}, profile <code>${s.profile}</code>)</span></summary>
    <table class="lab-t"><tr><th>#</th><th>Action</th><th>Meta</th><th>Feedback</th><th>A swap gives</th></tr>${rows}</table></details>`;
}
/** Beside a finished program: who the next-program screen would offer, in order, and how much of each is a repeat. */
function nextTable(s, d) {
  const o = ENDING.offer(s, d), done = doneActionIds(s), has = (id) => (k) => !!R.sequences[`${id}-${k}`];
  const repeats = (p) => L.repeats(R.sequences[`${p.id}-${L.profileKey(s.living, o.rel, has(p.id))}`].map((e) => R.actions[e[0]].id), done);
  const rows = o.ranked.map((p, i) => `<tr class="${p === o.program ? "isopen" : ""}"><td>${i + 1}</td><td>${p.name}${i === 0 ? " <i>(recommended)</i>" : ""}</td><td>${D(p.primary).name} ${d.scores[p.primary]}</td><td>${repeats(p)} of 20</td><td>${o.reasonOf(p)}</td></tr>`).join("");
  const locked = o.locked.map(({ program, toGo }) => `<tr><td></td><td>${program.name} <i>(locked)</i></td><td>${D(program.primary).name} ${d.scores[program.primary]}</td><td></td><td>${toGo} more to finish first</td></tr>`).join("");
  return `<h4>What comes next <span class="nf-why">(for the state “${STATES.find(([k]) => k === o.rel)[1]}”)</span></h4>${rows || locked ? `<table class="lab-t"><tr><th>#</th><th>Program</th><th>Built on</th><th>Already done</th><th>Its one reason</th></tr>${rows}${locked}</table>` : `<p class="nf-why">Nothing left that fits this state.</p>`}
    <p class="nf-why">Ranked on today's scores, lowest first. A tie goes to the order the finished program names (${(programOf(s).next ?? []).map((id) => programById(id).name).join(", then ") || "it names none"}), then the supporting dimension. “Already done” counts actions of that program this user has done before, in any program. ${d.end.step === "choose" ? "A subscriber chooses from this list." : d.end.step === "upgrade" ? "This user has no subscription: they see only the first, on Upgrade." : ""}</p>`;
}
const PRESETS = [
  ["Onboarding, from Welcome", "A new user. Answer as you like, or use Answer for me; the program and the profile follow the answers.", () => ONB.start()],
  ["First time on Today", "Onboarding just ended, 19:40. Today as on any day, and the ask at the first “I’m on it”.", () => newSim()],
  ["2 of 20, morning", "Action 1 done yesterday. Notifications allowed.", () => scenario({ done: 1, notif: "allowed" })],
  ["On it, with a reminder", "Active, reminder at 18:30. Move the clock to see it arrive.", () => scenario({ done: 2, state: "active", remind: "18:30", notif: "allowed" })],
  ["Carried over", "Two days away. The same action waits; completing it earns the back-after-a-gap line.", () => scenario({ done: 2, gap: 2, notif: "allowed" })],
  ["One more is not offered", "Action 3 done; action 4 (Identify Your Part) is vulnerable.", () => scenario({ done: 3, today: 1, notif: "allowed" })],
  ["Action 5 next: stage end", "Do it for the stage moment. Free user, so One more then opens the paywall.", () => scenario({ done: 4, state: "active", notif: "allowed" })],
  ["Stage 2, locked", "A free user the morning after action 5. Continue my program opens the paywall for the first time.", () => scenario({ done: 5, notif: "allowed" })],
  ["Mid program, subscriber", "12 of 20 in Saying it out loud, long distance and drifting.", () => scenario({ programId: 3, living: "ldr", rel: "drifting", ent: "premium", done: 11, notif: "allowed" })],
  ["Action 20 next", "The last action, for a subscriber who sealed a letter. Do it for the program moment, the letter and the next program.", () => lastAction({ ent: "premium" })],
  ["Action 1 done: the soft offer", `A free user on the first Done card. Leave the phone alone for ${SOFT_SECONDS} and the offer rises over it, once. “Show me” opens it at once.`, () => { const s = scenario({ notif: "allowed", state: "active" }); complete(s); s.run.completions.at(-1).feedback = "lighter"; return s; }],
  ["Back after the paywall", "A free user who left the paywall three days ago. Continue my program now opens Return.", () => returning()],
  ["Program done, one program bought", "20 of 20 on a one-shot. Choose your next program opens Upgrade.", () => finished({ ent: "oneshot" })],
  ["Action 20 next, one program bought", "The same ending for someone who bought this program on its own and skipped the letter: the moment, then Upgrade.", () => lastAction({ ent: "oneshot", letter: false, programId: 3, rel: "drifting", living: "ldr" })],
  ["Program done, subscriber", "The morning after action 20. Choose your next program opens the next-program screen.", () => finished({ ent: "premium", programId: 1, rel: "thriving" })],
  ["A second program, 3 of 20", "Getting through this is behind them and things feel better: two actions into the next one.", () => second({ done: 2 })],
  ["The Me tab, a new account", "Straight out of the quiz, with an email not yet confirmed. Nothing gained yet, and notifications not asked.", () => meNew()],
  ["The Me tab, mid program", "12 of 20 in Saying it out loud, a subscriber. The scores have moved; the dashed outline is the quiz result.", () => meMid()],
  ["The Me tab, a second program", "Getting through this is done and its bonus has landed. Focus has moved to the new program.", () => meSecond()],
  ["Stage 1 done, not paid", "Action 5 done this morning by a free user. The daily three stop here. Press “Next notification” for the mornings of days 1, 3, 7 and 30.", () => unpaid()],
  ["The same, with offers ticked", "They ticked offers and launch pricing ends on 20 December: the price notice joins the four.", () => unpaid({ offers: true, launchEnds: "2026-12-20" })],
  ["Sixteen days away", "Three actions done, then the app was not opened again. Nine mornings went out, further and further apart, then one last line; now there is nothing left on the device.", () => away()],
];
const LETTER = "Because when it is good between us, everything else is easier. I want more of those days.";
/** A letter sealed the day the user paid: the morning action 6 opened. */
function withLetter(s, text = LETTER) { s.flags.letterAsked = true; s.letter = { text, sealed: true, opened: false, sealedOn: s.run.completions[5]?.at ?? s.now }; return s; }
/** Action 19 is done and action 20 is Active. Everyone here has paid, so the letter was asked: sealed, or skipped. */
function lastAction({ letter = true, ...o } = {}) { const s = scenario({ done: 19, state: "active", notif: "allowed", ...o }); s.flags.softOffer = true; s.flags.letterAsked = true; return letter ? withLetter(s) : s; }
/** Someone who finished a program, answered that things feel better, and is `done` actions into the next one. */
function second({ done = 0, rel = "drifting", ...o } = {}) {
  const s = finished({ ent: "premium", ...o }); startNext(s, nextList(s, derive(s).scores, rel).ranked[0].id, rel);
  for (let i = 0; i < done; i++) { complete(s); s.run.completions.at(-1).feedback = feedbackFor(s, i); advance(s, L.nextMorning(s.now, s.settings, s.run.enrolledOn) + 75 * L.MIN); }
  s.outbox = []; s.ui.fx = null; return s;
}
/** A free user who saw the paywall, left, and is back `days` later. */
function returning(days = 3, o = {}) { const s = scenario({ done: 5, gap: days, notif: "allowed", ...o }); s.flags.softOffer = true; s.flags.paywallSeenOn = L.addDays(L.dayKey(s.now, s.settings, s.run.enrolledOn), -days); return s; }
/** A user the morning after action 20: Today rests on the finished program. Reaching action 20 takes a purchase, so
 *  the letter was asked, and the moment has played. `ent: "free"` is a subscriber whose subscription has since lapsed:
 *  they got here subscribed, and hold nothing now. */
function finished({ ent = "premium", ...o } = {}) { const s = scenario({ done: 20, notif: "allowed", ...o, ent: ent === "free" ? "premium" : ent }); s.ent = ent; s.flags.softOffer = true; s.flags.letterAsked = true; s.run.momentSeen = true; advance(s, L.nextMorning(s.now, s.settings, s.run.enrolledOn) + 60 * L.MIN); s.outbox = []; return s; }
/** A free user on the day they finish stage 1: the Done card of action 5, and the purchase sequence just planned. */
function unpaid(o = {}) { const s = scenario({ done: 5, today: 1, notif: "allowed", ...o }); s.flags.softOffer = true; return s; }
/** Someone who did three actions and then left the phone in a drawer: the clock moves, the app is never used. */
function away(days = 16) { const s = scenario({ done: 3, notif: "allowed" }); advance(s, s.now + days * L.DAY); return s; }
/** Five weeks of one phone, by the real rules: what arrives each day, and what its owner did. `script` is the user:
 *  called once a day, it uses the app at hours of its own (`w.at`); the time between is the app closed. */
function month(title, sub, make, script, days = 35) {
  const s = make(), start = L.keyOf(s.now), did = {};
  for (let i = 0; i < days; i++) { const date = L.addDays(start, i);
    script(s, i, { at: (t) => advance(s, L.msOfKey(date) + L.minutesOf(t) * L.MIN), mark: (k) => (did[date] ??= []).push(k) }); }
  advance(s, L.msOfKey(L.addDays(start, days)));
  return { title, sub, days: Array.from({ length: days }, (_, i) => { const date = L.addDays(start, i); return { date, notes: s.outbox.filter((n) => L.keyOf(n.at) === date), did: did[date] ?? [] }; }) };
}
/** One day with an action in it: “I’m on it” at `open` (with a reminder, or none), “Did it” at `doAt`. */
function oneAction(s, w, { open = "09:20", remind = null, doAt = "13:00" } = {}) {
  w.at(open); if (derive(s).view.kind !== "card") return;
  goActive(s, remind ? L.msOfKey(L.keyOf(s.now)) + L.minutesOf(remind) * L.MIN : null);
  w.at(doAt); complete(s); w.mark(s.run.completions.length === 20 ? "end" : "done");
}
function months() {
  const who = (o = {}) => () => newSim({ notif: "allowed", ...o });
  const stageOne = (s, i, w) => { if (i < 5) oneAction(s, w); };
  return [
    month("Six days a week", "A subscriber. Thursdays they ask for a reminder at 18:30; Saturdays they get to it late; Sundays off.", who({ ent: "premium" }),
      (s, i, w) => { const k = i % 7; if (k !== 5) oneAction(s, w, k === 2 ? { remind: "18:30", doAt: "19:00" } : k === 4 ? { doAt: "21:15" } : {}); }),
    month("Gone quiet", "Three actions, then the app is never opened again.", who(), (s, i, w) => { if (i < 3) oneAction(s, w); }),
    month("Stage 1, then nothing", "Finishes stage 1 on the fifth day, does not pay, never opens the app again.", who(), stageOne),
    month("The same, offers ticked", "Launch pricing ends on 20 December.", who({ offers: true, launchEnds: "2026-12-20" }), stageOne),
    month("Buys on day 3", "Taps the day 3 reminder, subscribes, and carries on with one action a day.", who(),
      (s, i, w) => { if (i < 5) return oneAction(s, w); if (i < 7) return; if (i === 7) { w.at("09:10"); s.ent = "premium"; s.flags.letterAsked = true; s.planned = null; w.mark("paid"); } oneAction(s, w, { open: "09:30" }); }),
  ];
}
/** Three people for the Me tab: a new account straight out of the quiz, made with an email; a subscriber mid
 *  program; and someone two actions into a second program. */
function meNew() { const o = { ...ONB.start().onb, ...ONB.filled("thriving"), email: "sam@example.com" }; const s = newSim(ONB.enrolment(o, "email").enrol); s.ui.view = "me"; return s; }
const meMid = (o = {}) => scenario({ programId: 3, living: "ldr", rel: "drifting", ent: "premium", done: 11, notif: "allowed", togetherMonths: 33, blind: "presence", account: { via: "email", email: "sam@example.com", confirmed: true }, ...o, ui: { view: "me", ...o.ui } });
function meSecond() { const s = second({ done: 2, living: "separated", togetherMonths: 132, blind: "initiative" }); s.ui.view = "me";
  // They sealed a letter when they paid and opened it at action 20: it is kept on this tab to read again.
  s.letter = { text: LETTER, sealed: true, opened: true, sealedOn: s.history[0].completions[5].at }; return s; }
function panel(s) {
  const d = derive(s), v = d.view;
  const pill = (name, arg, label, on, off = false) => `<button class="nf-pill ${on ? "on" : ""}" ${act(name, arg)} ${off ? "disabled" : ""}>${label}</button>`;
  const state = v.kind === "card" ? `${v.state[0].toUpperCase()}${v.state.slice(1)}${v.carried ? ", carried over" : ""}${v.pulled ? ", pulled forward" : ""}` : { done: "Done", locked: "Locked", complete: "Program complete", pending: "Waiting for the store" }[v.kind];
  const last = s.run.completions.at(-1);
  return `<div class="panel nf-ctl">
    <h4>Start from</h4>${presetsHtml()}
    ${clockRow(s, d)}
    <h4>On the lock screen</h4>
    <div class="nf-row"><span class="lbl">Notifications</span>${[["unasked", "Not asked"], ["allowed", "Allowed"], ["refused", "Refused"]].map(([k, l]) => pill("notif", k, l, s.notif === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">Offers</span>${pill("offersTo", "no", "Not ticked", !s.offers)}${pill("offersTo", "yes", "Ticked", s.offers)}</div>
    <div class="nf-row"><span class="lbl">Launch ends</span>${pill("launchEnds", "", "No date", !s.launchEnds)}${[5, 12].map((n) => pill("launchEnds", n, `In ${n} days`, false, !s.launch)).join("")}<span class="nf-why">${!s.launch ? "The price is the standard one." : s.launchEnds ? `Ends on ${longDate(L.msOfKey(s.launchEnds))}.` : "As it will ship: the store holds no date, so no price notice."}</span></div>
    <div class="lockscreen">${lockScreen(s, d)}</div>
    <div class="readout"><span><b>${state}</b>day state</span><span><b>${s.run.completions.filter((c) => c.dayKey === d.key).length} of 2</b>done today</span><span><b>${swapsLeft(s)}</b>swaps left</span><span><b>${last ? last.pool : "none"}</b>last line's pool</span></div>
    <div class="nf-row"><span class="lbl">Access</span>${ACCESS.map(([k, l]) => pill("ent", k, l, s.ent === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">Pricing</span>${pill("launch", "yes", `Launch (${OFFER.STORE.launch})`, s.launch)}${pill("launch", "no", `Standard (${OFFER.STORE.standard})`, !s.launch)}</div>
    <div class="nf-row"><span class="lbl">Waiting on</span>${pill("offerHas", "quotes", "Real quotes in the CMS", s.offer.quotes)}${pill("offerHas", "monthly", "A monthly package", s.offer.monthly)}${pill("offerHas", "upgrade", `The ${OFFER.STORE.oneShot} credit package`, s.offer.upgrade)}</div>
    <div class="nf-row"><span class="lbl">Show me</span>${[["soft", "Soft offer"], ["gate", s.launch ? "1 · Launch" : "2 · Standard"], ["return", "3 · Return"], ["finished", "4 · Upgrade"]].map(([k, l]) => pill("showOffer", k, l, s.ui.screen === "paywall" && s.ui.variant === L.paywallVariant({ trigger: k === "return" ? "gate" : k, launch: s.launch, firstSeenOn: k === "return" ? "seen" : null, key: "now" }))).join("")}${pill("showLetter", "", "Sealed letter", s.ui.screen === "letter" || s.ui.screen === "sealed")}</div>
    <div class="nf-row"><span class="lbl">After action 20</span>${[["moment", "Program moment", !d.end], ["letterBack", "The letter, back", !d.end || !s.letter.sealed], ["letterOpen", "The letter, opened", !d.end || !s.letter.sealed], ["next", "Next program", !d.end]].map(([k, l, off]) => pill("showEnd", k, l, s.ui.screen === k, off)).join("")}</div>
    <p class="nf-why">The paywall was ${s.flags.paywallSeenOn ? `first shown on ${dateOf(L.msOfKey(s.flags.paywallSeenOn))}` : "not shown yet"}; the soft offer ${s.flags.softOffer ? "has had its one turn" : softDue(s) ? `has not been shown: it rises after ${SOFT_SECONDS} of stillness on this Done card` : "has not been shown"}. The sealed letter: ${s.letter.sealed ? "sealed" : s.flags.letterAsked ? "asked, not written" : "not asked yet"}. “Waiting on” is all off, as it will ship: each switch adds the block that decision unlocks. “Show me” opens a screen on this user without changing what they have seen. “After action 20” needs a finished program${d.end ? "" : ": start from Action 20 next"}.${s.history.length ? ` Programs finished before this one: ${s.history.map((h) => `${programById(h.programId).name} (${h.days} days)`).join(", ")}.` : ""}</p>
    <div class="nf-row"><span class="lbl">Account</span>${[["apple", "Apple or Google"], ["relay", "Apple, email hidden"], ["new", "Email, not confirmed"], ["email", "Email, confirmed"]].map(([k, l]) => pill("account", k, l, (s.account.via === "email" ? (s.account.confirmed ? "email" : "new") : L.hiddenEmail(s.account) ? "relay" : "apple") === k)).join("")}</div>
    <h4>Who this is <span class="nf-why">(changing it starts the program again)</span></h4>
    <div class="nf-row"><span class="lbl">Program</span>${R.programs.map((p) => pill("program2", p.id, `${p.id}. ${p.name}`, s.programId === p.id, !p.eligibility.includes(s.rel))).join("")}</div>
    <div class="nf-row"><span class="lbl">They live</span>${LIVING.map(([k, l]) => pill("living", k, l, s.living === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">It feels</span>${STATES.map(([k, l]) => pill("rel", k, l, s.rel === k)).join("")}</div>
    ${d.end ? nextTable(s, d) : ""}${sequenceTable(s, d)}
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
/** Open the paywall. Only the gate stamps the first sight of it: the soft offer and the upgrade screen do not. */
function openPaywall(trigger = "gate") {
  const d = derive(sim), key = d.key, f = sim.flags, u = sim.ui;
  u.variant = L.paywallVariant({ trigger, launch: sim.launch, firstSeenOn: f.paywallSeenOn, key });
  if (trigger === "gate" && !f.paywallSeenOn) f.paywallSeenOn = key;
  if (trigger === "soft") f.softOffer = true; // its one turn is used when it rises
  // A reminder that opens Return on someone who never saw the paywall counts it as seen since the day the lock
  // began, so "Continue my program" stays on Return for the rest of that day.
  if (trigger === "reminder" && !f.paywallSeenOn) f.paywallSeenOn = d.lock?.anchorKey ?? key;
  u.sheet = null; u.notice = null; u.screen = "paywall"; u.fx = "screen";
}
/** The soft offer rises on its own once the Done state of action 1 has played (design §11.3; round 3, §5): after
 *  SOFT_WAIT of stillness on that Done card (the CMS's seconds; LOOP.SOFT_OFFER_WAIT if it holds none). Any touch on the phone starts the wait again, so it never rises
 *  while the user is doing something. It counts as shown when it rises (`openPaywall`), not when it is due: someone
 *  who leaves Today and comes back the same day still gets it. One more today or the next morning ends its window. */
const softDue = (s) => { if (!s.run) return false; const d = derive(s);
  return L.softOfferWindow({ view: d.view }) && L.softOfferDue({ slot: d.view.slot, shown: s.flags.softOffer, entitlements: entitlementsOf(s) }); };
const softReady = (s) => softDue(s) && !s.ui.sheet && !s.ui.screen && s.ui.view === "today";
function softLater(s = sim) {
  clearTimeout(softTimer);
  if (!softReady(s)) return;
  softTimer = setTimeout(() => { if (sim === s && softReady(s)) { openPaywall("soft"); renderLive(); } }, SOFT_WAIT);
}
function afterFeedback() {
  sim.ui.sheet = null; sim.ui.noteOpen = false; sim.ui.fx = "step";
  if (sim.run.completions.length >= 20) return toEnd(); // action 20's Done state is the program moment
}
/** After action 20, one step at a time (design §12): the moment, the letter if one waits, then the next-program
 *  screen, the upgrade, or straight into a program already bought. From Today's finished state it goes on from what
 *  has been seen. */
function toEnd() {
  const u = sim.ui, e = derive(sim).end;
  u.sheet = null; u.notice = null; u.view = "today"; u.screen = null; u.afterBuy = null;
  if (e.step === "moment") { sim.run.momentSeen = true; u.screen = "moment"; u.fx = "moment"; }
  else if (e.step === "letter") { u.screen = "letterBack"; u.fx = "screen"; }
  else if (e.step === "choose") { u.screen = "next"; u.nextRel = sim.rel; u.pick = null; u.fx = "screen"; }
  else if (e.step === "start") startNext(sim, e.programId);
  else if (e.step === "upgrade") openPaywall("finished");
}
/** A purchase or the letter is behind the user: back to Today, and on to the action the purchase was for. Bought on
 *  a finished program, it goes on to the next one. */
function resume() {
  const u = sim.ui, d = derive(sim);
  if (d.end) return toEnd();
  if (u.afterBuy === "oneMore" && d.view.kind === "done" && d.view.canOneMore && !d.view.opensPaywall) pullOneMore(sim);
  u.screen = null; u.sheet = null; u.afterBuy = null; u.view = "today"; u.fx = "deal";
}
/** A program bought on its own. */
const own = (id) => { if (!sim.owned.includes(id)) sim.owned.push(id); if (sim.ent !== "premium") sim.ent = "oneshot"; };
/** What a change to "Who this is" carries over to the new run: the person and the lab's switches. */
const kept = () => ({ programId: sim.programId, living: sim.living, rel: sim.rel, ent: sim.ent, launch: sim.launch, offer: sim.offer, togetherMonths: sim.togetherMonths, account: sim.account, ui: { view: sim.ui.view === "me" ? "me" : "today" } });
const HANDS = {
  preset: (i) => { clearTimeout(softTimer); clearTimeout(waitTimer); sim = PRESETS[i][2](); if (sim.ui && !sim.ui.screen) sim.ui.fx = "deal"; },
  program2: (id) => { sim = newSim({ ...kept(), programId: +id }); },
  living: (v) => { sim = newSim({ ...kept(), living: v }); },
  rel: (v) => { const ok = R.programs.find((p) => p.id === sim.programId).eligibility.includes(v); sim = newSim({ ...kept(), programId: ok ? sim.programId : R.programs.find((p) => p.eligibility.includes(v) && !p.minCompleted).id, rel: v }); },
  ent: (v) => { sim.ent = v; if (v === "oneshot") own(sim.programId); if (v === "free") sim.owned = []; if (v !== "free" && sim.ui.screen === "paywall" && sim.ui.variant !== "upgrade") sim.ui.screen = null; },
  notif: (v) => { sim.notif = v; if (v === "unasked") sim.asks = 0; if (v !== "allowed") for (const k in sim.days) sim.days[k].remindAt = null; },
  offersTo: (v) => { sim.offers = v === "yes"; },
  launchEnds: (n) => { sim.launchEnds = n ? L.addDays(L.keyOf(sim.now), +n) : null; },
  // A tap on the newest notification: Today, or the paywall the sequence's table names (FB 26). Someone who has
  // bought since is simply taken to Today.
  tapNote: (type) => { const u = sim.ui, d = derive(sim), to = L.notificationOpens(type); if (u.screen) return;
    u.sheet = null; u.pending = null; u.noteOpen = false; u.notice = null; u.view = "today";
    if (to === "today" || !d.lock) { u.fx = "deal"; return; }
    openPaywall(to === "return" ? "reminder" : "gate"); },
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
  stepMorning: (m) => { sim.ui.pickTime = L.stepClock(sim.ui.pickTime ?? sim.settings.morning, +m, sim.settings.evening); },
  // A time typed in place of the stepper's (round 2, §6), on the 24-hour clock. One that does not exist, or that the
  // sheet's own limits refuse, puts the old time back.
  typeMorning: (v) => { sim.ui.pickTime = L.typedClock(v, sim.ui.pickTime ?? sim.settings.morning, sim.settings.evening); },
  typeEvening: (v) => { sim.ui.pickTime = L.typedClock(v, sim.ui.pickTime ?? sim.settings.evening, sim.settings.morning); },
  typeLater: (v) => { sim.ui.pickTime = L.typedLater({ typed: v, held: sim.ui.pickTime, now: sim.now, end: L.nextMorning(sim.now, sim.settings, sim.run.enrolledOn) - 15 * L.MIN }); },
  laterGo: () => proceed(sim.ui.pickTime),
  offers: () => { sim.offers = !sim.offers; },
  askYes: () => { setMorning(sim, sim.ui.pickTime); sim.ui.sheet = "system"; },
  askNo: () => { sim.asks++; finishAsk(); },
  // Raised by the ask at the first "I'm on it", or from the Me tab, where nothing waits behind it.
  sys: (v) => { sim.notif = v === "allow" ? "allowed" : "refused"; if (sim.ui.pending) finishAsk(); else sim.ui.sheet = null; },
  time: () => { sim.ui.pickTime = sim.settings.morning; sim.ui.sheet = "morning"; },
  saveMorning: () => { setMorning(sim, sim.ui.pickTime); sim.ui.sheet = null; },
  didIt: () => { sim.ui.notice = null; sim.ui.view = "today"; complete(sim); sim.ui.flipped = false; sim.ui.fx = "stamp"; sim.ui.sheet = "feedback"; sim.ui.arg = null; },
  fb: (v) => { sim.run.completions.at(-1).feedback = v; if (!sim.ui.noteOpen) afterFeedback(); },
  fbSkip: () => afterFeedback(),
  openNote: () => { sim.ui.noteOpen = true; },
  // A note opened from a done action's sheet (the program screen, or a done tile on Today) goes back to that sheet.
  note: (slot) => { sim.ui.noteFrom = sim.ui.sheet === "action" ? "action" : null; sim.ui.sheet = "note"; sim.ui.arg = slot ? +slot : sim.run.completions.at(-1).slot; },
  saveNote: (slot) => { const c = sim.run.completions.find((x) => x.slot === +slot); c.note = document.getElementById("notefield")?.value.trim() ?? ""; if (sim.ui.sheet === "feedback") afterFeedback(); else { sim.ui.sheet = sim.ui.noteFrom; sim.ui.arg = +slot; } },
  oneMore: () => { if (derive(sim).view.opensPaywall) { sim.ui.afterBuy = "oneMore"; return openPaywall(); } pullOneMore(sim); sim.ui.fx = "deal"; sim.ui.notice = null; },
  notToday: () => { sim.ui.notice = null; notToday(sim); },
  notTodayQuiet: () => notToday(sim, { quiet: true }),
  swap: () => { sim.ui.reason = null; sim.ui.sheet = "swap"; },
  reason: (v) => { sim.ui.reason = sim.ui.reason === v ? null : v; },
  swapGo: () => { const ok = swap(sim, sim.ui.reason); sim.ui.sheet = null; sim.ui.flipped = false; sim.ui.fx = "swap"; sim.ui.notice = !ok ? "No other action fits this slot." : swapsLeft(sim) > 0 ? C.swap.leftOne : C.swap.leftNone; },
  tile: (n) => { sim.ui.sheet = "action"; sim.ui.arg = +n; },
  paywall: () => openPaywall(),
  // The soft offer slides back down onto the Done card it rose over; the others simply close.
  closeOffer: () => { const u = sim.ui, soft = u.screen === "paywall" && u.variant === "soft"; u.screen = null; u.sheet = null; u.afterBuy = null; if (soft) u.fx = "softDown"; },
  otherOptions: () => { sim.ui.sheet = "otherOptions"; },
  // Any purchase: the entitlement, then the sealed letter the first time, then the action it was bought for.
  // On Upgrade the one-shot line buys the recommended next program, which then simply starts: no check-in, no choice.
  buy: (v) => { const u = sim.ui;
    if (v !== "oneshot") sim.ent = v;
    else if (u.variant === "upgrade") { const next = OFFER.nextProgram(sim, derive(sim).scores); if (!next) return; own(next.program.id); }
    else own(sim.programId);
    if (L.afterPurchase({ letterAsked: sim.flags.letterAsked }) === "letter") { u.screen = "letter"; u.fx = "screen"; } else resume(); },
  seal: () => { const text = (document.getElementById("letterfield")?.value ?? sim.letter.text).trim(); if (!L.letterOk(text, OFFER.limit)) return;
    sim.letter = { text, sealed: true, opened: false, sealedOn: sim.now }; sim.flags.letterAsked = true; sim.ui.screen = "sealed"; sim.ui.fx = "seal";
    later(2600, () => { if (sim.ui.screen === "sealed") resume(); }); },
  skipLetter: () => { sim.letter = { text: "", sealed: false, opened: false, sealedOn: null }; sim.flags.letterAsked = true; resume(); },
  letterDone: () => { clearTimeout(waitTimer); resume(); },
  // A finished program (design §12). "Choose your next program" and the two Continue buttons all ask what is next.
  next: () => toEnd(), endNext: () => toEnd(),
  openLetter: () => { sim.letter.opened = true; sim.ui.screen = "letterOpen"; sim.ui.fx = "open"; },
  nextRel: (v) => { sim.ui.nextRel = v; sim.ui.pick = null; sim.ui.fx = "pick"; },
  nextOthers: () => { sim.ui.sheet = "others"; sim.ui.fx = "sheet"; },
  nextPick: (id) => { sim.ui.pick = +id; sim.ui.sheet = null; sim.ui.fx = "pick"; },
  startNext: () => { const d = derive(sim), o = ENDING.offer(sim, d); if (o.program && d.canStart(o.program.id) === "open") startNext(sim, o.program.id, o.rel); },
  closeNext: () => { sim.ui.screen = null; sim.ui.sheet = null; },
  // The Me tab (design §13). The tab bar goes there and back from any day state; a full screen has no tab bar.
  tab: (v) => { const u = sim.ui; if (u.screen) return; u.view = v; u.sheet = null; u.pending = null; u.noteOpen = false; if (v === "today") u.fx = null; },
  meTime: (k) => { if (k === "morning") return HANDS.time(); sim.ui.pickTime = sim.settings.evening; sim.ui.sheet = "evening"; },
  stepEvening: (m) => { sim.ui.pickTime = L.stepClock(sim.ui.pickTime ?? sim.settings.evening, +m, sim.settings.morning); },
  saveEvening: () => { sim.settings = { ...sim.settings, evening: sim.ui.pickTime ?? sim.settings.evening }; sim.ui.sheet = null; },
  meOffers: () => { if (sim.notif === "allowed") sim.offers = !sim.offers; },
  meTurnOn: () => { sim.ui.pending = null; sim.ui.sheet = "system"; },
  meOpenSettings: () => { sim.notif = "allowed"; }, // the trip to the system's settings and back, with notifications turned on there
  meResend: () => { sim.ui.resent = true; },
  meManage: () => { sim.ui.sheet = "manage"; },
  meSignOut: () => { sim.ui.sheet = "signout"; },
  meSignOutGo: () => { clearTimeout(softTimer); clearTimeout(waitTimer); sim = ONB.start(); },
  meLetter: () => { sim.ui.sheet = "letter"; },
  // Deleting the account: confirmed in a sheet, then everything is erased and the app is back at Welcome.
  meDelete: () => { sim.ui.sheet = "delete"; },
  meDeleteGo: () => { clearTimeout(softTimer); clearTimeout(waitTimer); sim = ONB.start(); },
  // what a user cannot do: the lab's own controls
  account: (k) => { sim.account = k === "apple" ? { via: "apple", email: "sam@icloud.com", confirmed: true } : k === "relay" ? { via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com", confirmed: true }
    : { via: "email", email: "sam@example.com", confirmed: k === "email" }; sim.ui.resent = false; },
  launch: (v) => { sim.launch = v === "yes"; },
  offerHas: (k) => { sim.offer = { ...sim.offer, [k]: !sim.offer[k] }; },
  showOffer: (k) => { const u = sim.ui; u.sheet = null; u.screen = "paywall"; u.fx = "screen"; u.afterBuy = null;
    u.variant = L.paywallVariant({ trigger: k === "return" ? "gate" : k, launch: sim.launch, firstSeenOn: k === "return" ? "seen" : null, key: "now" }); },
  showLetter: () => { sim.ui.sheet = null; sim.ui.screen = "letter"; sim.ui.fx = "screen"; },
  showEnd: (k) => { const u = sim.ui; u.sheet = null; u.screen = k; u.fx = { moment: "moment", letterOpen: "open" }[k] ?? "screen"; if (k === "next") { u.nextRel = sim.rel; u.pick = null; } },
};
/** After the clock moves: a new morning closes what was open and clears the moment's leftovers. */
function settle() { sim.ui.sheet = null; sim.ui.screen = null; sim.ui.afterBuy = null; sim.ui.notice = null; sim.ui.flipped = false; sim.ui.pending = null; sim.ui.fx = "deal"; }

/** One press. Before the account exists the hands are the onboarding half's; "Start from" works in both. */
const CLOCK_ONLY = ["clock", "clockTo", "preset"]; // these move time or pick a person: the app is not used, so its plan stands
function run(name, arg) {
  if (!sim.onb || name === "preset") { HANDS[name]?.(arg); if (!sim.onb && !CLOCK_ONLY.includes(name)) sim.planned = null; if (!sim.onb) softLater(); return; }
  const out = ONB.HANDS[name]?.(sim.onb, arg);
  if (out) leaveOnboarding(out);
}
/** What the live phone is showing, in words: lab-feedback.js records it with a note pinned to the phone. */
globalThis.LAB_CONTEXT = () => {
  if (sim.onb) { const o = sim.onb; return { label: `onboarding · ${ONB.idOf(o)}${o.sheet ? ` · sheet ${o.sheet}` : ""}`, state: { living: o.living, rel: o.rel, togetherMonths: o.years * 12 + o.months, answered: Object.keys(o.answers).length, program: R.programs.find((p) => p.id === o.programId)?.name ?? null } }; }
  const d = derive(sim), v = d.view, u = sim.ui;
  const slot = v.slot ?? v.nextSlot ?? sim.run.completions.length;
  const label = u.view === "me" && !u.screen ? `${ME.idOf(sim)}${u.sheet ? ` · sheet ${u.sheet}` : ""}`
    : `today · ${v.kind === "card" ? v.state : v.kind}${slot ? ` · action ${slot}` : ""}${u.view === "program" ? " · program screen" : ""}${u.screen ? ` · ${fullOf(sim).idOf(sim)}` : ""}${u.sheet ? ` · sheet ${u.sheet}` : ""}`;
  return { label, state: { program: programOf(sim).name, profile: sim.profile, living: sim.living, rel: sim.rel, access: sim.ent, pricing: sim.launch ? "launch" : "standard", notifications: sim.notif, clock: `${dateOf(sim.now)} ${hhmm(sim.now)}`, done: sim.run.completions.length, swapsLeft: swapsLeft(sim), programsFinished: completedIds(sim).length,
    account: `${sim.account.via}${L.needsConfirm(sim.account) ? ", not confirmed" : ""}`, togetherMonths: sim.togetherMonths, morning: sim.settings.morning, evening: sim.settings.evening, offers: sim.offers } };
};

/** A tap during the beat of Did it ends it on the spot (round 3, §3): what is in flight finishes, and the Feedback,
 *  which was waiting for the beat, rises now. The beat is CSS, so this moves its animations and no state. */
function skipBeat() {
  const rise = document.querySelector("#live .r1sheet.beat")?.getAnimations?.()[0], wait = rise?.effect?.getComputedTiming().delay ?? 0;
  if (!rise || (rise.currentTime ?? wait) >= wait) return false;
  for (const a of document.getElementById("live").getAnimations({ subtree: true })) { const delay = a.effect?.getComputedTiming().delay ?? 0; try { if (delay >= wait) a.currentTime = delay; else a.finish(); } catch { /* one that never ends has nothing to finish */ } }
  return true;
}
// A touch or a scroll on the phone that is not a press on a control still counts as the user doing something.
for (const touch of ["pointerdown", "scroll", "keydown"]) document.addEventListener(touch, (e) => { if (!sim.onb && e.target.closest?.("#live") && !e.target.closest("[data-act]")) softLater(); }, true);
document.addEventListener("click", (e) => {
  if (e.target.closest?.("#live") && skipBeat()) return;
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
document.addEventListener("input", (e) => { if (!e.target.closest?.("#live")) return;
  if (sim.onb) return ONB.onInput(sim.onb, e.target);
  // A clock being typed: digits only, and the button that names the time follows it.
  if (e.target.dataset.typed) { e.target.value = e.target.value.replace(/[^\d:]/g, "").slice(0, 5);
    const t = L.parseClock(e.target.value), btn = document.querySelector("#live .r1sheet [data-follow]");
    if (t && btn) btn.querySelector(".face > span").textContent = fmt(btn.dataset.follow, { time: L.clock(t) });
    return; }
  // Typing never re-renders the phone (the caret would be lost): it moves the state, the count and the one button.
  if (e.target.id === "letterfield") { sim.letter.text = e.target.value; document.getElementById("lettercount").textContent = `${e.target.value.length} / ${OFFER.limit}`;
    document.querySelector("#live .foot .ledge.btn")?.classList.toggle("disabled", !L.letterOk(e.target.value, OFFER.limit)); } });
// A number typed into a stepper (round 2, §6) is committed when the field is left or Enter is pressed. Left by
// pressing another control, that press does the rendering: rendering here would take the control from under it.
let pressing = false, unrendered = false;
document.addEventListener("pointerdown", (e) => { pressing = !!e.target.closest?.("#live [data-act], #panel [data-act]"); }, true);
document.addEventListener("change", (e) => { const f = e.target.closest?.("#live [data-typed]"); if (!f) return;
  run(f.dataset.typed, f.dataset.arg ? `${f.dataset.arg}|${f.value}` : f.value);
  if (pressing) unrendered = true; else renderLive(); });
for (const up of ["pointerup", "pointercancel"]) document.addEventListener(up, () => { pressing = false; setTimeout(() => { if (unrendered) renderLive(); }, 0); });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches?.("#live [data-typed]")) e.target.blur(); });
document.addEventListener("focusin", (e) => { if (e.target.matches?.("#live [data-typed]")) e.target.select(); });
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
    shot("new", "today.done · the stamp", T, scenario({ ...base, done: 2, today: 1, ui: { fx: "stamp", hold: true } })),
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
  ].join("");
  // The paywall: one still per variant, then the blocks that wait on a decision, switched on.
  const offer = (variant, s, over = {}) => { Object.assign(s.ui, { screen: "paywall", variant, ...over }); return s; };
  const paywall = [
    shot("new", "paywall.soft", T, offer("soft", scenario({ ...base, done: 1, today: 1 }))),
    shot("changed", "paywall.launch", T, offer("launch", scenario({ ...base, done: 5, today: 1 }))),
    shot("changed", "paywall.standard", T, offer("standard", scenario({ ...base, launch: false, done: 5, today: 1 }))),
    shot("new", "paywall.return", T, offer("return", returning())),
    shot("new", "paywall.upgrade", T, offer("upgrade", finished({ ent: "oneshot", programId: 3, rel: "drifting", launch: false, offer: { monthly: false, quotes: false, upgrade: true } }))),
  ].join("");
  const waiting = [
    shot("new", "paywall.standard · quotes and other options", T, offer("standard", scenario({ ...base, launch: false, done: 5, today: 1, offer: { monthly: true, quotes: true, upgrade: false } }))),
    shot("new", "paywall.upgrade · no credit package", T, offer("upgrade", finished({ ent: "oneshot", programId: 3, rel: "drifting", launch: false }))),
    shot("new", "paywall.upgrade · a lapsed subscriber", T, offer("upgrade", finished({ ent: "free", launch: false }))),
  ].join("");
  const paid = (o = {}) => { const s = scenario({ ...base, ent: "premium", done: 5 }); Object.assign(s.ui, { screen: "letter" }, o.ui); Object.assign(s.letter, o.letter); return s; };
  const NOTE = LETTER;
  const letter = [
    shot("changed", "sealed-letter · empty", T, paid()),
    shot("changed", "sealed-letter · written", T, paid({ letter: { text: NOTE } })),
    shot("changed", "sealed-letter · sealed", T, paid({ ui: { screen: "sealed" }, letter: { text: NOTE, sealed: true } })),
    shot("changed", "today.waiting · action 6, after the letter", T, (() => { const s = scenario({ ...base, ent: "premium", done: 5 }); s.flags.letterAsked = true; return s; })()),
  ].join("");
  // The end of a program: what follows action 20, in order, then where each kind of user is left.
  const end = (screen, s, ui = {}) => { Object.assign(s.ui, { screen, nextRel: s.rel, ...ui }); return s; };
  const justDone = (o = {}) => { const s = scenario({ ...base, ent: "premium", done: 20, today: 1, ...o }); s.flags.softOffer = true; s.run.momentSeen = true; return withLetter(s); };
  const opened = () => { const s = justDone(); s.letter.opened = true; return s; };
  const both = () => { const s = finished({ ent: "premium", programId: 7 }); s.history.push({ programId: 2, completions: [], actionIds: [], days: 26 }); return s; };
  const E = "scenes/program-end.tsx";
  const ending = [
    shot("changed", "program.moment", E, end("moment", justDone())),
    shot("new", "letter · back at action 20", E, end("letterBack", justDone())),
    shot("new", "letter · opened", E, end("letterOpen", opened())),
    shot("changed", "next-program", E, end("next", finished({ ent: "premium", programId: 1, rel: "thriving" }))),
    shot("changed", "next-program · it feels better now", E, end("next", finished({ ent: "premium" }), { nextRel: "drifting" })),
    shot("changed", "sheet.other-programs · next", E, end("next", finished({ ent: "premium", programId: 1, rel: "thriving" }), { sheet: "others" })),
    shot("new", "today.waiting · the second program", T, second()),
  ].join("");
  const endings = [
    shot("changed", "today.program-complete", T, finished({ ent: "premium" })),
    shot("new", "ending · one program bought", T, offer("upgrade", finished({ ent: "oneshot", programId: 3, rel: "drifting", launch: false }))),
    shot("new", "ending · a lapsed subscriber", T, offer("upgrade", finished({ ent: "free", launch: false }))),
    shot("new", "next-program · still strained", E, end("next", finished({ ent: "premium" }))),
    shot("new", "next-program · nothing left that fits", E, end("next", both())),
  ].join("");
  // The Me tab: three people, then its settings and the account.
  const M = ME.FILE, wth = (s, fn) => { fn(s); return s; };
  const me = [
    shot("changed", "me · a new account", M, meNew()),
    shot("changed", "me · mid program", M, meMid()),
    shot("changed", "me · a second program", M, meSecond()),
    shot("new", "sheet.your-letter", M, wth(meSecond(), (s) => { s.ui.sheet = "letter"; })),
  ].join("");
  const meSettings = [
    shot("new", "me · morning time changed today", M, wth(meMid(), (s) => setMorning(s, "07:30"))),
    shot("new", "sheet.evening-time", M, meMid({ ui: { sheet: "evening", pickTime: "20:30" } })),
    shot("changed", "me · notifications refused", M, meMid({ notif: "refused" })),
    shot("new", "sheet.sign-out · email not confirmed", M, wth(meNew(), (s) => { s.ui.sheet = "signout"; })),
    shot("changed", "sheet.sign-out", M, meMid({ ui: { sheet: "signout" } })),
    shot("new", "sheet.delete-account", M, meMid({ ui: { sheet: "delete" } })),
    shot("new", "me · email hidden by Apple", M, wth(meMid(), (s) => { s.account = { via: "apple", email: "x7k2m9qd4f@privaterelay.appleid.com", confirmed: true }; })),
    shot("changed", "me · no scores", M, wth(scenario({ ...base, done: 0, ui: { view: "me" } }), (s) => { s.ui.empty = true; })),
  ].join("");
  // Notifications: each one on the lock screen at the minute it arrives, read off a real user's plan.
  const due = (s, type) => derive(s).plan.find((n) => n.type === type);
  const onIt = scenario({ ...base, done: 1, state: "active" }), owes = unpaid({ offers: true, launchEnds: "2026-12-20" });
  const daily = [
    NOTIFY.lockShot({ id: "notification · morning", kind: "changed", n: due(scenario({ ...base, done: 1 }), "morning") }),
    NOTIFY.lockShot({ id: "notification · remind me", n: due(scenario({ ...base, done: 1, state: "active", remind: "18:30" }), "reminder") }),
    NOTIFY.lockShot({ id: "notification · evening", n: due(onIt, "evening"), who: "On it for an hour or more, no reminder set" }),
    NOTIFY.lockShot({ id: "notification · evening, held down", n: due(onIt, "evening"), expanded: true, who: "On it for an hour or more, no reminder set" }),
    NOTIFY.lockShot({ id: "notification · the last line", n: due(scenario({ ...base, done: 3 }), "stillHere") }),
  ].join("");
  const unpaidShots = [["day1", "day 1"], ["day3", "day 3"], ["day7", "day 7"], ["day30", "day 30"], ["launchEnding", "price notice"]].map(([t, l]) => NOTIFY.lockShot({ id: `notification · ${l}`, n: due(owes, t) })).join("");
  return { states, first, after, swaps, locked, paywall, waiting, letter, ending, endings, me, meSettings, daily, unpaid: unpaidShots };
}

// ── the page ─────────────────────────────────────────────────────────────
const TYPE_R1 = [
  ["Today title", "t-today", "today (new)", "26 / 32 · ExtraBold", "none", "Stage 1 · Stabilise", "The stage on Today, nowhere else. It takes the place of Display"],
  ["Screen title", "t-display", "display", "32 / 38 · ExtraBold", "40 / 44", "Getting through this", "One per screen"],
  ["Section title", "t-subhead", "subhead", "20 / 26 · ExtraBold", "20 / 26 · SemiBold", "Stage 1 · Stabilise", "Stage theme, action title, Done for today"],
  ["Eyebrow", "t-overline", "overline", "14 / 20 · Medium · muted", "14 / 20 · SemiBold", "Your program", "Program name above Today, “Your program”"],
  ["Body", "t-body", "body", "16 / 24 · Regular", "unchanged", "Get your own footing back before you try to fix anything.", "Stage intent, descriptions, Why this works"],
  ["Meta", "t-meta", "meta (new)", "13 / 18 · Medium · muted", "none", "5 min · On your own", "“4 stages · 20 actions”, the meta row, tile captions"],
];
const P0 = C.programScreen, ME_COPY = R.me;
const sec = (id, title, small, lead, body, kind = "") => `<section class="lab-sec" id="${id}"><header><h2>${title}<small>${small}</small></h2>${kind}</header><p class="lead">${lead}</p>${body}</section>`;

function renderLab() {
  applyTokens();
  const g = gallery(), ob = ONB.gallery(), O = R.onboarding, PW = R.paywall, SL = PW.sealedLetter, $ = OFFER.STORE;
  const people = months(), M5 = people.map((p) => p.days.reduce((n, d) => n + d.notes.length, 0)), RM = PW.reminders;
  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>v1 revision lab: onboarding, the Today loop, the paywall, the end of a program, the Me tab and notifications</h1>
    <p>What the 1 December revision does to the app, playable before any of it is built. <b>A program is 20 actions, done at the user's own pace, and nothing is ever lost or failed.</b> Onboarding gets a new user to the first of them with no payment and no commitment ritual on the way. On Today, saying you will is separate from saying you did: “${C.states.imOnIt}”, then “${C.states.didIt}”. Stage 1 is free, and the first thing anyone pays for is action 6.</p></div>
  <div class="lab-cols">
    <div class="panel"><h3>In the lab so far</h3>${list(["<b>Your fourth round of notes</b> (new in this round): the program screen's free block in your words, no intro line on the first Today, tomorrow's line under the note and above the buttons, and the soft offer at half the wait", "<b>Your third round of notes</b>: one tap moves on in the quiz, Done's buttons close the page and cover nothing, a celebration plays before the Feedback, tomorrow is one line, and the soft offer waits its turn", "<b>Settled in this build</b>, each as we recommend and each easy to change: deleting an account, the opened letter kept on the Me tab, an email Apple has hidden, a long absence thinning out to one last line, the evening check's hour, and two paywall lines that were not always true. See For Valentin", "<b>Your second round of notes</b>: Today's header as you drew it, Results about the person and not the program, the reason in a card of its own, the other programs in their colours, the intro's six pieces that select, numbers and times you can type, Welcome centred, and the card's turn rebuilt", "<b>Notifications</b>: all nine on the lock screen, when each arrives and what a tap opens, the purchase sequence for someone who does not pay, and five phones over five weeks", "<b>The Me tab</b>: who this is, the graph with what each score has gained, what the scores say, the three settings and the account", "<b>The end of a program</b>: the program moment at action 20, the sealed letter opened, the next program for a subscriber and the upgrade for everyone else, and the first action of a second program", "<b>The paywall and the sealed letter</b>: the five variants, when each one shows, what a purchase does, and the letter that follows it", "<b>Onboarding</b>: Welcome, the setup screen, the 13 questions and their count, the free text, Results, the program screen in its locked form, the account and sign-in", "<b>The Today loop</b>: every day state and its sheets, the Feedback, the Done card, One more today, swaps, the locked card, the program screen (live form)", "The six text styles and the new parts, in the design system"])}</div>
    <div class="panel"><h3>How to read it</h3>${list([`<b>Play it</b> is one phone running the real rules on the real content: the 13 questions and their scores, all 107 actions, the 45 sequences and the copy are read from the CMS (<code>${R.dataset}</code>).`, `${tag("new")} a screen or state the build does not have. ${tag("changed")} one that changes. ${tag("stub")} a later slice, shown only so the flow can be played.`, "The phones under Play it are still: the same renderer, frozen in one state each."])}</div>
    <div class="panel"><h3>After the lab</h3>${list(["This is the last slice. Once the lab is agreed the work moves to the app, phase by phase: the Today loop first, then the paywall, onboarding and notifications.", "Notes pinned to anything here go into the next round."])}</div>
  </div>

  ${sec("play", "Play it", "one user, the real rules", "Press the phone as a user would, from Welcome to the first action, on through the days, past action 20 and into a second program. The tab bar opens the Me tab on the same user at any point. The panel on the right holds what a user cannot do: answer the whole quiz at once, make the analysis slow, and, once on Today, move the clock to see a notification arrive on the lock screen beside the phone, tap it, or let the next morning open the next action.", `<div class="simgrid"><div id="live"></div><div id="panel"></div></div>`)}

  ${sec("ob-start", "Welcome, setup, intro", "onboarding steps 1 to 3", `Onboarding is eleven steps, each with one main button, and about four minutes. It asks for less than the build did and shows value before it asks for anything. The three setup questions share one screen, and from there to the last question a count top right says what is left. Replaces #1 to #5.`, `<div class="flow">${ob.start}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list([`<b>Welcome.</b> The tagline is “${O.welcome.tagline}”. The background is built from the six dimension glyphs in their own colours, so the first screen already shows what the app works on. The logo is three quarters of its first size, and the three lines are centred under it.`, "<b>Setup.</b> Living situation, state and time together are one screen. Each choice is three pieces side by side, so all three inputs fit without scrolling and it is plain why Continue is not live yet.", `<b>Time together</b> is two steppers, and either number can be tapped and typed. Years stop at ${O.setup.maxYears} and months at 11, and the value is stored as months: the Me tab cannot read “120 years” again.`, "<b>The count</b> is one rule over the list of screens: 15 on Setup (the intro, 13 questions and the free text), 1 on the last question, hidden on the free text. It replaces the six dots that never filled and the “6 left” that was wrong.", "<b>The intro</b> is where the six words can be learned. Its six pieces select, Presence first, and one line under them describes the one picked. It asks nothing: Continue is live from the start. Its “4-6 minutes” is a CMS field, to time again on the shorter flow."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["The glyphs drift and come and go on the live phone, about two thirds of them showing at a time. The still phone shows them all at rest, which is also its Reduce Motion form.", "Hold a stepper down in Play it and it runs, as it will in the app.", "The number pad in “typing the years” is a drawing of the system's. In Play it, tap a number and type with your own keyboard; on a phone the number pad opens."])}</div></div>`)}

  ${sec("ob-quiz", "The questions and the free text", "steps 4 and 5", `Thirteen questions, one plain card each. A pick moves on by itself, and Continue and Back stay for changing an answer. The round plate, the hand of two cards and the tray of six sockets are gone, and so is the envelope: the sealed letter moves to after payment. Replaces #6 to #20.`, `<div class="flow">${ob.quiz}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list(["<b>One tap moves on.</b> A pick goes on after 350 ms, as in the 26 November build. Continue and Back are still there to change an answer.", "<b>With a screen reader nothing moves by itself.</b> A screen that changes under the reader loses their place, so there Continue is the way on.", "<b>The swap between questions</b> is a short cross-slide and nothing else: it is seen thirteen times in a row. Motion is kept for where something is earned, the graph drawing on Results and the card dealt on Today.", "<b>No dimension on a question.</b> Dimensions appear on the intro, on Results, on the Me tab and on the back of an action card.", `<b>The free text</b> is a lined field. “${O.freeText.skip}” shows while it is empty; once something is typed Continue is live and Skip steps aside. It feeds the analysis and is shown nowhere else.`])}</div>
      <div class="panel"><h4>The 13th question</h4>${list(["The blind spot has six answers, one per dimension. It is the last card and counts as “1 left”.", "It still takes 15 off that dimension's starting score, as the build does. See For Valentin."])}</div></div>`)}

  ${sec("ob-results", "Results", "step 6", `“${O.results.title}”: the same spider graph as the Me tab, with each starting score printed at its point. This is the baseline every later change is measured from. One Start here marker, always on the recommended program's primary dimension, and the analysis under it: about the person and their answers, never about the program. The bars and the second star are gone. Replaces #20 and #21.`, `<div class="flow">${ob.results}</div>
    <div class="lab-notes"><div class="panel"><h4>The analysis</h4>${list(["The graph shows at once and the analysis arrives in a skeleton. “See your program” is live throughout: the user is never held.", `After ${O.results.analysisTimeout} seconds, or on any error, the fallback sentence takes its place. The seconds are a CMS field.`, "Whatever the model writes is checked before it is shown: two or three sentences, under 60 words, no number, no em dash, no program's name and not the word “program”. Anything else is replaced by the fallback, which names no program either.", `${tag("stub")} The three texts here are written by hand, one for each person of “Answer for me”. The app's are written by the model from the 13 answers, the blind spot picked, the scores, the state, the living situation, the time together and the free text. Answers picked by hand in Play it that give another strength or another Start here get the fallback sentence: a hand-written text is only true of the person it was written for.`])}</div>
      <div class="panel"><h4>About the person, one marker</h4>${list(["Results says what the answers show: a strength first, then where there is room, as a pattern across answers and never a question quoted back. It names no program and recommends nothing. The program and its reason are the next screen's.", "A strained user's still opens by saying things are hard, and Start here sits on what their program works on.", "Everyone else: Start here is the lowest score among the dimensions their programs are built on.", "The strength named first is never the dimension the program works on, so a flat profile cannot read as “strong and weak in the same thing”."])}</div></div>`)}

  ${sec("ob-program", "The program screen, locked form", "step 7", `One recommended program, shown on the same screen the user will live on later: “${P0.eyebrow}” as an eyebrow, the name as the title, its one reason in a card of its own, and the four stage rows. Stage 1 is open; stages 2 to 4 are locked but readable, and only here does the intensity carry its word. No price and no offer. Replaces #22 to #24 and #27.`, `<div class="flow">${ob.program}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list(["<b>One program.</b> The “Or start with” card is a text link, “See other programs”, for a user who rejects the recommendation. It lists the programs open to their state, each in the colour of the dimension it is built on and with its own one reason; the order is still the ranking. Picking one replaces the program on the screen, reason and all.", "<b>The reason has a card of its own</b> under the title, with the program's dimension beside it. It is the first place the program is explained, now that Results is about the person. Nothing else goes in the card.", "<b>The reason never cites a dimension the program does not work on.</b> It is the state for a strained user and the program's primary dimension for everyone else.", `<b>The free block</b> replaces “Ready to commit?” and the trial timeline. It is pinned with the button: under four stage rows it fell below the fold. Since your fourth round it reads “${P0.freeBlock}”, which also carries the rhythm the first Today no longer explains.`, "<b>The vertical timeline is gone.</b> The four rows are the ones on Today's program screen, so there is one component to learn."])}</div>
      <div class="panel"><h4>Who is offered what</h4>${list(["Strained: Getting through this, or Warmth under pressure.", "Thriving: the five everyday programs, ranked by the lowest score on each one's primary dimension.", "Drifting: all seven, ranked the same way.", "The table beside the live phone shows the ranking for whoever is playing."])}</div></div>`)}

  ${sec("ob-account", "Account and sign-in", "step 8", `“${O.account.title}” comes after the program, and everything answered before it carries over. Apple, Google, or an email: no password. Entering an email creates the account and goes straight on to Today; the emailed link confirms the address later. Steps 9 to 11 (the first Today, the notification time and the soft offer) are under First time below. Replaces #25 and #26.`, `<div class="flow">${ob.account}</div>
    <div class="lab-notes"><div class="panel"><h4>Signing in</h4>${list(["“Already have an account? Sign in” is on Welcome and on this step. It offers Apple, Google and an emailed link.", "The email carries a 6-digit code as well as the link, and the waiting screen has a field for it: a link opened on a laptop cannot sign in a phone.", "An email that already has an account is not turned into a second one. The step sends the code and signs in to the account that exists; its program wins."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["Apple and Google go straight through here. In the app each raises its system sheet.", "In Play it any six digits sign in, and 000000 shows the error."])}</div></div>`)}

  ${sec("states", "Day states", "four states, one main button each", `Every day moves through Waiting, Active, Done or Closed, and the next morning always starts fresh with the same action or the next one. One main button per state; everything else is a quiet text link. Replaces #28, #30, #33 and #34.`, `<div class="flow">${g.states}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed on the screen</h4>${list(["<b>The stage is the title.</b> Under it, its intent and five numbered tiles for that stage: done is mint with a tick and opens that action's sheet, today's is ringed, later ones are grey. Stage 2 reads 6 to 10. They belong to the card on screen, so a Done card keeps its own tile.", "<b>The program's name is a pill,</b> top left, and the one way from Today to the program screen. The lavender piece in the corner is decoration and never changes.", "<b>No action number and no weekly count on Today,</b> as drawn. “2 of 20” is on a done action's sheet and “3 of 5” on the Me tab. Nothing on Today is counted, and nothing is shown as lost.", "<b>No dimension on the front of the card.</b> The corner figure is lavender, not a dimension's colour: a colour that changed from day to day would expose the mix the copy no longer explains. The dimension is on the back.", "<b>The line under the stage</b> is the stage's intent. It replaces “Why this one”, which cited a score.", "<b>Nothing is pinned in Done.</b> “One more today” and “Add a note” follow the score in the page, so they cover nothing and scroll with it. On an ordinary day they are in sight under “39 → 40”; after a long line, a stage's graph or a note they are met once those are read. The other states keep their pinned button.", "<b>Tomorrow is one line</b> that closes the page: “Next · tomorrow at 9:00”, centred on the ground. It says when and nothing else, and pressing it opens the morning time. The stage and “Together” or “On your own” are no longer told the day before."])}</div>
      <div class="panel"><h4>Closed and carried over</h4>${list(["“Not today” closes the day. The card lies flat: no slab, nothing to press but “I did it after all”.", "A card left Waiting or Active when the next morning passes is simply yesterday's. It returns with one neutral line and no notification mentions it.", "Nothing here is red, struck through or counted down."])}</div></div>`)}

  ${sec("first", "First time, and the ask", "onboarding steps 9 to 11: the commit screen is gone", `The user lands on the real Today. One difference: the notification ask at the first “${C.states.imOnIt}”, after Now or Later today is picked and before the card turns Active. There is no intro line above the card (your fourth round): the program screen's free block says the rhythm one screen before. Replaces #27 and #28.`, `<div class="flow">${g.first}</div>
    <div class="lab-notes"><div class="panel"><h4>The ask</h4>${list(["The time picked is when a day starts, whether or not notifications are allowed.", "“Not now” is offered once more at the next “I’m on it”, then never. The system prompt only comes after a yes.", "A choice under Later today is hidden once its time has passed or falls after the next morning."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list(["In Play it, tap the time and type it on the 24-hour clock: “730” is 7:30, “1830” is 18:30. A time that does not exist puts the old one back, and the button follows what is typed.", "The system prompt is a drawing. In Play it, both of its answers work."])}</div></div>`)}

  ${sec("after", "After Did it", "the Feedback, then Done", `Did it plays a beat of its own before anything is asked: the card lifts, slams flat and turns mint, the check drops into the stamp, a ring and a burst leave it, the tile in the header turns mint, and the line arrives on the card. Then the Feedback rises: one question chosen by the action, one tap, a note if wanted. It closes onto the Done card, and the score steps outward. At the end of a stage the small graph gives way to the full one. Replaces #33 to #39.`, `<div class="flow">${g.after}</div>
    <div class="lab-notes wide"><div class="panel"><h4>The beat of Did it</h4><table class="lab-t"><tr><th>At</th><th>What happens</th><th>In the hand</th></tr>
      ${[["0 ms", "Did it presses in. The card lifts a hair.", "press"], ["110 ms", "The card slams flat and turns mint. The page holds for 70 ms and dips 3 px.", "thud"], ["180 ms", "The check drops into the stamp.", ""], ["260 ms", "A mint ring spreads from the stamp and a burst of 24 pieces leaves it: out for 420 ms, then a short drop, gone by 1.1 s.", "success"], ["340 ms", "The header's tile for this action turns mint with its tick.", "tap"], ["560 ms", `“${C.states.doneStatus}” and the day's line rise onto the card.`, ""], ["1.2 s", "The Feedback rises. The card is at rest behind it.", ""]].map(([t, what, hand]) => `<tr><td>${t}</td><td>${what}</td><td>${hand ? `<code>${hand}</code>` : ""}</td></tr>`).join("")}</table></div>
      <div class="panel"><h4>Its rules</h4>${list(["<b>A tap anywhere ends it</b> and the Feedback rises at once. It is seen every day, so it is short and it can be skipped.", "<b>The second time in a day is the short form:</b> the slam, the check and the tile, no ring and no burst, and the Feedback at 600 ms. Do One more today on the live phone to see it.", "<b>The pieces are mint, white and lavender.</b> Never a dimension's colour: that stays out of the daily flow.", "<b>With Reduce Motion</b> the card is simply mint with its line, and the Feedback follows after 400 ms.", "<b>Action 20 has its own show</b> (see The end of a program), and the score stepping outward still waits for the Feedback to close.", "<b>The still “today.done · the stamp”</b> holds the beat at 380 ms. The burst and the feel in the hand need the live phone, and then a device."])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>One more today</h4>${list(["It deals the next action of the program, in Waiting, and it counts. Once a day.", "Not offered when the next action is vulnerable.", "If the pulled card is not done it is simply tomorrow's.", "After action 5, for a user without access, it opens the paywall. The paywall never covers “Stage 1, done.”"])}</div>
      <div class="panel"><h4>The line</h4>${list(["First match wins: program end, stage end, first action, back after a gap, vulnerable, then the action's pool mixed with the everyday pool.", `Never one of the last ${C.celebrationLines.noRepeatWithin} shown.`, "The panel beside the live phone names the pool the last line came from."])}</div></div>`)}

  ${sec("swaps", "Swaps and the card's back", "2 per program", `“Swap this one” is for an action the user does not want to do at all. The replacement is the slot's backup from the owner's sheet, so nothing is computed. A swapped card cannot be swapped again. This replaces the Shuffle.`, `<div class="flow">${g.swaps}</div>`)}

  ${sec("locked", "The locked card and the program screen", "stage 1 is free; the first paid thing is action 6", `When the next action is 6 or later and the user has no access, Today shows the done stage above a locked card: no swap, no Not today, no One more, because there is no open action. The program screen is one component with the same four rows everywhere; a done tile opens the only place past actions are read. Replaces #31, #32, #36, #40 and #41.`, `<div class="flow">${g.locked}</div>
    <div class="lab-notes"><div class="panel"><h4>The program screen</h4>${list(["Its title is the program's name. “Your program” is an eyebrow only. “The board” is gone as a name.", "Upcoming actions are numbered and inert: an action is never shown before its day.", "The intensity is three bars. The word appears only on the onboarding form of this screen."])}</div>
      <div class="panel"><h4>Gone with it</h4>${list(["The week sheet, the diary and the history list", "W1 to W4, “Week 1 of 4”, the dot and “now”", "The reflection words on a past day"])}</div></div>`)}

  ${sec("offer", "The paywall", "one screen, five variants", `Stage 1 is free, so nobody is asked for money before they have done something. <code>PaywallScreen</code> is one component: a header that changes with the variant, whose program it is about, the annual plan as the screen's one navy card, the one-shot as a line of text under it, and the main button pinned with what it buys written beneath. Every line is from the paywall doc. Replaces #27 and the build's trial paywall.`, `<div class="flow">${g.paywall}</div>
    <div class="lab-notes"><div class="panel"><h4>When each one shows</h4>${list([`<b>Soft offer:</b> once, after ${SOFT_SECONDS} of stillness on action 1's Done card. Any touch or scroll starts the wait again, so it never rises while something is being done. It rises over a dimmed Today and slides back down onto the same card. Leaving Today and coming back the same day starts the wait again; One more today or the next morning ends it for good. Never to someone who has bought anything, and it does not count as having seen the paywall. The wait is a number in the CMS.`, "<b>Launch or Standard:</b> the first time Today would deal action 6: the next morning, or a tap on One more today after action 5. It never covers “Stage 1, done.”", `<b>Return:</b> “${C.locked.cta}”, on the locked card or the program screen, on any day after that first showing. On the same day the button reopens Launch or Standard.`, `<b>Upgrade:</b> “${C.locked.nextProgramCta}” on a finished program, for anyone without the subscription.`, "A subscriber never meets any of them. Someone who bought this program on its own meets only Upgrade, at its end.", "Closing it leaves the locked card. Nothing is lost and nothing counts down."])}</div>
      <div class="panel"><h4>Lab stand-ins</h4>${list([`<b>Prices.</b> ${$.launch}, ${$.standard}, ${$.oneShot} and ${$.upgrade} are the paywall doc's figures. In the app no price is typed anywhere: the store fills each one in the user's currency. “Pricing” beside the live phone switches launch and standard.`, "<b>A purchase goes straight through.</b> In the app the store's own sheet rises first, and a purchase that fails or is cancelled leaves the user on this screen.", `<b>“${PW.legal.restore}”, “${PW.legal.terms}” and “${PW.legal.privacy}”</b> are the build's own labels. The stores require them on this screen. They do nothing here.`])}</div></div>
    <h3 class="lab-sub">Blocks that wait on a decision</h3><p class="lead">Each of these is off until its content exists, so nothing undecided can ship by accident. They are switched on here to be judged; “Waiting on” beside the live phone does the same in Play it.</p>
    <div class="flow">${g.waiting}</div>
    <div class="lab-notes"><div class="panel"><h4>What each one waits on</h4>${list([`<b>Quotes:</b> real beta feedback, with consent. The block is hidden while the CMS list is empty.`, `<b>“${PW.body.otherOptions}”:</b> a monthly package in the store, and a decision on what that screen holds.`, `<b>The sum in the upgrade box:</b> a way to credit the ${$.oneShot} on both stores. Until then the upgrade shows the annual plan at its usual price under the same headline.`, `<b>The reassurance line:</b> it reads “${PW.body.reassurance.join(" · ")}” and nothing else until the refund and commitment phrases are signed off.`])}</div>
      <div class="panel"><h4>Who sees the upgrade</h4>${list(["Someone who bought the finished program on its own: with the sum, once the credit package exists.", "A subscriber whose subscription has lapsed: never the sum, since there is nothing to credit.", "The program it names is the next one recommended: the lowest score among the programs not yet done, with the same one reason as at onboarding."])}</div></div>`)}

  ${sec("letter", "The sealed letter", "once, right after a purchase", `It left the quiz, where it asked for a commitment before the app had given anything. It now follows payment: “${SL.title}”, written on the note card and sealed in the envelope that comes back at action 20. It is shown once, after any purchase (annual or one program, at the soft offer or the paywall), and before the next action. Replaces #19 and #20.`, `<div class="flow">${g.letter}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list([`<b>The note card is the field.</b> The user writes on its lines. “${SL.cta}” goes live once something is written; “${SL.skip}” is always there. ${SL.limit} characters, counted under the card.`, "<b>No Back and no close.</b> The purchase is done; the two ways on are Seal it and Skip. Either one ends the asking for good.", `<b>Sealing is this slice's one show.</b> The note goes into the envelope, the envelope lands, the seal is pressed, “${SL.envelope}” rises, and Today arrives with the action dealt. About two and a half seconds, once per user; a tap goes on at once.`, "<b>Asked once, not once per purchase.</b> Someone who bought one program and subscribes later is not asked again."])}</div>
      <div class="panel"><h4>Where the user lands</h4>${list(["Bought from the locked card: action 6, Waiting.", "Bought on One more today after action 5: action 6 is dealt, as the tap asked.", "Bought at the soft offer: back on action 1's Done card, with One more today.", "The letter comes back at action 20, after the program moment: see The end of a program."])}</div></div>`)}

  ${sec("end", "The end of a program", "action 20, and what comes next", `Action 20 is done like any other: the stamp, then the Feedback. What it closes onto is not a Done card but the program moment, on the night screen the app otherwise shows only at Welcome. Then the letter comes back, if one was sealed, and the user opens it. Then what comes next: a subscriber answers how things feel now and is offered one program; everyone else meets Upgrade. Replaces the build's program-complete celebration and its next-program screen.`, `<div class="flow">${g.ending}</div>
    <div class="lab-notes"><div class="panel"><h4>The program moment</h4>${list(["<b>The night screen,</b> for the second and last time. It is the same in light and dark, and so is what lies on it.", "<b>The four stages, by name,</b> take the place of the board of twenty days. They land one after another.", `<b>The graph is the object.</b> The dashed outline is where this program started. The completion bonus (${R.config.scoreSteps.completionBonus}) lands on the program's own dimension: that point turns mint, and its number is written under the graph as a step, “52 → 57”, the way every other score moves.`, `<b>One title:</b> “${C.celebrationLines.programEnd[0]}”, and under it the only count of days in the app.`, "<b>One button and no close.</b> The moment is not a choice. Continue goes on to the letter, or straight to what comes next when none was sealed."])}
        <table class="lab-t"><tr><th>When</th><th>Object</th><th>Motion</th><th>Haptic</th></tr>${[["0", "The night ground", "Rises over Today as the Feedback closes", ""], ["200 to 640 ms", "The four stage ticks", "Drop in, 110 ms apart, each with its name rising beside it", "tap, four times, rising"], ["680 ms", "The graph", "Arrives whole, with the outline of where the program started", ""], ["1150 ms", "The dimension and its number", "Rise under the graph: the old score alone, held", ""], ["1500 ms", "The bonus", "The point jumps outward and lands mint, a ring bursts from it, the new number drops in beside the old", "triumph"], ["1500 to 3900 ms", "Confetti, the six colours", "One fall, started by the landing, then gone", ""], ["1950 ms", "The title and the days", "Rise", ""]].map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>
        <p class="nf-why">Continue is live from the first frame, and a press at any point goes on. With Reduce Motion the scene is simply there, with no confetti. These are CSS stand-ins: the weight of the landing needs a device.</p></div>
      <div class="panel"><h4>The letter</h4>${list([`<b>It comes back as the envelope the user sealed,</b> still reading “${SL.envelope}”. They open it themselves: “${C.programEnd.openLetterCta}”, or a press on the envelope.`, `<b>Opened,</b> the note stands under the day it was written and the question it answered, “${SL.title}”. Nothing else is on the screen.`, "<b>Once.</b> The letter opens at the first action 20 after it was sealed and is not asked for or shown again. Someone who skipped it has nothing to open and goes straight on.", "<b>No store is needed to read it:</b> it opens even while the purchases are still loading."])}
        <h4>The next program</h4>${list([`<b>“${C.nextProgram.stateLabel}”</b> is the check-in's first question, with the three answers of the setup screen. Changing it changes who is offered what, at once.`, "<b>One recommended program,</b> as the screen's one navy card: its name, its one reason, and its four stages with their intensity bars. The rest are behind “See other programs”, each with its own one reason, as at onboarding.", `<b>A program not open yet</b> is listed last and flat: “${C.nextProgram.lockedLabelOne}”.`, `<b>“${C.nextProgram.chooseCta}”</b> starts it. Today arrives with its first action dealt, and no intro line: that was for the first time only.`, "<b>The close, top left,</b> goes back to Today, which rests on the finished program until one is started."])}</div></div>
    <h3 class="lab-sub">Where each kind of user is left</h3><p class="lead">Until a next program is started, Today rests on the finished one. Its one button, “${C.locked.nextProgramCta}”, opens the same place every time: the next-program screen for a subscriber, Upgrade for everyone else.</p>
    <div class="flow">${g.endings}</div>
    <div class="lab-notes"><div class="panel"><h4>Who meets what</h4>${list(["<b>A subscriber:</b> the next-program screen. Nothing to pay.", `<b>Someone who bought the finished program on its own:</b> Upgrade, with the program recommended for them and its one reason. The annual plan starts the next-program screen; “${fmt(PW.variants.upgrade.oneShot, { oneShot: $.oneShot })}” buys the recommended program, which then simply starts.`, "<b>A subscriber whose subscription has lapsed:</b> the same Upgrade, never with the sum.", "<b>Nobody is asked for the letter again.</b> It was asked at the first purchase."])}</div>
      <div class="panel"><h4>Rules behind it</h4>${list(["<b>Scores carry on.</b> A second program starts from where the first one left the graph: every action of every program counts, and each finished program adds its bonus once.", "<b>This week carries on too.</b> “3 of 5 this week” counts actions, whichever program they were in.", "<b>Swaps start again:</b> two per program.", "<b>The ranking</b> is the one from onboarding, on today's scores, leaving out what is finished. Where two programs tie, the order the finished program names decides.", "The table beside the live phone shows the ranking for whoever is playing, and how many actions of each program they have already done."])}</div></div>`)}

  ${sec("me", "The Me tab", "who this is, and how far they have come", `The second tab, and the place the six dimensions live now that the daily flow no longer shows them. It is the same graph as Results, on today's scores: the quiz result becomes a dashed outline, and each score that has grown carries what it gained. Above it, who this is and three facts. Under it, what the scores say in a line each, then the three settings on the tab itself. “Take the quiz”, the day streak and “How it's felt” are gone. Replaces #42, #43 and #51.`, `<div class="flow">${g.me}</div>
    <div class="lab-notes"><div class="panel"><h4>What changed</h4>${list([
      `<b>One graph in the app.</b> On a new account it is exactly what Results showed. From the first action on, the dashed outline is the quiz result (“${ME_COPY.progress.baselineLegend}”) and a score that has grown reads “44” with “${fmt(ME_COPY.progress.gain, { n: 6 })}” beside it.`,
      "<b>Nothing at zero.</b> A score that has not moved carries no gain, and there is no outline until something has moved. A score never goes down, so there is never anything to show in red.",
      "<b>The gain's green</b> is the green of “42 → 43” on the Done card. Mint stays for things done.",
      `<b>“${ME_COPY.progress.statThisWeekLabel}”</b> replaces the day streak: “${fmt(ME_COPY.progress.statThisWeekValue, { n: 3, target: C.position.weeklyTarget })}”, the same count as on Today, across programs.`,
      `<b>“${ME_COPY.kept.statFocus}”</b> is the dimension the program in hand is built on. In a second program it moves with the program.`,
      `<b>The identity line</b> is the living situation and the time together: whole years, or months under a year. It is stored as months and read as months, so “120 years” cannot come back. As in the build, it grows with the calendar: eleven months at sign-up reads “1 year” a month later.`,
      `<b>Three lines under the graph:</b> “${ME_COPY.kept.strongest}”, “${ME_COPY.kept.grow}” and “${ME_COPY.kept.blindSpot}”. The first two read the line of the score's band from the CMS; the third says whether the dimension named in the quiz is also the lowest score today.`,
      "<b>No “Take the quiz”.</b> There is no retake in v1, and every account now comes out of the quiz with its scores.",
      `<b>The opened letter is kept here.</b> Once it has been opened at action 20, a row under the three lines reads “${ME_COPY.account.letterLabel}” and opens it to read again. Before that it is sealed and there is no row.`,
      `<b>“${ME_COPY.account.deleteLink}”</b> sits beside “${ME_COPY.kept.signOut}”, as quiet as it. Both stores require it. A sheet says what is erased; its main button is the way back, and a subscriber is told to cancel in the store first.`,
      `<b>An address Apple has hidden</b> is not shown: the card reads “${fmt(ME_COPY.account.signedInWith, { provider: "Apple" })}” in place of a relay address nobody recognises.`,
    ])}</div>
      <div class="panel"><h4>Who each of the three is</h4>${list([
        "<b>A new account:</b> thriving, together six years, made with an email a minute ago. The row under the card asks them to confirm it. No gains, no outline, and notifications not asked yet.",
        "<b>Mid program:</b> long distance and drifting, a subscriber, 11 actions into Saying it out loud. Expression has grown the most; the blind spot they named is not their lowest score.",
        "<b>A second program:</b> Getting through this is finished, with its bonus on Resilience, and they are two actions into the next one. Focus now names the new program's dimension, and Where to grow has moved on from Resilience.",
      ])}</div></div>
    <h3 class="lab-sub">Settings and the account</h3><p class="lead">The spec lists three controls, so they sit on the tab itself and not behind a row: the morning time, the evening time and the offers switch. The two times decide the day whether or not notifications are allowed. Below them, the subscription for someone who has one, and Sign out.</p>
    <div class="flow">${g.meSettings}</div>
    <div class="lab-notes"><div class="panel"><h4>The three settings</h4>${list([
      `<b>“${ME_COPY.settings.morningTime}”</b> is when the next action opens, and when the morning notification arrives if they are allowed. Changed during a day, it reads “${ME_COPY.settings.morningFromTomorrow}”: the day already started is never moved, and tomorrow's action opens at the new time.`,
      `<b>“${ME_COPY.settings.eveningTime}”</b> is the evening check, sent only on a day something was started and not yet done.`,
      `<b>“${ME_COPY.settings.offers}”</b> mirrors the tick at the notification ask. It rests, greyed, while notifications are not allowed: an offer cannot be sent without them.`,
      `<b>Not asked yet,</b> or “Not now” twice: “${ME_COPY.settings.turnOn}” raises the system prompt. <b>Refused:</b> “${ME_COPY.kept.notificationsOff}” and “${ME_COPY.kept.openSettings}”, the build's lines.`,
      "A change here changes what the lock screen panel beside the live phone plans, at once.",
    ])}</div>
      <div class="panel"><h4>The account</h4>${list([
        `<b>“${ME_COPY.identity.confirmEmail}”</b> shows only for an account made with an email whose link has not been opened. It is a quiet row, not a warning.`,
        `<b>Signing out of that account discards it,</b> so the sheet says so and its main button is “${ME_COPY.kept.cancel}”. For a confirmed account the sheet is the build's: “${ME_COPY.identity.signOutBody}”`,
        `<b>“${ME_COPY.kept.manage}”</b> shows only to a subscriber, as in the build.`,
        "<b>No scores</b> can only happen to an account older than the revision that never finished the quiz. It keeps the build's state, without its button.",
      ])}<h4>Lab stand-ins</h4>${list([
        "The times are stepped in quarter hours, or tapped and typed as on the notification ask.",
        `“${ME_COPY.kept.openSettings}” stands for the trip to the system's settings and back with notifications turned on. Sign out goes back to Welcome. The subscription screen is the store's and is not drawn.`,
        "The address on the card is made up. “Account” beside the live phone switches between Apple or Google, an email not yet confirmed, and one that is.",
      ])}</div></div>`)}

  ${sec("notify", "Notifications", "every one the app sends, on the lock screen", `Nine notifications, and no others. Three follow the day: one in the morning when an action opens, a reminder at a time the user picked, and an evening check on a day they started something. One is the last line for someone who has been away two weeks. Five are for someone who finishes stage 1 and does not pay: the daily three stop, and one line arrives on the mornings of days 1, 3, 7 and 30, then nothing. All of them are set on the phone ahead of time, so they reach a user who never opens the app again. None names the action, the program, the stage's theme or the partner. Replaces the build's one daily reminder.`, `
    <h3 class="lab-sub">The daily three, and the last line</h3><p class="lead">At most two in a day. A reminder the user asked for replaces the evening check. Nothing is sent in the evening about an action that was never started, and nothing at all about a day that was closed or carried over. Someone who stops opening the app hears the morning line further and further apart, then one last line, then nothing.</p>
    <div class="flow">${g.daily}</div>
    <h3 class="lab-sub">For someone who finishes stage 1 and does not pay</h3><p class="lead">Counted from the day action 5 was done, each at the user's morning time, one a day at most. The four reminders go to everyone who allowed notifications. The price notice goes only to someone who ticked “${C.notifications.askOffers}”, and only if the store holds an end date for launch pricing.</p>
    <div class="flow">${g.unpaid}</div>
    <h3 class="lab-sub">Five phones over five weeks</h3><p class="lead">The same rules, run for five people who all start on 1 December. In each day's cell: what arrived, and under it what the person did. A subscriber who acts six days a week hears from the app ${M5[0]} times; someone who stops hears from it ${M5[1]} times, further and further apart, and then nothing; someone who does not pay hears ${M5[2]} times in all.</p>
    ${NOTIFY.calendar(people)}
    <div class="lab-notes wide"><div class="panel"><h4>All nine</h4>${NOTIFY.table()}</div>
      <div class="panel"><h4>What stops them</h4>${list(["<b>A purchase</b> ends the purchase sequence for good. The daily three are back with the next action.", "<b>Notifications turned off</b> in the system's settings stop all nine.", `<b>“${ME_COPY.settings.offers}”</b> on the Me tab, switched off, stops only the price notice. The four reminders say nothing about price.`, "<b>Finishing the program</b> stops the mornings until the next one starts.", "<b>Staying away.</b> Each time the app is used, two weeks are set ahead: a morning on each of the next five days, then every other day, then one last line on the fifteenth morning. After it, nothing.", "<b>Just said “I’m on it”.</b> The evening check is not sent within an hour of it.", "<b>Two a day</b> is counted from what was set for that day, a purchase reminder included. A One more today card dealt after two gets no reminder choice."])}
        <h4>Lab stand-ins</h4>${list(["The lock screen is a drawing of iOS. On Android the evening's two answers are buttons under the line.", "In Play it the lock screen is the panel beside the phone: “Next notification” moves the clock to it, and “Tap it” opens what it opens.", "“Launch ends” beside the live phone is the date the store's offering will hold. None is set, as it will ship."])}</div></div>`)}

  ${sec("type", "Text styles and parts", "what changed in the design system for this", `FB 9's six roles become the whole content scale, in one family. They are in <code>ledge.css</code> behind <code>body[data-type="r1"]</code>, which this page sets and the system page does not yet: sign them off here and the attribute goes. The parts are in <code>parts.js</code> under “v1 revision parts”.`, `<div class="lab-notes"><div class="panel"><table class="lab-t typet"><tr><th>Role</th><th>Becomes</th><th>Was</th><th>Looks like</th><th>Used for</th></tr>
      ${TYPE_R1.map(([role, cls, , now, was, sample, use]) => `<tr><td>${role}</td><td>${now}</td><td>${was}</td><td><span class="${cls}">${sample}</span></td><td>${use}</td></tr>`).join("")}</table>
      <p class="nf-why">Heading (24) and caption (14 regular) are retired. Until every screen is converted they fall to Section title and Meta, so nothing renders in a seventh style.</p></div>
      <div class="panel"><h4>New parts</h4>${list(["<code>todayHeadR1</code>, <code>stageTilesR1</code>, <code>todayCornerR1</code>: Today's header, as drawn", "<code>dimPickerR1</code>, <code>reasonCardR1</code>, a coloured <code>programRowR1</code>, and typing on <code>numStepR1</code> and <code>timeStepR1</code>: the second round of notes", "<code>metaRow</code>, <code>effortBars</code>: “5 min · On your own” and the bars, with no word", "<code>actionCardR1</code>: waiting, active, closed; no dimension on the front", "<code>doneCardR1</code>, <code>burstR1</code>: the card, stamped, and the beat of Did it", "<code>spiderR1</code>: one chart, with printed scores, the starting outline and a stepping point", "<code>lockedCardR1</code>, <code>nextLineR1</code>, <code>stageRowR1</code>", "<code>sheetR1</code>, <code>noticeR1</code>, <code>timeStepR1</code>", "<code>offerHeadR1</code>, <code>programChipR1</code>, <code>planCardR1</code>, <code>oneShotR1</code>, <code>baselineR1</code>, <code>mathsBoxR1</code>, <code>quoteR1</code>, <code>buyCaptionR1</code>: the paywall", "<code>noteCardR1</code>, <code>envelopeR1</code>: the sealed letter", "<code>welcomeRingR1</code>: the six dimensions around the logo", "<code>programMomentR1</code>, <code>stageSealsR1</code>, <code>bonusR1</code>, <code>confettiR1</code>: the program moment", "<code>letterBackR1</code>, <code>letterOpenR1</code>: the letter at action 20", "<code>nextPickR1</code>, <code>lockedRowR1</code>, <code>finishedCardR1</code>: the next program and Today's finished state", "<code>identityR1</code>, <code>statTilesR1</code>, <code>quietRowR1</code>, <code>ghostLegendR1</code>, <code>insightsR1</code>, <code>settingRowR1</code>, <code>switchRowR1</code>, and gains on <code>spiderR1</code>: the Me tab"])}</div></div>`)}

  ${sec("open", "For Valentin", "what was decided, and the little that is still yours", "Nothing here blocks the build. Your notes are built as you wrote them, and every question that was still open is now built on the answer we recommend, so you only need to speak where one is wrong. The copy drafts are fields in the CMS, so changing one needs no build.", `<div class="lab-notes"><div class="panel"><h4>Your fourth round: built as you asked</h4>${list([
      `<b>The free block is your line:</b> “${P0.freeBlock}” It no longer says “free” or “No card needed today”, as you wrote it. The paywall still opens at action 6.`,
      "<b>The first Today has no intro line.</b> We read your note on the program screen, a minute later, as the word you meant to add in onboarding: “one a day, at your own pace” is now said one screen before Today. Tell us if you meant a line of its own.",
      "<b>Tomorrow's line sits under your note</b> and outside the button section: the Done card, the score, the note when there is one, then “Next · tomorrow at 9:00”, then One more today and Add a note, which close the page. The stage and “Together” are gone from it, as you agreed. On a day with a two-line celebration, One more today now starts at the bottom edge of the screen and is met by scrolling, which is what your third-round note asked for.",
      `<b>The soft offer waits half as long:</b> ${SOFT_SECONDS} of stillness on the first Done card, not 8. It is a number in the CMS now (Paywall, Variants, Soft offer, “Wait (seconds)”), so the next change needs no build.`,
      "<b>Your two open notes from earlier</b> (Done's button over “39 → 40”, and the number keyboard for times) were built in rounds 3 and 2. Nothing changed for them here; we will check both on a phone.",
    ])}</div></div><div class="lab-notes"><div class="panel"><h4>Your third round: built as you asked</h4>${list([
      "<b>The one tap is back.</b> A pick moves on after 350 ms on all 13 questions, the blind spot included. Continue and Back stay, and with a screen reader nothing moves by itself.",
      "<b>Done's buttons no longer cover anything.</b> They are part of the page, right under “39 → 40”, and scroll with it. You asked for them at the very bottom; on a phone that put “One more today” out of sight on every ordinary day, with nothing to say it was there. So it sat under the score. Your fourth round put tomorrow's line above it, so the buttons now close the page. Only Done changes: Waiting and Active keep their pinned button, since there it is the one thing to do.",
      "<b>Did it celebrates first.</b> 1.2 seconds on the card itself, with a burst, and a tap ends it. The Feedback rises after it. The table is under After Did it.",
      "<b>Tomorrow is your first idea:</b> one plain line, centred, that opens the morning time. The stage and “Together” or “On your own” left with the card, as you then agreed. Your fourth round moved it above the buttons.",
      "<b>The soft offer waits.</b> Eight seconds of stillness after the Feedback closes, and it rises over Today in place of replacing it. Your fourth round halved the wait.",
    ])}</div><div class="panel"><h4>Settled in this build, as we recommend</h4>${list([
      `<b>Deleting an account</b> is at the foot of the Me tab. Everything is erased at once: the account, the answers, the scores, the notes and the letter. Both stores require it. ${tag("draft")} its five lines.`,
      `<b>The opened letter is kept</b> on the Me tab, under the three lines, from the moment it is opened. ${tag("draft")} “${ME_COPY.account.letterLabel}”`,
      `<b>An email Apple has hidden</b> reads “${fmt(ME_COPY.account.signedInWith, { provider: "Apple" })}” on the Me tab. ${tag("draft")}`,
      `<b>A long absence is your own proposal:</b> a morning on each of five days, then every other day, then “${C.notifications.stillHere}” on the fifteenth morning, and nothing after. ${tag("draft")} that last line, from your Today spec.`,
      `<b>No evening check within an hour of “${C.states.imOnIt}”.</b>`,
      `<b>The soft offer's chip</b> reads “${PW.body.programChipSoft}”, since stage 2 is not yet ready one action in. ${tag("draft")}`,
      `<b>Return names the stage that is locked:</b> “${fmt(PW.variants.return.line, { n: 3 })}” for a subscriber who lapsed at stage 3. Your line, with the number as a blank.`,
      `<b>Warmth under pressure has its own reason</b> for a strained user: “${R.programs.find((x) => x.id === 7).reason}” It borrowed Getting through this's line, which read wrongly to someone who has just finished that program. ${tag("draft")}`,
      "<b>The stage levels stay as they are.</b> In every program's main sequence, each of the 32 stages carries the level most of its five actions have (the harder of two on a tie). Where your arc says moderate to vulnerable and a stage reads Easy, it is the actions that are easy, so the word is true.",
      `<b>“${C.feedback.editNote}” and “${C.feedback.noAnswer}”</b> are now in the CMS with the rest. ${tag("draft")}`,
    ])}</div><div class="panel"><h4>Only you can supply</h4>${list([
      "<b>Real quotes,</b> with consent. The block stays hidden until the CMS has one.",
      "<b>A monthly price,</b> if there is to be one. “See other options” stays hidden until then.",
      "<b>The refund and commitment phrases</b> on the paywall wait for your sign-off.",
      "<b>The date launch pricing ends,</b> in the store. With no date, no price notice goes out.",
      "<b>The four purchase reminders and App Store guideline 4.5.4.</b> Built as your item 26 says: they go to everyone who allowed notifications. If review objects, sending them only to people who ticked offers is one condition. Your call, knowingly made; nothing to do unless you want the safe form now.",
      "<b>Which browser showed the card mirrored.</b> The turn is rebuilt and cannot do it, but it has only been seen in Chrome.",
      "<b>Your eye on the drafts.</b> Every line marked draft on this page is a guess at your voice.",
      "<b>The model for the analysis,</b> and its language once the app is translated.",
    ])}</div></div><div class="lab-notes"><div class="panel"><h4>Your second round: built as you answered</h4>${list([
      "<b>Today is your drawing, in every state.</b> You drew one; Waiting, Active, Done, Closed, the locked card and a day off all take the same header. “2 of 20” and “3 of 5 this week” are off Today, as you confirmed.",
      "<b>Only the pill opens the program screen.</b> The stage title no longer presses. A done tile opens that action's sheet, with its “2 of 20” and its note.",
      "<b>Tomorrow's line shows in Done only.</b> A day closed with “Not today” has none. In your third round it became one line.",
      "<b>Results never mentions the program.</b> The check that guards the model's text now refuses any program's name and the word itself.",
      "<b>A row in “Other programs” takes its dimension's full colour,</b> not a tint. Locked programs stay grey and the recommended one stays the navy card.",
      "<b>A time is typed on the 24-hour clock.</b> There is no AM and PM: “7” on the evening sheet is seven in the morning. If you would sooner have the system's wheel, it is an easy swap.",
      "<b>The card's turn is rebuilt</b> so one face is drawn at a time. It no longer depends on the browser hiding the other, which is what showed mirrored. Which browser you saw it in is still worth knowing.",
    ])}</div><div class="panel"><h4>Your second round: copy</h4>${list([
      `<b>Approved:</b> “${O.intro.body}” and “${fmt(O.results.analysisFallback, { top: "Reliability", dimension: "Curiosity" })}”`,
      `${tag("draft")} <b>The strained fallback</b> was not in the question you answered: “${fmt(O.results.analysisFallbackInDifficulty, { top: "Reliability" })}”`,
      "<b>The six dimension lines</b> on the intro are your core loop definitions, in use “for now” as you said. They are six fields in the CMS, under Config, Dimensions.",
      "<b>The three analyses</b> on Results are hand-written stand-ins for the model. They show the kind of text, not the text.",
    ])}</div></div><div class="lab-notes"><div class="panel"><h4>Notifications: decide by looking</h4>${list([
      "<b>Each one is a single line under the app's name.</b> The build's reminder had a title and a body. Your specs give one line each, so there is no title to write.",
      `<b>The evening check carries its two answers</b> behind a long press. “${C.notifications.eveningDidIt}” opens the Feedback. “${C.notifications.eveningNotToday}” closes the day and never opens the app.`,
      `<b>How often the phone speaks.</b> The five strips are the place to judge it: ${M5[0]} in five weeks for a subscriber acting six days a week, ${M5[1]} for someone who stops, ${M5[2]} for someone who does not pay.`,
    ])}<h4>Notifications: the rules, as built</h4>${list([
      `<b>The four reminders go to everyone who allowed notifications,</b> as your item 26 says, and only the price notice needs the tick. But each of the four opens a paywall. App Store guideline 4.5.4 asks for an opt-in before any marketing notification, and a reviewer may read “${RM.day1}” as one. The safe form sends all five only to people who ticked offers: one condition in the planner. Built as you wrote it, and kept that way: it is your decision, and the switch is there if review objects.`,
      "<b>A subscriber who lapses mid-program hears nothing.</b> “Stops for good on purchase” is read as: anyone who has ever bought. They are locked out, so the daily three stop as well.",
      "<b>Between two programs, nothing is sent.</b> Someone who finishes action 20 and does not start the next program gets no notification, however long they wait.",
      "<b>Days 3, 7 and 30 open Return even for someone who has never seen the paywall</b> (they finished action 5 and did not open the app again). Your table says Return, and “You came back.” is true of the tap.",
      "<b>The price notice gives way to a reminder.</b> One a day at most: when its morning already has a reminder, or has passed, it goes out on the next free morning before the end, two days before and then one. It can arrive after day 30, the only thing that does.",
      "<b>The price notice is only for someone already locked out.</b> A user still in stage 1 who ticked offers is not told the price is about to end.",
      `<b>“${C.notifications.evening}” never comes within an hour of “${C.states.imOnIt}”.</b> Said at 19:50 with the evening time at ${L.clock(C.notifications.eveningDefault)}, the check would have arrived ten minutes later. Now there is none that day.`,
      `<b>The morning line is the same every day,</b> also while the same action is still waiting: “${C.notifications.morning}” up to nine times for someone who has stopped, further and further apart. See the second strip.`,
    ])}</div><div class="panel"><h4>Notifications: copy</h4>${list([
      `One draft: “${C.notifications.stillHere}”, the last line, taken from your own proposal. The daily three are the Today spec's and the five others are your item 26, word for word.`,
      `The price notice writes its date as day and month: “${NOTIFY.textOf({ type: "launchEnding", date: "2026-12-20" })}”`,
      `<b>“${RM.day7.split(".")[0]}.”</b> is always true: nothing can be done between action 5 and a purchase.`,
    ])}<h4>Open in your docs, built as a default</h4>${list([
      "<b>Long absence:</b> your proposal, built. Five mornings, then every other day, then the last line on the fifteenth morning, then silence. The count starts again each time the app is used.",
      "<b>The end of launch pricing:</b> an optional date in the store's offering. With no date there is no notice.",
      "<b>Skipping the morning one on a day the app was already opened three times</b> (optional in your spec): not built. It is set the night before and cannot know.",
    ])}<h4>Not in this slice</h4>${list(["Sound, the badge on the app's icon and grouping: the system's defaults.", "The build itself: the planner, the evening's two answers and what a tap opens are the notifications phase in the app, each rule with its check."])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>The Me tab: decide by looking</h4>${list([
      "<b>The settings are on the tab itself,</b> under the graph and the three lines. There is no settings screen to find.",
      "<b>The gain sits beside its score, on the graph.</b> The alternative is a list of six rows under it; the graph alone keeps the screen short and is what Results taught.",
      "<b>The three lines are one flat card,</b> a token and a sentence each. They are read, not pressed.",
      "<b>The two times are pieces that press;</b> the switch is a flat row. Each time opens the same small sheet as the ask.",
      "<b>The confirm row is lavender, not a warning.</b> Nothing is wrong yet, and nothing in this app is red until something is about to be lost.",
      `<b>Signing out of an unconfirmed account:</b> “${ME_COPY.kept.cancel}” is the main button and “${ME_COPY.kept.signOut}” is the quiet one, in red. It is the one thing in the app that cannot be undone.`,
    ])}<h4>The Me tab: the rules, as built</h4>${list([
      `<b>“${ME_COPY.kept.statFocus}” is the program's dimension,</b> not the lowest score as in the build, where it said the same thing as “${ME_COPY.kept.grow}” two cards below. For a strained user in Getting through this it reads Resilience whatever their scores. Between two programs it stays on the one just finished.`,
      `<b>The three lines follow today's scores,</b> not the quiz result. After a program, “${ME_COPY.kept.grow}” can move to another dimension, and the blind spot line can change from “${fmt(ME_COPY.kept.blindSpotMatch, { picked: "Curiosity" })}” to “${fmt(ME_COPY.kept.blindSpotDiffer, { picked: "Curiosity", lowest: "Presence" })}”`,
      `<b>A way back to notifications.</b> The ask is offered twice and then never. “${ME_COPY.settings.turnOn}” on this tab is the only way to turn them on in the app after that. Not in your spec.`,
      `<b>“${ME_COPY.identity.confirmResend}”</b> on the confirm row, for someone who lost the first email. Not in your spec.`,
      "<b>A morning time moved earlier takes over tomorrow morning.</b> The rule as first written kept the old time one more day (9:00 moved to 7:00 opened tomorrow's action at 9:00, while Today already said 7:00). It now reads the same both ways: today is never moved, tomorrow starts at the new time.",
      `<b>The account's address heads the card,</b> unless Apple has hidden it. A relay address nobody recognises gives way to “${fmt(ME_COPY.account.signedInWith, { provider: "Apple" })}”.`,
      `<b>The letter is kept here once it has been opened,</b> as a row under the three lines. Never before: sealing it means not reading it early.`,
      `<b>Deleting an account erases everything at once</b> and returns to Welcome. No waiting period and nothing kept: the simplest promise to make and to keep. It does not cancel a subscription, which only the store can do, so a subscriber is told to cancel there first.`,
    ])}</div><div class="panel"><h4>The Me tab: copy with no source line (drafts)</h4>${list([
      `Above the settings: “${ME_COPY.settings.title}”`,
      `Under the two times: “${ME_COPY.settings.morningSub}” and “${ME_COPY.settings.eveningSub}”. The names “${ME_COPY.settings.morningTime}” and “${ME_COPY.settings.eveningTime}” are drafts too.`,
      `On the day the morning time was changed: “${ME_COPY.settings.morningFromTomorrow}”`,
      `The evening sheet: “${ME_COPY.settings.eveningTitle}”`,
      `For someone not asked yet: “${ME_COPY.settings.turnOn}”`,
      `The confirm row: “${ME_COPY.identity.confirmResend}”, answered by “${fmt(ME_COPY.identity.confirmSent, { email: "sam@example.com" })}”`,
      `Before an unconfirmed account signs out: “${ME_COPY.identity.signOutUnconfirmed}”`,
      `Deleting an account: “${ME_COPY.account.deleteLink}”, “${ME_COPY.account.deleteTitle}”, “${ME_COPY.account.deleteBody}”, “${ME_COPY.account.deleteCta}”, and for a subscriber “${ME_COPY.account.deleteSubscription}”`,
      `The kept letter's row: “${ME_COPY.account.letterLabel}”. For a hidden address: “${fmt(ME_COPY.account.signedInWith, { provider: "Apple" })}”`,
      `Under the graph: “${ME_COPY.progress.baselineLegend}”`,
      `How a line reads: the dimension, then its band, as in “${fmt(ME_COPY.progress.insightLine, { dimension: "Curiosity", band: R.dimensions.find((x) => x.id === "curiosity").bands[1].copy })}” The 18 band lines are the build's, in Config.`,
    ])}<h4>Kept from the build, word for word</h4>${list([
      `“${ME_COPY.kept.statActions}”, “${ME_COPY.kept.statFocus}”, “${ME_COPY.kept.chartTitle}”, “${ME_COPY.kept.strongest}”, “${ME_COPY.kept.grow}”, “${ME_COPY.kept.blindSpot}” and its two sentences`,
      `“${ME_COPY.kept.living.cohabitants}”, “${ME_COPY.kept.living.separated}”, “${ME_COPY.kept.living.ldr}”, “${fmt(ME_COPY.kept.yearsTogether, { n: 6 })}”, “${ME_COPY.kept.pro}”`,
      `“${ME_COPY.kept.manage}”, “${ME_COPY.kept.signOut}”, “${ME_COPY.identity.signOutTitle}”, “${ME_COPY.identity.signOutBody}”, “${ME_COPY.kept.notificationsOff}”, “${ME_COPY.kept.openSettings}”`,
      "<b>“Living together · 6 years”</b> on this tab, and “Together” on the setup screen: two labels for one answer. One of them could give way.",
    ])}<h4>Not in this slice</h4>${list(["The two bugs behind this tab (the dimensions staying empty after the quiz, and “120 years”) are in the app's path from the answers to the profile. The lab shows what the tab must say; each is reproduced and fixed in the build, with a check.", "Deleting the account on the server, and what the app does when it fails part-way: the build's, with a check.", "<b>No scores</b> keeps only the build's title once its button is gone. Every account now leaves the quiz with its scores, so the state is a safety net and is left as it is."])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>The end of a program: decide by looking</h4>${list([
      "<b>The program moment is a night screen,</b> not a card on Today. It is once per program, so it gets the app's biggest stage. Today behind it rests on the finished program.",
      "<b>The four stage names, ticked,</b> stand where the board of twenty tiles was.",
      "<b>The bonus point turns mint</b> and stays mint on this screen: mint means done, and the program is.",
      "<b>The dashed outline is where this program started,</b> on the moment, on the stage moments and on Today's finished state. On a first program that is the quiz result. The Me tab will keep the quiz result as its outline.",
      "<b>The letter comes back sealed</b> and the user opens it. One more press, for the one moment that was promised twenty actions ago.",
      "<b>The next program is one navy card,</b> not the full program screen: the four stage names and their bars, no intents. It is a choice made at a glance, with the others one tap away.",
      "<b>Today's finished state keeps the graph</b> under the mint card, so the screen is not left empty for someone who waits a week before choosing.",
    ])}<h4>The end of a program: the rules, as built</h4>${list([
      `<b>After Getting through this, a strained user is offered Warmth under pressure.</b> It is the only other program open to them, and ${L.repeats(R.sequences["7-canonical"].map((e) => R.actions[e[0]].id), R.sequences["2-canonical"].map((e) => R.actions[e[0]].id))} of its 20 actions are ones they have just done. Your core loop doc says both things: step 1 of section 10.1 recommends exactly this, and the table in 8.2 accepts the shared actions because the two are “never back to back”. Step 4, which would drop it, is marked still to validate. Built as step 1 and the ranking give it; the panel beside the live phone counts the repeats for any pair.`,
      `<b>A strained user who has finished both</b> has nothing to start: “${C.nextProgram.emptyState.heading}”. They can answer that things feel different, or go back to Today. Should a finished program be open to do again?`,
      "<b>Someone with one program bought gets no check-in.</b> Your gating table says so. Their recommendation is made in the state they gave at onboarding, however long ago that was.",
      "<b>Buying the next program on its own starts it at once.</b> No next-program screen, since choosing between programs is the subscription's.",
      "<b>The state answered on the next-program screen is kept only if a program is started.</b> Closing the screen forgets it.",
      "<b>A new program deals its first action the same day,</b> even if action 20 was done an hour before. The limit of two a day is counted per program.",
      "<b>The check-in's second and third questions are not here.</b> “What felt most useful” and “What do you want to work on next” have no defined effect yet.",
      "<b>The letter is given back at action 20, and kept after.</b> From then on it can be read again on the Me tab.",
      "<b>Upgrade says “Your next program is ready.”</b> also to the strained user above for whom nothing is left. Its one-shot line is hidden for them; the headline has no other form.",
    ])}</div><div class="panel"><h4>The end of a program: copy</h4>${list([
      `Drafts, with no source line: “${C.programEnd.continueCta}” on the moment and under the opened letter, and “${C.programEnd.openLetterCta}” under the envelope.`,
      `Kept from the build: “${fmt(C.programEnd.letterDate, { date: "6 December" })}”; and the whole next-program screen: “${fmt(C.nextProgram.overline, { program: "Showing up fully" })}”, “${C.nextProgram.title}”, “${C.nextProgram.stateLabel}”, “${C.nextProgram.chooseCta}”, “${C.nextProgram.lockedLabelOne}”, “${C.nextProgram.emptyState.heading}”.`,
      `<b>The opened letter's title is your question,</b> “${SL.title}”. No line was written for this screen.`,
      `<b>The envelope still reads “${SL.envelope}”</b> when it comes back, at action 20.`,
      "<b>The reason on the card</b> is the onboarding line, unchanged. After a finished program “where you have the most room to grow” is still true of the lowest score, but a line that looks back at what was just done could be warmer.",
    ])}<h4>Open in your docs, built as a default</h4>${list([
      `<b>The completion bonus:</b> ${R.config.scoreSteps.completionBonus}, in the CMS, with ${R.config.scoreSteps.perAction} per action.`,
      "<b>A second program without the subscription:</b> needs a purchase. Stage 1 is free once, on the first program.",
      "<b>The one-shot's next program:</b> your proposal, the lowest score, with no questions asked.",
      "<b>The default transitions</b> (your table in the core loop doc, section 10.2) are used only to break a tie between equal scores.",
    ])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>The paywall and the letter: decide by looking</h4>${list([
      "<b>A screen, not a sheet,</b> with its own close top left. It is the one moment the app asks for money and should not look like a passing prompt.",
      `<b>The button is pinned, not inside the card</b> as your anatomy lists it. Under it sits what it buys: “${fmt(PW.body.annualPrice, { annual: $.launch })} · ${PW.body.reassurance[0]}”. So the button cannot be read as buying the one-shot when that line is the last thing on screen.`,
      "<b>The second line of each headline is in lavender</b> (“Keep going.”, “That says something.”). The first line is the screen's title.",
      "<b>The annual plan is a flat navy card,</b> the screen's one anchor. It has no slab, since it is not what is pressed. The ticks are plain: mint stays for things done.",
      "<b>Return has no separate program block.</b> Your line already says the program is still here, so the program's name sits in the baseline block with the small graph.",
      "<b>The letter has no Back or close,</b> and after Seal it the app goes on to Today by itself: there is no “continue” button to press.",
      "<b>Welcome</b> (after Calum's note on the lab): the drifting symbols are gone. The six dimensions now sit on the six points of the graph, around the logo, and arrive once. Still the six symbols your item 27 asks for.",
    ])}<h4>The paywall and the letter: the rules, as built</h4>${list([
      "<b>Quotes show on every variant</b> once the CMS has any. Your anatomy puts them on the base screen; your table names them only on Standard.",
      `<b>The soft offer's chip reads “${PW.body.programChipSoft}”.</b> One action into stage 1, “${fmt(PW.body.programChip, { n: 2 })}” was not yet true. Every other variant keeps your line.`,
      `<b>Return's line names the stage that is locked:</b> “${fmt(PW.variants.return.line, { n: 2 })}” for nearly everyone, and stage 3 or 4 for a subscriber who lapsed mid-program.`,
      `<b>Upgrade without the credit</b> (the default until the stores are checked, and always for a lapsed subscriber) keeps your headline and first bullet, shows the annual plan at the active price, and its button reads “${PW.body.cta}”. No line exists for that case.`,
      `<b>The upgrade card wears “${PW.body.popularBadge}”,</b> the shared badge. Launch has its own; the upgrade has none.`,
      `<b>“${fmt(PW.variants.upgrade.oneShot, { oneShot: $.oneShot })}”</b> buys the recommended next program on its own.`,
      "<b>The soft offer is not a sight of the paywall.</b> Someone who closed it still meets Launch or Standard at action 6, not Return.",
      "<b>The letter is asked once per user,</b> not once per purchase.",
    ])}</div><div class="panel"><h4>The paywall and the letter: copy</h4>${list([
      `One draft: “${PW.body.programChipSoft}” on the soft offer. Every other word on these screens is from the paywall doc or the onboarding spec.`,
      `Lab only: the count under the note card (“0 / ${SL.limit}”) and the two placeholder quotes.`,
      `<b>${$.upgrade} or ${$.upgrade}.00.</b> The doc writes “${$.upgrade} more” in a sentence and “${$.upgrade}.00 today” on the price line; both are one store price in the app. The lab shows ${$.upgrade} in both. Say if the price line must keep its cents.`,
    ])}<h4>Open in your doc, built as a default</h4>${list([
      `<b>Reassurance:</b> “${PW.body.reassurance.join(" · ")}” only. The 7-day refund and “No commitment after year one” wait for your sign-off.`,
      "<b>Social proof:</b> hidden until there are real quotes.",
      `<b>“${PW.body.otherOptions}”:</b> hidden until there is a monthly price.`,
      `<b>The ${$.oneShot} credit:</b> the sum is hidden until both stores are shown to allow it.`,
      "<b>Return's five bullets:</b> kept, as in the mockup.",
      "<b>The one-shot's next program:</b> your proposal, the lowest score, without the check-in questions.",
      "<b>The end of launch pricing:</b> a switch for the price, and an optional date in the store for the notice three days before (see Notifications). With no date, no notice goes out.",
    ])}</div></div>
    <div class="lab-notes"><div class="panel"><h4>Onboarding: decide by looking</h4>${list([
      "<b>Setup is three choices side by side,</b> not three rows each. Rows pushed the steppers below the fold, under a Continue that was off for no visible reason.",
      "<b>Time together counts as set once it is above zero.</b> The steppers start at 0 years, 0 months, and Continue waits for the two choices and this.",
      "<b>The intro shows the count too</b> (“14 left”). The spec names it on Setup and on the questions; a count that vanished for one screen read as a mistake.",
      "<b>Start here</b> is a flag by the dimension's name and a ring on its point.",
      "<b>The free block is pinned with “Start this program”</b>, where the spec lists it after the rows.",
      "<b>“See other programs” is a sheet.</b> Results is behind the user by then, so Start here stays on the first recommendation.",
      "<b>Results has no Back,</b> as the spec says. So answers cannot be changed after the free text.",
      "<b>The welcome field:</b> the glyphs keep their dimension colours, smaller ones brighter. The logo and its glow stay.",
    ])}<h4>Onboarding: the rules, as built</h4>${list([
      "<b>A thriving user whose lowest score is Resilience.</b> No program open to them is built on it (programs 2 and 7 are for strained and drifting users), so Start here and the reason sit on their lowest score that a program does cover. Try it: Thriving, with both Resilience questions on the first answer.",
      "<b>The blind spot still takes 15 points off.</b> The build's scoring is kept as it is. Now that Results prints the scores, the user who named Curiosity as a blind spot sees Curiosity drop. Keep, soften or drop?",
      `<b>A program that is not the recommended one</b> cannot honestly say “where you have the most room to grow”. In the list, and once picked, it reads “${fmt(P0.otherReason, { dimension: "Reliability" })}”. A program built on an equally low score keeps the full line.`,
      `<b>The fallback for a strained user.</b> The spec's sentence ends “where you have the most room to grow”, but their program is picked by the state. Theirs reads: “${fmt(O.results.analysisFallbackInDifficulty, { reason: R.programs[1].reason, top: "Reliability" })}”`,
      "<b>An email that is already registered</b> goes to the code screen and signs in to that account, whose program wins over the quiz just taken.",
      `<b>The intensity words are now on show.</b> Each stage's level is one CMS field, carried over from the old weeks. Your arc says stages 3 and 4 are moderate to vulnerable, and these read Easy: ${R.programs.flatMap((p) => p.stages.map((st, i) => (i >= 2 && st.intensity === "easy" ? `${p.name}, stage ${i + 1}` : "")).filter(Boolean)).join("; ") || "none"}. Each is the level most of its five actions have, so they are kept: the word tells the user what the stage will ask of them.`,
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
      `“${C.feedback.editNote}” on a saved note, and “${C.feedback.noAnswer}” when the Feedback was skipped`,
      `What a screen reader says for tomorrow's line: “${fmt(C.nextCard.a11y, { time: "9:00" })}”`,
    ])}<h4>Not in this slice</h4>${list(["Motion as it will feel: these are CSS stand-ins for the springs and haptics. Layout, order, copy and states can be signed off here; feel needs a device.", "Before and after side by side with the 26 November screenshots."])}</div></div>`)}`;
  renderLive();
  syncSet();
}

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
})();
