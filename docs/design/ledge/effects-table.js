/* The Table: one tabletop seen from above, staged inside the effects catalogue.
 *
 *   world .............. Screens are regions; a transition is a camera move; objects that exist twice (the card,
 *                        the week track, the deck, the two low-score tokens) travel.
 *   deal-in ............ "drawn from the top", every day.
 *   mark-done-commit ... the stamp: the card slams flat and turns mint (hit-stop), holds while the write is
 *                        pending, then is tossed onto today's tile and lands (second hit-stop).
 *   celebrate-action ... the cascade. T0 is the stamped card landing on today's tile.
 *   celebrate-week ..... the camera drops down the table to the board; a pop-up page stands out of it.
 *   celebrate-program .. the camera pulls right out, the lights go down; the board is gathered into a book, the
 *                        book riffles through the four weeks, the emblem pops up from the fold.
 *   transitions ........ the click-through.
 *
 * HOW IT PLUGS IN: effects.js exposes window.FXK before it builds the page. This file adds springs, tokens and haptics
 * and swaps its cards in for the catalogue's versions of the same effects. Nothing here restyles a primitive.
 */
(() => {
"use strict";
const K = window.FXK;
if (!K) { console.error("effects-table.js: load effects.js first"); return; }
const { S, FX, SECS, SPRING, TOK, HAPN, SP, sampleSpring, bez, EASE, lerp, clamp, kk, $, $$ } = K;

/* ── tokens the Table adds (the catalogue's are untouched) ─────────────── */
Object.assign(SPRING, {
  thud: { damping: 13, stiffness: 520, mass: 1 }, wobble: { damping: 9, stiffness: 230, mass: 1 },          // Table: contact springs
  stand: { damping: 15, stiffness: 190, mass: 1 }, hinge: { damping: 17, stiffness: 150, mass: 1 },        // pop-up: things that stand up, doors
});
Object.assign(TOK, {
  "hit-stop": "40–80 ms: the clock holds, input does not", "cam-lean": "scale 1.045 about the track, 1140 ms", "cam-pan": "ease-in-out 460–600 ms, pulls out 4–6% mid-move",
  "cam-drop": "844 px down the table, pulls out 8%, 560 ms", "cam-pull": "out to 0.5, then in to the night board", "persp": "900–1200 px, per element", "stagger-stand": "40 ms",
  "lift-card": "12 px, scale 1.04", "dist-arc": "26–70 px of height", "page-turn": "rotateY 0 to −180 about the spine, 240 ms",
});
if (!HAPN.includes("thud")) HAPN.push("thud");

/* ── maths ─────────────────────────────────────────────────────────── */
const E = { out: bez(.33, 1, .68, 1), in: bez(.32, 0, .67, 0), inout: bez(.37, 0, .63, 1), lin: (t) => t, fall: bez(.2, .6, .4, 1) };
const f2 = (n) => Math.round(n * 100) / 100;
const q01 = (t, a, d) => clamp((t - a) / d, 0, 1);
const spx = (name, t) => (t <= 0 ? 0 : SP(name).x(t));
const sinB = (x) => Math.max(0, Math.sin(Math.PI * clamp(x, 0, 1)));
const jolt = (t, amp, tau = 90, per = 38) => (t <= 0 ? 0 : amp * Math.exp(-t / tau) * Math.sin(t / per));
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function sampleFn(dur, fn, step = 12) { const n = Math.max(2, Math.ceil(dur / step)), out = []; for (let i = 0; i <= n; i++) out.push({ ...fn(i / n), offset: i / n }); return out; }
const tr3 = (x, y, o = {}) => `translate3d(${f2(x)}px,${f2(y)}px,0)${o.persp ? ` perspective(${o.persp}px)` : ""}${o.rx ? ` rotateX(${f2(o.rx)}deg)` : ""}${o.ry ? ` rotateY(${f2(o.ry)}deg)` : ""}${o.rz ? ` rotate(${f2(o.rz)}deg)` : ""}${o.sx !== undefined ? ` scale(${f2(o.sx * 1000) / 1000},${f2((o.sy ?? o.sx) * 1000) / 1000})` : ""}`;
/** Camera: world point (wx, wy) appears at screen point (px, py) at zoom k. */
const cam = (wx, wy, k = 1, px = 195, py = 422) => `translate(${f2(px - wx * k)}px,${f2(py - wy * k)}px) scale(${f2(k * 1000) / 1000})`;
const H = (s) => { const t = document.createElement("template"); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const mkEl = (cls, html = "", st = "") => { const e = document.createElement("div"); e.className = cls; if (html) e.innerHTML = html; if (st) e.style.cssText = st; return e; };
/** Rect of el in the 390 px space of a region (or of the phone). Measure before any clip is mounted. */
function lr(el, ref) { const a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(), k = b.width / 390; const r = { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k }; r.cx = r.x + r.w / 2; r.cy = r.y + r.h / 2; return r; }

/* ── TClip: the Table's clock (one master clock, plus hit-stop and two-way events) ──
 * Same contract as effects.js's Clip (mount, seek, play, reset, timeline, hp, pr, end), so a Card can drive it.
 * Adds: curve() (a sampled track), freeze() (hit-stop: the clock holds for real ms), events with an `off` so scrubbing
 * backwards restores the DOM, playTo() (run to a time, then call back: the failed write), and rmAt: under Reduce Motion
 * everything resolves at 1 ms, so a card shows its starting state until it is played. */
class TClip {
  constructor(rmMode) { this.rm = !!rmMode; this.rmMode = rmMode; this.rmAt = 1; this.tr = []; this.pr = []; this.ev = []; this.hp = []; this.fz = []; this.mk = []; this.total = 0; this.end = 0; this.T = 0; this.anims = []; this.raf = 0; this.live = false; this.frozenUntil = 0; this.skipHap = []; this.until = null; }
  _t(at, dur, beat) { this.total = Math.max(this.total, at + (beat ?? dur)); this.end = Math.max(this.end, at + dur); }
  anim(el, at, dur, kf, o = {}) {
    if (!el) return this;
    if (this.rm) {
      if (o.skipRM) return this;
      if (o.decor) { this.tr.push({ el, at: this.rmAt, dur: 0.01, kf: [{ visibility: "hidden" }, { visibility: "hidden" }], o: { fwd: true } }); return this; }
      if (!o.keep) {
        const l = { ...kf[kf.length - 1] }; delete l.offset;
        if (this.rmMode === "fade" && kf[0].opacity !== undefined && +kf[0].opacity === 0 && +(l.opacity ?? 1) === 1) { kf = [{ ...l, opacity: 0 }, { ...l, opacity: 1 }]; at = this.rmAt; dur = 100; o = { ...o, ease: EASE.out, beatDur: 100, tok: "Fade 100 ms" }; }
        else { kf = [l, { ...l }]; at = this.rmAt; dur = 0.01; o = { ...o, beatDur: 0, ease: "linear", tok: "Snap", fwd: true }; }
      }
    }
    if (o.decor && !o.fwd) o = { ...o, fwd: true };
    this.tr.push({ el, at, dur, kf, o }); this._t(at, dur, o.beatDur); return this;
  }
  spring(el, at, name, fn, o = {}) {
    if (this.rm && !o.keep) return this.anim(el, at, 1, [fn(0), fn(1)], o);
    const sp = SP(name); return this.anim(el, at, sp.tail, sampleSpring(sp, fn), { ...o, beatDur: sp.settle, tok: o.tok || "spring-" + name });
  }
  curve(el, at, dur, fn, o = {}) { return this.anim(el, at, dur, sampleFn(dur, fn), { ...o, ease: "linear" }); }
  /** A track on absolute time from `at` to `end`: fn(t ms) -> style. */
  abs(el, at, end, fn, o = {}) { return this.curve(el, at, end - at, (q) => fn(at + q * (end - at)), o); }
  event(at, on, off, o = {}) { if (this.rm) { if (o.skipRM) return this; at = Math.min(at, this.rmAt); } this.ev.push({ at, on, off, state: false }); return this; }
  haptic(name, at) {
    if (this.rm) { if (/^(tick|thud)/.test(name) || this.hp.some((h) => h.name === name)) return this; at = Math.min(at, 100); }
    this.hp.push({ name, at, fired: false }); this._t(at, 0); return this;
  }
  freeze(at, dur) { if (this.rm) return this; this.fz.push({ at, dur, done: false }); this.mk.push({ label: "hit-stop: the whole table holds", at, end: at + 1, tok: `hit-stop ${dur} ms (real time)`, kind: "freeze" }); return this; }
  mark(label, at, dur, tok, kind) { if (this.rm) return this; this.mk.push({ label, at, end: at + dur, tok, kind }); this._t(at, dur); return this; }   // under Reduce Motion the beats are gone, so are their marks
  timeline() {
    const m = new Map();
    for (const t of [...this.tr, ...this.pr]) { const o = t.o; if (!o.label) continue; const e = t.at + (o.beatDur ?? t.dur), b = m.get(o.label); if (b) { b.at = Math.min(b.at, t.at); b.end = Math.max(b.end, e); } else m.set(o.label, { label: o.label, at: Math.max(0, t.at), end: Math.max(e, 0), tok: o.tok, kind: o.kind }); }
    this.mk.forEach((k, i) => m.set("#" + i, { ...k }));
    return { total: this.total, beats: [...m.values()].sort((a, b) => a.at - b.at || a.end - b.end), haps: this.hp.map((h) => ({ name: h.name, at: h.at })) };
  }
  mount() {
    this.anims = this.tr.map((t) => {
      const later = t.o.fwd || this.tr.some((u) => u !== t && u.el === t.el && u.at < t.at);   // a later track on the same element must not fill backwards over an earlier one
      const a = t.el.animate(t.kf, { duration: t.dur, delay: t.at, easing: t.o.ease || "linear", fill: later ? "forwards" : "both" }); a.pause(); return a;
    });
    this.seek(0); return this;
  }
  unmount() { this.stop(); this.anims.forEach((a) => a.cancel()); this.anims = []; }
  /** Keep what the eye saw and drop the animations (the click-through chains clips on the same DOM). */
  settle() { this.stop(); for (const a of this.anims) { try { a.commitStyles(); } catch (_) {} a.cancel(); } this.anims = []; }
  seek(T) {
    T = Math.max(0, T); const back = T < this.T; this.T = T;
    for (const a of this.anims) a.currentTime = T;
    for (const p of this.pr) { const q = clamp((T - p.at) / p.dur, 0, 1); if (q !== p.q) { p.q = q; p.fn(p.ease(q)); } }
    const evs = back ? [...this.ev].reverse() : this.ev;
    for (const e of evs) { const w = T >= e.at; if (w !== e.state) { e.state = w; if (w) e.on && e.on(); else e.off && e.off(); } }
    this.onTick && this.onTick(T);
  }
  _fire(a, b) { for (const h of this.hp) if (!h.fired && h.at > a && h.at <= b) { h.fired = true; this.onHaptic && this.onHaptic(h.name, h.at); } }
  play(from = 0) {
    this.stop(); this.live = true; this.seek(from); this._fire(from > 0 ? from - 0.5 : -1, from);
    let prev = performance.now();
    const step = (now) => {
      const real = now - prev; prev = now;
      if (this.frozenUntil > now) { this.raf = requestAnimationFrame(step); return; }       // hit-stop: nothing moves
      const a = this.T; let T = a + real * S.speed;
      const f = this.fz.find((z) => !z.done && a < z.at && T >= z.at);
      if (f) { f.done = true; T = f.at; this.frozenUntil = now + f.dur * kk(); }
      if (this.until !== null && T >= this.until) { T = this.until; this._fire(a, T); this.seek(T); this.stop(); const d = this.untilDone; this.until = null; d && d(); return; }
      this._fire(a, T); this.seek(T);
      if (T >= this.end && !this.fz.some((z) => !z.done)) return this.finish(false);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  playTo(until, done) { this.until = until; this.untilDone = done; this.play(0); }
  /** Run the clock backwards from where it is to `to` (a failed write sets the card back down). */
  rewind(to, dur, done) {
    this.stop(); const T0 = this.T, s0 = performance.now(); this.live = true;
    const step = (now) => { const q = clamp((now - s0) / (dur * kk()), 0, 1); this.seek(lerp(T0, to, E.inout(q))); if (q < 1) this.raf = requestAnimationFrame(step); else { this.live = false; done && done(); } };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); this.live = false; }
  /** Snap to the end state. A skip fires the pending peak haptic named in skipHap, once. */
  finish(skip) {
    const was = this.live; this.stop(); this.frozenUntil = 0; this.until = null;
    if (skip && was) for (const n of this.skipHap) { const h = this.hp.find((x) => x.name === n && !x.fired); if (h) { h.fired = true; this.onHaptic && this.onHaptic(n, h.at); break; } }
    this.fz.forEach((z) => (z.done = true)); this.hp.forEach((h) => (h.fired = true));
    this.seek(this.end); this.onEnd && this.onEnd(!!skip);
  }
  reset() { this.stop(); this.frozenUntil = 0; this.until = null; this.hp.forEach((h) => (h.fired = false)); this.fz.forEach((z) => (z.done = false)); this.pr.forEach((p) => (p.q = NaN)); this.seek(0); }
}
/** A clip wired to a catalogue card: haptics flash on the card's badge and strip, the playhead follows. */
const tclip = (x, mode = "fade") => { const c = new TClip(S.rm ? mode : null); c.onHaptic = (n, at) => x.card.hap(n, at); c.onTick = (T) => x.card.strip.set(T); return c; };
/** Replay a card from scratch: remount (so live side effects are gone) and play. */
const fresh = (x) => () => { const card = x.card; card.mount(); card.el.classList.add("live"); card.played = true; card.clip && card.clip.play(0); };

/* ── the stage: a phone whose content is a table seen from above ───── */
const SC = 304 / 390;          // the catalogue's phone column is 304 px wide
class Stage {
  constructor(host, o = {}) {
    host.innerHTML = `<div class="tx tstage" style="--s:${SC}"><div class="tphone phone ${o.tabs ? "tabs" : ""}"><div class="dusk"></div><div class="world"></div><div class="tfx"></div><div class="hud-top"></div><div class="hud-foot"></div><div class="hud-tabs"></div></div></div>`;
    this.host = host; this.regs = {}; this.o = {};
    this.phone = $(".tphone", host); this.world = $(".world", host); this.fx = $(".tfx", host); this.dusk = $(".dusk", host);
    this.top = $(".hud-top", host); this.foot = $(".hud-foot", host); this.tabs = $(".hud-tabs", host);
    if (o.tabs) this.setTabs(o.tabs);
    this.setCam(195, 422, 1);
  }
  setCam(wx, wy, k = 1) { this.world.style.transform = cam(wx, wy, k); }
  region(name, x, y, html, cls = "") {
    const r = H(`<section class="region ${cls}" data-region="${name}" style="left:${x}px;top:${y}px"><div class="body">${html}</div><div class="rfx"></div></section>`);
    r.ox = x; r.oy = y; this.world.appendChild(r); this.regs[name] = r; return r;
  }
  setFoot(label, hue = "indigo", cls = "") { this.foot.innerHTML = btn(label, hue, cls); this.cta = $(".btn", this.foot); return this.cta; }
  setTabs(which) { this.tabs.innerHTML = which ? tabbar(which) : ""; this.phone.classList.toggle("tabs", !!which); }
}
const setFootLabel = (st, label, hue) => { const s = $(".face > span:last-child", st.cta); if (s) s.textContent = label; if (hue) st.cta.className = st.cta.className.replace(/hue-\w+/, "hue-" + hue); };

/* ── Today on the table ─────────────────────────────────────────────── */
const DAY = { day: 8, streak: 6, kept: 7, left: 12 };
const num = (n) => `<span class="troll"><span class="trl" data-roll>${n}</span></span>`;
const deckHTML = (n) => `<div class="deck" data-deck>${[3, 2, 1, 0].map((i) => `<i class="dk" data-dk="${i}" style="--i:${i}"><span class="dkmark">${icon("pair")}</span></i>`).join("")}<span class="dkcount" aria-label="${n} cards left in the deck"><b>${n}</b></span></div>`;
const backHTML = () => `<div class="cardback" aria-hidden="true"><span class="dkmark big">${icon("pair")}</span></div>`;
const cardHTML = (dim) => `<div class="nt"><div class="pivot">${backHTML()}${dealtCard(dim, ACTION)}</div></div>`;
function todayHTML(o) {
  const sk = o.streak || 1;
  let m = masthead(o.day, sk, trackV2(o.day, !!o.doneToday));
  m = m.replace(`<b>${sk}</b>`, `<b>${num(o.streak)}</b>`);
  if (!o.streak) m = m.replace('class="ledge soft bordered', 'style="opacity:0" class="ledge soft bordered');
  const slot = o.card === false ? (o.slotHTML || "") : cardHTML(o.dim || S.dim) + `<div class="cshadow"></div>`;
  return `<div class="mast" data-mast>${m}</div><div class="cardslot" data-slot>${slot}</div>`;
}
function addToday(st, o = {}, x = 0, y = 0) {
  const oo = { ...DAY, ...o };
  const reg = st.region("today", x, y, todayHTML(oo), "r-today");
  if (!oo.noDeck) reg.insertAdjacentHTML("afterbegin", deckHTML(oo.deckN ?? oo.left));
  st.o = { ...st.o, ...oo }; st.reg = reg; return reg;
}
function mkToday(host, o = {}) { const st = new Stage(host, { tabs: "today" }); addToday(st, o); st.setFoot(o.footLabel || "Mark as done", "green"); return st; }
function measure(st) {
  const reg = st.reg, q = (s) => $(s, reg);
  const tiles = $$(".wt > *", reg), today = $(".tile-piece.today", reg);
  const m = { slot: lr(q("[data-slot]"), reg), card: lr(q(".pivot"), reg), tiles: tiles.map((t) => lr(t, reg)), today: lr(today, reg), wt: lr(q(".wt"), reg),
    streak: q(".streak") && lr(q(".streak"), reg), deck: { x: 349, y: -62 } };
  m.els = { pivot: q(".pivot"), nt: q(".nt"), shadow: q(".cshadow"), slot: q("[data-slot]"), tiles, today, wt: q(".wt"), numeral: q(".t-numeral"), streak: q(".streak"), deck: q("[data-deck]"), dk: $$(".dk", reg), rfx: q(".rfx") };
  return m;
}

/* ── 1. deal-in: the Table's deal ─────────────────────────────────────
 * Wind-up at the deck, an arc with perspective tilt and a flip, a lift (the shadow separates), contact, settle; the
 * neighbours on the same table feel it. P separates "drawn from the top" (daily) from "dealt from the stack". */
const DEAL = {
  calm: { wind: 90, flight: 340, arc: 26, sway: 2, tilt: 8, lift: 0.04, flipBy: 0.6, squash: 0.012, press: 1.5, rock: 0.4, nudge: 1.5, numeral: 0, ring: false },
  bold: { wind: 150, flight: 470, arc: 70, sway: 7, tilt: 22, lift: 0.1, flipBy: 0.72, squash: 0.03, press: 3, rock: 1.1, nudge: 3, numeral: 2, ring: true },
};
const QDEAL = { wind: 80, flight: 400, arc: 40, sway: 4, tilt: 14, lift: 0.06, flipBy: 0.62, squash: 0.014, press: 2, rock: 0.5, nudge: 0, numeral: 0, ring: false };
function dealClip(c, st, m, P, at0 = 0, o = {}) {
  const el = m.els, C = m.card, D = m.deck;
  const dx0 = D.x - C.cx, dy0 = D.y - C.cy, tc = at0 + P.wind + P.flight;        // tc = contact
  const S0 = { x: 0.43, y: 0.63 };
  const pose = (t) => {
    if (t <= P.wind) { const w = E.out(t / P.wind); return { x: dx0 + 7 * w, y: dy0 - 9 * w, rz: 9 + 5 * w, sx: S0.x * (1 + 0.04 * w), sy: S0.y * (1 + 0.04 * w), ry: 180, rx: 0, lift: 0.15 * w }; }
    const q = clamp((t - P.wind) / P.flight, 0, 1), u = bez(.3, .55, .25, 1)(q), air = Math.sin(Math.PI * q), up = Math.sin(Math.PI * Math.pow(q, 0.8));
    return { x: lerp(dx0 + 7, 0, u), y: lerp(dy0 - 9, 0, u) - P.arc * air, rz: lerp(14, 0, u) - P.sway * air, rx: P.tilt * air, ry: 180 * (1 - E.inout(clamp(q / P.flipBy, 0, 1))),
      sx: lerp(S0.x * 1.04, 1, u) * (1 + P.lift * up), sy: lerp(S0.y * 1.04, 1, u) * (1 + P.lift * up), lift: up };
  };
  const rest = (t) => { const d = 1 - SP("thud").x(t), w = 1 - SP("wobble").x(Math.max(0, t - 40)); return { x: 0, y: P.press * d, rz: P.rock * w * Math.cos(t / 55), sx: 1 + P.squash * d, sy: 1 - P.squash * 1.5 * d, ry: 0, rx: 0, lift: 0 }; };
  const dur = tc + 520 - at0, frame = (t) => (at0 + t < tc ? pose(t) : rest(at0 + t - tc));
  c.curve(el.pivot, at0, dur, (q) => { const p = frame(q * dur); return { transform: tr3(p.x, p.y, { persp: 1100, rx: p.rx, ry: p.ry, rz: p.rz, sx: p.sx, sy: p.sy }) }; }, { label: o.label || "card: wind-up, arc and flip, contact, settle", tok: `${P.wind} + ${P.flight} ms · arc ${P.arc} px · tilt ${P.tilt}°`, kind: "fly", beatDur: tc + 300 - at0 });
  c.curve(el.shadow, at0, dur, (q) => { const p = frame(q * dur), air = p.lift ?? 0;
    return { transform: tr3(p.x + 14 * air, p.y + 6 + 30 * air, { sx: p.sx * (1 - 0.06 * air), sy: p.sy * (1 - 0.1 * air) }), opacity: f2(lerp(0.22, 0.09, air) * (q * dur > P.wind - 10 ? 1 : 0.3)), filter: `blur(${f2(5 + 22 * air)}px)` }; }, {});
  if (el.dk && el.dk[0]) {
    const top = el.dk[0];
    c.event(at0, () => (top.style.visibility = "hidden"), () => (top.style.visibility = ""));
    c.event(tc + 40, () => (top.style.visibility = ""), () => (top.style.visibility = "hidden"));     // the next card is already on top of the stack
  }
  if (el.deck) {
    c.spring(el.deck, at0 + P.wind, "pop", (x) => ({ transform: `translate(${f2(-6 * (1 - x))}px,${f2(8 * (1 - x))}px) rotate(9deg)` }), { label: "deck: the stack gives, the count ticks", tok: "spring-pop" });
    const cnt = $(".dkcount b", el.deck), n1 = st.o.left;
    if (cnt) c.event(at0 + P.wind + 60, () => (cnt.textContent = n1), () => (cnt.textContent = n1 + 1));
  }
  if (P.nudge) m.els.tiles.forEach((t, i) => { const lag = (Math.abs(m.tiles[i].cx - C.cx) / 60) * 26;
    c.curve(t, tc + lag, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, -P.nudge, 80, 34))}px)` }), { label: "week track: tiles hop, nearest first", tok: `jolt ${P.nudge} px, 26 ms apart` }); });
  if (P.numeral && el.numeral) c.curve(el.numeral, tc + 40, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, P.numeral, 80, 40))}px)` }), { label: "masthead: numeral nudges", tok: `jolt ${P.numeral} px` });
  if (P.ring) { const ring = mkEl("ring dust", "", "left:0;right:0;top:0;bottom:8px;border-radius:24px"); el.slot.appendChild(ring);
    c.curve(ring, tc, 460, (q) => ({ transform: `scale(${f2(lerp(1, 1.16, E.out(q)))},${f2(lerp(1, 1.2, E.out(q)))})`, opacity: f2(0.5 * (1 - E.out(q))) }), { label: "table ripple under the card", tok: "ease-out 460", decor: true }); }
  if (P.ring) c.haptic("thud", tc);
  return { tc, end: tc + 520 };
}
/** "The card notices you": a touch tilts it toward the finger, once, and it springs back. Never on idle. */
function bindNotice(m, hap) {
  const nt = m.els.nt; if (!nt) return; let rel = null;
  const aim = (e) => { const r = nt.getBoundingClientRect(), nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    nt.style.transition = `transform ${90 * kk()}ms cubic-bezier(.33,1,.68,1)`; nt.style.transform = S.rm ? "" : `perspective(900px) rotateX(${f2(-ny * 5)}deg) rotateY(${f2(nx * 6)}deg) scale(.985)`; };
  nt.addEventListener("pointerdown", (e) => { if (rel) rel.cancel(); rel = null; hap("tap"); aim(e); });
  nt.addEventListener("pointermove", (e) => { if (e.buttons) aim(e); });
  const up = () => { if (!nt.style.transform) return; const from = nt.style.transform; nt.style.transition = ""; nt.style.transform = ""; if (!S.rm) rel = nt.animate([{ transform: from }, { transform: "none" }], { duration: 380 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); };
  nt.addEventListener("pointerup", up); nt.addEventListener("pointerleave", up); nt.addEventListener("pointercancel", up);
}

/* ── objects that only exist during the commit and the celebration ──── */
function extras(st, m) {
  const reg = st.reg, rfx = m.els.rfx, x = { dim: S.dim };
  const F = lr($(".face", m.els.today), reg); m.F = F;
  x.kept = H(tile(st.o.day, "kept")); x.kept.style.display = "none"; x.kept.style.transformOrigin = "50% 100%"; m.els.today.after(x.kept);
  x.shock = mkEl("ring shock", "", `left:${F.cx}px;top:${F.cy}px;width:${F.w}px;height:${F.h}px;margin:${-F.h / 2}px 0 0 ${-F.w / 2}px;opacity:0`); rfx.appendChild(x.shock);
  // the stamp: a mint face pressed onto the card, an ink ring on the table, the footprint the card leaves
  x.mint = mkEl("mintface", `<span>${icon("check")}</span>`); m.els.pivot.appendChild(x.mint); x.check = $("span", x.mint);
  x.ink = mkEl("inkring"); m.els.slot.appendChild(x.ink);
  x.fprint = mkEl("fprint"); m.els.slot.appendChild(x.fprint);
  // the plaque (copy + counters) and the reflection pills are dealt into the slot the card left
  const kept = st.o.kept, week = ((st.o.day - 1) % 5) + 1;
  x.box = mkEl("celbox", `<div class="plaque card-flat"><div class="stack g4"><div class="t-heading" data-ptitle>Another day kept</div><div class="t-body muted" data-psub>That's one more day of showing up for them.</div></div>
      <div class="cnts"><div class="cnt" data-c="kept"><span class="t-caption muted">Days kept</span><b>${num(kept)}<small> of 20</small></b></div><div class="cnt" data-c="week"><span class="t-caption muted">This week</span><b>${num(week - 1)}<small> of 5</small></b></div></div></div>
    <div class="refl"><span class="t-overline muted">How did that feel?</span><div class="rpills">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`);
  m.els.slot.appendChild(x.box);
  x.plaque = $(".plaque", x.box); x.refl = $(".refl", x.box); x.pills = $$(".pill", x.box); x.cKept = $('[data-c="kept"]', x.box); x.cWeek = $('[data-c="week"]', x.box);
  m.P = lr(x.plaque, reg); m.cKept = lr(x.cKept, reg); m.cWeek = lr(x.cWeek, reg);
  x.plaque.style.opacity = 0; x.refl.style.opacity = 0;
  x.last = { kept, week };
  m.x = x; return x;
}
const hopTiles = (c, m, at, amp = 3, lagPer = 28, label = "week track: tiles hop") => {
  const F = m.F; m.els.tiles.forEach((t, i) => { if (t === m.els.today) return; const d = Math.abs(m.tiles[i].cx - F.cx) / 60;
    c.curve(t, at + d * lagPer, 340, (q) => ({ transform: `translateY(${f2(jolt(q * 340, amp, 80, 34))}px)` }), { label, tok: `jolt ${Math.abs(amp)} px, ${lagPer} ms apart` }); });
};

/* ── 2. mark-done-commit: the stamp ─────────
 * One tap. The card lifts a hair (press frame), slams flat into the table and turns mint (hit-stop 70, an ink ring
 * spreads, the table dips), and holds there, pressed, while the write is pending. When the write resolves it is tossed
 * onto today's tile on one arc, shrinking to the tile (its shadow separates in the air), and lands: the tile presses
 * in (second hit-stop), turns mint, rings. The landing is T0 of celebrate-action. A failed write sets the card back. */
function stampClip(c, st, m, x, o = {}) {
  const el = m.els, C = m.card, F = m.F, WRITE = o.write ?? 700, FL = WRITE, LAND = FL + 310, END = LAND + 520;
  const dx = F.cx - C.cx, dy = F.cy - C.cy, sx = F.w / C.w, sy = F.h / C.h;
  const pose = (t) => {
    const l = E.out(q01(t, 0, 110)), s = E.in(q01(t, 110, 60)), p = E.inout(q01(t, FL, LAND - FL)), arc = Math.sin(Math.PI * p);
    const th = t >= 170 && t < FL ? 1 - SP("thud").x(t - 170) : 0;
    const sc = 1 + 0.04 * l - 0.075 * s;
    return { x: dx * p, y: -12 * l + 16 * s + 3 * th + dy * p - 70 * arc, gy: 4 * s + dy * p, rx: 38 * arc, sx: lerp(sc, sx, p), sy: lerp(sc, sy, p), air: Math.max(0.35 * l * (1 - s), arc), p };
  };
  c.abs(el.pivot, 0, LAND + 1, (t) => { const p = pose(t); return { transform: tr3(p.x, p.y, { persp: 900, rx: p.rx, sx: p.sx, sy: p.sy }), opacity: t >= LAND ? 0 : 1 }; }, {});
  c.abs(el.shadow, 0, LAND + 1, (t) => { const p = pose(t); return { transform: tr3(p.x + 14 * p.air, p.gy + 6 + 26 * p.air, { sx: p.sx * (1 - 0.06 * p.air), sy: p.sy * (1 - 0.1 * p.air) }), opacity: t >= LAND ? 0 : f2(lerp(0.18, 0.07, p.air)), filter: `blur(${f2(5 + 20 * p.air)}px)` }; }, {});
  c.mark("press frame: the card lifts a hair", 0, 110, "lift-card 12 px, 1.04", "ant");
  c.mark("slams flat into the table", 110, 60, "ease-in, scale .965", "hit");
  // contact: mint face, check, ink ring on the table, the masthead and track dip
  c.abs(x.mint, 170, 290, (t) => ({ opacity: f2(q01(t, 170, 110)) }), { label: "the face turns mint, the check pops", tok: "dur-fast, spring-pop", kind: "mint" });
  c.spring(x.check, 200, "pop", (v) => ({ transform: `scale(${f2(v)})` }), { label: "the face turns mint, the check pops", tok: "spring-pop" });
  c.abs(x.ink, 170, 510, (t) => { const p = q01(t, 170, 340); return { opacity: f2(0.9 * (1 - p)), transform: `scale(${f2(1 + 0.09 * E.out(p))})` }; }, { label: "ink ring spreads on the table", tok: "ease-out 340", decor: true });
  c.freeze(170, 70);
  hopTiles(c, m, 170, 3, 22, "the table dips: track, numeral, streak");
  if (el.numeral) c.curve(el.numeral, 175, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, 3, 80, 40))}px)` }), { label: "the table dips: track, numeral, streak" });
  if (el.streak) c.curve(el.streak, 185, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, 2, 80, 40))}px)` }), {});
  // the write: the button shows a spinner after delay-spinner; the card stays pressed and mint until it resolves
  const b = st.cta;
  c.event(150, () => b.classList.add("loading"), () => b.classList.remove("loading"));
  c.mark("write pending: the card stays pressed, mint", 300, WRITE - 300, "delay-spinner 150, then button-loading", "wait");
  c.event(LAND, () => b.classList.remove("loading"), () => b.classList.add("loading"));
  // the toss: onto today's tile, shrinking to it; the footprint shows where it was
  c.mark("tossed onto today's tile: one arc, shrinks to the tile", FL, LAND - FL, "ease-in-out, 70 px arc, rotateX 38° at the apex", "fly");
  c.abs(x.fprint, FL, FL + 120, (t) => ({ opacity: f2(q01(t, FL, 120)) }), { label: "the footprint the card leaves", tok: "dur-fast" });
  // landing: the tile presses in, the table holds, it releases mint with a ring
  c.event(LAND, () => { el.today.style.display = "none"; x.kept.style.display = ""; }, () => { el.today.style.display = ""; x.kept.style.display = "none"; });
  c.abs(x.kept, LAND, END, (t) => ({ transform: `scale(${f2(t < LAND + 70 ? 0.86 : 0.86 + 0.14 * spx("pop", t - LAND - 70))})` }), { label: "lands: the tile presses in, holds, releases mint", tok: "press-in .86, spring-pop", kind: "mint" });
  c.freeze(LAND, 70);
  c.abs(x.shock, LAND + 1, LAND + 470, (t) => { const p = q01(t, LAND + 1, 460); return { transform: `scale(${f2(lerp(1, 2.6, E.out(p)))})`, opacity: f2(0.75 * (1 - E.out(p))) }; }, { label: "mint ring on the table", tok: "ring-burst", decor: true });
  hopTiles(c, m, LAND + 1, -2, 26);
  c.haptic("press", 0); c.haptic("thud", 170);
  if (o.t0) c.haptic("success", LAND);
  c.mark(o.t0 ? "T0 of celebrate-action (the write resolved and the card landed)" : "landing", LAND, 0, "");
  return { WRITE, LAND, END };
}

