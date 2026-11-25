// Inner app lab: what the app after onboarding could do with what it already holds. TEMPORARY: delete this file,
// inner-app-lab-data.js, its CSS and its HTML (and the entries in index.html and design-gp/src/content.json) once
// the options are decided and the chosen ones move into screens-v2.js.
// Source: docs/product-gaps.md (2026-11-25): gaps A1, B2, B3, B4, C1 to C3, D1, D2, and its "Proposed features".
// Action content is real (IL_LIB, from studio-gp/data/library-v4.json). Every other string is a draft.
// URL flag: #dark.

(() => {
const D = dimById;
const L = IL_LIB;
const byTitle = (t) => L.find((a) => a.t.toLowerCase() === t.toLowerCase());
const P = D("presence");

// A speech bubble for the conversation moment (lab-only; Phosphor has ChatCircle, the app would use that).
ICONS_PH.chat = '<path d="M128,28C70.6,28,24,66.1,24,113c0,21.3,9.6,40.8,25.5,55.7L40.3,211a8,8,0,0,0,11.1,9.1l47.3-21.5A121.6,121.6,0,0,0,128,198c57.4,0,104-38.1,104-85S185.4,28,128,28Z"/>';
ICONS.chat = '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9 9 0 0 1-3.8-.8L3 21l1.8-4.4A8.4 8.4 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z"/>';

// ── the vocabulary for the tags the app fetches and never shows ──────────────
const MO = { solo: ["On your own", "user"], presence: ["Together", "pair"], conversation: ["A conversation", "chat"], all: ["Any moment", "circle"] };
const INT = { easy: "Easy", moderate: "Moderate", vulnerable: "Vulnerable" };
const IRANK = { easy: 1, moderate: 2, vulnerable: 3 };
const LS = { cohabitants: "Living together", separated: "Living apart", ldr: "Long distance", all: "Everyone" };
const RS = { thriving: "Thriving", drifting: "Drifting", strained: "In difficulty", all: "Every state" };
const fitsLS = (a, ls) => a.ls.includes("all") || a.ls.includes(ls);
const fitsRS = (a, rs) => a.rs.includes("all") || a.rs.includes(rs);
const count = (key) => L.reduce((m, a) => { for (const v of [].concat(a[key])) m[v] = (m[v] ?? 0) + 1; return m; }, {});
const firstSource = (s) => s.split(";")[0].trim();

// ── parts ────────────────────────────────────────────────────────────────
const tag = (kind, label = kind) => `<span class="nf-tag ${kind}">${label}</span>`;
const shot = (kind, id, file, body, opts) => phone(id, file, body, opts).replace(`<b>${id}</b>`, `<b>${id}${tag(kind)}</b>`);
const mo = (a) => `<span class="metax">${icon(MO[a.mo][1])}${MO[a.mo][0]}</span>`;
const mins = (a) => `<span class="metax">${icon("clock")}${a.m} min</span>`;
const tagRow = (a) => `<span class="il-tags">${mins(a)}${mo(a)}${effort(INT[a.i])}</span>`;

const PHONE_FREE_WHY = "The simple presence of a phone on a table reduces the quality of conversation, even when it is not being used. Those first ten minutes set the emotional tone for the whole evening.";

/** The dealt card (DealtCardV2), with the tag row on the front and, optionally, sources on the back. */
function dealtX(d, a, { flipped = false, why = PHONE_FREE_WHY, sources = false, note = "" } = {}) {
  return `<div class="deal ${flipped ? "flipped" : ""}"><div class="flip">
    <button class="ledge solid d-card hue-gray card-piece front dealt-navy dim-${d.id}" data-flip><span class="face"><i class="afig"></i><span class="cbody">
      <span class="hrow" style="gap:10px">${tokenX(d, 36)}<span class="t-label">${d.name}</span></span>
      <span class="t-heading">${a.t}</span><span class="t-body">${a.b}</span>
      ${tagRow(a)}
      <span class="between altfoot"><span class="fliphint t-label">${icon("flip")}Why this works</span></span></span></span></button>
    <button class="ledge solid d-card hue-gray card-piece back dealt-spine dim-${d.id}" data-flip><span class="face"><span class="cbody">
      <span class="hrow" style="gap:10px">${tokenX(d, 28)}<span class="t-label muted">Why this works</span></span>
      <span class="whyline">${why}</span>
      ${sources ? `<span class="il-src nf-mark"><span class="t-overline muted">From</span><span class="t-caption">${a.src.replace(/; /g, "<br>")}</span></span>` : `<span class="t-caption muted">${d.name} · ${a.t}</span>`}
      <span class="fliphint t-label">${icon("flip")}Back to the action</span></span></span></button>
  </div></div>${note}`;
}

/** Tomorrow's card, face down: navy back, the dimension, minutes, moment and effort. Never the title. */
const faceDown = (a, { day, week = "" } = {}) => { const d = D(a.d);
  return `<div class="il-down dim-${d.id}" aria-label="Tomorrow: ${d.name}, ${a.m} minutes, ${MO[a.mo][0]}">
    <i class="afig"></i><i class="il-weave"></i>
    ${week ? `<span class="il-wkband">${icon("star")}New week · ${week}</span>` : ""}
    <div class="hrow" style="gap:10px;position:relative">${tokenX(d, 36)}<div class="stack g4"><span class="t-overline il-dim">Day ${day} · tomorrow</span><span class="t-subhead">${d.name}</span></div></div>
    <div class="il-tags">${mins(a)}${mo(a)}${effort(INT[a.i])}</div>
  </div>`; };

/** An extra from the side deck: white, the dimension as a spine. Lesser than the navy day card on purpose. */
const extraCard = (a) => { const d = D(a.d);
  return `<div class="il-extra dim-${d.id}"><div class="hrow" style="gap:10px">${tokenX(d, 28)}<span class="t-label muted">An extra · ${d.name}</span></div>
    <div class="t-heading">${a.t}</div><div class="t-body muted">${a.b}</div>${tagRow(a)}</div>`; };

const smallDeck = (n) => `<span class="il-deck" aria-hidden="true"><i style="--i:2"></i><i style="--i:1"></i><i style="--i:0"></i><b>${n}</b></span>`;
const hd = (title, sub, over) => `<div class="stack">${over ? `<span class="t-overline muted">${over}</span>` : ""}<div class="t-display">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>`;
const T = "scenes/home/today-region.tsx";
const ROWS = [["06", "Ask one real question", "Insightful"], ["05", "Put the kettle on for two", "Easy"], ["04", "Name one thing you noticed", "Challenging"]];

/** A radar with the day-1 scores as a dashed ghost under today's. */
function spider2(base, now, size = 280) {
  const c = size / 2, R = size * 0.3, pt = (i, r) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const ring = (f) => DIMS.map((_, i) => pt(i, R * f).join(",")).join(" ");
  const poly = (s) => DIMS.map((d, i) => pt(i, (R * s[d.id]) / 100).join(",")).join(" ");
  const labels = DIMS.map((d, i) => { const [x, y] = pt(i, R + 26); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" style="font:600 11px Gabarito;fill:var(--spider-label, var(--muted))">${d.name}</text>`; }).join("");
  const verts = DIMS.map((d, i) => { const [x, y] = pt(i, (R * now[d.id]) / 100); return `<circle cx="${x}" cy="${y}" r="6" fill="var(--${d.hue}-face)" stroke="var(--canvas)" stroke-width="2"/>`; }).join("");
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size}px;align-self:center"><polygon points="${ring(1)}" fill="none" stroke="var(--border)" stroke-width="2"/><polygon points="${ring(0.5)}" fill="none" stroke="var(--border)" stroke-width="2"/>
    <polygon points="${poly(base)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/><polygon points="${poly(now)}" fill="var(--indigo-face)" fill-opacity=".3" stroke="var(--indigo-ledge)" stroke-width="3" stroke-linejoin="round"/>${verts}${labels}</svg>`;
}
const BASE = Object.fromEntries(DIMS.map((d) => [d.id, d.score]));
const NOW = { ...BASE, presence: Math.min(100, BASE.presence + 9), initiative: Math.min(100, BASE.initiative + 4) };

// ── O1 read the card ────────────────────────────────────────────────────────
function o1() {
  const a = byTitle("Phone-Free First 10 Minutes"), talk = L.find((x) => x.i === "vulnerable" && x.mo === "conversation") ?? byTitle("Ask About Their Day Differently"), solo = L.find((x) => x.i === "moderate" && x.mo === "solo" && x.d !== talk.d) ?? byTitle("Write Down Three Things You Don't Know About Them");
  return [
    shot("changed", "today · tags on the card", T, masthead(7, 4, trackV2(7)) + dealtX(P, a), { tabs: "today", foot: btn("Mark as done", "green") }),
    shot("changed", `card · ${MO[talk.mo][0].toLowerCase()}, ${talk.i}`, "components/ui/dealt-card.tsx", dealtX(D(talk.d), talk), {}),
    shot("changed", `card · ${MO[solo.mo][0].toLowerCase()}, ${solo.i}`, "components/ui/dealt-card.tsx", dealtX(D(solo.d), solo), {}),
  ].join("");
}

// ── O2 swap for where you live ─────────────────────────────────────────────
function altsFor(a, ls) {
  return L.filter((x) => x.id !== a.id && x.d === a.d && fitsLS(x, ls) && IRANK[x.i] <= IRANK[a.i])
    .sort((x, y) => (x.mo === a.mo ? 0 : 1) - (y.mo === a.mo ? 0 : 1) || Math.abs(x.m - a.m) - Math.abs(y.m - a.m) || (x.ls.includes(ls) ? 0 : 1) - (y.ls.includes(ls) ? 0 : 1));
}
function o2() {
  const a = byTitle("Phone-Free First 10 Minutes"), alt = altsFor(a, "ldr")[0];
  const mast = `<div class="stack g16"><div class="between" style="align-items:flex-end">${dayNumeral(1, PROGRAM.name)}</div>${weekTrack(1, { caption: "Week 1 · Presence as a default" })}</div>`;
  const swapped = `<span class="il-swapnote nf-mark">${icon("flip")}<span>Day 1 was written for couples who live together. This one works at a distance.</span></span>`;
  return [
    shot("changed", "today · swapped in (pick)", T, mast + dealtX(D(alt.d), alt, { note: swapped }), { tabs: "today", foot: btn("Begin day 1", "green") }),
    shot("changed", "today · offered swap", T, mast + dealtX(P, a) + `<div class="stack g8"><span class="t-caption muted center">Made for couples who live together.</span>${btnOutline("Swap for a long-distance one", icon("flip"))}</div>`, { tabs: "today", foot: btn("Begin day 1", "green") }),
  ].join("");
}
function swapTable() {
  const wk1 = ["Phone-Free First 10 Minutes", "Morning Moment", "Device-Free Meal", "Handle One Invisible Task"];
  const rows = wk1.map((t) => { const a = byTitle(t);
    if (!a) return `<tr><td>${t}</td><td colspan="3" class="muted">Not in library-v4 (a program 1 original); check in Sanity</td></tr>`;
    const lds = altsFor(a, "ldr").slice(0, 3), sep = altsFor(a, "separated").slice(0, 2);
    return `<tr><td>${a.t}<small class="il-sub">${LS[a.ls[0]]} · ${D(a.d).name} · ${a.m} min</small></td><td>${lds.map((x) => x.t).join("<br>") || "<b class='il-none'>none</b>"}</td><td>${sep.map((x) => x.t).join("<br>") || "<b class='il-none'>none</b>"}</td></tr>`; }).join("");
  return `<table class="lab-t"><tr><th>Program 1, week 1</th><th>Long distance would get</th><th>Living apart would get</th></tr>${rows}</table>`;
}

// ── O3 tomorrow, face down ─────────────────────────────────────────────────
function o3() {
  const t8 = byTitle("Eye Contact Check-In"), t11 = byTitle("Book the Date Night");
  return [
    shot("changed", "today.done · tomorrow face down", T, masthead(7, 5, trackV2(7, true)) + keptCard("Kept for today", "Day 8 opens tomorrow.") + section("Tomorrow", faceDown(t8, { day: 8 })) + historyV2([["07", "Phone-Free First 10 Minutes", "Easy"], ...ROWS.slice(0, 2)]), { tabs: "today" }),
    shot("changed", "today.done · a new week tomorrow", T, masthead(10, 10, trackV2(10, true)) + keptCard("Week 2, kept", "Week 3 starts tomorrow.") + section("Tomorrow", faceDown(t11, { day: 11, week: PROGRAM.weeks[2][0] })), { tabs: "today" }),
  ].join("");
}

// ── O4 the kept card, kept ─────────────────────────────────────────────────
function o4() {
  const a = byTitle("Phone-Free First 10 Minutes");
  const reflect = `<div class="stack g12" style="align-items:center"><span class="t-overline muted">How did that feel?</span><div class="wrap" data-group style="justify-content:center">${pill("Easy")}${pill("Insightful", true)}${pill("Challenging")}</div></div>`;
  const noteIn = `<div class="il-line nf-mark"><span class="t-caption muted">Add a line, if you want</span><span class="il-ink">We ended up talking about the trip.<i class="caret"></i></span></div>`;
  const sheet = `<div class="sheet-scrim"></div><div class="sheet" role="dialog"><i class="grabber"></i>
    <div class="between"><span class="t-overline muted">Day 7 · Tue 18 Nov</span><button class="iconbtn" aria-label="Close">${icon("x")}</button></div>
    <div class="hrow" style="gap:14px;align-items:flex-start">${tokenX(P, 44)}<div class="stack g4"><div class="t-heading">${a.t}</div>${dimLabel(P)}</div></div>
    <div class="il-kept"><div class="stack g4"><span class="t-caption muted">How it felt</span><span class="t-label">Insightful</span></div><div class="il-ink nf-mark">We ended up talking about the trip.</div></div>
    <div class="stack g4 nf-mark"><span class="t-caption muted">Source</span><span class="t-caption">${firstSource(a.src)}</span></div></div>`;
  return [
    shot("changed", "celebration.action · a line", "components/events/action-complete-event.tsx", `<div class="celwrap dim-presence">${dimTile(P, 150)}</div><div class="stack g4 center"><div class="t-display">Another day kept</div><div class="t-body muted">That's one more day of showing up for them.</div></div>${reflect}${noteIn}`, { mid: true, foot: btn("Continue") }),
    shot("changed", "today.kept-day · the note", T, masthead(8, 5, trackV2(8)) + dealtX(P, byTitle("Eye Contact Check-In")), { tabs: "today", pre: sheet }),
    shot("changed", "card back · sources", "components/ui/dealt-card.tsx", masthead(7, 4, trackV2(7)) + dealtX(P, a, { flipped: true, sources: true }), { tabs: "today" }),
  ].join("");
}

// ── O5 a side deck ─────────────────────────────────────────────────────────
const deck = { ls: "cohabitants", rs: "drifting", m: 10, mo: "any", i: "any", skip: true, draw: 0 };
const deckPool = (u = deck) => L.filter((a) => fitsLS(a, u.ls) && fitsRS(a, u.rs) && a.m <= u.m && (u.mo === "any" || a.mo === u.mo || a.mo === "all") && (u.i === "any" || a.i === u.i) && !(u.skip && a.pr.length));
function o5() {
  const pool = deckPool({ ...deck, skip: false }), pick = pool.find((a) => a.d === "curiosity") ?? pool[0];
  const offer = `<div class="il-sidedeck nf-mark">${smallDeck(pool.length)}<div class="stack g4 grow"><span class="t-label">Want another?</span><span class="t-caption muted">Extras never touch your streak.</span></div>${btnOutline("Draw")}</div>`;
  const chips = (k, opts, on) => `<div class="stack g8"><span class="t-overline muted">${k}</span><div class="wrap" data-group style="gap:8px">${opts.map((o) => pill(o, o === on)).join("")}</div></div>`;
  const sheet = `<div class="sheet-scrim"></div><div class="sheet" role="dialog"><i class="grabber"></i>
    <div class="between"><div class="t-heading">Draw an extra</div><button class="iconbtn" aria-label="Close">${icon("x")}</button></div>
    ${chips("Time", ["5 min", "10 min", "20 min"], "10 min")}${chips("Moment", ["Any", "On your own", "Together", "A conversation"], "Any")}
    <div class="hrow" style="gap:12px">${smallDeck(pool.length)}<span class="t-caption muted">${pool.length} cards fit. Picked for living together and drifting, from your quiz.</span></div>
    ${btn("Draw a card")}</div>`;
  return [
    shot("new", "today.done · the side deck", T, masthead(7, 5, trackV2(7, true)) + keptCard("Kept for today", "Day 8 opens tomorrow.") + offer + historyV2([["07", "Phone-Free First 10 Minutes", "Easy"], ...ROWS.slice(0, 1)]), { tabs: "today" }),
    shot("new", "side-deck · filter", "scenes/home/side-deck-sheet.tsx", masthead(7, 5, trackV2(7, true)) + keptCard("Kept for today", "Day 8 opens tomorrow."), { tabs: "today", pre: sheet }),
    shot("new", "side-deck · drawn", "scenes/home/side-deck-sheet.tsx", masthead(7, 5, trackV2(7, true)) + extraCard(pick) + `<span class="t-caption muted center">Doesn't count toward day 8 or your streak.</span>`, { tabs: "today", foot: `${btn("Did it", "green")}${btnText("Put it back")}` }),
  ].join("");
}
function renderDeck() {
  const u = deck, pool = deckPool(u);
  const p = (k, v, label) => `<button class="nf-pill ${String(u[k]) === String(v) ? "on" : ""}" data-deck="${k}:${v}">${label}</button>`;
  const drawn = pool.length ? pool[u.draw % pool.length] : null;
  const byDim = DIMS.map((d) => [d, pool.filter((a) => a.d === d.id).length]);
  document.getElementById("il-deck").innerHTML = `<div class="panel nf-ctl">
    <div class="nf-row"><span class="lbl">Living</span>${["cohabitants", "separated", "ldr"].map((v) => p("ls", v, LS[v])).join("")}</div>
    <div class="nf-row"><span class="lbl">State</span>${["thriving", "drifting", "strained"].map((v) => p("rs", v, RS[v])).join("")}</div>
    <div class="nf-row"><span class="lbl">Up to</span>${[5, 10, 20, 30].map((v) => p("m", v, `${v} min`)).join("")}</div>
    <div class="nf-row"><span class="lbl">Moment</span>${p("mo", "any", "Any")}${["solo", "presence", "conversation"].map((v) => p("mo", v, MO[v][0])).join("")}</div>
    <div class="nf-row"><span class="lbl">Effort</span>${p("i", "any", "Any")}${["easy", "moderate", "vulnerable"].map((v) => p("i", v, INT[v])).join("")}</div>
    <div class="nf-row"><span class="lbl">Program cards</span>${p("skip", true, "Keep out")}${p("skip", false, "Allow")}</div>
    <div class="il-count"><b>${pool.length}</b><span>of ${L.length} cards fit${u.skip ? ", none of them dealt by any program" : ""}</span></div>
    <div class="il-dimbars">${byDim.map(([d, n]) => `<span><i style="--n:${n}"></i>${tokenX(d, 22)}<b>${n}</b></span>`).join("")}</div>
    <p class="nf-why">Filters on the action's own tags. Living situation and state come from the quiz, so the user never sets them; time and moment are the user's. "Keep out" stops the side deck spoiling a later program, and leaves a thin deck: try it with Allow.</p>
  </div><div class="stack g12"><div class="il-drawwrap">${drawn ? extraCard(drawn) : stateView("", "Nothing fits", "Loosen time or moment.")}</div>${pool.length ? `<button class="labbtn" data-deck="draw:1" style="align-self:flex-start;margin:0">Draw another (${(u.draw % pool.length) + 1} of ${pool.length})</button>` : ""}</div>`;
}

// ── O6 the board as a place ────────────────────────────────────────────────
function o6() {
  const day = 8, weeks = weeksOf();
  const wk = (w) => { const first = (w.n - 1) * 5 + 1, cur = w.n === wkOf(day), past = w.n < wkOf(day);
    const tiles = `<div class="il-wtiles">${Array.from({ length: 5 }, (_, i) => tile(first + i, tileState(first + i, day, false))).join("")}</div>`;
    if (past || cur) return `<div class="card-flat stack g12 ${cur ? "il-curwk" : ""}"><div class="between"><span class="t-overline muted">Week ${w.n}${cur ? " · now" : " · kept"}</span>${effort(w.lvl)}</div><div class="stack g4"><div class="t-subhead">${w.t}</div>${cur ? `<div class="t-caption muted">${w.outc}</div>` : ""}</div>${tiles}</div>`;
    return `<button class="ledge soft bordered hue-gray altrow il-future"><span class="face">${tokenX(w.d, 36, `<b>${w.n}</b>`)}<span class="grow stack g4"><span class="t-label">${w.t}</span><span class="t-caption muted">Opens day ${first} · ${w.d.name}</span></span>${effort(w.lvl)}</span></button>`; };
  const w3 = weeks[2];
  const peek = ["initiative", "initiative", "presence", "initiative", "expression"].map((id, i) => `<span class="il-mini dim-${id}">${tokenX(D(id), 26)}<small>${[5, 10, 5, 20, 10][i]} min</small></span>`).join("");
  const sheet = `<div class="sheet-scrim"></div><div class="sheet" role="dialog"><i class="grabber"></i>
    <div class="between"><span class="t-overline muted">Week 3 · opens day 11</span><button class="iconbtn" aria-label="Close">${icon("x")}</button></div>
    <div class="stack g4"><div class="t-heading">${w3.t}</div><div class="t-body muted">${w3.outc}</div></div>
    <div class="il-peek">${peek}</div><div class="between">${dimLabel(w3.d)}${effort(w3.lvl)}</div>
    <span class="t-caption muted">The cards stay face down until their day.</span></div>`;
  const diary = section("The diary", `<div class="card-flat hist">${[["07", "Phone-Free First 10 Minutes", "Insightful", "We ended up talking about the trip."], ["06", "Ask one real question", "Insightful", ""], ["05", "Put the kettle on for two", "Easy", "They noticed."]].map(([n, t, w, note]) => `<div class="hrow" style="align-items:flex-start"><span class="t-ledger muted">${n}</span><span class="stack g4 grow"><span class="t-body ell">${t}</span>${note ? `<span class="t-caption muted il-diarynote">“${note}”</span>` : ""}</span>${feel(w)}</div>`).join("")}</div>`);
  const top = `<div class="stack g4"><span class="t-overline muted">${PROGRAM.name}</span><div class="t-display">The board</div><div class="wrap muted" style="gap:14px;margin-top:2px">${meta()}</div></div>`;
  return [
    shot("changed", "board · the program as a place", "scenes/home/board-region.tsx", top + `<div class="stack g12">${weeks.map(wk).join("")}</div>` + diary, {}),
    shot("changed", "board · a week ahead", "scenes/home/board-region.tsx", top + `<div class="stack g12">${weeks.map(wk).join("")}</div>`, { pre: sheet }),
  ].join("");
}

// ── O7 the weekly check-in ─────────────────────────────────────────────────
function o7() {
  const offer = `<div class="lab-check"><div class="hrow">${tokenX(P, 36)}<div class="stack g4 grow"><div class="t-label" style="font-weight:700">Week 1 check-in</div><div class="t-caption muted">Two cards about Presence. About a minute.</div></div></div>${btn("Check in")}</div>`;
  const q = `<div class="between"><span class="t-overline muted">Week 1 check-in</span><span class="lab-pips"><i class="on"></i><i></i></span></div>
    <div class="nf-ask"><div class="hrow" style="gap:10px">${tokenX(P, 28)}<span class="t-label muted">Presence</span></div><div class="t-subhead">This week, how often were you truly present with your partner, phone away?</div><div class="stack" data-group>${["Rarely", "Sometimes", "Often", "Almost always"].map((o, i) => option(o, i === 2)).join("")}</div></div>`;
  const res = `<div class="stack g16 center" style="align-items:center"><div class="celwrap dim-presence">${dimTile(P, 120)}</div><div class="stack g4"><div class="t-display">Presence moved</div><div class="t-body muted">Up ${NOW.presence - BASE.presence} since day 1. That's the week, showing.</div></div></div>
    <div class="card-flat stack g12"><div class="lab-delta">${tokenX(P, 28)}<span class="sbar dim-presence"><i class="was" style="width:${NOW.presence}%"></i><i style="width:${BASE.presence}%"></i></span><span class="up">${BASE.presence} → ${NOW.presence}</span></div></div>`;
  return [
    shot("new", "today · check-in offered", T, masthead(5, 5, trackV2(5, true)) + offer + keptCard("Week 1, kept", "Week 2 starts tomorrow."), { tabs: "today" }),
    shot("new", "check-in · a card", "scenes/home/check-in.tsx", `${iconBack()}${q}`, { foot: btn("Continue") }),
    shot("new", "check-in · the score moves", "scenes/home/check-in.tsx", res, { mid: true, foot: btn("Back to Today") }),
  ].join("");
}

// ── O8 profile, filled in ──────────────────────────────────────────────────
function o8() {
  const who = `<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together · <span class="nf-mark" style="outline-offset:2px">6 years</span></span></div><span class="propill">Pro</span></div>`;
  const felt = [["Insightful", 7], ["Easy", 5], ["Challenging", 3]];
  const feltCard = `<div class="card-flat stack g12">${felt.map(([w, n]) => `<div class="il-felt"><span class="t-label">${w}</span><span class="il-fbar"><i style="width:${(n / 7) * 100}%"></i></span><span class="t-ledger muted">${n}</span></div>`).join("")}<span class="t-caption muted">Mostly Insightful on Presence days. Challenging came on the Initiative ones.</span></div>`;
  const blind = `<div class="card-flat hrow nf-mark" style="gap:14px;align-items:flex-start"><span class="hrow" style="gap:0">${tokenX(D("expression"), 36)}<span style="margin-left:-10px">${tokenX(D("curiosity"), 36)}</span></span><div class="stack g4"><span class="t-caption muted">Your blind spot</span><div class="t-subhead">You picked Expression. Your answers point to Curiosity.</div><div class="t-caption muted">Worth a look: Staying curious works it.</div></div></div>`;
  const progs = `<div class="stack g12"><div class="ledge soft bordered hue-gray altrow"><span class="face">${tokenX(P, 36)}<span class="grow stack g4"><span class="t-label">${PROGRAM.name}</span><span class="t-caption muted">In progress · day 8 of 20</span></span>${icon("chev")}</span></div></div>`;
  return [
    shot("changed", "profile · filled in", "app/profile.tsx", navy(who + statTiles([["15", "Actions done"], ["5", "Day streak"], ["3", "Notes kept"]])) +
      section("Your six dimensions", `<div class="card-flat stack g8">${spider2(BASE, NOW)}<div class="wrap il-legend"><span><i class="now"></i>Now</span><span><i class="was"></i>Day 1</span></div></div>`) + section("How it's felt", feltCard) + blind + section("Programs", progs), { tabs: "profile" }),
  ].join("");
}

// ── O9 the note comes back ─────────────────────────────────────────────────
function o9() {
  return shot("changed", "celebration.program · the note", "components/events/program-complete-event.tsx", stage(`<div class="celwrap"><span class="emblem">${icon("pair")}</span></div>
    <div class="stack g4 center"><div class="t-display">${PROGRAM.name}, complete</div><div class="t-body muted">Twenty days, every one kept.</div></div>
    <div class="lab-back nf-mark"><span class="t-overline">On day 1 you wrote</span><p>I want them to know I notice how much they carry, even when I don't say it.</p></div>`), { cls: "stagephone", foot: btn("See how you've changed") });
}

// ── page furniture ─────────────────────────────────────────────────────────
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const beats = (rows) => `<table class="lab-t"><tr><th>When</th><th>Object</th><th>Motion</th><th>Haptic</th></tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const size = (s) => `<span class="il-size s-${s}">${{ S: "Small", M: "Medium", L: "Large" }[s]}</span>`;
const gaps = (g) => g.map((x) => `<span class="il-gap">${x}</span>`).join("");
const sec = (id, n, title, sub, { s, g, seen, pick = "" }, lead, shots, notesL, notesR) => `<section class="lab-sec" id="${id}"><header><h2>${n}. ${title}<small>${sub}</small></h2>${size(s)}${gaps(g)}<span class="il-seen">${seen}</span>${pick ? `<span class="pick">${pick}</span>` : ""}</header>
  <p class="lead">${lead}</p><div class="flow">${shots}</div><div class="lab-notes"><div class="panel">${notesL}</div><div class="panel">${notesR}</div></div></section>`;

function hiddenTable() {
  const c = (k) => count(k), mo = c("mo"), it = c("i"), ls = c("ls"), rs = c("rs");
  const fmt = (o, labels) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${[].concat(labels[k] ?? k)[0]} ${n}`).join(" · ");
  const none = L.filter((a) => !a.pr.length).length;
  const row = (what, where, have, shown, opts, cls = "") => `<tr class="${cls}"><td>${what}</td><td><code>${where}</code></td><td>${have}</td><td>${shown}</td><td>${opts}</td></tr>`;
  const O = (...n) => n.map((x) => `<a class="il-oref" href="#o${x}">${x}</a>`).join("");
  return `<table class="lab-t il-hidden"><tr><th>Data</th><th>Lives in</th><th>What there is</th><th>Shown today</th><th>Options</th></tr>
    <tr class="grp"><td colspan="5">On every action (fetched with the card, then dropped)</td></tr>
    ${row("Sources", "action.sources", `${L.filter((a) => a.src).length} of ${L.length} have one`, "Never", O(4))}
    ${row("Moment", "action.momentTag", fmt(mo, MO), "Never", O(1, 3, 5))}
    ${row("Intensity", "action.intensityLevel", fmt(it, INT), "Never (weeks show an effort meter in the overview)", O(1, 3, 5))}
    ${row("Living situation", "action.livingSituationTags", fmt(ls, LS), "Never: a long-distance user is dealt cohabitant days", O(2, 5))}
    ${row("Relationship state", "action.relationshipStateTags", fmt(rs, RS), "Never", O(5))}
    ${row("Cards in no program", "IL_LIB · pr", `${none} of ${L.length}: the 8 programs deal ${L.length - none} distinct cards across 160 days`, "Never", O(5))}
    <tr class="grp"><td colspan="5">On every program week (authored, barely used)</td></tr>
    ${row("Week outcome", "program.weeks[].outcome", "4 per program, 8 programs", "Program overview at onboarding only", O(6))}
    ${row("Week theme", "program.weeks[].theme", "4 per program", "Today's week caption", O(3, 6), "dim")}
    <tr class="grp"><td colspan="5">From the quiz</td></tr>
    ${row("Blind spot", "profiles.blindspot_dimension", "One dimension", "Never: feeds a score penalty", O(8))}
    ${row("Years together", "relationship_age_months", "Asked as months", "<b>Not even saved</b> (C2)", O(8))}
    ${row("The open answer", "SQLite open_text", "One sentence, on the device", "Never; the question says it personalises", O(9))}
    ${row("Day-1 scores", "profiles.dimension_scores", "Six numbers, written once", "Profile spider; never compared", O(7, 8))}
    <tr class="grp"><td colspan="5">From the daily loop</td></tr>
    ${row("Reflection word", "user_action_completions", "One of three per kept day", "Kept-day sheet and history only", O(4, 8))}
    ${row("Completion dates", "user_action_completions.completed_at", "One per kept day", "History list", O(6))}
  </table>`;
}

function stageMap() {
  return `<div class="il-stage" role="img" aria-label="Where each option lives">
    <span class="sm-next"><b>next</b><small>Next program lab</small></span>
    <span class="sm-wiz"><b>wizard</b><small>quiz, unchanged</small></span>
    <span class="sm-today"><b>today</b><small>1 tags · 2 swap · 3 tomorrow · 4 a line · 5 side deck · 7 check-in</small></span>
    <span class="sm-prof"><b>profile</b><small>8 filled in</small></span>
    <span class="sm-board"><b>board</b><small>6 a place · 4 the diary</small></span>
    <span class="sm-fin"><b>finale</b><small>9 the note · 7 "how you've changed"</small></span>
  </div>`;
}

function rhythm() {
  const r = (label, cls, n, note) => `<span class="rl">${label}</span><span class="beats">${Array.from({ length: n }, () => `<i class="b ${cls}"></i>`).join("")}</span><span class="rc">${note}</span>`;
  return `<div class="panel rhythm">${r("Every day", "draw", 20, "20× a program: 1 tags, 2 swap, 3 tomorrow, 4 a line, 5 side deck. Quick, ≤ 300 ms, no new haptic")}
    ${r("Every week", "set", 4, "4× a program: 7 check-in. A small show after the week celebration")}
    ${r("Once", "set", 1, "1× a program: 9 the note, the board's last row. The full show")}
    ${r("On demand", "turn", 6, "When pulled: 6 the board, 8 profile. No entrance motion beyond the region pan")}
    <div class="key"><span><b>Motion budget by frequency.</b> One mark is one sighting in a 20-day program. Repeated motion stays quick; a once-a-program moment gets the full show.</span></div></div>`;
}

function compare() {
  const R = [
    [1, "Read the card", "B3", "Moment, intensity", "None", "S", "Daily", "Yes, first slice"],
    [3, "Tomorrow, face down", "D1, B3", "Next day's action", "None", "S", "Daily", "Yes, first slice"],
    [4, "The kept card, kept", "D2, B3", "Sources, reflection", "<code>completions.note</code>", "S", "Daily", "Yes, first slice"],
    [6, "The board as a place", "D1", "Week outcome, dates", "None", "M", "On demand", "Next"],
    [7, "Weekly check-in", "A1", "Day-1 scores", "Check-ins table, baseline", "L", "Weekly", "Next: makes the finale true"],
    [8, "Profile, filled in", "C2, C3, D2", "Blind spot, years, words", "Save <code>relationship_age_months</code>", "M", "On demand", "Save C2 now; draw later"],
    [2, "Swap for where you live", "B2", "Living situation", "Store the dealt action id", "M", "Daily", "After content says how"],
    [5, "A side deck", "B3, B4", "All five tags", "<code>user_extra_completions</code>", "M", "Daily, optional", "After 2: same filter"],
    [9, "The note comes back", "C1", "Open answer", "<code>profiles.onboarding_note</code>", "S", "Once", "Decided with quiz rounds"],
  ];
  return `<table class="lab-t il-cmp"><tr><th>#</th><th>Option</th><th>Closes</th><th>Shows</th><th>New storage</th><th>Size</th><th>Seen</th><th>Recommendation</th></tr>
    ${R.map(([n, t, g, d, st, s, seen, rec]) => `<tr><td><a class="il-oref" href="#o${n}">${n}</a></td><td>${t}</td><td>${g}</td><td>${d}</td><td>${st}</td><td>${size(s)}</td><td>${seen}</td><td>${rec}</td></tr>`).join("")}</table>`;
}

// ── the page ───────────────────────────────────────────────────────────────
function renderLab() {
  applyTokens();
  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>Inner app lab</h1>
    <p>Nine ways to bulk out the app after onboarding, drawn from <code>docs/product-gaps.md</code> (2026-11-25). Most of them need <b>no new content</b>: the action library already carries sources, a moment, an intensity, a living situation and a relationship state on every card, and the app fetches them all and shows none. Each option says which gap it closes, what it costs and how often the user sees it. The cards are real library content; every other string is a draft.</p></div>
  <div class="lab-cols">
    <div class="panel"><h3>What the review found</h3>${list(["<b>Nothing to do once the day is kept</b> (D1). The done state is a masthead, a kept card and a list.", "<b>The reflection is a dead end</b> (D2). One word a day, seen only in a sheet.", "<b>Scores never move</b> (A1). The finale promises \"how you've changed\" and has no now.", "<b>Answers collected and dropped</b> (B2, C1 to C3): living situation, years together, blind spot, the open answer.", "<b>Tags authored and unused</b> (B3, B4)."])}</div>
    <div class="panel"><h3>What it proposed</h3>${list(["Tomorrow, face down", "The kept card as a journal entry", "A side deck", "The board as a place", "Weekly check-in", "Next program (has <a class=\"link\" href=\"next-program-lab.html\">its own lab</a>; not redrawn here)"])}<p class="t-caption muted">Added here: tags on the card (1), swap for where you live (2), profile filled in (8), and the note's return from the <a class="link" href="onboarding-lab.html#v3">onboarding lab</a> (9).</p></div>
    <div class="panel"><h3>How to read it</h3>${list([`${tag("new")} a screen the app doesn't have`, `${tag("changed")} an existing screen that gains something`, "Dashed lavender outline: the new piece on an otherwise unchanged screen.", "Cards flip: press one. The side deck below is live on 107 real actions."])}</div>
  </div>

  <section class="lab-sec" id="hidden"><header><h2>Hidden data<small>what the app holds and never shows</small></h2></header>
    <p class="lead">Counts are from <code>studio-gp/data/library-v4.json</code> (all 107 published actions, which matches Sanity; program membership for 1 and 2 read from Sanity). The number in the last column is the option that would put it on screen.</p>
    <div class="panel" style="padding:16px 18px">${hiddenTable()}</div></section>

  <section class="lab-sec" id="map"><header><h2>Where they live<small>the stage, and how often each is seen</small></h2></header>
    <div class="panel il-mappanel"><div class="stack g8"><h4>Stage regions</h4>${stageMap()}</div><p class="nf-why">Only the side deck and the check-in are new surfaces, and both are sheets or cards on Today rather than new regions. The board region exists (the week already drops into it); option 6 fills it. What's next sits above Today and has <a class="link" href="next-program-lab.html">its own lab</a>.</p></div>
    ${rhythm()}</section>

  ${sec("o1", 1, "Read the card", "moment, minutes and effort on the dealt card", { s: "S", g: ["B3"], seen: "Daily" },
    `The card already shows minutes. Add the moment (on your own, together, a conversation) and the effort meter the program overview uses for weeks. The user can tell at a glance whether today's card needs their partner in the room, which is the question that decides <i>when</i> they do it. It is also the vocabulary options 3 and 5 build on.`,
    o1(),
    `<h4>Rules</h4>${list(["Moment is an icon and a word, never colour. <code>all</code> reads \"Any moment\".", "Effort reuses <code>effort()</code>: three bars and the word. On navy the bars go white.", "The row sits under the body, above \"Why this works\"; minutes move into it from the footer."])}`,
    `<h4>Cost</h4>${list(["No data: all three fields are fetched today.", "<code>dealt-card.tsx</code> gains a row; the moment map is a small table in <code>constants</code>.", "Check the card's height on a 360 dp phone at font scale 1.15."])}`)}

  ${sec("o2", 2, "Swap for where you live", "a long-distance user isn't dealt a cohabitant day", { s: "M", g: ["B2"], seen: "Daily", pick: "Pick: swap it in quietly" },
    `Four of program 1's first five days need a shared home. The library has 12 long-distance and 13 living-apart cards. When the day's card doesn't fit the user's living situation, deal a sibling instead: same dimension, effort no higher, same moment where possible. Drawn both ways; the quiet swap is the pick because the user has already told us where they live.`,
    o2(),
    `<h4>What would be swapped in (computed from the library)</h4>${swapTable()}<p class="nf-why">Rule as computed: same primary dimension, fits the living situation, effort no higher, then same moment, nearest minutes. A gap here is a content job, not a code one.</p>`,
    `<h4>Cost</h4>${list(["Completions must store the dealt action id, not just the program day, so the history shows what was done.", "A pure <code>pickForLivingSituation(day, profile)</code> with a check script, like <code>ruler-ticks.check.mjs</code>.", "Later: an authored <code>week.alternates</code> in Sanity overrides the computed pick."])}<h4>Risks</h4>${list(["A swapped day can repeat a card the program deals later. Exclude the program's own cards first.", "The week's theme must still hold: a swap is always the same dimension."])}`)}

  ${sec("o3", 3, "Tomorrow, face down", "the next card waits on the done state", { s: "S", g: ["D1", "B3"], seen: "Daily", pick: "First slice" },
    `Once the day is kept, tomorrow's card slides off the deck face down: its dimension, minutes, moment and effort, never its title. Enough to plan around ("tomorrow needs us both home") without spending tomorrow's deal. On a week's last day the back carries the new week's theme.`,
    o3(),
    `<h4>Beats (daily, so quick)</h4>${beats([
      ["after kept", "Kept card", "Lands as today", "none"],
      ["+120–340", "Tomorrow's card", "Slides 24 px out from under the program deck, face down, 1.5° tilt. <code>ease-out</code>, no overshoot", "none"],
      ["press", "Face-down card", "Lifts 4 px and settles: it won't turn. Caption \"Turns over tomorrow\" rises once", "tap"],
      ["next day", "Same card", "It is the card that's dealt: the deal starts face down and flips, so the two moments join up", "as deal"],
    ])}`,
    `<h4>Cost</h4>${list(["No data: day N+1 is already known from the program.", "<code>useUserProgress</code> exposes the next action; one more Sanity read, cached.", "Day 20 has no tomorrow: the slot shows the finale's teaser or nothing."])}<h4>Decide</h4>${list(["Title hidden (as drawn) or shown? Hidden keeps the daily flip worth something."])}`)}

  ${sec("o4", 4, "The kept card, kept", "a line beside the word, and the sources on the back", { s: "S", g: ["D2", "B3"], seen: "Daily", pick: "First slice" },
    `After the reflection word, an optional line. It shows up in the kept-day sheet, the board's diary (6) and the profile's count (8). Separately, the back of every card gains its sources, which every action carries and nobody sees: a quiet proof that \"why this works\" isn't made up.`,
    o4(),
    `<h4>Motion</h4>${list(["The line appears after a word is picked: the field rises 8 px under the pills (<code>content-rise</code>). No autofocus; the keyboard opens on press.", "Continue doesn't wait for it. Empty is fine and saves nothing.", "Sources need no motion: they're on the back, found by flipping."])}`,
    `<h4>Cost</h4>${list(["Supabase: <code>user_action_completions.note text</code>, nullable, RLS as the table. Length cap 140.", "<code>sources</code> is one string with <code>;</code> between citations: split for display, as drawn.", "The kept-day sheet shows the first source; the card back shows them all."])}<h4>Risks</h4>${list(["A note is private writing: never in a notification, share image or analytics event."])}`)}

  ${sec("o5", 5, "A side deck", "an extra card when one isn't enough", { s: "M", g: ["B3", "B4"], seen: "Daily, optional" },
    `After the day is kept, a small deck offers an extra. The quiz already knows living situation and state; the user picks time and moment. Extras never count toward the day or the streak, and are dealt as a white card with a dimension spine so they never compete with the navy day card.`,
    o5(),
    `<h4>Rules</h4>${list(["Only after the day is kept. Before that, Today has one job.", "Never counts: no tile, no streak, no event queue. A separate table so the trigger can't see it.", "Excludes cards the user's programs will deal, unless that leaves nothing. Only 16 cards are in no program, so in practice the deck will need program cards."])}`,
    `<h4>Cost</h4>${list(["Supabase: <code>user_extra_completions</code> (action id, date, word).", "One GROQ query filtered by the five tags; the filter is the same one option 2 needs.", "A sheet, the drawn card, and a \"Did it\" that doesn't celebrate (a tick and a word, no show)."])}<h4>Risks</h4>${list(["Thin decks: strained and long distance, with program cards kept out, can drop to one or two. Try it below."])}`)}

  <section class="lab-sec" id="deck"><header><h2>Try the side deck<small>the filter, live on 107 actions</small></h2></header>
    <p class="lead">Set who the user is and what they want. The count is what the deck would hold; draw cycles through it.</p>
    <div class="nf-try" id="il-deck"></div></section>

  ${sec("o6", 6, "The board as a place", "each week's theme and outcome, the weeks ahead, the diary", { s: "M", g: ["D1"], seen: "On demand" },
    `The board region already exists below Today, and the week already drops into it. Make it worth visiting: kept weeks fold to their theme, the current week shows its outcome, later weeks wait as pieces you can press to read what's coming (cards still face down), and the kept days below become a diary with the words and lines from option 4.`,
    o6(),
    `<h4>Motion</h4>${list(["Reached by the existing pan down. Nothing enters on arrival: the board is already there.", "Press a future week: the sheet rises; its five cards are dealt face down, 40 ms apart, 200 ms each.", "Press a kept tile: the kept-day sheet, as today."])}`,
    `<h4>Cost</h4>${list(["No data: <code>theme</code>, <code>outcome</code> and the effort target are authored on every week of all 8 programs.", "The diary reads completions, already fetched for history.", "Today's \"Kept so far\" list could move here, leaving Today shorter."])}`)}

  ${sec("o7", 7, "Weekly check-in", "two cards on the week's dimension, and the score moves", { s: "L", g: ["A1"], seen: "Weekly", pick: "Biggest gap" },
    `The only option that changes what the app can honestly claim. After each week celebration, Today offers a check-in: two cards on the week's focus dimension, the live quiz's own questions reworded for \"this week\". The bar grows from the old value to the new one. At day 20 the finale's \"See how you've changed\" finally has a now: the spider with the day-1 shape as a dashed ghost (see 8).`,
    o7(),
    `<h4>Beats (weekly, so a small show)</h4>${beats([
      ["after week", "Offer card", "Dealt onto Today under the masthead, after the week celebration closes. Never a gate", "none"],
      ["0–300", "Check-in cards", "Two cards, the onboarding hand: answer one, the next comes forward", "select"],
      ["after 2nd", "Tile", "The dimension tile pops (<code>spring-pop</code>)", "success"],
      ["+200–900", "Bar", "Grows from old to new; the number rolls (<code>streak-roll</code>)", "none"],
    ])}`,
    `<h4>Cost</h4>${list(["Supabase: <code>user_check_ins</code> (dimension, answers, score) and a baseline kept beside <code>dimension_scores</code>.", "Sanity: each scored question needs a \"this week\" wording, or a separate check-in set.", "The scoring function must work on one dimension at a time."])}<h4>Risks</h4>${list(["A score that drops needs kind copy, and never an animated loss: show the new value, no bar travel.", "Same as onboarding lab variation 4; building this unlocks that variation."])}`)}

  ${sec("o8", 8, "Profile, filled in", "what the quiz learned, and what the days added", { s: "M", g: ["C2", "C3", "D2"], seen: "On demand" },
    `Profile today is scores, a reminder and sign-out. It can say how long they've been together (once C2 is saved), set the blind spot they named against the one their answers found, count how the days have felt, and draw the spider against its day-1 ghost once option 7 exists.`,
    o8(),
    `<h4>Rules</h4>${list(["The blind-spot card only shows when the two differ. When they match: \"You called it.\"", "Words, never colour: the felt rows are plain bars in ink.", "\"Notes kept\" replaces Focus in the stats only if option 4 ships."])}`,
    `<h4>Cost</h4>${list(["Fix C2 now whatever else is chosen: add <code>relationship_age_months</code> to <code>saveOnboardingResults</code> and the profile row.", "Felt counts are a group-by on completions.", "The ghost needs option 7's baseline."])}`)}

  ${sec("o9", 9, "The note comes back", "the open answer returns at the finale", { s: "S", g: ["C1"], seen: "Once", pick: "Decided" },
    `Already decided with the quiz rounds (onboarding lab variation 3): the open answer is sealed at the quiz and dealt back on day 20. Shown here because the return is inner-app work: the finale gains one card before its CTA.`,
    o9(),
    `<h4>Beats</h4>${list(["After the emblem lands and before the CTA: the envelope is dealt from the deck, opens, and the note rests under the heading.", "No haptic of its own: <code>triumph</code> already fired.", "No note, no card: the finale as today."])}`,
    `<h4>Cost</h4>${list(["<code>profiles.onboarding_note text</code>, written with the other answers.", "See <a class=\"link\" href=\"onboarding-lab.html#v3\">onboarding lab, variation 3</a> for the sealing."])}`)}

  <section class="lab-sec" id="compare"><header><h2>Compare</h2></header>
    <div class="panel" style="padding:16px 18px">${compare()}</div>
    <div class="lab-notes">
      <div class="panel"><h4>Recommended order</h4><ol style="padding-left:18px;display:flex;flex-direction:column;gap:6px">
        <li><b>First slice: 1, 3 and 4.</b> All daily, all small, one nullable column. Together they give the done state something to read and something to write, and put sources, moment and effort on screen. Fix C2 (years together isn't saved) in the same pass.</li>
        <li><b>Then 7, the check-in.</b> The largest piece, and the one that makes the finale's promise true. It also unlocks onboarding variation 4 and the profile ghost (8).</li>
        <li><b>6, the board,</b> any time: no data work, and it gives the notes from 4 a home.</li>
        <li><b>2 then 5.</b> They share one filter. Wait until the content import shows whether alternates are authored per day or computed.</li>
      </ol><p class="nf-why">This puts the done-state features before check-ins, which reverses step 4 of the suggested order in <code>product-gaps.md</code>: they are cheaper, need no scoring design, and the board and profile then have something to show when check-ins land.</p></div>
      <div class="panel" id="notes"><h4>Not drawn: decisions first</h4>${list(["<b>D3</b>: day 20 skips its own \"How did that feel?\". Option 4's line would be lost that day too.", "<b>D4</b>: a week is five kept days, not a calendar week. Option 3's \"tomorrow\" and option 7's \"this week\" both read as calendar time.", "<b>A4, A5</b>: eligibility and the partial-match subtitle, in the <a class=\"link\" href=\"next-program-lab.html\">next program lab</a>."])}
        <h4>Not verified</h4>${list(["Copy: every string except the action content is a draft and needs the <code>game-ux-writer</code> pass.", "A device, Reduce Motion, font scale 1.15 with the tag row on a long title."])}</div>
    </div></section>`;
  renderDeck();
  syncSet();
}

const syncSet = () => document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { const [k, v] = set.dataset.set.split(":"); document.body.dataset[k] = v; return syncSet(); }
  const dk = e.target.closest("[data-deck]");
  if (dk) {
    const [k, v] = dk.dataset.deck.split(":");
    if (k === "draw") deck.draw++;
    else { deck[k] = k === "m" ? +v : k === "skip" ? v === "true" : v; deck.draw = 0; }
    return renderDeck();
  }
  const flip = e.target.closest("[data-flip]");
  if (flip) return flip.closest(".deal").classList.toggle("flipped");
  const pick = e.target.closest("[data-group] > *");
  if (pick) [...pick.parentElement.children].forEach((c) => c.classList.toggle("selected", c === pick));
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
})();
