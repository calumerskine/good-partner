// Lab feedback: pin a note to anything on a lab page. Shared by every lab; nothing here knows which lab it is on.
//
// A lab opts in with data-lab="<slug>" on <body>, lab-feedback.css, and this script after its own. The reviewer's
// link carries a key and a name once (…/lab/<slug>#fb=<key>&as=<name>); both go to localStorage and leave the URL.
// With no key, or opened from disk, this file does nothing and the lab is exactly what it was.
//
// Notes are kept by the site (design-gp/src/app/api/feedback) and pulled into the repo by
// design-gp/scripts/feedback.mjs. How they become a spec: docs/lab-feedback/README.md.
//
// A note is pinned to a landmark the lab already has, never to a pixel: a still (.shot), a line (li, .lead), a
// section (.lab-sec), or the live phone (#live) in the state globalThis.LAB_CONTEXT() names. So a pin survives a
// layout change, and one whose landmark is gone stays in the Notes drawer with the words it was made on.
// The lab's own DOM is left alone but for one Sign off button per section header; everything else is an overlay.

(() => {
const LAB = document.body.dataset.lab;
if (!LAB || location.protocol === "file:") return;

// ── who is looking ───────────────────────────────────────────────────────
const mem = { get: (k) => { try { return localStorage.getItem(`labfb.${k}`); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(`labfb.${k}`, v); } catch { /* private mode: lasts for the page */ } }, del: (k) => { try { localStorage.removeItem(`labfb.${k}`); } catch { /* nothing to forget */ } } };
// The link pasted into a tab that already has the lab open only changes the hash: load again so it is read.
addEventListener("hashchange", () => { if (/(^|[#&])fb=/.test(location.hash)) location.reload(); });
const fromLink = Object.fromEntries(location.hash.slice(1).split("&").map((p) => p.split("=")).filter((p) => p.length === 2).map(([k, v]) => { try { return [k, decodeURIComponent(v)]; } catch { return [k, v]; } }));
if (fromLink.fb) {
  mem.set("key", fromLink.fb);
  if (fromLink.as) mem.set("name", fromLink.as.slice(0, 40));
  const rest = location.hash.slice(1).split("&").filter((p) => !/^(fb|as)=/.test(p)).join("&");
  history.replaceState(null, "", location.pathname + location.search + (rest ? `#${rest}` : ""));
}
const KEY = fromLink.fb ?? mem.get("key");
if (!KEY) return keyGate();

/** No key yet: one quiet button, so the way in can be found. It takes the link or the key, then loads again. */
function keyGate() {
  const grp = document.createElement("div"), box = document.createElement("div");
  grp.className = "grp fb-ui fb-bar"; box.className = "fb-ui fb-popwrap";
  grp.innerHTML = `<button data-gate="open">Feedback</button>`;
  (document.querySelector(".toolbar") ?? document.body).appendChild(grp); document.body.appendChild(box);
  const close = () => { box.innerHTML = ""; };
  const save = () => {
    const pasted = box.querySelector(".fb-gatekey").value.trim(), name = box.querySelector(".fb-gatename").value.trim().slice(0, 40);
    const link = /[#&]fb=([^&\s]+)/.exec(pasted), as = /[#&]as=([^&\s]+)/.exec(pasted);
    const key = link ? link[1] : pasted;
    if (!key || /\s/.test(key)) { box.querySelector(".fb-err").textContent = "Paste the feedback link you were sent, or its key."; return; }
    mem.set("key", decodeURIComponent(key));
    if (name || as) mem.set("name", name || decodeURIComponent(as[1]).slice(0, 40));
    location.reload();
  };
  grp.addEventListener("click", () => {
    if (box.innerHTML) return close();
    const r = grp.getBoundingClientRect();
    box.innerHTML = `<div class="fb-pop gate" style="left:${Math.max(12, r.right + scrollX - 340)}px;top:${r.bottom + scrollY + 10}px"><div class="fb-hello"><b>Leave notes on this lab</b><span>Paste the feedback link you were sent. It is kept in this browser.</span></div>
      <input class="fb-name fb-gatekey" placeholder="Feedback link or key" autocomplete="off"><input class="fb-name fb-gatename" maxlength="40" placeholder="Your name" autocomplete="name" value="${(mem.get("name") ?? "").replace(/[&<"]/g, "")}">
      <div class="fb-actions"><button data-gate="close">Cancel</button><button class="primary" data-gate="save">Start</button></div><p class="fb-err"></p></div>`;
    box.querySelector(".fb-gatekey").focus();
  });
  box.addEventListener("click", (e) => { const a = e.target.closest("[data-gate]")?.dataset.gate; if (a === "save") save(); if (a === "close") close(); });
  box.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); if (e.key === "Escape") close(); });
}
let me = (fromLink.as ?? mem.get("name") ?? "").slice(0, 40);

// ── state ────────────────────────────────────────────────────────────────
let comments = [], mode = false, pop = null, drawer = false, filter = "open", busy = false, offline = "", refused = false;
const roots = () => comments.filter((c) => !c.parent).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
const repliesOf = (id) => comments.filter((c) => c.parent === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
const isSignoff = (c) => !c.parent && c.verdict === "agreed" && c.anchor.kind === "sec" && c.anchor.key === "signoff";
const threads = () => roots().filter((c) => !isSignoff(c));
const numberOf = (id) => threads().findIndex((c) => c.id === id) + 1;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const words = (s) => esc(s).replace(/\n/g, "<br>");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso) => { const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const VERDICTS = [["agreed", "Agreed"], ["change", "Change"], ["question", "Question"]];
const verdictTag = (v) => (v ? `<span class="fb-v ${v}">${VERDICTS.find(([k]) => k === v)[1]}</span>` : "");
const squash = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const clamp = (n) => Math.min(1, Math.max(0, n));

async function api(method, { query = "", body } = {}) {
  const res = await fetch(`/api/feedback${query}`, { method, headers: { "x-feedback-key": KEY, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify({ lab: LAB, ...body }) : undefined });
  const out = await res.json().catch(() => ({ error: "The notes could not be reached." }));
  if (!res.ok) throw Object.assign(new Error(out.error ?? "The notes could not be reached."), { status: res.status });
  return out;
}
async function load() {
  try { comments = (await api("GET", { query: `?lab=${LAB}` })).comments; offline = ""; refused = false; }
  catch (e) { refused = e.status === 401; offline = refused ? "This feedback link is no longer valid." : e.message; }
  renderAll();
}
/** Every write: do it, then read everything back, so what is on screen is what is stored. */
async function write(fn) {
  if (busy) return false;
  busy = true;
  try { await fn(); await load(); return true; }
  catch (e) { showError(e.message); return false; }
  finally { busy = false; }
}

// ── landmarks ────────────────────────────────────────────────────────────
const sections = () => [...document.querySelectorAll(".lab-sec[id]")];
const titleOf = (sec) => squash(sec.querySelector("h2")?.firstChild?.textContent);
const slug = (el) => squash(el.textContent).slice(0, 60).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shotLabel = (shot) => { const b = shot.querySelector("header b")?.cloneNode(true); b?.querySelectorAll(".nf-tag").forEach((t) => t.remove()); return squash(b?.textContent) || shot.id; };
const liveContext = () => { try { return globalThis.LAB_CONTEXT?.() ?? null; } catch { return null; } };
const mine = (el) => !!el.closest?.(".fb-ui");

/** The nearest landmark a click belongs to, and where in it the click fell. */
function anchorFor(target, x, y) {
  const sec = target.closest(".lab-sec[id]"), live = target.closest("#live"), panel = target.closest("#panel");
  const shot = target.closest(".shot[id]"), item = sec && target.closest("li, .lead"), head = sec && target.closest(".lab-sec > header");
  let kind, key = "", label = "", box, context = null;
  if (live || panel) {
    const c = liveContext();
    kind = live ? "live" : "panel"; box = live ?? panel; label = c?.label ?? (live ? "the live phone" : "the control panel");
    context = { label, state: c?.state, text: squash(document.querySelector("#live .phone")?.innerText).slice(0, 1500) };
  } else if (shot) { kind = "shot"; key = shot.id; label = shotLabel(shot); box = shot; }
  else if (item) { kind = "item"; key = slug(item); label = squash(item.textContent).slice(0, 90); box = item; }
  else if (sec) { kind = "sec"; key = head ? "header" : ""; label = titleOf(sec); box = head ?? sec; }
  else { kind = "page"; label = document.title; box = document.querySelector(".lab-pitch") ?? document.getElementById("page") ?? document.body; }
  const r = box.getBoundingClientRect();
  return { anchor: { sec: sec?.id ?? "", secTitle: sec ? titleOf(sec) : "", secIndex: sections().indexOf(sec), kind, key, label, x: clamp((x - r.left) / r.width), y: clamp((y - r.top) / r.height) }, context };
}
/** The element a stored note is pinned to, or null when the lab no longer has it (or the phone is elsewhere). */
function boxOf(c) {
  const a = c.anchor, sec = a.sec ? document.getElementById(a.sec) : null;
  if (a.kind === "live" || a.kind === "panel") return liveContext()?.label === c.context?.label ? document.getElementById(a.kind) : null;
  if (a.kind === "shot") return document.getElementById(a.key);
  if (a.kind === "item") return sec ? [...sec.querySelectorAll("li, .lead")].find((el) => slug(el) === a.key) ?? null : null;
  if (a.kind === "sec") return sec ? (a.key ? sec.querySelector(":scope > header") : sec) : null;
  return document.querySelector(".lab-pitch") ?? document.getElementById("page");
}
/** The words that were clicked: the element's own text, unless it is a container of many things. */
const quoteOf = (el) => (el.closest("svg") || el.querySelectorAll("*").length > 8 ? "" : squash(el.innerText).slice(0, 300));
const whereLine = (c) => ({ live: "The live phone", panel: "The control panel", shot: "Still", item: "Line", sec: "Section", page: "Page" }[c.anchor.kind] + (c.anchor.label ? `: ${c.anchor.label}` : ""));

// ── the overlay ──────────────────────────────────────────────────────────
const el = (cls) => { const d = document.createElement("div"); d.className = `fb-ui ${cls}`; return document.body.appendChild(d); };
const layer = el("fb-layer"), hover = el("fb-hover"), popEl = el("fb-popwrap"), drawerEl = el("fb-drawer"), hint = el("fb-hint");
const bar = document.createElement("div");
bar.className = "grp fb-ui fb-bar";
(document.querySelector(".toolbar") ?? document.body).appendChild(bar);
for (const sec of sections()) {
  const b = document.createElement("button");
  b.className = "fb-ui fb-signoff"; b.dataset.fb = "signoff"; b.dataset.sec = sec.id;
  sec.querySelector(":scope > header")?.appendChild(b);
}
hint.textContent = "Click anything to pin a note. Esc to stop.";

const pagePoint = (box, a) => { const r = box.getBoundingClientRect(); return { left: r.left + scrollX + a.x * r.width, top: r.top + scrollY + a.y * r.height }; };

function renderPins() {
  layer.innerHTML = threads().map((c) => {
    const box = boxOf(c);
    if (!box || !box.getClientRects().length) return "";
    const p = pagePoint(box, c.anchor), n = numberOf(c.id), replies = repliesOf(c.id).length;
    const cls = [c.status !== "open" ? "closed" : c.verdict ?? "", pop?.id === c.id ? "on" : ""].join(" ");
    return `<button class="fb-pin ${cls}" data-fb="thread" data-id="${c.id}" style="left:${p.left}px;top:${p.top}px" aria-label="Note ${n} by ${esc(c.author)}"><span>${c.status === "open" ? n : "✓"}</span>${replies ? `<i>${replies}</i>` : ""}</button>`;
  }).join("");
}
function renderBar() {
  const open = threads().filter((c) => c.status === "open").length;
  bar.innerHTML = offline ? `<span class="fb-off">${esc(offline)}</span>${refused ? `<button data-fb="rekey">Use another link</button>` : ""}`
    : `<span class="t-meta">Feedback</span><button data-fb="mode" class="${mode ? "on" : ""}" title="Pin a note (C)">Comment</button><button data-fb="drawer" class="${drawer ? "on" : ""}">Notes${open ? ` <b>${open}</b>` : ""}</button>`;
  document.body.classList.toggle("fb-mode", mode);
  document.body.classList.toggle("fb-drawer-open", drawer);
  if (!mode) hover.style.display = "none";
}
function renderSignoffs() {
  for (const b of document.querySelectorAll(".fb-signoff")) {
    const who = roots().filter((c) => isSignoff(c) && c.anchor.sec === b.dataset.sec);
    b.hidden = !!offline;
    b.classList.toggle("on", who.length > 0);
    b.innerHTML = who.length ? `<span>✓</span> Signed off by ${who.map((c) => esc(c.author)).join(", ")}` : "Sign off this section";
    b.title = who.some((c) => c.author === me) ? "Click to take your sign-off back" : "Records that this section is agreed and ready to build";
  }
}

// ── the composer and a thread ────────────────────────────────────────────
function showError(message) { const e = popEl.querySelector(".fb-err") ?? drawerEl.querySelector(".fb-err"); if (e) e.textContent = message; else { offline = message; renderBar(); } }
const chips = (sel) => `<div class="fb-chips">${VERDICTS.map(([k, l]) => `<button class="fb-chip ${k} ${sel === k ? "on" : ""}" data-fb="verdict" data-v="${k}">${l}</button>`).join("")}</div>`;

function commentHtml(c) {
  const own = c.author === me, editing = pop.editing === c.id;
  const body = editing ? `<textarea class="fb-text fb-edit" maxlength="4000">${esc(c.body)}</textarea><div class="fb-actions"><button data-fb="editCancel">Cancel</button><button class="primary" data-fb="editSave" data-id="${c.id}">Save</button></div>`
    : c.body ? `<p class="fb-body">${words(c.body)}</p>` : "";
  const tools = own && !editing ? `<span class="fb-own"><button data-fb="edit" data-id="${c.id}">Edit</button><button data-fb="del" data-id="${c.id}">${pop.confirm === c.id ? "Delete it?" : "Delete"}</button></span>` : "";
  return `<div class="fb-c"><div class="fb-meta"><b>${esc(c.author)}</b><span>${day(c.createdAt)}${c.editedAt ? " · edited" : ""}</span>${verdictTag(c.verdict)}${tools}</div>${body}</div>`;
}
function renderPop() {
  if (!pop) { popEl.innerHTML = ""; return; }
  let html;
  if (pop.type === "hello") {
    html = `<div class="fb-hello"><b>${me ? `Hello ${esc(me)}.` : "Hello."} This lab takes notes.</b>
      <ul><li>Press <b>Comment</b> (or the C key), then click the thing you want to talk about: a screen, a line of copy, the phone you are playing.</li>
      <li>Say what should change or what is unclear. <b>Agreed</b>, <b>Change</b> and <b>Question</b> are optional labels.</li>
      <li><b>Sign off this section</b>, on each heading, says the section is right as shown.</li>
      <li><b>Notes</b> lists everything, with the answers you get back.</li></ul></div>
      <div class="fb-actions"><button class="primary" data-fb="close">Got it</button></div>`;
  } else if (pop.type === "name") {
    html = `<div class="fb-where">Your name, so the sign-off is yours</div><input class="fb-name" maxlength="40" placeholder="Your name" autocomplete="name">
      <div class="fb-actions"><button data-fb="close">Cancel</button><button class="primary" data-fb="nameSave">Sign off</button></div><p class="fb-err"></p>`;
  } else if (pop.type === "compose") {
    html = `<div class="fb-where">${esc(whereLine(pop))}</div>${pop.quote ? `<blockquote class="fb-quote">${esc(pop.quote)}</blockquote>` : ""}
      ${me ? "" : `<input class="fb-name" maxlength="40" placeholder="Your name" autocomplete="name">`}
      <textarea class="fb-text" maxlength="4000" placeholder="What should change here, or what is unclear?"></textarea>
      ${chips(pop.verdict)}
      <div class="fb-actions"><span class="fb-key">⌘ Enter to post</span><button data-fb="close">Cancel</button><button class="primary" data-fb="post">Post</button></div><p class="fb-err"></p>`;
  } else {
    const c = comments.find((x) => x.id === pop.id);
    if (!c) { pop = null; popEl.innerHTML = ""; return; }
    const res = c.resolution ? `<div class="fb-res ${c.status}"><div class="fb-meta"><b>${c.status === "declined" ? "Declined" : c.status === "addressed" ? "Addressed" : "Reopened. Last answer"}</b><span>${esc(c.resolution.by)} · ${day(c.resolution.at)}</span></div><p class="fb-body">${words(c.resolution.note)}</p>${c.resolution.ref ? `<small>${esc(c.resolution.ref)}</small>` : ""}</div>` : "";
    const away = boxOf(c) ? "" : `<p class="fb-away">${c.anchor.kind === "live" || c.anchor.kind === "panel" ? `Made on the live phone at “${esc(c.context?.label)}”. Its pin shows when the phone is there again.` : "The lab has changed since this note: the place it was pinned to is gone."}</p>`;
    html = `<header><span class="fb-where"><b>${numberOf(c.id)}</b> ${esc(whereLine(c))}</span><button class="fb-x" data-fb="close" aria-label="Close">×</button></header>
      ${c.quote ? `<blockquote class="fb-quote">${esc(c.quote)}</blockquote>` : ""}${away}
      <div class="fb-list">${[c, ...repliesOf(c.id)].map(commentHtml).join("")}${res}</div>
      <textarea class="fb-text fb-reply" maxlength="4000" placeholder="Reply"></textarea>
      <div class="fb-actions"><button data-fb="status" data-id="${c.id}">${c.status === "open" ? "Resolve" : "Reopen"}</button><button class="primary" data-fb="reply" data-id="${c.id}">Reply</button></div><p class="fb-err"></p>`;
  }
  popEl.innerHTML = `<div class="fb-pop ${pop.type}">${html}</div>`;
  placePop();
}
function placePop() {
  const box = popEl.firstElementChild;
  if (!box) return;
  let at = pop.at;
  if (pop.type === "thread") { const c = comments.find((x) => x.id === pop.id), b = c && boxOf(c); at = b ? pagePoint(b, c.anchor) : { left: scrollX + innerWidth - (drawer ? 780 : 400), top: scrollY + 96 }; }
  const w = box.offsetWidth, h = box.offsetHeight, edge = innerWidth - (drawer ? 372 : 0);
  box.style.left = `${Math.max(scrollX + 12, Math.min(at.left + 16, scrollX + edge - w - 12))}px`;
  box.style.top = `${Math.max(scrollY + 64, Math.min(at.top + 14, scrollY + innerHeight - h - 12))}px`;
}

// ── the drawer ───────────────────────────────────────────────────────────
function renderDrawer() {
  drawerEl.classList.toggle("open", drawer);
  if (!drawer) { drawerEl.innerHTML = ""; return; }
  const all = threads(), count = (f) => all.filter((c) => f === "all" || (f === "open") === (c.status === "open")).length;
  const shown = all.filter((c) => filter === "all" || (filter === "open") === (c.status === "open"));
  const secs = sections(), signed = new Set(roots().filter(isSignoff).map((c) => c.anchor.sec));
  const order = (c) => { const i = secs.findIndex((s) => s.id === c.anchor.sec); return i < 0 ? 1e6 : i; };
  const groups = new Map();
  for (const c of [...shown].sort((a, b) => order(a) - order(b) || a.createdAt.localeCompare(b.createdAt))) {
    const title = order(c) < 1e6 ? titleOf(secs[order(c)]) : c.anchor.kind === "page" ? "The page" : "No longer in the lab";
    groups.set(title, [...(groups.get(title) ?? []), c]);
  }
  const row = (c) => {
    const placed = !!boxOf(c), n = repliesOf(c.id).length;
    return `<button class="fb-row ${pop?.id === c.id ? "on" : ""}" data-fb="goto" data-id="${c.id}"><span class="fb-n ${c.status !== "open" ? "closed" : c.verdict ?? ""}">${c.status === "open" ? numberOf(c.id) : "✓"}</span>
      <span class="fb-rowtext"><span class="fb-meta"><b>${esc(c.author)}</b><span>${day(c.createdAt)}</span>${verdictTag(c.verdict)}</span>
      <span class="fb-snip">${esc(c.body.slice(0, 140)) || "<i>No words</i>"}</span>
      <span class="fb-at">${esc(whereLine(c))}${n ? ` · ${n} repl${n === 1 ? "y" : "ies"}` : ""}${placed ? "" : c.anchor.kind === "live" || c.anchor.kind === "panel" ? " · shows when the phone is there" : " · its place is gone"}</span></span></button>`;
  };
  drawerEl.innerHTML = `<header><b>Notes</b><button class="fb-x" data-fb="drawer" aria-label="Close">×</button></header>
    <div class="fb-chips">${[["open", "Open"], ["closed", "Addressed"], ["all", "All"]].map(([k, l]) => `<button class="fb-chip ${filter === k ? "on" : ""}" data-fb="filter" data-v="${k}">${l} ${count(k)}</button>`).join("")}</div>
    <p class="fb-sum">${signed.size} of ${secs.length} sections signed off${me ? ` · you are ${esc(me)}` : ""}</p>
    <div class="fb-rows">${[...groups].map(([t, list]) => `<h5>${esc(t)}</h5>${list.map(row).join("")}`).join("") || `<p class="fb-empty">${all.length ? "Nothing here." : "No notes yet. Press Comment, then click the thing you want to talk about."}</p>`}</div><p class="fb-err"></p>`;
}

function renderAll() { renderBar(); renderSignoffs(); renderPins(); renderPop(); renderDrawer(); }
let queued = 0;
/** After anything that can move the page (a render of the live phone, a resize): put the pins back on their landmarks. */
const replace = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => { renderPins(); if (pop?.type === "thread") placePop(); }); };

// ── what a press does ────────────────────────────────────────────────────
const field = (sel) => popEl.querySelector(sel);
function openComposer(target, x, y) {
  const { anchor, context } = anchorFor(target, x, y);
  const draft = pop?.type === "compose" ? { text: field(".fb-text")?.value ?? "", name: field(".fb-name")?.value ?? "", verdict: pop.verdict } : null;
  pop = { type: "compose", anchor, context, quote: quoteOf(target), verdict: draft?.verdict ?? null, at: { left: x + scrollX, top: y + scrollY } };
  renderPins(); renderPop(); renderDrawer();
  if (draft) { field(".fb-text").value = draft.text; if (field(".fb-name")) field(".fb-name").value = draft.name; } // a draft follows the pin to the new place
  field(me || draft?.name ? ".fb-text" : ".fb-name")?.focus();
}
async function post() {
  const name = me || squash(field(".fb-name")?.value).slice(0, 40), body = field(".fb-text").value.trim();
  if (!name) return showError("Add your name, so the note is yours.");
  if (!body && !pop.verdict) return showError("Write a note, or pick Agreed, Change or Question.");
  const draft = pop;
  if (await write(() => api("POST", { body: { author: name, body, verdict: draft.verdict, anchor: draft.anchor, quote: draft.quote, context: draft.context } }))) {
    if (!me) { me = name; mem.set("name", me); }
    if (pop === draft) { pop = null; renderAll(); }
  }
}
const ACTS = {
  rekey: () => { mem.del("key"); location.reload(); },
  mode: () => { mode = !mode; if (!mode && pop?.type === "compose") pop = null; renderAll(); },
  drawer: () => { drawer = !drawer; renderAll(); },
  filter: (b) => { filter = b.dataset.v; renderDrawer(); },
  close: () => { pop = null; renderAll(); },
  verdict: (b) => { pop.verdict = pop.verdict === b.dataset.v ? null : b.dataset.v; popEl.querySelectorAll(".fb-chip").forEach((c) => c.classList.toggle("on", c.dataset.v === pop.verdict)); },
  post,
  thread: (b) => { pop = pop?.id === b.dataset.id ? null : { type: "thread", id: b.dataset.id }; renderAll(); },
  goto: (b) => {
    const c = comments.find((x) => x.id === b.dataset.id), box = c && boxOf(c);
    pop = { type: "thread", id: b.dataset.id };
    if (box) scrollTo({ top: pagePoint(box, c.anchor).top - innerHeight / 3, behavior: "smooth" });
    renderAll();
  },
  reply: async (b) => { const body = field(".fb-reply").value.trim(); if (!body) return showError("Write the reply first."); if (!me) return showError("Post a note first, so the reply has your name."); await write(() => api("POST", { body: { author: me, body, parent: b.dataset.id } })); },
  status: async (b) => {
    const c = comments.find((x) => x.id === b.dataset.id), note = field(".fb-reply").value.trim();
    if (c.status !== "open") return write(() => api("PATCH", { body: { id: c.id, status: "open" } }));
    if (!me) return showError("Post a note first, so this has your name.");
    await write(() => api("PATCH", { body: { id: c.id, status: "addressed", resolution: { by: me, note: note || `Closed in the lab by ${me}.`, ref: "" } } }));
  },
  edit: (b) => { pop.editing = b.dataset.id; pop.confirm = null; renderPop(); field(".fb-edit")?.focus(); },
  editCancel: () => { pop.editing = null; renderPop(); },
  editSave: async (b) => { const body = field(".fb-edit").value.trim(); if (await write(() => api("PATCH", { body: { id: b.dataset.id, body } })) && pop) { pop.editing = null; renderPop(); } },
  del: async (b) => {
    if (pop.confirm !== b.dataset.id) { pop.confirm = b.dataset.id; return renderPop(); }
    const root = pop.id === b.dataset.id;
    if (await write(() => api("DELETE", { query: `?lab=${LAB}&id=${b.dataset.id}` })) && root) { pop = null; renderAll(); }
  },
  nameSave: () => {
    const name = squash(field(".fb-name")?.value).slice(0, 40), sec = pop.sec;
    if (!name) return showError("Add your name first.");
    me = name; mem.set("name", me); pop = null; renderPop();
    return ACTS.signoff(document.querySelector(`.fb-signoff[data-sec="${sec}"]`));
  },
  signoff: async (b) => {
    const sec = document.getElementById(b.dataset.sec), had = roots().find((c) => isSignoff(c) && c.anchor.sec === sec.id && c.author === me);
    if (had) return write(() => api("DELETE", { query: `?lab=${LAB}&id=${had.id}` }));
    if (!me) { const r = b.getBoundingClientRect(); pop = { type: "name", sec: sec.id, at: { left: r.left + scrollX - 16, top: r.bottom + scrollY } }; renderPop(); return field(".fb-name")?.focus(); }
    await write(() => api("POST", { body: { author: me, body: "", verdict: "agreed", quote: "", anchor: { sec: sec.id, secTitle: titleOf(sec), secIndex: sections().indexOf(sec), kind: "sec", key: "signoff", label: titleOf(sec), x: 1, y: 0 } } }));
  },
};

// Capture phase: in comment mode a click pins a note and never reaches the lab's own handlers.
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-fb]");
  if (b && mine(b)) { e.preventDefault(); e.stopPropagation(); return ACTS[b.dataset.fb]?.(b); }
  if (mine(e.target)) return;
  if (mode) { e.preventDefault(); e.stopPropagation(); return openComposer(e.target, e.clientX, e.clientY); }
  if (pop?.type === "thread") { pop = null; renderAll(); }
}, true);
for (const type of ["pointerdown", "mousedown"]) document.addEventListener(type, (e) => { if (mode && !mine(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener("mousemove", (e) => {
  if (!mode || pop?.type === "compose" || mine(e.target)) { hover.style.display = "none"; return; }
  const t = e.target.closest("svg")?.parentElement ?? e.target, r = t.getBoundingClientRect();
  if (t === document.body || t === document.documentElement || t.id === "page") { hover.style.display = "none"; return; }
  Object.assign(hover.style, { display: "block", left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
});
document.addEventListener("keydown", (e) => {
  const typing = e.target.matches?.("input, textarea, select, [contenteditable]");
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && mine(e.target)) {
    e.preventDefault();
    return pop?.type === "compose" ? post() : pop?.type === "name" ? ACTS.nameSave() : popEl.querySelector(e.target.classList.contains("fb-edit") ? '[data-fb="editSave"]' : '[data-fb="reply"]')?.click();
  }
  if (e.key === "Escape") {
    if (pop && [...popEl.querySelectorAll("textarea")].some((f) => f.value.trim() && f.defaultValue !== f.value)) return; // a draft is not thrown away by a stray key
    if (pop) { pop = null; return renderAll(); }
    if (mode) { mode = false; return renderAll(); }
    if (drawer) { drawer = false; return renderAll(); }
  }
  if (!typing && !offline && (e.key === "c" || e.key === "C") && !e.metaKey && !e.ctrlKey && !e.altKey) ACTS.mode();
});

addEventListener("resize", replace);
if ("ResizeObserver" in globalThis) { const ro = new ResizeObserver(replace); for (const n of [document.body, document.getElementById("page")]) if (n) ro.observe(n); }
// The lab re-renders the live phone on every press and on its own timers; each time, the phone's state may have changed.
const livePhone = document.getElementById("live");
if (livePhone) new MutationObserver(replace).observe(livePhone, { childList: true });
// Someone else may have written since: read again when the tab is looked at.
document.addEventListener("visibilitychange", () => { if (!document.hidden && !busy && ![...popEl.querySelectorAll("textarea, input")].some((f) => f.value.trim())) load(); });

renderBar();
load().then(() => {
  if (offline || mem.get("seen")) return;
  mem.set("seen", "1"); // once per browser: how this works, under the buttons it names
  const r = bar.getBoundingClientRect();
  pop = { type: "hello", at: { left: r.left + scrollX - 120, top: r.bottom + scrollY } };
  renderPop();
});
})();