/* ── 3. celebrate-action: the Table's cascade (T0 = the landing) ─────── */
const BURST = { presence: "rings", expression: "fan", initiative: "shoot", resilience: "heavy", curiosity: "spiral", reliability: "rows" };
function burstClip(c, m, at, dim) {
  const F = m.F, kind = BURST[dim.id], rnd = seeded(dim.id.length * 977 + 13), rfx = m.els.rfx, cls = `dim-${dim.id}`;
  const mk = (shape, w, h, bg) => { const e = mkEl(`bp ${cls} ${shape}`, "", `width:${w}px;height:${h || w}px;margin:${-(h || w) / 2}px 0 0 ${-w / 2}px;left:${F.cx}px;top:${F.cy}px;${bg ? "background:" + bg : ""};opacity:0`); rfx.appendChild(e); return e; };
  const col = (i) => ["var(--d-face)", "var(--d-figure)", "var(--green-face)"][i % 3];
  const L = { label: `burst: the ${dim.name} figures leave the tile`, decor: true };
  if (kind === "rings") {
    [0, 1, 2].forEach((i) => { const e = mk("ringp", 40); e.style.borderColor = i === 1 ? "var(--d-figure)" : "var(--d-face)"; c.curve(e, at + 40 + i * 120, 620, (q) => ({ transform: `scale(${f2(lerp(0.3, 4.4, E.out(q)))})`, opacity: f2(0.9 * (1 - q) * Math.min(1, q * 8)) }), { ...L, tok: "rings out, 120 ms apart" }); });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, e = mk("dotp", 12, 12, col(i)), v = 0.16 + rnd() * 0.1; c.curve(e, at + 60, 620, (q) => ({ transform: `translate(${f2(Math.cos(a) * v * q * 620)}px,${f2(Math.sin(a) * v * q * 620)}px) scale(${f2(Math.sin(Math.PI * q))})`, opacity: 1 }), { decor: true }); }
  } else if (kind === "fan") {
    for (let i = 0; i < 12; i++) { const a = (-165 + (i / 11) * 150) * Math.PI / 180, v = 0.5 + rnd() * 0.3, e = mk("pillp", 14, 30, col(i)), D = 760;
      c.curve(e, at + 20 + (i % 3) * 20, D, (q) => { const t = q * D; return { transform: `translate(${f2(Math.cos(a) * v * t)}px,${f2(Math.sin(a) * v * t + 0.0009 * t * t)}px) rotate(${f2(a * 57.3 + 90)}deg) scale(${f2(Math.min(1, q * 9) * (1 - Math.pow(q, 3)))})`, opacity: 1 }; }, { ...L, tok: "a fan of 12, low gravity" }); }
  } else if (kind === "shoot") {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + rnd() * 0.2, v = 0.7 + rnd() * 0.5, e = mk("bolt", 6, 26 + rnd() * 14, col(i)), D = 460;
      c.curve(e, at, D, (q) => { const t = q * D, r = v * t * (1 - 0.35 * q); return { transform: `translate(${f2(Math.cos(a) * r)}px,${f2(Math.sin(a) * r)}px) rotate(${f2(a * 57.3 + 90)}deg) scaleY(${f2(1 - q * 0.8)})`, opacity: f2(Math.min(1, q * 12) * (1 - Math.pow(q, 2.2))) }; }, { ...L, tok: "14 straight lines, no gravity" }); }
  } else if (kind === "heavy") {
    for (let i = 0; i < 14; i++) { const a = (-150 + rnd() * 120) * Math.PI / 180, v = 0.35 + rnd() * 0.3, sz = 12 + rnd() * 12, e = mk(i % 2 ? "sqp" : "dotp", sz, sz, col(i)), D = 820, floor = 150 + rnd() * 30;
      c.curve(e, at + (i % 4) * 14, D, (q) => { const t = q * D; let y = Math.sin(a) * v * t + 0.0016 * t * t; if (y > floor) y = floor - Math.abs(Math.sin(t / 58)) * 18 * Math.exp(-(t - 360) / 200); return { transform: `translate(${f2(Math.cos(a) * v * t)}px,${f2(y)}px) rotate(${f2(t * 0.3)}deg) scale(${f2(Math.min(1, q * 10) * (1 - Math.pow(q, 4)))})`, opacity: 1 }; }, { ...L, tok: "14 pieces fall and bounce once" }); }
  } else if (kind === "spiral") {
    for (let i = 0; i < 14; i++) { const a0 = (i / 14) * 6.283, v = 0.13 + (i % 4) * 0.04, sz = 9 + (i % 3) * 3, e = mk("dotp", sz, sz, col(i)), D = 760;
      c.curve(e, at + i * 12, D, (q) => { const t = q * D, a = a0 + t * 0.0058, r = v * t; return { transform: `translate(${f2(Math.cos(a) * r)}px,${f2(Math.sin(a) * r)}px) scale(${f2(Math.sin(Math.PI * Math.pow(q, 0.8)))})`, opacity: 1 }; }, { ...L, tok: "14 dots spiral outward" }); }
  } else {
    for (let i = 0; i < 12; i++) { const cl = i % 6, row = Math.floor(i / 6), e = mk("sqp", 16, 16, col(i)), tx = (cl - 2.5) * 30, ty = -36 - row * 26, D = 720;
      c.curve(e, at + 20 + cl * 36 + row * 60, D, (q) => { const t = q * D, fall = Math.min(1, t / 240), y = lerp(-170, ty, E.in(fall)) + (t > 240 ? -Math.abs(Math.sin((t - 240) / 52)) * 10 * Math.exp(-(t - 240) / 140) : 0); return { transform: `translate(${f2(tx)}px,${f2(y)}px) scale(${f2(Math.min(1, q * 14) * (1 - Math.pow(q, 5)))})`, opacity: 1 }; }, { ...L, tok: "12 squares drop into two tidy rows" }); }
  }
}
function chipClip(c, m, from, to, tArr, i, n, colour) {
  const FLT = 330, dep = tArr - FLT - (n - 1 - i) * 34, e = mkEl("tchip", "", `left:0;top:0;background:${colour}`); m.els.rfx.appendChild(e);
  const mx = (from.x + to.x) / 2 - 36 * (i % 2 ? 1 : -1) + (i - 1.5) * 8, my = Math.min(from.y, to.y) - 40 - (i % 2) * 22;
  c.curve(e, dep, FLT, (q) => { const u = E.inout(q), a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
    return { transform: `translate(${f2(a * from.x + b * mx + d * to.x)}px,${f2(a * from.y + b * my + d * to.y)}px) translate(-50%,-50%) scale(${f2(Math.min(1, q * 8) * lerp(1, 0.6, q))})`, opacity: f2(Math.min(1, q * 10) * (q > 0.93 ? (1 - q) / 0.07 : 1)) }; },
    { label: "chips fly into the counters", tok: "bezier arc 330 ms, 34 ms apart", decor: true });
}
function rollTrack(c, holder, at, from, to) {
  const r = $(".troll", holder), rl = $("[data-roll]", holder); if (!r || !rl) return;
  rl.textContent = from; const nw = document.createElement("span"); nw.className = "trl"; nw.textContent = to; r.appendChild(nw);
  c.curve(rl, at, 220, (q) => ({ transform: `translateY(${f2(-E.inout(q) * 100)}%)` }), {});
  c.curve(nw, at, 220, (q) => ({ transform: `translateY(${f2(-E.inout(q) * 100)}%)` }), {});
}
function counters(c, st, m, x) {
  const F = m.F, from = { x: F.cx, y: F.cy };
  const kinds = [["week", m.cWeek, x.cWeek, 560, 1, x.last.week - 1, x.last.week], ["streak", m.streak, m.els.streak, 650, 2, st.o.streak, st.o.streak + 1], ["kept", m.cKept, x.cKept, 740, 3, st.o.kept, st.o.kept + 1]];
  kinds.forEach(([name, r, holder, tArr, step, a, b]) => {
    if (!r || !holder) return;
    const to = { x: r.x + (name === "streak" ? 34 : 30), y: r.y + r.h / 2 };
    for (let i = 0; i < 4; i++) chipClip(c, m, from, to, tArr, i, 4, ["var(--d-face)", "var(--green-face)", "var(--d-figure)", "var(--d-face)"][i]);
    const isNew = name === "streak" && !st.o.streak;         // day 1: the streak piece is brought in by its first kept day
    c.spring(holder, tArr, "pop", (v) => ({ transform: `scale(${f2(lerp(isNew ? 0.5 : 1.24, 1, v))})`, opacity: isNew ? Math.min(1, v * 4) : 1 }), { label: "counters roll as the last chip lands: week, streak, days kept", tok: "roll 220 ms, spring-pop", kind: "mint" });
    rollTrack(c, holder, tArr, a, b);
    c.haptic(`tick(${step})`, tArr);
  });
}
function cascadeClip(c, st, m, x, o = {}) {
  const F = m.F, el = m.els;
  if (!o.chained) {       // standalone: replay the landing that ends the commit, so the card starts where it really starts
    c.event(0, () => { el.today.style.display = "none"; x.kept.style.display = ""; }, () => { el.today.style.display = ""; x.kept.style.display = "none"; });
    c.spring(x.kept, 0, "pop", (v) => ({ transform: `scale(${f2(lerp(0.86, 1, v))})` }), { label: "T0: the stamped card has landed, the tile releases mint", tok: "spring-pop (end of mark-done-commit)", kind: "mint" });
    c.curve(x.shock, 0, 460, (q) => ({ transform: `scale(${f2(lerp(1, 2.6, E.out(q)))})`, opacity: f2(0.75 * (1 - E.out(q))) }), { decor: true });
  }
  c.haptic("success", 0);
  burstClip(c, m, 20, x.dim);
  const Pc = { x: m.P.cx, y: m.P.cy };
  c.spring(x.plaque, 100, "bounce", (v) => ({ transform: `translate(${f2((F.cx - Pc.x) * (1 - v))}px,${f2((F.cy - Pc.y) * (1 - v))}px) scale(${f2(lerp(0.16, 1, v))}) rotate(${f2(-9 * (1 - v))}deg)`, opacity: Math.min(1, v * 6) }), { label: "plaque is dealt from the tile into the footprint", tok: "spring-bounce", kind: "fly" });
  c.curve(x.fprint, 100, 160, (q) => ({ opacity: f2(1 - q) }), {});
  counters(c, st, m, x);
  const k0 = 1.045, wy = m.wt.cy;
  c.curve(st.world, 0, 1140, (q) => { const t = q * 1140, k = 1 + (k0 - 1) * (E.out(Math.min(1, t / 320)) * (1 - E.inout(clamp((t - 520) / 580, 0, 1)))); return { transform: cam(st.reg.ox + 195, st.reg.oy + wy, k, 195, wy) }; }, { label: "camera leans toward the track, eases back", tok: "cam-lean", kind: "cam", skipRM: true });
  x.pills.forEach((p, i) => { const a = [-9, 4, 8][i];
    c.spring(p, 650 + i * 70, "card", (v) => ({ transform: `translate(0,${f2(-52 * (1 - v))}px) rotate(${f2(a * (1 - v))}deg) scale(${f2(lerp(0.8, 1, v))})`, opacity: Math.min(1, v * 5) }), { label: "reflection pills are dealt like small cards", tok: "spring-card, 70 ms apart", kind: "fly" }); });
  c.curve(x.refl, 630, 120, (q) => ({ opacity: f2(q) }), { label: "reflection prompt", tok: "dur-fast" });
  const b = st.cta;
  c.event(0, () => { setFootLabel(st, "Continue", "indigo"); b.classList.remove("loading"); if (!S.rm) b.animate([{ transform: "scale(1.04)" }, { transform: "none" }], { duration: 220 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); }, () => setFootLabel(st, "Mark as done", "green"));
  c.mark("settled", 1240, 0, "");
  c.skipHap = ["tick(3)"];
  return { end: 1240 };
}
const bindPills = (x, hap) => x.pills.forEach((p) => p.addEventListener("pointerdown", () => { x.pills.forEach((q) => q.classList.toggle("selected", q === p)); hap("select"); }));

/* ── pop-up pieces: paper figures, doors, a light sweep ────── */
const figHTML = (f) => `<div class="fg ${f[4]}" style="left:${f[0]}px;top:${f[1]}px;width:${f[2]}px;height:${f[3]}px;--c:var(${f[5]});--r:${f[6]}deg"><i class="shape"></i><i class="sw"></i></div>`;
const doorsHTML = (ts, hue = "kept", glyph = icon("check")) => { const h = ts / 2, ck = ts * 0.46; return ["l", "r"].map((s) => `<div class="door ${s} ${hue}" style="width:${h}px;height:${ts}px;left:${s === "l" ? 0 : h}px"><div class="df cover-${hue}" style="width:${h}px;height:${ts}px"><span class="dck" style="width:${ck}px;height:${ck}px;top:${(ts - ck) / 2}px;left:${s === "l" ? h - ck / 2 : -ck / 2}px">${glyph}</span></div><div class="db" style="width:${h}px;height:${ts}px"></div></div>`).join(""); };
/** Two halves hinge open from the middle (each half: a front and a back plane with its own perspective, no shared 3D context). */
function hingeDoors(c, doors, ts, OPEN, END) {
  $$(".door", doors).forEach((dr, i) => { const left = i === 0, h = ts / 2, cx = left ? h / 2 : -h / 2, sgn = left ? -1 : 1;
    c.abs($(".df", dr), 0, END, (t) => ({ transform: `perspective(1000px) rotateY(${f2(sgn * 114 * spx("hinge", t - OPEN))}deg)` }), { decor: true });
    c.abs($(".db", dr), 0, END, (t) => ({ transform: `perspective(1000px) rotateY(${f2(sgn * 114 * spx("hinge", t - OPEN))}deg) translateX(${cx}px) rotateY(180deg) translateX(${-cx}px)` }), { decor: true }); });
}
const standUp = (c, el, at, from, label, tok, extra = () => "") => { c.spring(el, at, "stand", (v) => ({ transform: `perspective(900px) rotateX(${f2(from * (1 - v))}deg)${extra(v)}` }), { label, tok }); c.curve(el, at, 70, (q) => ({ opacity: f2(q) }), { label }); };
const sweep = (c, sw, at, dur, label) => c.anim(sw, at, dur, [{ transform: "translateX(-260%) skewX(-18deg)" }, { transform: "translateX(560%) skewX(-18deg)" }], { ease: EASE.inout, decor: true, label, tok: "ease-in-out, back layers slower" });

/* ══════════════════════════════════════════════════════════════════════
 *  The cards
 * ══════════════════════════════════════════════════════════════════════ */
const DEFS = {};

DEFS["deal-in"] = { id: "deal-in", sec: "today", tier: "T1", sig: "Signature S2", dim: true, phone: true, says: "This is yours today: it was drawn for you, from your program's deck.",
  tokens: ["spring-thud", "spring-wobble", "persp", "dist-arc", "spring-pop", "thud"], rm: "fade", rmText: "Snap: the card is simply in its slot and the count has changed; nothing travels, nothing hops. The footer fades in over 100 ms.",
  defaults: { v: "calm" },
  note: "The deck sits at the table edge (top right; the program's stack and its count). The top card winds up 90 ms, travels 340 ms on a 26 px arc with an 8° tilt, flips back to face by 60% of the flight, lifts 4% (its shadow separates and blurs), lands with almost no squash, and settles. The track hops 1.5 px, nearest first; the count ticks 13 to 12. No haptic: opening the app is not a touch. Touch the card afterwards: it tilts toward the finger once (<code>tap</code>), then springs back. Plays once per new day-number (<code>lastDealtDay</code>); a re-open the same day is one 150 ms fade.",
  mount(x) {
    const P = DEAL[x.o.v] || DEAL.calm;
    const st = mkToday(x.st, { deckN: DAY.left + 1 }), m = measure(st); bindNotice(m, (n) => x.card.hap(n));
    const c = tclip(x, "fade"), d = dealClip(c, st, m, P, 0);
    c.mark("contact", d.tc, 0, P.ring ? "thud" : "no haptic");
    c.curve($(".btn", st.foot), 320, 250, (q) => ({ opacity: f2(E.out(q)), transform: `translateY(${f2(12 * (1 - E.out(q)))}px)` }), { label: "footer CTA rises (live from frame 0)", tok: "content-rise 320" });
    st.phone.addEventListener("pointerdown", () => c.live && c.finish(true), true);
    return { clip: c, replay: fresh(x) };
  } };

DEFS["mark-done-commit"] = { id: "mark-done-commit", sec: "today", tier: "T2", sig: "Signature S1 (starts it)", dim: true, phone: true, says: "Your day is being written down: the card is stamped into the table, then played onto today's tile.",
  tokens: ["press", "thud", "success", "warn", "lift-card", "hit-stop", "spring-thud", "spring-pop", "delay-spinner", "persp"], rm: "snap", rmText: "Snap: one tap; the card is gone, the tile is mint, the footprint shows. <code>press</code> on the tap, <code>success</code> at about 100 ms. A failed write snaps back with <code>warn</code>.",
  defaults: { w: "ok" }, opts: [{ id: "w", label: "Write", choices: [["ok", "resolves at 700 ms"], ["slow", "slow (1.7 s)"], ["fail", "fails"]] }],
  note: "Press Mark as done in the phone (or Replay). On the press frame the card lifts a hair (<code>press</code>); at 110 it slams flat into the table, turns mint with a check, the whole table holds 70 ms (hit-stop) and dips 3 px; an ink ring spreads (<code>thud</code>). The card stays there, pressed and mint, while the write is pending (spinner after 150 ms). Never optimistic: only when the write resolves is it tossed onto today's tile on one 310 ms arc, shrinking into the tile, its shadow separating in the air; the tile presses in, the table holds again, and it releases mint with a ring. That landing is T0 of celebrate-action (<code>success</code>). Try <b>slow</b>: the card waits as long as the write does. Try <b>fails</b>: <code>warn</code>, an inline notice, and the card lifts back off the table to where it was dealt; the button is usable throughout. Haptic gaps: press 0, thud 170, success at the landing (840+ ms later).",
  mount(x) {
    const st = mkToday(x.st), m = measure(st), xx = extras(st, m), mode = x.o.w;
    st.foot.insertAdjacentHTML("afterbegin", `<div class="tnotice" hidden>${icon("warn")}Couldn't save today. Try again.</div>`);
    const notice = $(".tnotice", st.foot);
    const c = tclip(x, "snap"), meta = stampClip(c, st, m, xx, { write: mode === "slow" ? 1700 : 700, t0: true });
    c.mark("then celebrate-action plays from here", meta.LAND, 520, "", "wait");
    const run = () => {
      if (c.live) return; c.reset(); notice.hidden = true; x.card.el.classList.add("live"); x.card.played = true;
      if (mode !== "fail") return c.play(0);
      if (S.rm) { c.onHaptic("press", 0); setTimeout(() => { c.onHaptic("warn", meta.WRITE); notice.hidden = false; }, 120); return; }
      c.playTo(meta.WRITE, () => { c.onHaptic("warn", meta.WRITE); notice.hidden = false; st.cta.classList.remove("loading"); setTimeout(() => c.rewind(0, 520, () => { st.cta.classList.remove("loading"); }), 280 * kk()); });
    };
    K.bindPress(st.cta, { onDown: run });
    return { clip: c, replay: () => run() };
  } };

DEFS["celebrate-action"] = { id: "celebrate-action", sec: "composites", tier: "T3", sig: "Signature S1", dim: true, phone: true, says: "That counted, and it went somewhere: the day's figures burst out of its tile and chips fly into the counters, one tick each.",
  tokens: ["success", "tick(1)", "tick(2)", "tick(3)", "spring-bounce", "spring-card", "spring-pop", "cam-lean", "select"], rm: "fade", rmText: "Fade 100 ms to the same end state: mint tile, plaque, three counters up by one, pills, Continue. No camera, no burst, no chips; <code>success</code> once at about 100 ms, ticks dropped.",
  note: "T0 is the stamped card landing on today's tile (end of mark-done-commit), so the daily total is about 2.3 s from the press with a 700 ms write. The day's own figures leave the tile (switch the dimension in the bar: rings, a fan, straight lines, a fall and bounce, a spiral, tidy rows); the plaque is dealt from the tile into the footprint the card left; 12 chips fly in three groups of four to the week counter, the streak piece and the days-kept counter, each group ending in a roll and a tick that climbs (<code>tick(1)</code>, <code>(2)</code>, <code>(3)</code>, 90 ms apart); the pills are dealt like small cards; the camera leans 4.5% toward the track and eases back. Rest at 1.24 s. Continue is live from frame 0. Tap anywhere but a pill or Continue to skip (fires the pending <code>tick(3)</code> once). Days 5, 10, 15 queue celebrate-week after this; day 20 queues the program.",
  mount(x) {
    const st = mkToday(x.st), m = measure(st), xx = extras(st, m);
    m.els.pivot.style.opacity = 0; m.els.shadow.style.opacity = 0; xx.fprint.style.opacity = 1;     // where the commit left things
    const c = tclip(x, "fade"); cascadeClip(c, st, m, xx); bindPills(xx, (n) => x.card.hap(n));
    st.phone.addEventListener("pointerdown", (e) => { if (e.target.closest(".pill, .hud-foot")) return; if (c.live) c.finish(true); }, true);
    return { clip: c, replay: fresh(x) };
  } };

/* ── celebrate-week: the camera drops to the board; a pop-up page stands up out of it ── */
const FIGS_WEEK = [[14, 40, 116, 116, "disc", "--d-edge", 0, 0], [262, 2, 70, 70, "sq", "--d-face", 14, 10], [252, 100, 84, 84, "ring", "--d-figure", 0, 16], [2, 150, 104, 34, "pill", "--d-figure", -8, 14], [122, -6, 40, 40, "disc", "--d-face", 0, 6], [-6, 4, 56, 56, "sq", "--d-figure", -10, 8], [302, 150, 46, 46, "disc", "--d-edge", 0, 12]];
DEFS["celebrate-week"] = { id: "celebrate-week", sec: "composites", tier: "T3", phone: true, says: "A week is bigger than a day, so the camera leaves Today and drops to the board, where the week opens like a pop-up page.",
  tokens: ["cam-drop", "spring-bounce", "spring-hinge", "spring-stand", "stagger-stand", "success", "tick(0)", "tick(4)", "stagger-tile", "persp"], rm: "fade", rmText: "Fade 100 ms: the board is simply there, page open, row filed, badge shown. <code>success</code> once at about 100 ms; the tick ladder is dropped.",
  note: "Queued after celebrate-action on days 5, 10 and 15. The camera drops 844 px down the table to the 4 × 5 board, pulling out 8% mid-move (camera distance is the rank of the moment). The closed mint page rises out of the week's row (anticipation), its two halves hinge open (<code>spring-hinge</code>), the program's lead tile pops forward on a growing slab with a ring (<code>success</code>), seven paper figures stand up behind it back to front with a little parallax drift, and one light sweep crosses the layers. Then the week's five tiles are filed into its row, 90 ms apart, on the tick ladder (<code>tick(0)</code> to <code>(4)</code>), and the W2 badge drops. Settled about 2.25 s (cap 2.5). Tap to skip. <b>Continue</b> pans the camera back up to Today (live; not on the strip). Text never rotates: only the paper pieces stand up.",
  mount(x) {
    const st = new Stage(x.st, { tabs: "today" }), lead = dimById(PROGRAM.primary), ts = 132;
    addToday(st, { day: 10, streak: 9, kept: 9, left: 10, deckN: 10, card: false, doneToday: true, slotHTML: keptCard("Kept for today", "Day 11 opens tomorrow.") }, 0, 0);
    const row = (w) => `<span class="t-caption muted">W${w}</span>` + Array.from({ length: 5 }, (_, i) => { const n = (w - 1) * 5 + i + 1;
      return w === 1 ? tile(n, "kept") : w === 2 ? `<span class="tile-flat" data-w2="${i}">${n}</span>${tile(n, "kept").replace('class="ledge', `style="display:none" data-k="${i}" class="ledge`)}` : `<span class="tile-flat">${n}</span>`; }).join("");
    const tl = (350 - ts) / 2, tt = (200 - ts) / 2;
    const bd = st.region("board", 0, 844, `<span class="t-overline muted">${PROGRAM.name} · your board</span>
      <div class="cstage dim-${lead.id}" style="--ts:${ts}px;height:200px">${FIGS_WEEK.map(figHTML).join("")}<div class="tw" style="left:${tl}px;top:${tt}px;width:${ts}px;height:${ts}px"><i class="tslab"></i><i class="cring"></i><div class="tbox" style="width:${ts}px;height:${ts}px">${dimTile(lead, ts)}<i class="sw"></i></div></div><div class="doors" style="left:${tl}px;top:${tt}px;width:${ts}px;height:${ts}px">${doorsHTML(ts)}</div></div>
      <div class="hrow wkrow" style="gap:14px"><span class="wkbadge">W2</span><div class="stack g4 grow"><div class="t-heading b1">Week 2 kept</div><div class="t-body muted b2">${PROGRAM.weeks[1][0]}, one week deeper.</div></div></div>
      <div class="board tboard">${[1, 2, 3, 4].map(row).join("")}</div>`, "r-board");
    st.setFoot("Continue", "indigo");
    const c = tclip(x, "fade"), cs = $(".cstage", bd), doors = $(".doors", cs), tbox = $(".tbox", cs), tslab = $(".tslab", cs), cring = $(".cring", cs), figs = $$(".fg", cs);
    // the closed page rises out of the week's row: measure where that row is, relative to the tile in the pop-up
    const rowR = lr($('[data-w2="2"]', bd), bd), tileR = lr($(".tw", cs), bd), fr = { dx: rowR.cx - tileR.cx, dy: rowR.cy - tileR.cy, s: 0.28 };
    const DROP = 0, RISE = 600, OPEN = 840, POP = 930, SWEEP = 1160, FILE = 1300, BADGE = 1800, END = 2250;
    c.curve(st.world, DROP, 560, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * 0.08; return { transform: cam(195, lerp(422, 844 + 422, u), 1 - lift) }; }, { label: "camera drops down the table to the board", tok: "cam-drop", kind: "cam", skipRM: true });
    c.event(DROP + 560, () => st.setCam(195, 844 + 422, 1), () => st.setCam(195, 422, 1));
    c.abs(doors, 0, END, (t) => { const p = spx("bounce", t - RISE), lift = sinB((t - RISE - 120) / 140); return { opacity: f2(t < RISE ? 0 : 1 - q01(t, OPEN + 280, 140)), transform: `translate(${f2(fr.dx * (1 - p))}px,${f2(fr.dy * (1 - p))}px) scale(${f2((fr.s + (1 - fr.s) * p) * (1 + 0.05 * lift))})` }; }, { label: "the closed page rises out of the week's row", tok: "spring-bounce", kind: "fly", beatDur: OPEN - RISE });
    hingeDoors(c, doors, ts, OPEN, END); c.mark("the page springs open: two halves hinge out", OPEN, 360, "spring-hinge · persp 1000", "mint");
    c.abs(tbox, 0, END, (t) => ({ opacity: t < OPEN + 20 ? 0 : 1, transform: `scale(${f2(0.8 + 0.2 * spx("bounce", t - POP))})` }), { label: "the program's lead tile pops forward on its slab", tok: "spring-bounce", kind: "mint", beatDur: POP + 600 });
    c.abs(tslab, POP, END, (t) => { const l = sinB((t - POP) / 340); return { opacity: l > 0.02 ? 1 : 0, transform: `translateY(${f2(14 * l)}px)` }; }, { decor: true });
    c.anim(cring, POP, 400, [{ transform: "scale(.7)", opacity: 0.9 }, { transform: "scale(1.35)", opacity: 0 }], { ease: EASE.out, decor: true, label: "ring in the tile's figure colour", tok: "scale-ring" });
    c.haptic("success", POP);
    figs.forEach((fg, i) => { const f = FIGS_WEEK[i]; standUp(c, fg, OPEN + 20 + 40 * i, 88, "paper figures stand up, back to front", "spring-stand · stagger-stand 40 · parallax", (v) => ` translateX(${f2(f[7] * (1 - v))}px) rotate(${f[6]}deg)`); });
    [...figs.map((f) => $(".sw", f)), $(".sw", tbox)].forEach((sw, i, a) => sweep(c, sw, SWEEP + 30 * i, i === a.length - 1 ? 460 : 760 - 60 * i, "one light sweep crosses the layers"));
    K.rise(c, $(".b1", bd), POP + 60, "content-rise: title"); K.rise(c, $(".b2", bd), POP + 140, "content-rise: line");
    const flats = $$("[data-w2]", bd), kept = $$("[data-k]", bd);
    flats.forEach((f, i) => { const at = FILE + i * 90;
      c.event(at, () => { f.style.display = "none"; kept[i].style.display = ""; }, () => { f.style.display = ""; kept[i].style.display = "none"; });
      c.spring(kept[i], at, "pop", (v) => ({ transform: `translateY(${f2(-6 * (1 - v))}px) scale(${f2(lerp(0.55, 1, v))})` }), { label: "the week's five tiles are filed, 90 ms apart", tok: "kept-flip · spring-pop · stagger-tile", kind: "mint" });
      c.haptic(`tick(${i})`, at); });
    c.spring($(".wkbadge", bd), BADGE, "bounce", (v) => ({ transform: `scale(${f2(v)})` }), { label: "W2 badge drops", tok: "spring-bounce" });
    c.mark("settled (cap 2.5 s)", END, 0, "");
    c.skipHap = ["success"];
    st.phone.addEventListener("pointerdown", (e) => { if (e.target.closest(".hud-foot")) return; if (c.live) c.finish(true); }, true);
    let back = null;
    K.bindPress(st.cta, { onUp: () => { if (back) return; if (c.live) c.finish(true); c.settle(); if (S.rm) { if (S.rm) st.setCam(195, 422, 1); return; } back = new TClip(null);
      back.curve(st.world, 0, 460, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * 0.04; return { transform: cam(195, lerp(844 + 422, 422, u), 1 - lift) }; }, {}); back.onEnd = () => { back.settle(); st.setCam(195, 422, 1); }; back.mount(); back.play(0); } });
    return { clip: c, replay: fresh(x) };
  } };

/* ── celebrate-program: the lights go down; the board is gathered into a book; the book riffles; the emblem pops up ── */
DEFS["celebrate-program"] = { id: "celebrate-program", sec: "composites", tier: "T4", phone: true, says: "Twenty days, gathered into one book, and the book opens on who you've become. Once per program; the only time the table goes dark.",
  tokens: ["cam-pull", "dur-slow", "spring-bounce", "page-turn", "spring-hinge", "spring-stand", "stagger-stand", "stagger-row", "dur-fall", "ease-fall", "tick(0)", "tick(3)", "triumph"], rm: "fade", rmText: "Fade 100 ms: the night board, the book open on its last spread, the emblem up, the board laid out, the CTA live. No camera, no flights, no pages turning, no confetti; <code>triumph</code> once at about 100 ms.",
  note: "Day 20 queues this after the day and the week. <b>Lights down (0–1100):</b> the camera pulls right out until Today and the board are both small on one table, the room goes navy (night-enter), and the camera pushes in on the board. <b>Gathered (900–1610):</b> a closed navy book rises; the board's 20 kept tiles lift row by row and fly into it, a tick as each row lands (<code>tick(0)</code> to <code>(3)</code>, 90 ms apart). <b>Riffled (1680–2450):</b> the cover opens and four pages turn, one per week, each showing that week's tiles and its dimension; the caption counts the weeks (no text ever rotates). <b>Popped up (2460–):</b> on the last spread the emblem stands up out of the fold (<code>triumph</code> twice, 140 ms apart), the six dimension faces stand around it, confetti falls once, a light sweep crosses, the title rises, and the board is laid back out row by row. CTA at 2.9 s; settled about 3.3 s; confetti gone at about 5 s. Arrival guard 400 ms, then a tap anywhere skips (one <code>triumph</code> if it has not fired). <b>See how you've changed</b> is live: daylight returns and the camera pans to Profile, where the spider grows from your baseline to now.",
  mount(x) {
    const st = new Stage(x.st, {});
    addToday(st, { day: 20, streak: 19, kept: 19, left: 0, noDeck: true, card: false, doneToday: true, slotHTML: keptCard("Day 20 kept", "That's the whole program.") }, 0, 0);
    const weekDims = PROGRAM.weeks.map((w) => dimById(w[2]));
    const mt = () => `<span class="mt">${icon("check")}</span>`;
    const pg = (cls, inner) => `<div class="pg ${cls}">${inner}</div>`;
    const leftPage = (d) => pg("pl", dimTile(d, 92)), rightPage = () => pg("pr", `<div class="mts">${mt().repeat(5)}</div>`);
    const finaleL = pg("pl", `<div class="mtg">${mt().repeat(20)}</div>`), finaleR = pg("pr", `<div class="tokg">${DIMS.map((d) => tokenX(d, 34)).join("")}</div>`);
    // leaves on the right half, turning about the spine: [front (right page), back (the next spread's left page)]
    const leaves = [[pg("cover", `<span class="dkmark big">${icon("pair")}</span>`), leftPage(weekDims[0])], ...weekDims.map((d, k) => [rightPage(), k < 3 ? leftPage(weekDims[k + 1]) : finaleL])];
    const FIG6 = [[2, 30, 48], [300, 22, 52], [-6, 176, 42], [306, 168, 46], [44, 238, 30], [276, 240, 34]];
    const figs = DIMS.map((d, i) => { const a = FIG6[i]; return `<div class="fg disc nightfig" style="left:${a[0]}px;top:${a[1]}px;width:${a[2]}px;height:${a[2]}px;--c:var(--${d.hue}-face);--r:0deg"><i class="shape"></i><i class="sw"></i></div>`; }).join("");
    const book = `<div class="book"><div class="bkbase l">${finaleL}</div><div class="bkbase r">${finaleR}</div>${leaves.map(([f, b], k) => `<div class="leaf" data-leaf="${k}" style="z-index:${20 - k}"><div class="lf">${f}</div><div class="lb">${b}</div></div>`).join("")}</div>`;
    const board = `<div class="board tboard nboard">${[1, 2, 3, 4].map((w) => `<span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, (_, i) => tile((w - 1) * 5 + i + 1, "kept")).join("")}`).join("")}</div>`;
    const nr = st.region("night", 0, 844, `<div class="stack g4 nhead"><span class="t-overline muted">${PROGRAM.name}</span><div class="t-heading">Your board</div></div>
      <div class="bookarea">${figs}${book}<div class="emw"><span class="emblem">${icon("pair")}<i class="sw"></i></span></div><div class="bkcap"><span>Week 1</span></div></div>
      <div class="stack g4 center ntext"><div class="t-display b1">${PROGRAM.name}, complete</div><div class="t-body b2">Twenty days, every one kept.</div></div>${board}`, "r-night");
    const pr = st.region("profile", 390, 844, `<div class="stack g16">${navy(`<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div></div>` + statTiles([["20", "Actions done"], ["20", "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(dimById(PROGRAM.primary), 26)}<b style="font-size:17px">Presence</b></span>`]]))}${section("How you've changed", `<div class="card-flat spw">${spider(DIMS, 280)}</div>`)}</div>`, "r-prof");
    st.setFoot("See how you've changed", "indigo"); const foot = st.foot;
    st.setCam(195, 422, 1);
    const c = tclip(x, "fade"), bk = $(".book", nr), area = $(".bookarea", nr), cap = $(".bkcap span", nr);
    // geometry, measured before anything moves
    const A = lr(area, nr), tiles = $$(".nboard .tile-piece", nr), TR = tiles.map((t) => lr(t, nr)), target = { x: A.x + 175, y: A.y + 34 + 95 };
    // 1. lights down: the camera pulls out over the whole table, the room goes navy, the camera pushes in on the board
    const mid = { x: 195, y: 844 }, end = { x: 195, y: 844 + 422 };
    c.curve(st.world, 0, 1100, (q) => { const t = q * 1100;
      if (t < 560) { const u = E.inout(t / 560); return { transform: cam(lerp(195, mid.x, u), lerp(422, mid.y, u), lerp(1, 0.5, u)) }; }
      const u = E.inout((t - 560) / 540); return { transform: cam(lerp(mid.x, end.x, u), lerp(mid.y, end.y, u), lerp(0.5, 1, u)) }; },
      { label: "camera pulls right out over the table, then pushes in on the board", tok: "cam-pull, 560 + 540 ms", kind: "cam", skipRM: true });
    c.event(1100, () => st.setCam(end.x, end.y, 1), () => st.setCam(195, 422, 1));
    c.curve(st.dusk, 260, 440, (q) => ({ opacity: f2(E.out(q)) }), { label: "night-enter: the room goes navy", tok: "dur-slow · ease-out" });
    c.event(420, () => st.phone.classList.add("isnight"), () => st.phone.classList.remove("isnight"));
    c.curve($(".nhead", nr), 300, 300, (q) => ({ opacity: f2(1 - q) }), {});
    // 2. gathered: the closed book rises; the twenty tiles lift row by row and fly into it
    const RISE = 900, OPEN = 1680, TURN = [1820, 1950, 2080, 2210], FIN = 2460;
    c.abs(bk, 0, OPEN + 320, (t) => { const p = spx("bounce", t - RISE), o = E.inout(q01(t, OPEN, 300)); return { opacity: t < RISE ? 0 : 1, transform: `translate(${f2(-75 * (1 - o))}px,${f2(90 * (1 - p))}px) scale(${f2(lerp(0.6, 1, p))})` }; }, { label: "a closed book rises, then slides to centre as it opens", tok: "spring-bounce", kind: "fly", beatDur: 520 });
    tiles.forEach((tEl, i) => { const r = Math.floor(i / 5), cI = i % 5, at = 1000 + r * 90 + cI * 14, D = 360, R = TR[i], dx = target.x - R.cx, dy = target.y - R.cy;
      c.curve(tEl, at, D, (q) => { const u = E.inout(q), air = Math.sin(Math.PI * q); return { transform: `translate(${f2(dx * u)}px,${f2(dy * u - 40 * air)}px) rotate(${f2((cI - 2) * 9 * air)}deg) scale(${f2(lerp(1, 0.32, u) * (1 + 0.12 * air))})`, opacity: f2(q > 0.85 ? (1 - q) / 0.15 : 1) }; }, { label: "the board's tiles lift, row by row, into the book", tok: "ease-in-out 360, rows 90 ms apart", kind: "fly" }); });
    [0, 1, 2, 3].forEach((r) => c.haptic(`tick(${r})`, 1360 + r * 90));          // as the first tile of each row lands
    c.anim($(".bkbase.l", bk), OPEN + 150, 1, [{ opacity: 0 }, { opacity: 1 }], {});           // the closed book shows only its cover
    // 3. riffled: the cover opens and a page turns for each week
    const leafEls = $$(".leaf", bk);
    leafEls.forEach((lf, k) => { const at = k === 0 ? OPEN : TURN[k - 1], D = k === 0 ? 300 : 240, lfF = $(".lf", lf), lfB = $(".lb", lf);
      const ang = (t) => -180 * E.inout(q01(t, at, D));
      c.abs(lfF, 0, at + D + 10, (t) => ({ transform: `perspective(1200px) rotateY(${f2(ang(t))}deg)` }), { label: k === 0 ? "the cover opens" : "a page turns for each week", tok: k === 0 ? "300 ms, ease-in-out" : "page-turn 240 ms, 130 ms apart", kind: "fly" });
      c.abs(lfB, 0, at + D + 10, (t) => ({ transform: `perspective(1200px) rotateY(${f2(ang(t))}deg) translateX(75px) rotateY(180deg) translateX(-75px)` }), {});
      c.event(at + D / 2, () => (lf.style.zIndex = 20 + k), () => (lf.style.zIndex = 20 - k));
      if (k > 0 && k < 4) c.event(at + D / 2, () => (cap.textContent = `Week ${k + 1}`), () => (cap.textContent = `Week ${k}`));   // a turned page shows the next week
    });
    c.curve($(".bkcap", nr), OPEN + 150, 200, (q) => ({ opacity: f2(q) }), { label: "the caption counts the weeks (text never turns)", tok: "dur-fast" });
    c.curve($(".bkcap", nr), FIN - 40, 150, (q) => ({ opacity: f2(1 - q) }), {});
    // 4. popped up: the emblem stands out of the fold, six faces stand around it, confetti, the board laid back out
    const emw = $(".emw", nr);
    c.spring(emw, FIN, "stand", (v) => ({ transform: `perspective(900px) rotateX(${f2(86 * (1 - v))}deg)`, opacity: Math.min(1, v * 8) }), { label: "the emblem stands up out of the fold", tok: "spring-stand" });
    c.haptic("triumph", FIN + 80); c.haptic("triumph", FIN + 220);
    $$(".nightfig", nr).forEach((fg, i) => standUp(c, fg, FIN + 60 + 40 * i, 88, "six faces stand around it", "spring-stand · stagger-stand 40"));
    [...$$(".nightfig .sw", nr), $(".emblem .sw", nr)].forEach((sw, i, a) => sweep(c, sw, FIN + 380 + 24 * i, i === a.length - 1 ? 460 : 700, "one light sweep"));
    const conf = mkEl("confetti tconf", Array.from({ length: 54 }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 30}%;background:var(--${DIMS[i % 6].hue}-face)"></i>`).join("")); st.fx.appendChild(conf);
    $$("i", conf).forEach((p, i) => { const r0 = (i * 47) % 180, s = FIN + 60 + (i % 9) * 60;
      c.anim(p, s, 2400, [{ transform: `translateY(-60px) rotate(${r0}deg)`, opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.8 }, { transform: `translateY(880px) rotate(${r0 + 540}deg)`, opacity: 0 }], { ease: EASE.fall, decor: true, label: "confetti falls once (54 pieces)", tok: "dur-fall 2400 · ease-fall" }); });
    K.rise(c, $(".b1", nr), FIN + 140, "content-rise: title"); K.rise(c, $(".b2", nr), FIN + 220, "content-rise: line");
    tiles.forEach((tEl, i) => { const r = Math.floor(i / 5), at = FIN + 340 + 80 * r;
      c.spring(tEl, at, "pop", (v) => ({ transform: `perspective(700px) rotateX(${f2(82 * (1 - v))}deg)`, opacity: Math.min(1, v * 6) }), { label: "the board is laid back out, row by row", tok: "spring-pop · stagger-row 80", kind: "mint" }); });
    c.curve(foot, FIN + 440, 250, (q) => ({ opacity: f2(E.out(q)), transform: `translateY(${f2(12 * (1 - E.out(q)))}px)` }), { label: "CTA rises (hidden and inert until now)", tok: "content-rise" });
    foot.style.pointerEvents = "none"; c.event(FIN + 440, () => (foot.style.pointerEvents = ""), () => (foot.style.pointerEvents = "none"));
    c.mark("settled", 3300, 0, ""); c.mark("confetti gone", 5000, 0, "");
    c.skipHap = ["triumph"];
    st.phone.addEventListener("pointerdown", (e) => { if (e.target.closest(".hud-foot")) return; if (c.live && c.T >= 400) c.finish(true); }, true);
    // See how you've changed: daylight returns, the camera pans to Profile, the spider grows from baseline to now
    let out = null;
    K.bindPress(st.cta, { onUp: () => {
      if (out) return; if (c.live) c.finish(true); c.settle(); out = new TClip(S.rm ? "fade" : null); out.onHaptic = (n, at) => x.card.hap(n, at);
      out.curve(st.dusk, 0, 400, (q) => ({ opacity: f2(1 - E.in(q)) }), {}); out.event(200, () => st.phone.classList.remove("isnight"));
      out.curve(st.world, 0, 560, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * 0.05; return { transform: cam(lerp(195, 390 + 195, u), 844 + 422, 1 - lift) }; }, { skipRM: true });
      out.event(560, () => st.setCam(585, 1266, 1));
      out.curve(foot, 0, 200, (q) => ({ opacity: f2(1 - q) }), {});
      const poly = $(".spw svg polygon:nth-of-type(3)", pr); if (poly) { poly.style.transformOrigin = "140px 140px"; out.spring(poly, 320, "settle", (v) => ({ transform: `scale(${f2(lerp(0.55, 1, v))})` }), {}); }
      st.setTabs("profile"); out.curve(st.tabs, 300, 380, (q) => ({ transform: `translateY(${f2(100 * (1 - E.out(q)))}%)` }), {});
      out.onEnd = () => out.settle(); out.mount(); out.play(0); } });
    return { clip: c, replay: fresh(x) };
  } };

/* ── transitions: the click-through ──────── */
const LOW = () => [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2);
const qSlot = (html, cls = "") => mkEl("qslot " + cls, `<div class="cshadow"></div><div class="pivot">${backHTML()}<div class="qface">${html}</div></div>`);
const miniM = (reg, pv) => { const pivot = $(pv, reg), slot = pivot.closest(".cardslot, .qslot"); return { card: lr(pivot, reg), deck: { x: 349, y: -62 }, tiles: [], els: { pivot, shadow: $(".cshadow", slot), slot, deck: $("[data-deck]", reg), dk: $$(".dk", reg), rfx: $(".rfx", reg), tiles: [], numeral: null } }; };
const Q1 = () => `<div class="t-heading">What is your living situation?</div><div class="stack" data-group>${option("Together")}${option("Long distance relationship")}${option("Living apart")}</div>`;
const Q2 = () => `<div class="stack g4"><div class="t-heading">Which of these do you want more of?</div><div class="t-caption muted">Choose all that apply.</div></div><div class="stack" data-group="many">${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}${option("Less tension at home", false, "check")}${option("More affection", false, "check")}</div>`;
const RES = () => `<div class="stack g4"><div class="t-heading">Here's what we found</div><div class="t-caption muted">How you scored on the six things good partners do.</div></div><div class="scores">${scoreRows(LOW().map((d) => d.id))}</div>`;
const sr = (st, el) => lr(el, st.phone);
function carry(c, st, src, dst, regDst, at, dur, o = {}) {
  const a = sr(st, src), b = lr(dst, regDst), cl = src.cloneNode(true); cl.removeAttribute("id");
  cl.style.cssText += `;position:absolute;left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;margin:0;z-index:5;transform-origin:0 0;visibility:visible`; st.fx.appendChild(cl);
  src.style.visibility = "hidden"; dst.style.visibility = "hidden";
  const lift = o.lift ?? 14, rim = o.rim;
  c.curve(cl, at, dur, (q) => { const u = E.inout(q), air = Math.sin(Math.PI * q);
    return { transform: `translate(${f2((b.x - a.x) * u)}px,${f2((b.y - a.y) * u - lift * air)}px) scale(${f2(lerp(1, b.w / a.w, u))},${f2(lerp(1, b.h / a.h, u))})`, filter: `drop-shadow(0 ${f2(14 * air)}px ${f2(10 * air)}px rgb(38 44 70 / ${f2(0.28 * air)}))`, ...(rim ? { boxShadow: `0 0 0 ${f2(2 * u)}px rgb(255 255 255 / .85)` } : {}) }; },
    { label: o.label, tok: o.tok || "carried through the overlay", kind: "fly" });
  c.event(at + dur, () => { dst.style.visibility = ""; cl.remove(); });
}
function panClip(c, st, from, to, at, dur = 520, o = {}) {
  const P = { x0: from.ox + 195, y0: from.oy + 422, x1: to.ox + 195, y1: to.oy + 422 };
  c.curve(st.world, at, dur, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * (o.pull ?? 0.06); return { transform: cam(lerp(P.x0, P.x1, u), lerp(P.y0, P.y1, u), 1 - lift) }; }, { label: o.label || "camera pans across the table", tok: `cam-pan ${dur} ms`, kind: "cam", skipRM: true });
  c.event(at + dur, () => st.setCam(P.x1, P.y1, 1));
}
function discardClip(c, old, at) {
  const pv = $(".pivot", old), sh = $(".cshadow", old);
  c.curve(pv, at, 380, (q) => { const u = E.in(q); return { transform: tr3(-80 * u, 600 * u, { persp: 1000, rx: 26 * u, rz: -20 * u, sx: 1 - 0.1 * u }), opacity: q < 1 ? 1 : 0 }; }, { label: "the old card is thrown down and away", tok: "ease-in 380", kind: "fly" });
  c.curve(sh, at, 300, (q) => ({ opacity: f2(0.16 * (1 - q)) }), {});
  c.event(at + 400, () => old.remove());
}
const STEPS = [["q1", "Question"], ["q2", "Question"], ["scores", "Results"], ["program", "Program"], ["bridge", "Bridge"], ["today", "Today"], ["celebrating", "Celebrate"], ["done", "Kept"], ["profile", "Profile"]];
class Flow {
  constructor(x) {
    this.x = x; this.gen = 0;
    const left = x.card.sw.parentElement; let side = $(".tx-now", left);
    if (!side) { side = mkEl("tx-now", `<span class="cap">You are here</span><div class="nowt" data-now></div><div class="tsteps" data-steps></div>`); left.appendChild(side); }
    this.side = side;
    x.ctl.innerHTML = `<button data-auto>Play it for me</button><button data-restart>Restart</button>`;
    x.ctl.onclick = (e) => { if (e.target.closest("[data-auto]")) this.auto(); if (e.target.closest("[data-restart]")) this.mount(); };
  }
  hap(n, at) { this.x.card.hap(n, at); }
  say(phase, text) { this.phase = phase; $("[data-now]", this.side).innerHTML = text; $("[data-steps]", this.side).innerHTML = STEPS.map(([p, l]) => `<i class="${p === phase ? "on" : ""}">${l}</i>`).join(""); }
  run(c) {
    c.onHaptic = (n, at) => this.hap(n, at); c.onTick = (t) => this.x.card.strip.set(t);
    c.mount(); this.x.card.strip.render(c.timeline(), false); this.clips.push(c); c.onEnd = () => c.settle(); c.play(0); return c;
  }
  clip() { return new TClip(S.rm ? "fade" : null); }
  skip() { let g = 0; while (this.clips.some((c) => c.live) && g++ < 6) this.clips.filter((c) => c.live).forEach((c) => c.finish(true)); this.clips = this.clips.filter((c) => c.live); }
  unmount() { this.gen++; (this.clips || []).forEach((c) => { c.stop(); c.unmount(); }); this.clips = []; clearTimeout(this.t350); }
  mount() {
    this.unmount(); this.clips = [];
    const st = this.st = new Stage(this.x.st, {}); this.R = {};
    const d = S.dim, low = LOW();
    this.R.q = st.region("quiz", 0, 0, `<div class="qarea" data-qarea></div>`, "r-quiz"); this.R.q.insertAdjacentHTML("afterbegin", deckHTML(5)); $(".dkcount", this.R.q).style.display = "none";
    const heroTokens = low.map((t) => `<span data-htok="${t.id}">${tokenX(t, 30)}</span>`).join("");
    this.R.p = st.region("program", 390, 0, `<div class="stack"><div class="t-display">Your program</div><div class="t-body muted">Built around ${low[0].name} and ${low[1].name}, your two lowest.</div></div>
      <div class="herow" data-hero>${navy(`${bestTag()}<div class="hrow" style="gap:6px">${heroTokens}</div><div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works ${low[0].name}, your lowest score, with ${low[1].name}.</div></div><div class="wrap" style="gap:14px">${meta()}</div>`, "hero")}</div>
      <div class="stack g12"><span class="t-overline muted">Or start with</span>${altRow()}</div>`, "r-prog");
    this.R.b = st.region("bridge", 780, 0, `${iconBack()}<div class="t-display">One action a day. Starting now.</div><div data-twrap>${weekTrack(1, { caption: "Week 1 of 4" })}</div><div class="cardslot" data-slot>${cardHTML(d)}<div class="cshadow"></div></div>`, "r-bridge");
    this.R.b.insertAdjacentHTML("afterbegin", deckHTML(20)); $("[data-deck]", this.R.b).style.opacity = 0;
    this.R.t = addToday(st, { day: 1, streak: 0, kept: 0, left: 19, deckN: 19 }, 1170, 0);
    this.R.pr = st.region("profile", 1560, 0, `<div data-prof></div>`, "r-prof");
    st.setCam(195, 422, 1);
    st.top.innerHTML = `<div class="qtop">${quizTop(20)}</div>`; this.qfill = $(".qbar i", st.top);
    st.setFoot("Continue", "indigo", "disabled");
    this.bindHud(); this.q1();
    this.say("q1", "Pick an answer: the question card is thrown away and the next is drawn from the deck.");
    this.x.card.strip.render({ total: 500, beats: [], haps: [] }, false);
  }
  bindHud() {
    const st = this.st;
    st.foot.onclick = (e) => { const b = e.target.closest(".btn"); if (!b || b.classList.contains("disabled")) return; if (this.phase === "today") return; this.skip(); this.footPress(); };
    st.tabs.onclick = (e) => { const t = e.target.closest(".tab"); if (!t) return; this.skip(); this.tab(t.textContent.trim() === "Profile" ? "profile" : "today"); };
    st.phone.addEventListener("pointerdown", (e) => { if (!e.target.closest(".btn, .tab, .pill, .option")) this.skip(); }, true);
  }
  footTo(c, at, label, hue, disabled) { const st = this.st; c.event(at, () => { const b = st.cta; if (!b) return; setFootLabel(st, label, hue); b.classList.toggle("disabled", !!disabled); if (!S.rm) b.animate([{ transform: "scale(1.03)" }, { transform: "none" }], { duration: 220 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); }); }
  q1() { const a = $("[data-qarea]", this.R.q), s = qSlot(Q1()); a.appendChild(s); this.cur = s; this.qn = 1; this.bindQ(s, "single", () => this.advance()); }
  bindQ(slot, mode, next) {
    const st = this.st;
    slot.addEventListener("click", (e) => { const o = e.target.closest(".option"); if (!o) return; this.hap("select");
      if (mode === "single") { $$(".option", slot).forEach((q) => q.classList.toggle("selected", q === o)); st.cta.classList.remove("disabled"); clearTimeout(this.t350); this.t350 = setTimeout(next, 350 * kk()); }
      else { o.classList.toggle("selected"); st.cta.classList.toggle("disabled", !$(".option.selected", slot)); } });
  }
  advance() {
    const st = this.st, c = this.clip(), old = this.cur, a = $("[data-qarea]", this.R.q), last = this.qn === 2, ns = qSlot(last ? RES() : Q2(), last ? "res" : ""); a.appendChild(ns);
    const m = miniM(this.R.q, ".qslot:last-child .pivot"); this.cur = ns; this.qn++;
    discardClip(c, old, 0); st.o.left = 3 - this.qn + 1; dealClip(c, st, m, QDEAL, 140, { label: last ? "the results card is drawn from the deck" : "the next question is drawn from the deck" });
    const w0 = parseFloat(this.qfill.style.width || "20"), w1 = last ? 100 : 45;
    c.spring(this.qfill, 0, "settle", (v) => ({ width: `${f2(lerp(w0, w1, v))}%` }), { label: "progress bar springs (it outlives the step)", tok: "spring-settle", kind: "mint" });
    if (last) { c.curve($(".qtop", st.top), 420, 260, (q) => ({ opacity: f2(1 - E.in(q)), transform: `translateY(${f2(-14 * E.in(q))}px)` }), { label: "the bar leaves", tok: "dur-base" });
      const rows = $$(".sbar i", ns); rows.forEach((i) => (i.style.transformOrigin = "left")); rows.forEach((i, k) => c.curve(i, 1040 + k * 60, 450, (q) => ({ transform: `scaleX(${f2(E.out(q))})` }), { label: "score bars grow in order", tok: "dur-xslow, 60 ms apart", kind: "mint" })); }
    this.footTo(c, 0, last ? "See your program" : "Continue", "indigo", !last);
    if (!last) c.event(0, () => this.bindQ(ns, "many", () => {}));
    this.run(c);
    if (last) this.say("scores", "Your scores were dealt like any card. <b>See your program</b> pans the camera across the table; your two lowest travel with it.");
    else this.say("q2", "Choose some, then <b>Continue</b>: this card is thrown away and the results are drawn.");
  }
  footPress() { const p = this.phase; if (p === "q2") return this.advance(); if (p === "scores") return this.toProgram(); if (p === "program") return this.toBridge(); if (p === "bridge") return this.toToday(); if (p === "celebrating" || p === "celebrated") return this.toDone(); }
  toProgram() {
    const st = this.st, c = this.clip(), card = $(".qslot.res", this.R.q) || this.cur;
    panClip(c, st, this.R.q, this.R.p, 0, 560, { label: "pan: results to the program, 6% pull-out mid-move" });
    LOW().forEach((d, k) => { const src = $(`.srow.low .tok.dim-${d.id}`, card), dst = $(`[data-htok="${d.id}"] .tok`, this.R.p); if (src && dst) carry(c, st, src, dst, this.R.p, 60 + k * 50, 500, { rim: true, lift: 24, label: "your two lowest scores travel to the program card", tok: "carried 500 ms, a white rim as they reach navy" }); });
    this.footTo(c, 200, "Choose this program", "indigo", false);
    this.run(c); this.say("program", "The program card is the program's deck. <b>Choose this program</b> shelves it at the table edge and draws day 1 from it.");
  }
  toBridge() {
    const st = this.st, c = this.clip(), hero = $("[data-hero]", this.R.p), b = this.R.b, a = sr(st, hero), D = 520;
    const proxy = mkEl("hproxy", "", `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;`), hc = hero.cloneNode(true); hc.style.cssText = "position:absolute;inset:0"; proxy.appendChild(hc);
    const back = mkEl("hback", `<span class="dkmark big">${icon("pair")}</span>`); proxy.appendChild(back); st.fx.appendChild(proxy); hero.style.visibility = "hidden";
    const sx = 150 / a.w, sy = 210 / a.h, tx = 349 - (a.x + a.w / 2), ty = -61 - (a.y + a.h / 2);
    c.curve(proxy, 0, D, (q) => { const u = E.inout(q), air = Math.sin(Math.PI * q); return { transform: `translate(${f2(tx * u)}px,${f2(ty * u - 20 * air)}px) rotate(${f2(9 * u - 6 * air)}deg) scale(${f2(lerp(1, sx, u))},${f2(lerp(1, sy, u))})`, filter: `drop-shadow(0 ${f2(14 * air)}px ${f2(10 * air)}px rgb(38 44 70 / ${f2(0.3 * air)}))`, opacity: q < 1 ? 1 : 0 }; }, { label: "the program card shrinks to a deck at the table edge", tok: "ease-in-out 520", kind: "fly" });
    c.curve(hc, 0, D, (q) => ({ opacity: f2(1 - clamp((q - 0.35) / 0.4, 0, 1)) }), {}); c.curve(back, 0, D, (q) => ({ opacity: f2(clamp((q - 0.35) / 0.4, 0, 1)) }), {});
    panClip(c, st, this.R.p, b, 60, 560, { label: "pan: program to the bridge" });
    const deck = $("[data-deck]", b); c.event(D + 40, () => { deck.style.opacity = 1; proxy.remove(); });
    c.spring(deck, D + 40, "pop", (v) => ({ transform: `translate(${f2(-6 * (1 - v))}px,${f2(8 * (1 - v))}px) rotate(9deg)` }), { label: "the deck lands: 20 cards", tok: "spring-pop" });
    st.o.left = 19; dealClip(c, st, miniM(b, ".pivot"), DEAL.calm, D + 120, { label: "day 1 is drawn from the top" });
    this.footTo(c, 300, "Commit to day 1", "indigo", false);
    this.run(c); this.say("bridge", "Day 1 was drawn onto the bridge. <b>Commit to day 1</b>: the card and the week track travel with you to Today.");
  }
  toToday() {
    const st = this.st, c = this.clip(), b = this.R.b, t = this.R.t;
    panClip(c, st, b, t, 0, 600, { label: "pan: bridge to Today, the card travels with you" });
    carry(c, st, $(".nt", b), $(".nt", t), t, 20, 580, { lift: 30, label: "the day's card travels to Today", tok: "carried 580 ms" });
    carry(c, st, $("[data-twrap]", b), $(".mast .wt", t).parentElement, t, 40, 560, { lift: 6, label: "the week track travels to Today", tok: "carried 560 ms" });
    const tsh = $(".cshadow", t); tsh.style.visibility = "hidden"; c.event(620, () => (tsh.style.visibility = ""));
    st.setTabs("today");
    c.curve(st.tabs, 120, 380, (q) => ({ transform: `translateY(${f2(100 * (1 - E.out(q)))}%)` }), { label: "the tab bar rises; the footer steps up over it", tok: "dur-slow", kind: "cam" });
    c.curve(st.foot, 120, 380, (q) => ({ transform: `translateY(${f2(99 * (1 - E.out(q)))}px)` }), {});
    this.footTo(c, 260, "Mark as done", "green", false);
    this.run(c); this.say("today", "Press <b>Mark as done</b>: the stamp, then (when the write resolves) the card is played onto today's tile and the cascade runs.");
    this.armToday();
  }
  armToday() {
    const st = this.st, t = this.R.t; st.reg = t; st.o = { ...st.o, day: 1, streak: 0, kept: 0, left: 19 };
    const nb = st.cta.cloneNode(true); st.cta.replaceWith(nb); st.cta = nb; nb.classList.remove("disabled", "loading");
    const m = measure(st), x = extras(st, m); this.xT = x;
    const commit = new TClip(S.rm ? "snap" : null), meta = stampClip(commit, st, m, x, { write: 700 });
    const cel = new TClip(S.rm ? "fade" : null); cascadeClip(cel, st, m, x, { chained: true }); bindPills(x, (n) => this.hap(n));
    cel.onEnd = () => { cel.settle(); if (this.phase === "celebrating") this.say("celebrated", "<b>Continue</b> returns the table to rest. Or press the Profile tab: the camera pans to another region."); };
    commit.event(meta.LAND + 1, () => { this.say("celebrating", "The write resolved and the card landed: that is T0 of the cascade. Tap to skip it, or press Continue."); cel.onHaptic = (n, at) => this.hap(n, at); cel.onTick = (T) => this.x.card.strip.set(T); cel.mount(); this.x.card.strip.render(cel.timeline(), false); this.clips.push(cel); cel.play(0); });
    let used = false;
    K.bindPress(nb, { onDown: () => { if (used || this.phase !== "today") return; used = true; this.run(commit); } });
  }
  toDone() {
    const st = this.st, c = this.clip(), x = this.xT;
    c.curve(x.refl, 0, 200, (q) => ({ opacity: f2(1 - E.in(q)), transform: `translateY(${f2(8 * E.in(q))}px)` }), { label: "the pills leave", tok: "dur-fast", kind: "mint" });
    c.event(180, () => { $("[data-ptitle]", x.box).textContent = "Kept for today"; $("[data-psub]", x.box).textContent = "Day 2 opens tomorrow."; });
    c.curve(x.plaque, 180, 360, (q) => ({ transform: `translateY(${f2(jolt(q * 360, -2.5, 100, 44))}px)`, opacity: 1 }), { label: "the plaque settles", tok: "jolt", kind: "mint" });
    this.footTo(c, 0, "Kept for today", "green", true);
    this.run(c); this.say("done", "Done for today. Try the <b>Profile</b> tab: the camera pans to another region of the table.");
  }
  tab(to) {
    const st = this.st; if (!st.tabs.firstChild || this.tabOn === to || (to === "today" && !this.tabOn)) return;
    const c = this.clip(), t = this.R.t, p = this.R.pr, on = to === "profile";
    if (on) { this.fillProfile(); this.base = [this.phase, $("[data-now]", this.side).innerHTML]; }
    $$(".tab", st.tabs).forEach((e, i) => e.classList.toggle("on", (i === 1) === on)); this.hap("select");
    panClip(c, st, on ? t : p, on ? p : t, 0, 460, { label: on ? "pan: Today to Profile" : "pan: Profile to Today", pull: 0.04 });
    c.curve(st.foot, 0, 260, (q) => ({ transform: `translateY(${f2((on ? E.in(q) : 1 - E.out(q)) * 140)}px)` }), { label: "footer CTA steps away / back", tok: "dur-base", kind: "cam" });
    this.run(c); this.tabOn = on ? "profile" : null;
    if (on) this.say("profile", "Profile is another region of the same table. Today stays exactly as you left it; the Today tab pans back."); else this.say(this.base[0], this.base[1]);
  }
  fillProfile() {
    const p = this.R.pr, done = $$(".mast .wt .tile-piece.hue-green", this.R.t).length;
    $("[data-prof]", p).innerHTML = `<div class="stack g16">${navy(`<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div></div>` + statTiles([[String(done), "Actions done"], [String(done ? 1 : 0), "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(S.dim, 26)}<b style="font-size:17px">${S.dim.name}</b></span>`]]))}${section("Your six dimensions", `<div class="card-flat">${spider(DIMS, 280)}</div>`)}</div>`;
  }
  async auto() {
    this.mount(); const g = this.gen, w = async (ms) => { await new Promise((r) => setTimeout(r, ms * kk())); if (g !== this.gen) throw 0; }, click = (el) => el && el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const st = this.st, pd = (el) => { el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, clientX: -9999 })); };
    try {
      await w(400); click($$(".option", this.cur)[0]); await w(350 + 1300);
      $$(".option", this.cur).slice(0, 2).forEach((o) => click(o)); await w(250); click(st.cta); await w(2200);
      click(st.cta); await w(1300); click(st.cta); await w(1700); click(st.cta); await w(1500);
      pd(st.cta); await w(2800); click(st.cta); await w(900);
      this.tab("profile"); await w(1300); this.tab("today");
    } catch (_) { /* restarted */ }
  }
}
const TR_TABLE = `<table class="trt"><thead><tr><th>Transition</th><th>Camera</th><th>What persists and travels</th><th>The move</th></tr></thead><tbody>
<tr><td>question to question</td><td>none</td><td>the progress bar (springs), the deck</td><td>the old card is thrown down and away (380 ms, ease-in); the next is drawn from the deck, flips, lands. Auto-advance 350 ms after a single pick.</td></tr>
<tr><td>last question to results</td><td>none</td><td>the bar leaves</td><td>the results card is drawn like any card; the six bars grow in order, 60 ms apart.</td></tr>
<tr><td>results to program</td><td>pan right, 6% pull-out, 560 ms</td><td>your two lowest-score tokens fly to the program card, gaining a white rim on navy</td><td>the tokens cross while the camera moves.</td></tr>
<tr><td>program to bridge</td><td>pan right, 560 ms</td><td>the program card shrinks to the deck at the table edge</td><td>"Choose this program" shelves it; day 1 is drawn from the top.</td></tr>
<tr><td>bridge to Today</td><td>pan right, 600 ms</td><td>the day's card and the week track are carried; the tab bar rises, the footer steps up over it</td><td>no deal on Today (day 1 was dealt on the bridge).</td></tr>
<tr><td>Today, commit, celebrate, Today</td><td>day: lean 4.5% and back</td><td>everything on Today: the celebration is Today, not a route</td><td>stamp, toss, cascade; Continue returns the table to rest.</td></tr>
<tr><td>day to week</td><td>drop 844 px to the board</td><td>the board (the program's 4 × 5)</td><td>pop-up page; Continue pans back up.</td></tr>
<tr><td>week to program</td><td>pull right out, lights down, push in</td><td>the board's 20 tiles (gathered into a book)</td><td>the book; See how you've changed pans to Profile in daylight.</td></tr>
<tr><td>Today to Profile</td><td>pan, 4% pull-out, 460 ms</td><td>tab bar fixed; footer CTA steps away</td><td>Today stays exactly as left.</td></tr></tbody></table>`;
DEFS["table-flow"] = { id: "table-flow", sec: "transitions", tier: "T1", sig: "The Table", phone: true, says: "One table all the way: cards are drawn, thrown away and carried; the camera pans across it; the things that exist twice travel.",
  tokens: ["cam-pan", "spring-settle", "spring-pop", "select", "press", "thud", "success", "tick(1)"], rm: "fade", rmText: "Each step resolves at once (cards and camera simply there), fades 100 ms where something arrives. Input is never blocked.",
  note: "Play it in the phone: answer, continue, read your scores, choose the program, commit to day 1, press Mark as done, continue, switch tabs. Or <b>Play it for me</b>. The quiz bar, footer CTA and tab bar are HUD: they never move with the camera and stay live (a press snaps whatever is running to its end first). The strip shows the clip that is running now. Day 1 is drawn on the bridge (the restrained deal), the commit is the stamp, the celebration is the cascade. RN: one custom stage with mounted regions and a camera transform, replacing native tabs and route transitions inside onboarding and the two tabs (expo-router stays for auth and the paywall)." + TR_TABLE,
  mount(x) {
    const f = new Flow(x); f.mount();
    return { tl: { total: 500, beats: [], haps: [] }, noScrub: true, replay: () => f.auto(), destroy: () => f.unmount() };
  } };

/* ── swap the Table's cards in for the catalogue's ── */
const REPLACE = { "deal-in": "deal-in", "day-arrival": null, "mark-done-commit": "mark-done-commit", "celebrate-action": "celebrate-action", "celebrate-week": "celebrate-week", "celebrate-program": "celebrate-program", "step-advance": "table-flow", "step-back": null, "tab-switch": null };
for (const [id, nid] of Object.entries(REPLACE)) {
  const i = FX.findIndex((d) => d.id === id); if (i < 0) continue;
  if (nid) FX.splice(i, 1, DEFS[nid]); else FX.splice(i, 1);
}
const tSec = SECS.find((s) => s.id === "transitions"); if (tSec) tSec.sub = "Camera moves across one tabletop";

K.introExtra = () => `<div class="intro tx-intro"><div class="panel"><h3>The Table</h3>
  <span>The app is <b>one tabletop seen from above</b>. Screens are regions of it; a transition is a camera move (pan, lean, drop, pull out); the objects that exist twice (the day's card, the week track, the deck, your two lowest scores) travel instead of being redrawn. <b>Camera distance is the rank of the moment:</b> a day leans in 4.5%, a week drops to the board, a program pulls right out and the lights go down.</span>
  <span class="muted">Hit-stop is a lane on the strip. It holds the clock for real time; the strip's milliseconds exclude it.</span></div>
  <div class="panel"><h3>Table tokens</h3><ul><li><b>Springs:</b> <code>spring-thud</code> 13/520/1 and <code>spring-wobble</code> 9/230/1 (contact), <code>spring-stand</code> 15/190/1 and <code>spring-hinge</code> 17/150/1 (pop-up).</li><li><b>Hit-stop</b> 70 ms, twice in the commit (the slam and the landing). Input is never blocked.</li><li><b>Haptic <code>thud</code></b> (impact Rigid) on the slam; never within 80 ms of <code>success</code>.</li><li><b>Camera</b>: <code>cam-lean</code>, <code>cam-pan</code>, <code>cam-drop</code>, <code>cam-pull</code>. A zoom is never a shake; text never moves relative to other text.</li></ul></div></div>`;
})();
