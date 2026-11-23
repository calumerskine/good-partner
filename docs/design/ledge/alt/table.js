/* Direction A, "The Table": a playable draft of four motion items for Ledge v2.
 *
 * APPROACH (same as effects.js, copied, not imported): damped springs are solved analytically (damping /
 * stiffness / mass as in feel/effects-catalog.md 1.3) and sampled every 10 ms into Web Animations keyframes. Every
 * effect runs on ONE master clock: all WAAPI animations are paused and their currentTime is set from that clock,
 * so speed (0.25 / 0.5 / 1x), Reduce Motion, hit-stop (the clock itself holds for 40-80 ms) and the timeline strip
 * all go through one place. Haptics cannot be felt in a browser, so they are diamonds on the strip and a badge.
 *
 * THE WORLD: each demo is a single "stage": a phone whose content is a table seen from above. Screens are regions
 * of that table (absolutely placed 390x844 rectangles in a camera-driven world layer). A camera move is one
 * transform on the world layer (translate + scale: a pan, a push or a pull; never shake, never applied to text on
 * its own). The top bar, the footer CTA and the tab bar are HUD: they never move with the camera and stay live.
 * Objects that exist in two places (the card, the week track, the deck) are carried between regions by moving the
 * same DOM node through an overlay, so nothing is drawn twice.
 * Everything renders on the real ledge.css / parts.js / screens-v2.js primitives.
 */
(() => {
"use strict";
document.body.dataset.dir = "v2";
applyTokens();

const S = { speed: 1, rm: matchMedia("(prefers-reduced-motion: reduce)").matches, dim: dimById("presence"), scale: 0.8 };
const kk = () => 1 / S.speed;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, x) => a + (b - a) * x;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * kk()));
const H = (s) => { const t = document.createElement("template"); t.innerHTML = s.trim(); return t.content.firstElementChild; };

/* ── easing and springs ─────────────────────────────────────────────── */
const EASE = { out: "cubic-bezier(.33,1,.68,1)", in: "cubic-bezier(.32,0,.67,0)", inout: "cubic-bezier(.37,0,.63,1)", lin: "linear" };
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s, Y = (s) => ((ay * s + by) * s + cy) * s;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, s = x; for (let i = 0; i < 30; i++) { const v = X(s); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = s; else hi = s; s = (lo + hi) / 2; } return Y(s); };
}
const E = { out: bez(.33, 1, .68, 1), in: bez(.32, 0, .67, 0), inout: bez(.37, 0, .63, 1), lin: (t) => t, fall: bez(.2, .6, .4, 1), slam: bez(.5, 0, .9, .4) };
const SPRING = {
  settle: { damping: 20, stiffness: 180, mass: 1 }, bounce: { damping: 16, stiffness: 200, mass: 1 }, pop: { damping: 16, stiffness: 340, mass: 1 },
  card: { damping: 18, stiffness: 170, mass: 1 }, glide: { damping: 26, stiffness: 240, mass: 1, clamp: true },
  // new in this draft: contact springs for objects that LAND (heavier, brief, visible give)
  thud: { damping: 13, stiffness: 520, mass: 1 }, wobble: { damping: 9, stiffness: 230, mass: 1 }, push: { damping: 22, stiffness: 150, mass: 1, clamp: true },
};
const _sp = {};
function SP(name) {
  if (_sp[name]) return _sp[name];
  const c = SPRING[name], m = c.mass || 1, w0 = Math.sqrt(c.stiffness / m), z = c.damping / (2 * Math.sqrt(c.stiffness * m)), wd = w0 * Math.sqrt(1 - z * z);
  const x = (ms) => { const t = ms / 1000; const v = 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); return c.clamp ? Math.min(v, 1) : v; };
  let settle = 0, tail = 0, peak = 0, pv = 0;
  for (let t = 0; t < 5000; t++) { const v = x(t); if (Math.abs(v - 1) > 0.02) settle = t + 1; if (Math.abs(v - 1) > 0.0015) tail = t + 1; if (v > pv) { pv = v; peak = t; } }
  return (_sp[name] = { name, cfg: c, z, x, settle, tail: tail + 10, peak, over: (pv - 1) * 100 });
}
/** Sample a spring (progress 0..1 with overshoot) into keyframes. */
function sampleSpring(sp, fn, step = 10) {
  const n = Math.ceil(sp.tail / step), out = [];
  for (let i = 0; i <= n; i++) out.push({ ...fn(i === n ? 1 : sp.x((i * sp.tail) / n)), offset: i / n });
  return out;
}
/** Sample any curve fn(q in 0..1) over dur ms into keyframes. */
function sampleFn(dur, fn, step = 12) {
  const n = Math.max(2, Math.ceil(dur / step)), out = [];
  for (let i = 0; i <= n; i++) out.push({ ...fn(i / n), offset: i / n });
  return out;
}

/* ── Clip: tracks on one master clock ─────────────────────────────── */
class Clip {
  constructor(rmMode) { this.rm = !!rmMode; this.rmMode = rmMode; this.tr = []; this.pr = []; this.ev = []; this.hp = []; this.fz = []; this.mk = []; this.total = 0; this.end = 0; this.T = 0; this.anims = []; this.raf = 0; this.live = false; this.onTick = null; this.onHaptic = null; this.onEnd = null; this.frozenUntil = 0; this.lost = 0; }
  _t(at, dur, beat) { this.total = Math.max(this.total, at + (beat ?? dur)); this.end = Math.max(this.end, at + dur); }
  /** One WAAPI track. o: ease, label, tok, kind, beatDur; Reduce Motion flags: decor (hide), skipRM (omit), keep (play as is). */
  anim(el, at, dur, kf, o = {}) {
    if (!el) return this;
    if (this.rm) {
      if (o.skipRM) return this;
      if (o.decor) { this.tr.push({ el, at: 0, dur: 0.01, kf: [{ opacity: 0, visibility: "hidden" }, { opacity: 0, visibility: "hidden" }], o: { ...o, beatDur: 0, label: null } }); return this; }
      if (!o.keep) {
        const l = { ...kf[kf.length - 1] }; delete l.offset;
        if (this.rmMode === "fade" && kf[0].opacity !== undefined && +kf[0].opacity === 0 && +l.opacity === 1) { kf = [{ opacity: 0 }, { opacity: 1 }]; at = 0; dur = 100; o = { ...o, ease: EASE.out, beatDur: 100, tok: "Fade 100 ms" }; }
        else { at = 0; dur = 0.01; kf = [l, { ...l }]; o = { ...o, beatDur: 0, ease: "linear", tok: "Snap" }; }
      }
    }
    if (o.decor && !o.fwd) o = { ...o, fwd: true };         // an effect that comes and goes must not paint before it starts
    this.tr.push({ el, at, dur, kf, o }); this._t(at, dur, o.beatDur); return this;
  }
  spring(el, at, name, fn, o = {}) {
    if (this.rm && !o.keep) return this.anim(el, at, 1, [fn(0), fn(1)], o);
    const sp = SP(name); return this.anim(el, at, sp.tail, sampleSpring(sp, fn), { ...o, beatDur: sp.settle, tok: o.tok || "spring-" + name });
  }
  /** A sampled curve track: fn(q) -> style, over dur ms. */
  curve(el, at, dur, fn, o = {}) { return this.anim(el, at, dur, sampleFn(dur, fn), { ...o, ease: "linear" }); }
  /** A procedural track: fn(eased progress). For counters and anything WAAPI cannot animate. */
  proc(at, dur, fn, o = {}) {
    if (this.rm) { if (o.skipRM || o.decor) return this; at = -1; dur = 0.5; }
    this.pr.push({ at, dur, fn, ease: o.ease || E.lin, o, q: NaN }); this._t(at, dur); return this;
  }
  /** A discrete state change. Under Reduce Motion it fires at 0 so the end state is identical. */
  event(at, on, o = {}) { if (this.rm) { if (o.skipRM) return this; at = 0; } this.ev.push({ at, on, state: false }); return this; }
  haptic(name, at, o = {}) { if (this.rm && /^(tick|charge|thud)/.test(name)) return this; this.hp.push({ name, at, fired: false, opt: !!o.opt }); this._t(at, 0); return this; }
  /** Hit-stop: the clock holds for dur ms of real time at timeline time `at`. */
  freeze(at, dur) { if (this.rm) return this; this.fz.push({ at, dur, done: false }); this.mk.push({ label: "hit-stop", at, end: at + 1, tok: dur + " ms freeze", kind: "freeze" }); this.lost += dur; return this; }
  mark(label, at, dur, tok, kind) { this.mk.push({ label, at, end: at + dur, tok, kind }); this._t(at, dur); return this; }
  timeline() {
    const m = new Map();
    for (const t of [...this.tr, ...this.pr]) {
      const o = t.o; if (!o.label) continue; const e = t.at + (o.beatDur ?? t.dur), b = m.get(o.label);
      if (b) { b.at = Math.min(b.at, t.at); b.end = Math.max(b.end, e); } else m.set(o.label, { label: o.label, at: Math.max(0, t.at), end: Math.max(e, 0), tok: o.tok, kind: o.kind });
    }
    this.mk.forEach((k, i) => m.set("#" + i, { ...k }));
    return { total: this.total, beats: [...m.values()].sort((a, b) => a.at - b.at || a.end - b.end), haps: this.hp.map((h) => ({ name: h.name, at: h.at, opt: h.opt })), fz: this.fz.map((f) => ({ at: f.at, dur: f.dur })) };
  }
  mount() {
    this.anims = this.tr.map((t) => {
      // a track that follows an earlier one on the same element must not fill backwards over it
      const later = t.o.fwd || this.tr.some((u) => u !== t && u.el === t.el && u.at < t.at);
      const a = t.el.animate(t.kf, { duration: t.dur, delay: t.at, easing: t.o.ease || "linear", fill: later ? "forwards" : "both" }); a.pause(); return a;
    });
    this.seek(0); return this;
  }
  unmount() { this.stop(); this.anims.forEach((a) => a.cancel()); this.anims = []; }
  /** Keep the end state in the DOM and drop the animations (so the next clip starts from what the eye saw). */
  settle() {
    this.stop();
    for (const a of this.anims) { try { a.commitStyles(); } catch (_) {} a.cancel(); }
    this.anims = [];
    for (const t of this.tr) { const s = t.el.style; if (/^matrix(3d)?\(1, 0, 0, 1, 0, 0\)$|^matrix3d\(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1\)$/.test(s.transform)) s.transform = ""; }
  }
  seek(T) {
    T = Math.max(0, T); this.T = T;
    for (const a of this.anims) a.currentTime = T;
    for (const p of this.pr) { const q = clamp((T - p.at) / p.dur, 0, 1); if (q !== p.q) { p.q = q; p.fn(p.ease(q)); } }
    for (const e of this.ev) if (!e.state && T >= e.at) { e.state = true; e.on(); }
    this.onTick && this.onTick(T);
  }
  _fire(a, b) { for (const h of this.hp) if (!h.fired && h.at > a && h.at <= b) { h.fired = true; this.onHaptic && this.onHaptic(h.name, h.at, h.opt); } }
  /** warp(elapsed) lets a caller compress part of the timeline (the single-tap alternative runs the hold's charge in 140 ms). */
  play(from = 0, warp = null) {
    this.stop(); this.live = true; this.seek(from); this._fire(from > 0 ? from - 0.5 : -1, from);
    let prev = performance.now(), el = 0;
    const step = (now) => {
      const real = now - prev; prev = now;
      if (this.frozenUntil > now) { this.raf = requestAnimationFrame(step); return; }       // hit-stop: nothing moves
      const a = this.T; el += real * S.speed; let T = warp ? warp(el) : a + real * S.speed;
      const f = this.fz.find((z) => !z.done && a < z.at && T >= z.at);
      if (f) { f.done = true; T = f.at; this.frozenUntil = now + f.dur * kk(); }
      this._fire(a, T); this.seek(T);
      if (T >= this.end && !this.fz.some((z) => !z.done)) return this.finish(false);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); this.live = false; }
  /** Snap to the end state (a tap anywhere skips). Haptics that have not fired are dropped, except those named in `keepHap`. */
  finish(skip, keepHap = []) {
    const was = this.live; this.stop(); this.frozenUntil = 0;
    if (skip && was) for (const n of keepHap) { const h = this.hp.find((x) => x.name === n && !x.fired); if (h) { h.fired = true; this.onHaptic && this.onHaptic(n, h.at, false); break; } }
    this.fz.forEach((z) => (z.done = true));
    this.seek(this.end); this.onEnd && this.onEnd(!!skip);
  }
}

/* ── geometry ───────────────────────────────────────────────────────── */
/** A rect of el, in px of the region it sits in (region = a 390x844 rectangle). Measure before any animation is mounted. */
function lr(el, reg) {
  const a = el.getBoundingClientRect(), b = reg.getBoundingClientRect(), k = b.width / 390;
  const r = { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k };
  r.cx = r.x + r.w / 2; r.cy = r.y + r.h / 2; return r;
}
const f2 = (n) => (Math.round(n * 100) / 100);
const tr3 = (x, y, o = {}) => `translate3d(${f2(x)}px,${f2(y)}px,0)${o.persp ? ` perspective(${o.persp}px)` : ""}${o.rx ? ` rotateX(${f2(o.rx)}deg)` : ""}${o.ry ? ` rotateY(${f2(o.ry)}deg)` : ""}${o.rz ? ` rotate(${f2(o.rz)}deg)` : ""}${o.sx !== undefined ? ` scale(${f2(o.sx * 1000) / 1000},${f2((o.sy ?? o.sx) * 1000) / 1000})` : ""}`;
/** Camera: world point (wx, wy) appears at screen point (px, py) at zoom k. Identity view of a region at (rx, ry): cam(rx+195, ry+422, 1). */
const cam = (wx, wy, k = 1, px = 195, py = 422) => `translate(${f2(px - wx * k)}px,${f2(py - wy * k)}px) scale(${f2(k * 1000) / 1000})`;

/* ── the stage: a phone with a world, an overlay and a HUD ─────────── */
const HAPN = ["tap", "select", "press", "success", "triumph", "tick", "charge", "thud", "warn"];
class Stage {
  constructor(host, o = {}) {
    this.host = host; this.o = o; this.regs = {};
    host.innerHTML = `<div class="tstage" style="--s:${S.scale}"><div class="tphone phone ${o.tabs ? "tabs" : ""}">
      <div class="world"></div><div class="tfx"></div>
      <div class="hud-top"></div><div class="hud-foot"></div><div class="hud-tabs"></div><div class="hapbadge"></div></div></div>`;
    this.phone = $(".tphone", host); this.world = $(".world", host); this.fx = $(".tfx", host);
    this.top = $(".hud-top", host); this.foot = $(".hud-foot", host); this.tabs = $(".hud-tabs", host); this.badge = $(".hapbadge", host);
    this.setCam(195, 422, 1);
  }
  setCam(wx, wy, k = 1) { this.world.style.transform = cam(wx, wy, k); }
  region(name, x, y, html, cls = "") {
    const r = H(`<section class="region ${cls}" data-region="${name}" style="left:${x}px;top:${y}px"><div class="body">${html}</div><div class="rfx"></div></section>`);
    r.ox = x; r.oy = y; this.world.appendChild(r); this.regs[name] = r; return r;
  }
  setFoot(label, hue = "indigo", cls = "") { this.foot.innerHTML = btn(label, hue, cls); this.cta = $(".btn", this.foot); return this.cta; }
  setTabs(which) { this.tabs.innerHTML = which ? tabbar(which) : ""; this.phone.classList.toggle("tabs", !!which); }
  haptic(name, opt) { const s = document.createElement("span"); s.textContent = name + (opt ? " (proposed)" : ""); if (opt) s.classList.add("opt"); this.badge.appendChild(s); setTimeout(() => s.remove(), 1000); this.onHaptic && this.onHaptic(name, opt); }
}

/* ── Timeline strip ───────────────────────────────────────────────── */
class Strip {
  constructor(el) { this.el = el; }
  render(tl, onScrub) {
    this.tl = tl; if (!tl) { this.el.innerHTML = ""; return; }
    const span = Math.max(100, tl.total * 1.03), pct = (v) => (v / span) * 100;
    const steps = [25, 50, 100, 250, 500, 1000, 2500, 5000], step = steps.find((s) => span / s <= 8) || 5000;
    let ticks = ""; for (let t = 0; t <= span; t += step) ticks += `<i style="left:${pct(t)}%"></i><b style="left:${pct(t)}%">${t}</b>`;
    const W = 560, cw = (s) => ((s.length * 6.4 + 22) / W) * 100, rows = [], hl = [];
    for (const h of [...tl.haps].sort((a, b) => a.at - b.at)) { const x0 = pct(h.at); let r = rows.findIndex((e) => e <= x0 + 0.1); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = x0 + cw(h.name); hl.push({ ...h, r }); }
    const hh = Math.max(1, rows.length) * 18 + 2;
    const hap = hl.map((h) => `<span class="hap ${h.opt ? "opt" : ""}" data-n="${h.name}" data-at="${h.at}" style="left:${pct(h.at)}%;top:${2 + h.r * 18}px"><i class="hg"></i>${h.name}</span>`).join("");
    const lw = (n) => ((n * 6.3 + 8) / W) * 100;
    const lanes = tl.beats.map((b) => {
      const x = pct(b.at), w = Math.max(pct(b.end - b.at), 0), inst = b.end - b.at <= 1, ms = `${Math.round(b.at)}${inst ? "" : "-" + Math.round(b.end)}`;
      const txt = `${b.label} <em>${ms}</em>`, n = b.label.length + ms.length + 1, rs = 99 - (x + w), ls = x - 1;
      let pos; if (lw(n) <= rs) pos = `left:${x + w + 0.6}%`; else if (lw(n) <= ls) pos = `right:${100 - x + 0.6}%;text-align:right`; else pos = `left:${x}%;max-width:${Math.max(30, 99 - x)}%`;
      return `<div class="lane"><i class="bar ${b.kind || ""} ${inst ? "inst" : ""}" style="left:${x}%;width:${w}%"></i><span class="lbl" style="${pos}">${txt}</span></div>`;
    }).join("");
    const fz = (tl.fz || []).map((f) => `<i class="fzl" style="left:${pct(f.at)}%" title="hit-stop ${f.dur} ms"></i>`).join("");
    this.span = span;
    this.el.innerHTML = `<div class="cap"><span>Timeline, ms from the effect's start (click to scrub)</span><span>${Math.round(tl.total)} ms${tl.fz && tl.fz.length ? " + " + tl.fz.reduce((a, f) => a + f.dur, 0) + " ms hit-stop" : ""}</span></div><div class="plot"><div class="hapl" style="height:${hh}px">${hap}</div>${lanes}${fz}<div class="axis">${ticks}</div><i class="head" style="left:0%"></i></div>`;
    this.head = $(".head", this.el); this.plot = $(".plot", this.el);
    this.plot.onclick = (e) => { const r = this.plot.getBoundingClientRect(); onScrub && onScrub(clamp((e.clientX - r.left) / r.width, 0, 1) * this.span); };
  }
  set(T) { if (!this.tl || !this.head) return; this.head.style.left = clamp((T / this.span) * 100, 0, 100) + "%"; $$(".hap", this.el).forEach((h) => h.classList.toggle("done", +h.dataset.at <= T + 0.01)); }
  flash(name, T) { $$(`.hap[data-n="${name}"]`, this.el).forEach((h) => { if (Math.abs(+h.dataset.at - T) < 2) { h.classList.remove("hit"); void h.offsetWidth; h.classList.add("hit"); } }); }
}

/* ── shared scene pieces ───────────────────────────────────────────── */
const DAY = { day: 8, streak: 6, kept: 7, left: 12 };
const num = (n) => `<span class="roll"><span class="rl" data-roll>${n}</span></span>`;
const deckHTML = (n) => `<div class="deck" data-deck>${[3, 2, 1, 0].map((i) => `<i class="dk" data-dk="${i}" style="--i:${i}"><span class="dkmark">${icon("pair")}</span></i>`).join("")}<span class="dkcount" aria-label="${n} cards left in the deck"><b>${n}</b></span></div>`;
const backHTML = () => `<div class="cardback" aria-hidden="true"><span class="dkmark big">${icon("pair")}</span></div>`;
const cardHTML = (dim) => `<div class="nt"><div class="pivot">${backHTML()}${dealtCard(dim, ACTION)}</div></div>`;
/** Today's masthead with the streak numeral swapped for a roller. */
function todayHTML(o) {
  // a streak of 0 (day 1) still gets its piece, hidden, so the first kept day can bring it in
  const sk = o.streak || 1;
  let m = masthead(o.day, sk, trackV2(o.day, !!o.doneToday));
  m = m.replace(`<b>${sk}</b>`, `<b>${num(o.streak)}</b>`);
  if (!o.streak) m = m.replace('class="ledge soft bordered', 'style="opacity:0" class="ledge soft bordered');
  return `<div class="mast" data-mast>${m}</div><div class="cardslot" data-slot>${o.card === false ? "" : cardHTML(o.dim || S.dim) + "<div class=\"cshadow\"></div>"}</div>`;
}
/** Add a Today region to a stage. */
function addToday(st, o = {}, x = 0, y = 0) {
  const oo = { ...DAY, ...o };
  const reg = st.region("today", x, y, todayHTML(oo), "r-today");
  reg.insertAdjacentHTML("afterbegin", deckHTML(oo.deckN ?? oo.left));
  st.o = { ...(st.o || {}), ...oo }; st.reg = reg; return reg;
}
/** A Today stage in a phone. */
function mkToday(host, o = {}) {
  const st = new Stage(host, { tabs: true }); addToday(st, o);
  st.setFoot(st.o.footLabel || "Mark as done", "green"); st.setTabs("today");
  return st;
}
/** Measure the things the effects aim at. Call before any clip is mounted. */
function measure(st) {
  const reg = st.reg, q = (s) => $(s, reg);
  const tiles = $$(".wt > *", reg), today = $(".tile-piece.today", reg);
  const m = { slot: lr(q("[data-slot]"), reg), card: lr(q(".pivot"), reg), tiles: tiles.map((t) => lr(t, reg)), today: lr(today, reg), wt: lr(q(".wt"), reg),
    streak: q(".streak") && lr(q(".streak"), reg), numeral: lr(q(".t-numeral"), reg), mast: lr(q("[data-mast]"), reg), deck: { x: 349, y: -62 } };
  m.els = { pivot: q(".pivot"), nt: q(".nt"), deal: q(".deal"), back: q(".cardback"), shadow: q(".cshadow"), slot: q("[data-slot]"), tiles, today, wt: q(".wt"), numeral: q(".t-numeral"), streak: q(".streak"), deck: q("[data-deck]"), dk: $$(".dk", reg), rfx: q(".rfx"), mast: q("[data-mast]") };
  return m;
}
const jolt = (t, amp, tau = 90, per = 38) => (t <= 0 ? 0 : amp * Math.exp(-t / tau) * Math.sin(t / per));
const mkEl = (cls, html = "", st = "") => { const e = document.createElement("div"); e.className = cls; if (html) e.innerHTML = html; if (st) e.style.cssText = st; return e; };

/** The deal-in: wind-up at the deck, an arc with perspective tilt and a flip, lift (scale + shadow gap), landing squash, settle, and
 *  neighbours reacting. P holds the dials that separate the bold variant from the restrained one. */
function dealClip(st, m, P, at0 = 0, c0 = null) {
  const c = c0 || new Clip(S.rm ? "fade" : null), el = m.els, C = m.card, D = m.deck;
  const dx0 = D.x - C.cx, dy0 = D.y - C.cy, tc = at0 + P.wind + P.flight;          // tc = contact
  const S0 = { x: 0.43, y: 0.63 };
  const pose = (t) => {
    if (t <= P.wind) { const w = E.out(t / P.wind); return { x: dx0 + 7 * w, y: dy0 - 9 * w, rz: 9 + 5 * w, sx: S0.x * (1 + 0.04 * w), sy: S0.y * (1 + 0.04 * w), ry: 180, rx: 0, lift: 0.15 * w }; }
    const q = clamp((t - P.wind) / P.flight, 0, 1);
    const u = bez(.3, .55, .25, 1)(q), air = Math.sin(Math.PI * q), up = Math.sin(Math.PI * Math.pow(q, 0.8));
    const s = { x: dx0 + 7, y: dy0 - 9 };
    return { x: lerp(s.x, 0, u), y: lerp(s.y, 0, u) - P.arc * air, rz: lerp(14, 0, u) - P.sway * air, rx: P.tilt * air, ry: 180 * (1 - E.inout(clamp(q / P.flipBy, 0, 1))),
      sx: lerp(S0.x * 1.04, 1, u) * (1 + P.lift * up), sy: lerp(S0.y * 1.04, 1, u) * (1 + P.lift * up), lift: up };
  };
  const rest = (t) => {                                                              // t ms after contact
    const d = 1 - SP("thud").x(t), w = 1 - SP("wobble").x(Math.max(0, t - 40));
    return { x: 0, y: P.press * d, rz: P.rock * w * Math.cos(t / 55), sx: 1 + P.squash * d, sy: 1 - P.squash * 1.5 * d, ry: 0, rx: 0, lift: 0 };
  };
  const total = tc + 520, dur = total - at0;
  const frame = (t) => { const T = at0 + t; return T < tc ? pose(t) : rest(T - tc); };
  const stl = (p) => ({ transform: tr3(p.x, p.y, { persp: 1100, rx: p.rx, ry: p.ry, rz: p.rz, sx: p.sx, sy: p.sy }) });
  c.curve(el.pivot, at0, dur, (q) => stl(frame(q * dur)), {});
  // Its shadow stays on the table while the card is in the air: that gap is the lift
  c.curve(el.shadow, at0, dur, (q) => { const p = frame(q * dur), air = p.lift ?? 0;
    return { transform: tr3(p.x + 14 * air, p.y + 6 + 30 * air, { sx: p.sx * (1 - 0.06 * air), sy: p.sy * (1 - 0.1 * air) }), opacity: f2(lerp(0.22, 0.09, air) * (q * dur > P.wind - 10 ? 1 : 0.3)), filter: `blur(${f2(5 + 22 * air)}px)` }; }, {});
  c.event(at0, () => { el.dk[0].style.visibility = "hidden"; });
  c.event(at0 + P.wind + P.flight + 40, () => { el.dk[0].style.visibility = ""; });     // the next card is already on top of the stack
  // Deck reacts: the stack gives a little as the top card leaves, the count ticks
  c.spring(el.deck, at0 + P.wind, "pop", (x) => ({ transform: `translate(${f2(-6 * (1 - x))}px,${f2(8 * (1 - x))}px) rotate(9deg)` }), { label: "deck: stack gives, count ticks", tok: "spring-pop" });
  const cnt = $(".dkcount b", el.deck);
  c.event(at0 + P.wind + 60, () => { cnt.textContent = st.o.left; });
  // Neighbours: the week track and the numeral are on the same table, so they feel the impact
  m.els.tiles.forEach((t, i) => {
    const dist = Math.abs(m.tiles[i].cx - C.cx) / 60, lag = dist * 26;
    c.curve(t, tc + lag, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, -P.nudge, 80, 34))}px)` }), { label: "week track: tiles hop", tok: "jolt " + P.nudge + " px, 26 ms apart" });
  });
  if (P.numeral && el.numeral) c.curve(el.numeral, tc + 40, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, P.numeral, 80, 40))}px)` }), { label: "masthead: numeral nudges", tok: "jolt " + P.numeral + " px" });
  if (P.ring) { const ring = mkEl("ring dust"); ring.style.cssText = `left:0;right:0;top:0;bottom:8px;border-radius:24px`; el.slot.appendChild(ring);
    c.curve(ring, tc, 460, (q) => ({ transform: `scale(${f2(lerp(1, 1.16, E.out(q)))},${f2(lerp(1, 1.2, E.out(q)))})`, opacity: f2(0.5 * (1 - E.out(q))) }), { label: "table ripple under the card", tok: "ease-out", decor: true }); }
  c.haptic("thud", tc, { opt: true });
  return c;
}
const DEAL = {
  bold: { wind: 150, flight: 470, arc: 70, sway: 7, tilt: 22, lift: 0.1, flipBy: 0.72, squash: 0.03, press: 3, rock: 1.1, nudge: 3, numeral: 2, ring: true },
  calm: { wind: 90, flight: 340, arc: 26, sway: 2, tilt: 8, lift: 0.04, flipBy: 0.6, squash: 0.012, press: 1.5, rock: 0.4, nudge: 1.5, numeral: 0, ring: false },
};
/** "The card notices you": touch tilts the card toward the finger (one-off, never idle), spring back on release. */
function bindNotice(st, m) {
  const nt = m.els.nt; if (!nt) return;
  const k = S.scale; let rel = null;
  const aim = (e) => { const r = nt.getBoundingClientRect(), nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), ny = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    nt.style.transition = "transform 90ms cubic-bezier(.33,1,.68,1)"; nt.style.transform = S.rm ? "" : `perspective(900px) rotateX(${f2(-ny * 5)}deg) rotateY(${f2(nx * 6)}deg) scale(.985)`; };
  nt.addEventListener("pointerdown", (e) => { if (rel) rel.cancel(); rel = null; st.haptic("tap"); aim(e); });
  nt.addEventListener("pointermove", (e) => { if (e.buttons) aim(e); });
  const up = () => { if (!nt.style.transform) return; const from = nt.style.transform; nt.style.transition = ""; nt.style.transform = "";
    if (!S.rm) rel = nt.animate([{ transform: from }, { transform: "none" }], { duration: 380 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); };
  nt.addEventListener("pointerup", up); nt.addEventListener("pointerleave", up); nt.addEventListener("pointercancel", up);
}

/* ── Demo: one variant in one phone, with Replay, a timeline strip and a note ── */
const DEMOS = [];
class Demo {
  constructor(def, parent) {
    this.def = def; this.gen = 0; this.clip = null; this.st = null; this.live = null;
    const el = document.createElement("article"); el.className = "tcol"; el.dataset.id = def.id; this.el = el;
    el.innerHTML = `<header class="vhead"><span class="vtag ${def.kind}">${def.kind === "bold" ? "Bold" : def.kind === "esc" ? "Escalation" : "Restrained"}</span><b>${def.title}</b><button class="rp" data-rp>Replay</button></header>
      <div class="vbody"><div class="host"></div><aside class="side"><p class="says">${def.says}</p><div class="opts"></div><div class="hlog" aria-label="Haptic log"><span class="cap">Haptics (felt on device)</span><div class="hl"></div></div></aside></div>
      <div class="strip"></div><p class="note"><b>Says.</b> ${def.note1}</p><p class="note"><b>RN build.</b> ${def.note2}</p>`;
    parent.appendChild(el);
    this.host = $(".host", el); this.strip = new Strip($(".strip", el)); this.hl = $(".hl", el); this.opts = $(".opts", el);
    $("[data-rp]", el).onclick = () => this.replay();
    if (def.opts) def.opts(this, this.opts);
    DEMOS.push(this);
  }
  hapLog(n, opt) { const s = document.createElement("span"); s.className = "hp" + (opt ? " opt" : ""); s.innerHTML = `<i class="hg"></i>${n}`; this.hl.appendChild(s); while (this.hl.children.length > 8) this.hl.firstChild.remove(); }
  /** build -> { st, clip } ; the stage is drawn at its end state until Replay. */
  mount(T) {
    if (this.el.closest("[hidden]")) return this;          // geometry needs a laid-out page
    this.unmount(); this.gen++; this.hl.innerHTML = "";
    const r = this.def.build(this.host, this, S.rm); this.st = r.st; this.clip = r.clip; this.r = r;
    r.clip.onHaptic = (n, at, opt) => { r.st.haptic(n, opt); this.hapLog(n, opt); this.strip.flash(n, at); };
    r.clip.onTick = (t) => this.strip.set(t);
    r.clip.mount(); this.strip.render(r.clip.timeline(), (t) => this.scrub(t));
    r.st.onHaptic = (n, o) => this.hapLog(n, o);
    if (this.def.skip) r.st.phone.addEventListener("pointerdown", () => { if (this.clip && this.clip.live) this.clip.finish(true, this.def.keepHap || []); }, true);
    this.r.mounted && this.r.mounted(this);
    r.clip.seek(T === undefined ? (this.def.rest ?? r.clip.end) : T);
    return this;
  }
  unmount() { if (this.clip) this.clip.unmount(); this.clip = null; this.r && this.r.destroy && this.r.destroy(); }
  scrub(T) { this.mount(T); }
  replay() { this.mount(0); this.hl.innerHTML = ""; this.clip.play(0); }
}

/* ── the haptic table, as the catalogue names them, plus the ones this draft proposes ── */
const HAP_DOC = {
  tap: "impact Light", select: "selection", press: "impact Medium", success: "notification Success", triumph: "impact Heavy x2, 140 ms apart",
  "tick(step)": "impact ladder Soft, Light, Light, Medium, Medium", "charge(step)": "= tick(step), while a hold fills", thud: "proposed: impact Soft, once a day, on the landing", warn: "notification Warning",
};

/* ═══ 1. deal-in ════════════════════════════════════════════════════ */
function buildDeal(P) {
  return (host) => {
    const st = mkToday(host, { deckN: DAY.left + 1 }); const m = measure(st); bindNotice(st, m);
    const c = dealClip(st, m, P);
    const tc = P.wind + P.flight;
    c.mark("wind-up at the deck", 0, P.wind, "anticipation", "ant"); c.mark("arc, flip, lift", P.wind, P.flight, "perspective tilt", "fly"); c.mark("contact + squash", tc, 130, "thud", "hit"); c.mark("settle, wobble", tc + 130, 390, "spring-wobble", "set");
    c.end = tc + 520; c.total = tc + 520;
    return { st, clip: c };
  };
}

/* ═══ extras: objects that only exist during commit and celebrate ═══════════ */
const TILE_FACE = (st, el) => $(".face", el);
function extras(st, m, o = {}) {
  const reg = st.reg, rfx = m.els.rfx, dim = S.dim, x = { dim };
  const F = lr($(".face", m.els.today), reg); m.F = F;
  // the played card: a navy mini card sitting on today's tile
  x.pcard = mkEl(`pcard dim-${dim.id}`, tokenX(dim, 22), `left:${F.x}px;top:${F.y}px;width:${F.w}px;height:${F.h}px;opacity:0`); rfx.appendChild(x.pcard);
  // the kept tile (mint) waits, hidden, beside today's tile and takes its place at the stamp
  x.kept = H(tile(st.o.day, "kept")); x.kept.style.display = "none"; x.kept.classList.add("just"); m.els.today.after(x.kept);
  // the lock-on ring that converges on the tile while the hold charges
  x.lock = mkEl("ring lock", "", `left:${F.cx}px;top:${F.cy}px;width:${F.w + 12}px;height:${F.h + 12}px;margin:${-(F.h + 12) / 2}px 0 0 ${-(F.w + 12) / 2}px;opacity:0`); rfx.appendChild(x.lock);
  x.shock = mkEl("ring shock", "", `left:${F.cx}px;top:${F.cy}px;width:${F.w}px;height:${F.h}px;margin:${-F.h / 2}px 0 0 ${-F.w / 2}px;opacity:0`); rfx.appendChild(x.shock);
  // the seal (commit B) lives on the card
  x.seal = mkEl("seal", `<i class="sring"></i>${icon("check")}<b>Kept</b>`, `left:${m.card.w * 0.5 - 52}px;top:${m.card.h * 0.5 - 56}px;opacity:0`); m.els.pivot.appendChild(x.seal);
  // the plaque (copy + counters) and the reflection pills are dealt into the slot the card leaves
  const kept = st.o.kept, week = ((st.o.day - 1) % 5) + 1;
  x.box = mkEl("celbox", `<div class="plaque card-flat"><div class="stack g4"><div class="t-heading" data-ptitle>Another day kept</div><div class="t-body muted" data-psub>That's one more day of showing up for them.</div></div>
      <div class="cnts"><div class="cnt" data-c="kept"><span class="t-caption muted">Days kept</span><b>${num(kept)}<small> of 20</small></b></div><div class="cnt" data-c="week"><span class="t-caption muted">This week</span><b>${num(week - 1)}<small> of 5</small></b></div></div></div>
    <div class="refl"><span class="t-overline muted">How did that feel?</span><div class="rpills">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`);
  m.els.slot.appendChild(x.box);
  x.plaque = $(".plaque", x.box); x.refl = $(".refl", x.box); x.pills = $$(".pill", x.box);
  x.cKept = $('[data-c="kept"]', x.box); x.cWeek = $('[data-c="week"]', x.box);
  x.box.style.visibility = "hidden";                       // measured, then given back to the tracks
  m.P = lr(x.plaque, reg); m.R = lr(x.refl, reg); m.cKept = lr(x.cKept, reg); m.cWeek = lr(x.cWeek, reg);
  m.pills = x.pills.map((p) => lr(p, reg));
  x.box.style.visibility = ""; x.plaque.style.opacity = 0; x.refl.style.opacity = 0;
  x.last = { kept, week };
  m.x = x; return x;
}
const rollTo = (el, to) => { const r = $("[data-roll]", el); r.textContent = to; };
/** A number that rolls: old digit leaves up, new one rises in, with a squash on the holder. Returns the track. */
function rollTrack(c, holder, at, from, to, o = {}) {
  const r = $(".roll", holder), rl = $("[data-roll]", holder);
  const nw = document.createElement("span"); nw.className = "rl"; nw.textContent = to; r.appendChild(nw);
  c.curve(rl, at, 220, (q) => ({ transform: `translateY(${f2(-E.inout(q) * 100)}%)` }), { label: o.label, tok: o.tok });
  c.curve(nw, at, 220, (q) => ({ transform: `translateY(${f2(-E.inout(q) * 100)}%)` }), {});
}
/** The stamp: today's tile turns mint. Shared by commit A and celebrate A. */
function stampClip(c, st, m, at, o = {}) {
  const x = m.x, F = m.F;
  c.event(at, () => { m.els.today.style.display = "none"; x.kept.style.display = ""; });
  c.spring(x.kept, at, "pop", (v) => ({ transform: `translateY(${f2(-5 * (1 - v))}px) scale(${f2(lerp(0.55, 1, v))})` }), { label: "stamp: tile turns mint", tok: "spring-pop, kept-flip", kind: "mint" });
  c.curve(x.shock, at, 520, (q) => ({ transform: `scale(${f2(lerp(1, 3.1, E.out(q)))})`, opacity: f2(0.75 * (1 - E.out(q))) }), { label: "mint ring on the table", tok: "ring-burst", decor: true });
  c.curve(x.lock, Math.max(0, at - 20), 100, (q) => ({ opacity: f2(1 - q), transform: "scale(1)" }), {});
  c.haptic("success", at);
}
/** The played card on today's tile: absent until contact, squashed by it, then turned over at the stamp (the written record takes its place). */
function pcardTrack(c, x, tHit, tStamp) {
  const end = tStamp + 140;
  c.curve(x.pcard, 0, end, (q) => { const t = q * end;
    if (t < tHit) return { opacity: 0, transform: "none" };
    if (t < tStamp) { const d = 1 - SP("thud").x(t - tHit); return { opacity: 1, transform: `scale(${f2(1 + 0.4 * d)},${f2(1 - 0.45 * d)})` }; }
    const k = E.in(clamp((t - tStamp) / 130, 0, 1)); return { opacity: f2(1 - k), transform: `perspective(500px) rotateX(${f2(-80 * k)}deg)` }; },
    {});
  c.mark("contact: the card squashes on the tile", tHit, 60, "spring-thud", "hit"); c.mark("card turns over (the record takes its place)", tStamp, 130, "kept-flip", "mint");
}
const FOOT_CHARGE = (st) => { const f = $(".face", st.cta); const i = document.createElement("i"); i.className = "charge"; f.prepend(i); return i; };
const hopTiles = (c, m, at, fromEl, amp = 3, lagPer = 28, also = []) => {
  const F = m.F, reg = m.els.rfx.parentNode, list = [...m.els.tiles.filter((t) => t !== m.els.today).map((t) => [t, lr(t, reg)]), ...also.map((t) => [t, F])];
  list.forEach(([t, r]) => { const d = Math.abs(r.cx - F.cx) / 60;
    c.curve(t, at + d * lagPer, 340, (q) => ({ transform: `translateY(${f2(jolt(q * 340, -amp, 80, 34))}px)` }), { label: "week track: tiles hop", tok: "jolt " + amp + " px, " + lagPer + " ms apart" }); });
};
const punch = (c, st, reg, at, F, amp = 0.028) => c.curve(st.world, at, 300, (q) => { const d = 1 - SP("pop").x(q * 300); return { transform: cam(reg.ox + F.cx, reg.oy + F.cy, 1 + amp * d, F.cx, F.cy) }; }, { label: "scene punch (one zoom, no shake)", tok: "scale " + (1 + amp).toFixed(3) + " about the contact, 300 ms", kind: "cam", skipRM: true });

/* ═══ 2. mark-done-commit ═══════════════════════════════════════════ */
const CH = 560;
/** A: hold to play. Charge (lock-on ring, button fill, the card lifts, tick ladder), cock, slam, hit-stop, stamp. */
function commitA(st, m, x) {
  const c = new Clip(S.rm ? "snap" : null), el = m.els, C = m.card, F = m.F;
  const dx = F.cx - C.cx, dy = F.cy - C.cy, sxT = F.w / C.w, syT = F.h / C.h;
  const tFly = CH + 70, FL = 170, tHit = tFly + FL, tStamp = tHit + 60;
  const pose = (t) => {
    if (t <= CH) { const k = E.inout(t / CH); return { x: 0, y: -20 * k, rx: 9 * k, rz: -2.5 * k, sx: 1 + 0.05 * k, sy: 1 + 0.05 * k, lift: k, o: 1 }; }
    if (t <= tFly) { const w = E.out((t - CH) / 70); return { x: -4 * w, y: -20 - 8 * w, rx: 9 + 3 * w, rz: -2.5 - 3 * w, sx: 1.05 + 0.02 * w, sy: 1.05 + 0.02 * w, lift: 1, o: 1 }; }
    const q = clamp((t - tFly) / FL, 0, 1), u = bez(.55, 0, .9, .45)(q), bow = Math.sin(Math.PI * u);
    return { x: lerp(-4, dx, u) - 26 * bow, y: lerp(-28, dy, u) - 18 * bow, rx: lerp(12, 0, E.out(q)), rz: lerp(-5.5, 0, u) - 9 * bow, sx: lerp(1.07, sxT, u), sy: lerp(1.07, syT, u), lift: 1 - u, o: q < 1 ? 1 : 0 };
  };
  const pst = (p) => ({ transform: tr3(p.x, p.y, { persp: 1000, rx: p.rx, rz: p.rz, sx: p.sx, sy: p.sy }), opacity: p.o });
  c.curve(el.pivot, 0, tHit, (q) => pst(pose(q * tHit)), {});
  c.curve(el.shadow, 0, tHit, (q) => { const p = pose(q * tHit), a = p.lift; return { transform: tr3(p.x + 16 * a, p.y + 8 + 34 * a, { sx: p.sx, sy: p.sy }), opacity: f2(lerp(0.16, 0.1, a) * p.o), filter: `blur(${f2(5 + 20 * a)}px)` }; }, {});
  // the lock-on ring converges on the destination while the hold fills, a second read of the charge
  c.curve(x.lock, 0, CH, (q) => { const k = E.out(q); return { transform: `scale(${f2(lerp(2.1, 1, k))})`, opacity: f2(Math.min(1, q * 3) * 0.95) }; }, { label: "hold: card lifts, ring locks on the slot, button fills", tok: "charge 0 to 1, " + CH + " ms", kind: "wait" });
  c.curve(el.today, 0, CH, (q) => { const k = E.inout(q); return { transform: `translateY(${f2(-4 * k)}px) scale(${f2(1 + 0.07 * k)})` }; }, {});
  const fill = $(".charge", st.foot);
  c.curve(fill, 0, CH, (q) => ({ transform: `scaleX(${f2(q)})` }), { keep: true });
  c.curve(fill, tStamp, 160, (q) => ({ opacity: f2(1 - q) }), { skipRM: true });
  // after contact: the played card squashes on the tile, then the stamp
  pcardTrack(c, x, tHit, tStamp);
  c.freeze(tHit, 70);
  stampClip(c, st, m, tStamp);
  punch(c, st, st.reg, tHit, F);
  hopTiles(c, m, tHit, el.today, 3, 30, [x.kept]);
  c.curve(el.streak, tHit + 40, 340, (q) => ({ transform: `translateY(${f2(jolt(q * 340, 2, 80, 40))}px)` }), { label: "streak piece nudges", tok: "jolt 2 px" });
  ["tick(0)", "tick(1)", "tick(2)", "tick(3)", "tick(4)"].forEach((n, i) => c.haptic(n, i * 110));
  c.haptic("press", tHit);
  c.mark("cock (a beat of wind-up)", CH, 70, "ease-out", "ant"); c.mark("slam, card folds into the tile", tFly, FL, "ease-in, perspective flattens", "fly");
  c.total = tStamp + 420; c.end = tStamp + 420;
  c.meta = { CH, tHit, tStamp };
  return c;
}
/** B: press and stamp. The card stays where it is: it dips on the press frame, a seal comes down on it, hit-stop, the card gives. */
function commitB(st, m, x) {
  const c = new Clip(S.rm ? "snap" : null), el = m.els;
  const tRel = 120, tImp = tRel + 160;
  const pose = (t) => {
    if (t <= 90) { const k = E.out(t / 90); return { y: 3.5 * k, s: 1 - 0.012 * k, rz: 0 }; }
    if (t < tImp) return { y: 3.5, s: 0.988, rz: 0 };
    const d = 1 - SP("thud").x(t - tImp), w = 1 - SP("wobble").x(Math.max(0, t - tImp - 40));
    return { y: 3.5 * (1 - SP("settle").x(t - tImp)) + 6 * d, s: 0.988 + 0.012 * SP("settle").x(t - tImp) - 0.01 * d, rz: 0.9 * w * Math.cos((t - tImp) / 60) };
  };
  c.curve(el.pivot, 0, tImp + 520, (q) => { const p = pose(q * (tImp + 520)); return { transform: tr3(0, p.y, { rz: p.rz, sx: p.s }) }; }, {});
  c.curve(el.shadow, 0, tImp + 520, (q) => { const p = pose(q * (tImp + 520)); return { transform: tr3(0, 6 - p.y * 0.5), opacity: 0.16 }; }, {});
  // the seal: comes down from above the card, lands, squashes, stays
  c.curve(x.seal, tRel, tImp - tRel + 560, (q) => { const t = q * (tImp - tRel + 560) + tRel;
    if (t < tImp) { const k = E.in((t - tRel) / (tImp - tRel)); return { opacity: f2(Math.min(1, k * 2.4)), transform: `scale(${f2(lerp(1.9, 1.04, k))}) rotate(${f2(lerp(-26, -12, k))}deg)` }; }
    const d = 1 - SP("thud").x(t - tImp); return { opacity: 1, transform: `scale(${f2(1 + 0.12 * d)},${f2(1 - 0.12 * d)}) rotate(${f2(-12)}deg)` }; }, { label: "seal descends, lands, stays", tok: "ease-in, spring-thud", kind: "fly", beatDur: tImp - tRel + 120 });
  const ring = $(".sring", x.seal);
  c.curve(ring, tImp, 480, (q) => ({ transform: `scale(${f2(lerp(1, 1.9, E.out(q)))})`, opacity: f2(0.8 * (1 - E.out(q))) }), { label: "ink ring spreads", tok: "ease-out", decor: true });
  c.curve(x.shock, tImp, 520, (q) => ({ transform: `scale(${f2(lerp(1, 1.4, E.out(q)))})`, opacity: 0 }), { decor: true });
  // the table ripple under the card
  const rip = mkEl("ring dust", "", "left:0;right:0;top:0;bottom:8px;border-radius:24px"); el.slot.appendChild(rip);
  c.curve(rip, tImp, 460, (q) => ({ transform: `scale(${f2(lerp(1, 1.12, E.out(q)))},${f2(lerp(1, 1.16, E.out(q)))})`, opacity: f2(0.5 * (1 - E.out(q))) }), { label: "table ripple under the card", tok: "ease-out", decor: true });
  c.freeze(tImp, 50);
  m.els.tiles.forEach((t, i) => { if (t === el.today) return; const d = Math.abs(m.tiles[i].cx - m.card.cx) / 60;
    c.curve(t, tImp + d * 24, 330, (q) => ({ transform: `translateY(${f2(jolt(q * 330, -1.6, 80, 34))}px)` }), { label: "week track: tiles hop", tok: "jolt 1.6 px" }); });
  c.haptic("press", 0); c.haptic("success", tImp);
  c.mark("press: card dips on the press frame", 0, 90, "dur-press, ease-out", "ant");
  c.mark("finger up: the seal is released", tRel, tImp - tRel, "ease-in", "wait");
  c.total = tImp + 520; c.end = tImp + 520; c.meta = { tRel, tImp };
  return c;
}

/* The press controller: pointer hold (A) or press-and-release (B); VoiceOver activate and the keyboard take the single-tap path. */
function bindPress(demo, r, o) {
  const st = r.st, c = r.clip; const b = st.cta; let state = "idle", holding = false, raf = 0, T = 0, t0 = 0, usedPointer = false;
  const fresh = () => { c.hp.forEach((h) => (h.fired = false)); c.fz.forEach((z) => (z.done = false)); };
  let done = () => { state = "done"; };
  function commitNow(quick) {
    if (state === "done" || state === "playing") return; state = "playing"; cancelAnimationFrame(raf);
    if (demo.push) demo.push(c);                      // a flow tracks it so a tap elsewhere can skip it
    const base = done; done = () => { base(); if (demo.push) c.settle(); };
    if (S.rm) { st.haptic("press"); demo.hapLog("press"); c.onEnd = null; c.finish(false); done(); return; }
    if (quick) {                                    // single-tap path: one `tap` on the press frame, the charge is skipped (140 ms), the same slam and stamp follow
      fresh(); c.hp.forEach((h) => { if (/^tick/.test(h.name)) h.fired = true; }); st.haptic("tap"); demo.hapLog("tap");
      c.onEnd = done; c.play(0, (e) => (e < 140 ? o.hold * E.inout(e / 140) : o.hold + (e - 140)));
    } else { c.onEnd = done; c.play(o.hold); }
  }
  function down(e) {
    if (state !== "idle" || o.tapOnly) return; usedPointer = true;
    if (S.rm) return commitNow(false);
    holding = true; state = "holding"; fresh(); c.stop(); T = 0; t0 = performance.now();
    if (o.pressHaptic) { st.haptic("press"); demo.hapLog("press"); c.hp.find((h) => h.name === "press" && h.at === 0).fired = true; }
    const loop = (now) => { if (!holding) return; const nT = (now - t0) * S.speed, tt = Math.min(nT, o.hold); c._fire(T - 0.001, tt); c.seek(tt); T = tt;
      if (o.auto && nT >= o.hold) { holding = false; return commitNow(false); } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  function up() {
    if (!holding) return; holding = false; cancelAnimationFrame(raf);
    if (!o.auto) return commitNow(false);          // B: the release is the commit
    state = "reversing"; const T0 = T, s0 = performance.now(), dur = Math.max(160, T0 * 0.45) * kk();   // A: let go early and the card sets back down
    const back = (now) => { const q = clamp((now - s0) / dur, 0, 1); c.seek(T0 * (1 - E.out(q))); if (q < 1) raf = requestAnimationFrame(back); else { state = "idle"; fresh(); c.hp.forEach((h) => (h.fired = false)); } };
    raf = requestAnimationFrame(back);
  }
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) {} down(e); });
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  // assistive activate (VoiceOver double-tap, Switch Control, Enter/Space): arrives as a click with no pointer sequence
  b.addEventListener("click", (e) => { if (usedPointer) { usedPointer = false; return; } commitNow(true); });
  b.setAttribute("aria-label", o.auto ? "Mark as done. Hold to play, or double-tap to activate." : "Mark as done");
  r.quick = () => { if (state === "idle") commitNow(true); };
  r.hold = () => down();
}
function buildCommit(kind) {
  return (host) => {
    const st = mkToday(host); const m = measure(st); const x = extras(st, m);
    FOOT_CHARGE(st); st.foot.insertAdjacentHTML("beforeend", `<span class="t-caption muted center">${kind === "A" ? "Hold to play today's card. VoiceOver: double-tap." : "&nbsp;"}</span>`);
    const clip = kind === "A" ? commitA(st, m, x) : commitB(st, m, x);
    const r = { st, clip, m, x };
    r.mounted = (demo) => bindPress(demo, r, kind === "A" ? { hold: CH, auto: true } : { hold: clip.meta.tRel, auto: false, pressHaptic: true });
    return r;
  };
}

/* ═══ 3. celebrate-action ═══════════════════════════════════════════ */
const setFootLabel = (st, label, hue) => { const s = $(".face > span:last-child", st.cta); if (s) s.textContent = label; if (hue) st.cta.className = st.cta.className.replace(/hue-\w+/, "hue-" + hue); };
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** The figure burst. Every dimension throws its own shapes its own way, so day 15 is not day 1:
 *  presence rings out, expression fans up, initiative shoots straight, resilience falls and bounces, curiosity spirals, reliability drops into rows. */
const BURST = { presence: "rings", expression: "fan", initiative: "shoot", resilience: "heavy", curiosity: "spiral", reliability: "rows" };
function burstClip(c, st, m, at, dim) {
  const F = m.F, kind = BURST[dim.id], rnd = seeded(dim.id.length * 977 + 13), rfx = m.els.rfx, cls = `dim-${dim.id}`, parts = [];
  const mk = (shape, w, h, bg) => { const e = mkEl(`bp ${cls} ${shape}`, "", `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;left:${F.cx}px;top:${F.cy}px;${bg ? "background:" + bg : ""};opacity:0`); rfx.appendChild(e); return e; };
  const col = (i) => ["var(--d-face)", "var(--d-figure)", "var(--green-face)"][i % 3];
  if (kind === "rings") {
    [0, 1, 2].forEach((i) => { const e = mk("ringp", 40, 40); e.style.borderColor = i === 1 ? "var(--d-figure)" : "var(--d-face)";
      c.curve(e, at + 40 + i * 120, 620, (q) => ({ transform: `scale(${f2(lerp(0.3, 4.4, E.out(q)))})`, opacity: f2(0.9 * (1 - q) * Math.min(1, q * 8)) }), { label: "burst: rings (presence)", tok: "ring x3, 120 ms apart", decor: true }); });
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, e = mk("dotp", 12, 12, col(i)), v = 0.16 + rnd() * 0.1;
      c.curve(e, at + 60, 620, (q) => ({ transform: `translate(${f2(Math.cos(a) * v * q * 620)}px,${f2(Math.sin(a) * v * q * 620)}px) scale(${f2(Math.sin(Math.PI * q))})`, opacity: 1 }), { decor: true }); }
  } else if (kind === "fan") {
    for (let i = 0; i < 12; i++) { const a = (-165 + (i / 11) * 150) * Math.PI / 180, v = 0.5 + rnd() * 0.3, e = mk("pillp", 14, 30, col(i)), L = 760;
      c.curve(e, at + 20 + (i % 3) * 20, L, (q) => { const t = q * L; return { transform: `translate(${f2(Math.cos(a) * v * t)}px,${f2(Math.sin(a) * v * t + 0.0009 * t * t)}px) rotate(${f2(a * 57.3 + 90)}deg) scale(${f2(Math.min(1, q * 9) * (1 - Math.pow(q, 3)))})`, opacity: 1 }; }, { label: "burst: fan (expression)", tok: "12 pills, low gravity", decor: true }); }
  } else if (kind === "shoot") {
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + rnd() * 0.2, v = 0.7 + rnd() * 0.5, e = mk("bolt", 6, 26 + rnd() * 14, col(i)), L = 460;
      c.curve(e, at, L, (q) => { const t = q * L, r = v * t * (1 - 0.35 * q); return { transform: `translate(${f2(Math.cos(a) * r)}px,${f2(Math.sin(a) * r)}px) rotate(${f2(a * 57.3 + 90)}deg) scaleY(${f2(1 - q * 0.8)})`, opacity: f2(Math.min(1, q * 12) * (1 - Math.pow(q, 2.2))) }; }, { label: "burst: straight lines (initiative)", tok: "14 bolts, no gravity, 460 ms", decor: true }); }
  } else if (kind === "heavy") {
    for (let i = 0; i < 14; i++) { const a = (-150 + rnd() * 120) * Math.PI / 180, v = 0.35 + rnd() * 0.3, e = mk(i % 2 ? "sqp" : "dotp", 12 + rnd() * 12, 0, col(i)), L = 820, floor = 150 + rnd() * 30;
      e.style.height = e.style.width; e.style.marginTop = e.style.marginLeft;
      c.curve(e, at + (i % 4) * 14, L, (q) => { const t = q * L; let y = Math.sin(a) * v * t + 0.0016 * t * t; if (y > floor) y = floor - Math.abs(Math.sin(t / 58)) * 18 * Math.exp(-(t - 360) / 200); return { transform: `translate(${f2(Math.cos(a) * v * t)}px,${f2(y)}px) rotate(${f2(t * 0.3)}deg) scale(${f2(Math.min(1, q * 10) * (1 - Math.pow(q, 4)))})`, opacity: 1 }; }, { label: "burst: falls and bounces (resilience)", tok: "14 pieces, heavy gravity, one bounce", decor: true }); }
  } else if (kind === "spiral") {
    for (let i = 0; i < 14; i++) { const a0 = (i / 14) * 6.283, v = 0.13 + (i % 4) * 0.04, e = mk("dotp", 9 + (i % 3) * 3, 0, col(i)), L = 760;
      e.style.height = e.style.width; e.style.marginTop = e.style.marginLeft;
      c.curve(e, at + i * 12, L, (q) => { const t = q * L, a = a0 + t * 0.0058, r = v * t; return { transform: `translate(${f2(Math.cos(a) * r)}px,${f2(Math.sin(a) * r)}px) scale(${f2(Math.sin(Math.PI * Math.pow(q, 0.8)))})`, opacity: 1 }; }, { label: "burst: spiral (curiosity)", tok: "14 dots, orbiting outward", decor: true }); }
  } else {
    for (let i = 0; i < 12; i++) { const col_ = i % 6, row = Math.floor(i / 6), e = mk("sqp", 16, 16, col(i)), tx = (col_ - 2.5) * 30, ty = -36 - row * 26, L = 720;
      c.curve(e, at + 20 + col_ * 36 + row * 60, L, (q) => { const t = q * L, fall = Math.min(1, t / 240), y = lerp(-170, ty, E.in(fall)) + (t > 240 ? -Math.abs(Math.sin((t - 240) / 52)) * 10 * Math.exp(-(t - 240) / 140) : 0); return { transform: `translate(${f2(tx)}px,${f2(y)}px) scale(${f2(Math.min(1, q * 14) * (1 - Math.pow(q, 5)))})`, opacity: 1 }; }, { label: "burst: drops into rows (reliability)", tok: "12 squares, two tidy rows", decor: true }); }
  }
}
/** A chip flies from the tile to a counter on a bezier arc. */
function chipClip(c, st, m, from, to, tArr, i, n, colour) {
  const FL = 330, dep = tArr - FL - (n - 1 - i) * 34, rfx = m.els.rfx;
  const e = mkEl("chip", "", `left:0;top:0;background:${colour}`); rfx.appendChild(e);
  const mx = (from.x + to.x) / 2 - 36 * (i % 2 ? 1 : -1) + (i - 1.5) * 8, my = Math.min(from.y, to.y) - 40 - (i % 2) * 22;
  c.curve(e, dep, FL, (q) => { const u = E.inout(q), a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
    return { transform: `translate(${f2(a * from.x + b * mx + d * to.x)}px,${f2(a * from.y + b * my + d * to.y)}px) translate(-50%,-50%) scale(${f2(Math.min(1, q * 8) * lerp(1, 0.6, q))})`, opacity: f2(Math.min(1, q * 10) * (q > 0.93 ? (1 - q) / 0.07 : 1)) }; },
    { label: "chips fly into the counters", tok: "bezier arc, 330 ms, 34 ms apart", decor: true });
}
/** The three counters: a group of chips each, the number rolls on the last arrival, tick(step) as it lands. */
function counters(c, st, m, x, o = {}) {
  const F = m.F, from = { x: F.cx, y: F.cy };
  const kinds = [["week", m.cWeek, x.cWeek, 560, 1, x.last.week - 1, x.last.week], ["streak", m.streak, m.els.streak, 650, 2, st.o.streak, st.o.streak + 1], ["kept", m.cKept, x.cKept, 740, 3, st.o.kept - 1 + 1, 0]];
  kinds.forEach(([name, r, holder, tArr, step, a, b], k) => {
    if (!r || !holder) return;
    const to = { x: name === "week" ? r.x + 30 : name === "kept" ? r.x + 30 : r.x + 34, y: r.y + r.h / 2 };
    for (let i = 0; i < 4; i++) chipClip(c, st, m, from, to, tArr, i, 4, ["var(--d-face)", "var(--green-face)", "var(--d-figure)", "var(--d-face)"][i]);
    const hold = name === "streak" ? $("b", holder) : $("b", holder);
    const isNew = name === "streak" && !st.o.streak;      // day 1: the streak piece is brought in by its first kept day
    c.spring(holder, tArr, "pop", (v) => ({ transform: `scale(${f2(lerp(isNew ? 0.5 : 1.24, 1, v))})`, opacity: isNew ? Math.min(1, v * 4) : 1 }), { label: "counters tick: week, streak, days kept", tok: "spring-pop, tick ladder", kind: "mint" });
    const val = name === "kept" ? [st.o.kept, st.o.kept + 1] : name === "week" ? [x.last.week - 1, x.last.week] : [st.o.streak, st.o.streak + 1];
    rollTrack(c, holder, tArr, val[0], val[1]);
    c.haptic(`tick(${step})`, tArr);
  });
}
const FOOT_TO_CONTINUE = (c, st, at) => c.event(at, () => { setFootLabel(st, "Continue", "indigo"); $$(".charge", st.cta).forEach((e) => (e.style.display = "none")); const b = st.cta; b.animate([{ transform: "scale(1.04)" }, { transform: "none" }], { duration: 220 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); });

/** A: the cascade. T0 is the stamp. */
function celebrateA(st, m, x, o = {}) {
  const c = new Clip(S.rm ? "fade" : null), F = m.F, el = m.els;
  if (!o.chained) { stampClip(c, st, m, 0); hopTiles(c, m, 0, el.today, 2.5, 30, [x.kept]); pcardTrack(c, x, -1e6, 0); }
  burstClip(c, st, m, 20, x.dim);
  c.mark("burst: the dimension's figures leave the tile", 20, 760, "per-dimension path", "mint");
  // the plaque is dealt from the tile into the slot the card left
  const Pc = { x: m.P.cx, y: m.P.cy };
  c.spring(x.plaque, 100, "bounce", (v) => ({ transform: `translate(${f2((F.cx - Pc.x) * (1 - v))}px,${f2((F.cy - Pc.y) * (1 - v))}px) scale(${f2(lerp(0.16, 1, v))}) rotate(${f2(-9 * (1 - v))}deg)`, opacity: Math.min(1, v * 6) }), { label: "plaque is dealt from the tile", tok: "spring-bounce", kind: "fly" });
  counters(c, st, m, x);
  // the week track and the whole table lean in a little while the numbers settle, then ease back out
  const k0 = 1.045, wy = m.wt.cy;
  c.curve(st.world, 0, 1140, (q) => { const t = q * 1140, pun = o.chained ? 0 : 0.022 * (1 - SP("pop").x(t)), k = 1 + pun + (k0 - 1) * (E.out(Math.min(1, t / 320)) * (1 - E.inout(clamp((t - 520) / 580, 0, 1)))); return { transform: cam(st.reg.ox + 195, st.reg.oy + wy, k, 195, wy) }; }, { label: "camera: push toward the track, ease back", tok: "scale 1.045 about the track, 1140 ms", kind: "cam", skipRM: true });
  x.pills.forEach((p, i) => { const a = [-9, 4, 8][i];
    c.spring(p, 650 + i * 70, "card", (v) => ({ transform: `translate(0,${f2(-52 * (1 - v))}px) rotate(${f2(a * (1 - v))}deg) scale(${f2(lerp(0.8, 1, v))})`, opacity: Math.min(1, v * 5) }), { label: "reflection pills are dealt", tok: "spring-card, 70 ms apart", kind: "fly" }); });
  c.curve(x.refl, 630, 120, (q) => ({ opacity: f2(q) }), { label: "reflection prompt", tok: "dur-fast" });
  FOOT_TO_CONTINUE(c, st, 0);
  c.end = 1240; c.total = 1240;
  return c;
}
/** B: the keepsake. The sealed card turns over into its tile, the tile is filed in the slot, the counters roll. */
function celebrateB(st, m, x, o = {}) {
  const c = new Clip(S.rm ? "fade" : null), F = m.F, C = m.card, el = m.els, rfx = el.rfx;
  const W = 196, kt = mkEl("ktile " + `dim-${x.dim.id}`, dimTile(x.dim, W), `left:${C.cx - W / 2}px;top:${C.cy - W / 2}px;width:${W}px;height:${W}px;opacity:0`);
  const ksh = mkEl("kshadow", "", `left:${C.cx - W / 2}px;top:${C.cy - W / 2}px;width:${W}px;height:${W}px;opacity:0`); rfx.appendChild(ksh); rfx.appendChild(kt);
  const sx = F.w / W, sy = F.h / W, dx = F.cx - C.cx, dy = F.cy - C.cy;
  // the card turns on its edge and is gone; the tile turns in from the other side
  c.curve(el.pivot, 0, 160, (q) => ({ transform: `perspective(900px) rotateY(${f2(-90 * E.in(q))}deg)`, opacity: q < 1 ? 1 : 0 }), { label: "card turns over into its tile", tok: "kept-flip, spring-card", kind: "fly" });
  c.curve(el.shadow, 0, 160, (q) => ({ opacity: f2(0.16 * (1 - q)), transform: "translateY(6px)" }), {});
  const ph = (t) => {
    if (t < 160) return { o: 0, x: 0, y: 0, ry: 90, s: 1, lift: 0 };
    if (t < 470) { const v = SP("card").x(t - 160), l = Math.sin(Math.PI * clamp((t - 160) / 310, 0, 1)); return { o: 1, x: 0, y: 0, ry: 90 * (1 - v), s: 1 + 0.07 * l, lift: l * 0.8 }; }
    const q = clamp((t - 470) / 330, 0, 1), u = E.inout(q), arc = Math.sin(Math.PI * u);
    return { o: q < 1 ? 1 : 0, x: dx * u, y: dy * u - 36 * arc, ry: 0, s: lerp(1, 1, u), sxq: lerp(1, sx, u), syq: lerp(1, sy, u), rz: -9 * arc, lift: 0.8 * (1 - u) + 0.5 * arc };
  };
  c.curve(kt, 0, 800, (q) => { const p = ph(q * 800); return { opacity: p.o, transform: tr3(p.x, p.y, { persp: 900, ry: -p.ry, rz: p.rz || 0, sx: (p.sxq ?? p.s), sy: (p.syq ?? p.s) }) }; }, { label: "tile turns in, lifts, flies to its slot", tok: "spring-card, ease-in-out, 330 ms", kind: "fly" });
  c.curve(ksh, 0, 800, (q) => { const p = ph(q * 800); return { opacity: f2(p.o * (0.22 - 0.1 * p.lift)), transform: tr3(p.x + 12 * p.lift, p.y + 8 + 28 * p.lift, { sx: (p.sxq ?? p.s), sy: (p.syq ?? p.s) }), filter: `blur(${f2(6 + 18 * p.lift)}px)` }; }, {});
  // filed: contact on the slot
  c.event(800, () => { el.today.style.display = "none"; x.kept.style.display = ""; });
  c.spring(x.kept, 800, "pop", (v) => ({ transform: `translateY(${f2(-4 * (1 - v))}px) scale(${f2(lerp(0.7, 1, v))})` }), { label: "tile is filed: slot turns mint", tok: "spring-pop, kept-flip", kind: "mint" });
  c.curve(x.shock, 800, 460, (q) => ({ transform: `scale(${f2(lerp(1, 2.4, E.out(q)))})`, opacity: f2(0.7 * (1 - E.out(q))) }), { label: "mint ring on the table", tok: "ring-burst", decor: true });
  hopTiles(c, m, 800, el.today, 2, 26, [x.kept]);
  c.haptic("tap", 800);
  // plaque and pills rise (content-rise), counters roll with a tick each
  const rise = (e, at, label) => c.curve(e, at, 260, (q) => ({ opacity: f2(E.out(q)), transform: `translateY(${f2(14 * (1 - E.out(q)))}px)` }), { label, tok: "dur-base, dist-rise, ease-out", kind: "mint" });
  rise(x.plaque, 780, "plaque rises in the card's place");
  const roll = (holder, at, a, b, step) => { c.spring(holder, at, "pop", (v) => ({ transform: `scale(${f2(lerp(1.16, 1, v))})` }), { label: "counters roll", tok: "roll 220 ms, spring-pop", kind: "mint" }); rollTrack(c, holder, at, a, b); if (step !== null) c.haptic(`tick(${step})`, at); };
  roll(x.cKept, 880, st.o.kept, st.o.kept + 1, 1); if (el.streak) roll(el.streak, 970, st.o.streak, st.o.streak + 1, 2);
  roll(x.cWeek, 880, x.last.week - 1, x.last.week, null);   // rolls with the days-kept counter: one tick for the pair, never two within 80 ms
  rise(x.refl, 1000, "reflection pills rise");
  x.pills.forEach((p, i) => c.curve(p, 1000 + i * 70, 260, (q) => ({ opacity: f2(E.out(q)), transform: `translateY(${f2(12 * (1 - E.out(q)))}px)` }), {}));
  FOOT_TO_CONTINUE(c, st, 0);
  c.end = 1300; c.total = 1300;
  return c;
}
/** The state a celebration starts from: the commit has just landed. */
function prePlayed(st, m, x, kind) {
  const el = m.els;
  if (kind === "A") { el.pivot.style.opacity = 0; el.shadow.style.opacity = 0; x.pcard.style.opacity = 1; x.lock.style.opacity = 1; el.today.style.transform = "translateY(-4px) scale(1.07)"; const f = $(".charge", st.foot); if (f) f.style.transform = "scaleX(1)"; }
  else { x.seal.style.opacity = 1; x.seal.style.transform = "rotate(-12deg)"; }
}
function buildCel(kind) {
  return (host) => {
    const st = mkToday(host); const m = measure(st); const x = extras(st, m);
    FOOT_CHARGE(st); prePlayed(st, m, x, kind);
    const clip = kind === "A" ? celebrateA(st, m, x) : celebrateB(st, m, x);
    return { st, clip, m, x };
  };
}

/* ═══ 4. scene transitions: one click-through ═══════════════════════ */
const sr = (st, el) => { const a = el.getBoundingClientRect(), p = st.phone.getBoundingClientRect(), k = p.width / 390; return { x: (a.left - p.left) / k, y: (a.top - p.top) / k, w: a.width / k, h: a.height / k }; };
/** Carry an object from where it is now to where it will be: a clone flies through the overlay (the camera moves under it), the real one is revealed on arrival. */
function carry(c, st, src, dst, regDst, at, dur, o = {}) {
  const a = sr(st, src), b = lr(dst, regDst);
  const cl = src.cloneNode(true); cl.removeAttribute("id");
  cl.style.cssText += `;position:absolute;left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;margin:0;z-index:5;transform-origin:0 0;visibility:visible`; st.fx.appendChild(cl);
  src.style.visibility = "hidden"; dst.style.visibility = "hidden";
  const lift = o.lift ?? 14, rim = o.rim;
  c.curve(cl, at, dur, (q) => { const u = E.inout(q), air = Math.sin(Math.PI * q);
    return { transform: `translate(${f2((b.x - a.x) * u)}px,${f2((b.y - a.y) * u - lift * air)}px) scale(${f2(lerp(1, b.w / a.w, u))},${f2(lerp(1, b.h / a.h, u))})`,
      filter: `drop-shadow(0 ${f2(14 * air)}px ${f2(10 * air)}px rgb(38 44 70 / ${f2(0.28 * air)}))`, ...(rim ? { boxShadow: `0 0 0 ${f2(2 * u)}px rgb(255 255 255 / .85)` } : {}) }; },
    { label: o.label, tok: o.tok || "carried through the overlay", kind: "fly" });
  c.event(at + dur, () => { dst.style.visibility = ""; cl.remove(); });
  return cl;
}
/** A camera move between two regions: a pan with a slight pull-out in the middle (the camera lifts, travels, drops). */
function panClip(c, st, from, to, at, dur = 520, o = {}) {
  const P = { x0: from.ox + 195, y0: from.oy + 422, x1: to.ox + 195, y1: to.oy + 422 };
  c.curve(st.world, at, dur, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * (o.pull ?? 0.06); return { transform: cam(lerp(P.x0, P.x1, u), lerp(P.y0, P.y1, u), 1 - lift) }; },
    { label: o.label || "camera pans across the table", tok: "ease-in-out, " + dur + " ms, pulls out 6% mid-move", kind: "cam", skipRM: true });
  c.event(at + dur, () => st.setCam(P.x1, P.y1, 1));       // under Reduce Motion the camera is simply there
}
const miniM = (reg, pv) => { const pivot = $(pv || ".pivot", reg), slot = pivot.closest(".cardslot, .qslot"); return { card: lr(pivot, reg), deck: { x: 349, y: -62 }, tiles: [],
  els: { pivot, shadow: $(".cshadow", slot), slot, deck: $("[data-deck]", reg), dk: $$(".dk", reg), rfx: $(".rfx", reg), tiles: [], numeral: null } }; };
const QDEAL = { wind: 80, flight: 400, arc: 40, sway: 4, tilt: 14, lift: 0.06, flipBy: 0.62, squash: 0.014, press: 2, rock: 0.5, nudge: 0, numeral: 0, ring: false };
const qSlot = (html, cls = "") => mkEl("qslot " + cls, `<div class="cshadow"></div><div class="pivot">${backHTML()}<div class="qface">${html}</div></div>`);
const discardClip = (c, old, at) => {
  const pv = $(".pivot", old), sh = $(".cshadow", old);
  c.curve(pv, at, 380, (q) => { const u = E.in(q); return { transform: tr3(-80 * u, 600 * u, { persp: 1000, rx: 26 * u, rz: -20 * u, sx: 1 - 0.1 * u }), opacity: q < 1 ? 1 : 0 }; }, { label: "old card is discarded", tok: "ease-in, 380 ms", kind: "fly" });
  c.curve(sh, at, 300, (q) => ({ opacity: f2(0.16 * (1 - q)) }), {});
  c.event(at + 400, () => old.remove());
};
const Q1 = () => `<div class="t-heading">What is your living situation?</div><div class="stack" data-group>${option("Together")}${option("Long distance relationship")}${option("Living apart")}</div>`;
const Q2 = () => `<div class="stack g4"><div class="t-heading">Which of these do you want more of?</div><div class="t-caption muted">Choose all that apply.</div></div><div class="stack" data-group="many">${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}${option("Less tension at home", false, "check")}${option("More affection", false, "check")}</div>`;
const LOW = () => [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2);
const RES = () => `<div class="stack g4"><div class="t-heading">Here's what we found</div><div class="t-caption muted">How you scored on the six things good partners do.</div></div><div class="scores">${scoreRows(LOW().map((d) => d.id))}</div><p class="t-caption muted">Your curiosity score suggests you've settled into assumptions about who your partner is.</p>`;

class Flow {
  constructor(def, parent) {
    this.def = def; this.logs = [];
    const el = document.createElement("article"); el.className = "tcol wide"; el.dataset.id = def.id; this.el = el;
    el.innerHTML = `<header class="vhead"><span class="vtag esc">Click-through</span><b>${def.title}</b><button class="rp" data-auto>Play it for me</button><button class="rp" data-rp>Restart</button></header>
      <div class="vbody"><div class="host"></div><aside class="side flowside"><p class="says">${def.says}</p>
        <div class="now"><span class="cap">You are here</span><div class="nowt" data-now></div></div>
        <div class="opts"><span>Commit and celebrate style:</span><button data-style="A" class="on">Slam and cascade</button><button data-style="B">Stamp and keepsake</button></div>
        <div class="opts"><span>Today's commit:</span><button data-hold="1" class="on">Hold to play</button><button data-hold="0">Single tap</button></div>
        <div class="hlog"><span class="cap">Haptics (felt on device)</span><div class="hl"></div></div>
        <div class="steps" data-steps></div></aside></div>
      <div class="strip"></div><div class="trtable">${def.table}</div>`;
    parent.appendChild(el);
    this.host = $(".host", el); this.strip = new Strip($(".strip", el)); this.hl = $(".hl", el);
    this.style = "A"; this.hold = true;
    $("[data-rp]", el).onclick = () => this.mount(); $("[data-auto]", el).onclick = () => this.auto();
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-style],[data-hold]"); if (!b) return;
      if (b.dataset.style) { this.style = b.dataset.style; $$("[data-style]", el).forEach((x) => x.classList.toggle("on", x === b)); }
      if (b.dataset.hold) { this.hold = b.dataset.hold === "1"; $$("[data-hold]", el).forEach((x) => x.classList.toggle("on", x === b)); }
      if (this.phase === "today") this.armToday(); });
    DEMOS.push(this);
  }
  hapLog(n, opt) { const s = document.createElement("span"); s.className = "hp" + (opt ? " opt" : ""); s.innerHTML = `<i class="hg"></i>${n}`; this.hl.appendChild(s); while (this.hl.children.length > 8) this.hl.firstChild.remove(); }
  say(phase, text) { this.phase = phase; $("[data-now]", this.el).innerHTML = text; $$("[data-steps] i", this.el).forEach((i) => i.classList.toggle("on", i.dataset.p === phase)); }
  /* running clips: any press while one runs snaps it to its end, so input is never blocked */
  run(c, name) {
    c.onHaptic = (n, at, opt) => { this.st.haptic(n, opt); this.hapLog(n, opt); this.strip.flash(n, at); };
    c.onTick = (t) => this.strip.set(t);
    c.mount(); this.strip.render(c.timeline()); this.clips.push(c); c.onEnd = () => { c.settle(); };
    c.play(0); return c;
  }
  skip() { let g = 0; while (this.clips.some((c) => c.live) && g++ < 6) this.clips.filter((c) => c.live).forEach((c) => c.finish(true)); this.clips = this.clips.filter((c) => c.live); }
  unmount() { (this.clips || []).forEach((c) => { c.stop(); c.unmount(); }); this.clips = []; clearTimeout(this.t350); }
  mount() {
    if (this.el.closest("[hidden]")) return this;
    this.unmount(); this.hl.innerHTML = ""; this.clips = [];
    const st = this.st = new Stage(this.host, { tabs: false }); this.R = {};
    const d = S.dim, low = LOW();
    // regions of the table, left to right: quiz table, program, bridge, today, profile
    this.R.q = st.region("quiz", 0, 0, `<div class="qarea" data-qarea></div>`, "r-quiz"); this.R.q.insertAdjacentHTML("afterbegin", deckHTML(5));
    $(".dkcount", this.R.q).style.display = "none";
    const heroTokens = low.map((x) => `<span data-htok="${x.id}">${tokenX(x, 30)}</span>`).join("");
    this.R.p = st.region("program", 390, 0, `<div class="stack"><div class="t-display">Your program</div><div class="t-body muted">Built around ${low[0].name} and ${low[1].name}, your two lowest.</div></div>
      <div class="herow" data-hero>${navy(`${bestTag()}<div class="hrow" style="gap:6px">${heroTokens}</div><div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works ${low[0].name}, your lowest score, with ${low[1].name}.</div></div><div class="wrap" style="gap:14px">${meta()}</div>`, "hero")}</div>
      <div class="stack g12"><span class="t-overline muted">Or start with</span>${altRow()}</div>`, "r-prog");
    this.R.b = st.region("bridge", 780, 0, `${iconBack()}<div class="t-display">One action a day. Starting now.</div><div data-twrap>${weekTrack(1, { caption: "Week 1 of 4" })}</div><div class="cardslot" data-slot>${cardHTML(d)}<div class="cshadow"></div></div>`, "r-bridge");
    this.R.b.insertAdjacentHTML("afterbegin", deckHTML(20)); $("[data-deck]", this.R.b).style.opacity = 0;
    this.R.t = addToday(st, { day: 1, streak: 0, kept: 0, left: 19, deckN: 19 }, 1170, 0);
    this.R.pr = st.region("profile", 1560, 0, `<div data-prof></div>`, "r-prof");
    st.setCam(195, 422, 1);
    // HUD: the quiz bar lives at the top and the footer CTA at the bottom, never inside the world
    st.top.innerHTML = `<div class="qtop">${quizTop(20)}</div>`; this.qfill = $(".qbar i", st.top);
    st.setFoot("Continue", "indigo", "disabled"); st.st = this;
    this.bindHud(); this.q1();
    $("[data-steps]", this.el).innerHTML = [["q1", "Question"], ["q2", "Question"], ["scores", "Results"], ["program", "Program"], ["bridge", "Bridge"], ["today", "Today"], ["celebrated", "Celebrated"], ["profile", "Profile"]].map(([p, l]) => `<i data-p="${p}">${l}</i>`).join("");
    this.say("q1", "Pick an answer. The question card is discarded and the next is dealt.");
    return this;
  }
  bindHud() {
    const st = this.st;
    st.foot.onclick = (e) => { const b = e.target.closest(".btn"); if (!b || b.classList.contains("disabled")) return;
      if (this.justHeld) { this.justHeld = false; return; }          // the click that ends a hold is not a Continue
      if (this.phase === "today") return;                            // the press controller owns this button
      this.skip(); this.footPress(); };
    st.tabs.onclick = (e) => { const t = e.target.closest(".tab"); if (!t) return; this.skip(); this.tab(t.textContent.trim() === "Profile" ? "profile" : "today"); };
    st.phone.addEventListener("pointerdown", (e) => { if (!e.target.closest(".btn, .tab, .pill")) this.skip(); }, true);   // a tap anywhere else snaps what is running
  }
  footTo(c, at, label, hue, disabled) {
    const st = this.st;
    c.event(at, () => { const b = st.cta; if (!b) return; setFootLabel(st, label, hue); b.classList.toggle("disabled", !!disabled); b.animate([{ transform: "scale(1.03)" }, { transform: "none" }], { duration: 220 * kk(), easing: "cubic-bezier(.3,1.9,.5,1)" }); });
  }
  /* quiz ------------------------------------------------------- */
  q1() {
    const a = $("[data-qarea]", this.R.q), s = qSlot(Q1()); a.appendChild(s); this.cur = s; this.qn = 1;
    this.bindQ(s, "single", () => this.advance());
  }
  bindQ(slot, mode, next) {
    const st = this.st, cta = st.cta;
    slot.addEventListener("click", (e) => { const o = e.target.closest(".option"); if (!o) return; st.haptic("select"); this.hapLog("select");
      if (mode === "single") { $$(".option", slot).forEach((x) => x.classList.toggle("selected", x === o)); cta.classList.remove("disabled"); clearTimeout(this.t350); this.t350 = setTimeout(next, 350 * kk()); }
      else { o.classList.toggle("selected"); cta.classList.toggle("disabled", !$(".option.selected", slot)); } });
  }
  advance() {
    const st = this.st, c = new Clip(S.rm ? "fade" : null), old = this.cur, a = $("[data-qarea]", this.R.q);
    const last = this.qn === 2; const ns = qSlot(last ? RES() : Q2(), last ? "res" : ""); a.appendChild(ns);
    const m = miniM(this.R.q, ".qslot:last-child .pivot"); this.cur = ns; this.qn++;
    discardClip(c, old, 0);
    st.o.left = 3 - this.qn + 1; const P = { ...QDEAL };
    dealClip(st, m, P, 140, c);
    // the progress bar is a persistent object: it springs, and leaves when the questions are done
    const w0 = this.qfill.style.width || "20%", w1 = last ? 100 : 45;
    c.spring(this.qfill, 0, "settle", (x) => ({ width: `${f2(lerp(parseFloat(w0), w1, x))}%` }), { label: "progress bar springs", tok: "spring-settle", kind: "mint" });
    if (last) c.curve($(".qtop", st.top), 420, 260, (q) => ({ opacity: f2(1 - E.in(q)), transform: `translateY(${f2(-14 * E.in(q))}px)` }), { label: "bar leaves", tok: "dur-base" });
    if (last) { // the results card: bars grow in order once it has landed
      const rows = $$(".sbar i", ns); rows.forEach((i) => (i.style.transformOrigin = "left"));
      rows.forEach((i, k) => c.curve(i, 140 + 400 + 500 + k * 60, 450, (q) => ({ transform: `scaleX(${f2(E.out(q))})` }), { label: "score bars grow in order", tok: "dur-xslow, 60 ms apart", kind: "mint" })); }
    this.footTo(c, 0, last ? "See your program" : "Continue", "indigo", !last);
    if (!last) c.event(0, () => this.bindQ(ns, "many", () => {}));
    this.run(c, "question");
    if (last) this.say("scores", "Read your scores. 'See your program' pans the camera across the table.");
    else this.say("q2", "Choose some answers, then Continue: the card is discarded and the results are dealt.");
  }
  /* footer presses ------------------------------------------- */
  footPress() {
    const p = this.phase;
    if (p === "q2") return this.advance();
    if (p === "scores") return this.toProgram();
    if (p === "program") return this.toBridge();
    if (p === "bridge") return this.toToday();
    if (p === "celebrating" || p === "celebrated") return this.toDone();
  }
  toProgram() {
    const st = this.st, c = new Clip(S.rm ? "fade" : null), card = $(".qslot.res", this.R.q) || this.cur;
    panClip(c, st, this.R.q, this.R.p, 0, 560, { label: "pan: results table to the program" });
    // the two starred tokens travel from the scores to the program card
    LOW().forEach((d, k) => { const src = $(`.srow.low .tok.dim-${d.id}`, card), dst = $(`[data-htok="${d.id}"] .tok`, this.R.p); if (src && dst) carry(c, st, src, dst, this.R.p, 60 + k * 50, 500, { rim: true, lift: 24, label: "the two lowest scores travel to the program", tok: "carried, 500 ms" }); });
    this.footTo(c, 200, "Choose this program", "indigo", false);
    this.run(c, "program"); this.say("program", "The program card is the program's deck. 'Choose this program' sends it to the table edge and deals you day 1.");
  }
  toBridge() {
    const st = this.st, c = new Clip(S.rm ? "fade" : null), hero = $("[data-hero]", this.R.p), b = this.R.b;
    const a = sr(st, hero), T = 520;
    const proxy = mkEl("hproxy", "", `left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;`); const hc = hero.cloneNode(true); hc.style.cssText = "position:absolute;inset:0"; proxy.appendChild(hc);
    const back = mkEl("hback", `<span class="dkmark big">${icon("pair")}</span>`); proxy.appendChild(back); st.fx.appendChild(proxy);
    hero.style.visibility = "hidden";
    const sx = 150 / a.w, sy = 210 / a.h, tx = 349 - (a.x + a.w / 2), ty = -61 - (a.y + a.h / 2);
    proxy.style.transformOrigin = "50% 50%";
    c.curve(proxy, 0, T, (q) => { const u = E.inout(q), air = Math.sin(Math.PI * q); return { transform: `translate(${f2(tx * u)}px,${f2(ty * u - 20 * air)}px) rotate(${f2(9 * u - 6 * air)}deg) scale(${f2(lerp(1, sx, u))},${f2(lerp(1, sy, u))})`, filter: `drop-shadow(0 ${f2(14 * air)}px ${f2(10 * air)}px rgb(38 44 70 / ${f2(0.3 * air)}))`, opacity: q < 1 ? 1 : 0 }; }, { label: "program card shrinks to a deck at the table edge", tok: "ease-in-out, 520 ms", kind: "fly" });
    c.curve(hc, 0, T, (q) => ({ opacity: f2(1 - clamp((q - 0.35) / 0.4, 0, 1)) }), {});
    c.curve(back, 0, T, (q) => ({ opacity: f2(clamp((q - 0.35) / 0.4, 0, 1)) }), {});
    panClip(c, st, this.R.p, b, 60, 560, { label: "pan: program to the bridge" });
    const deck = $("[data-deck]", b);
    c.event(T + 40, () => { deck.style.opacity = 1; proxy.remove(); });
    c.spring(deck, T + 40, "pop", (x) => ({ transform: `translate(${f2(-6 * (1 - x))}px,${f2(8 * (1 - x))}px) rotate(9deg)` }), { label: "deck lands, count 20", tok: "spring-pop" });
    st.o.left = 19; const m = miniM(b, ".pivot"); dealClip(st, m, DEAL.bold, T + 120, c);
    this.footTo(c, 300, "Commit to day 1", "indigo", false);
    this.run(c, "bridge"); this.say("bridge", "Day 1's card was dealt onto the bridge. Commit to day 1: the card and the week track travel with you.");
  }
  toToday() {
    const st = this.st, c = new Clip(S.rm ? "fade" : null), b = this.R.b, t = this.R.t;
    panClip(c, st, b, t, 0, 600, { label: "pan: bridge to Today, the card travels with you" });
    carry(c, st, $(".nt", b), $(".nt", t), t, 20, 580, { lift: 30, label: "the day's card travels to Today", tok: "carried, 580 ms" });
    carry(c, st, $("[data-twrap]", b), $(".mast .wt", t).parentElement, t, 40, 560, { lift: 6, label: "the week track travels to Today", tok: "carried, 560 ms" });
    const tsh = $(".cshadow", t); tsh.style.visibility = "hidden"; c.event(620, () => { tsh.style.visibility = ""; });
    // HUD: the tab bar rises, the footer steps up over it
    st.tabs.innerHTML = tabbar("today"); st.phone.classList.add("tabs");
    c.curve(st.tabs, 120, 380, (q) => ({ transform: `translateY(${f2(100 * (1 - E.out(q)))}%)` }), { label: "tab bar rises", tok: "dur-slow", kind: "cam" });
    c.curve(st.foot, 120, 380, (q) => ({ transform: `translateY(${f2(99 * (1 - E.out(q)))}px)` }), {});
    this.footTo(c, 260, "Begin day 1", "green", false);
    this.run(c, "today"); this.say("today", "Hold the green button (or switch to Single tap) to play day 1's card.");
    this.armToday();
  }
  disarm() {
    const x = this.xT; if (!x) return;
    if (this.cm) this.cm.unmount(); this.cm = null;
    [x.pcard, x.kept, x.lock, x.shock, x.seal, x.box].forEach((e) => e && e.remove()); $$(".ring.dust", this.R.t).forEach((e) => e.remove());
    this.xT = null;
  }
  armToday() {
    this.disarm();
    const st = this.st, t = this.R.t; st.reg = t; st.o = { ...st.o, day: 1, streak: 0, kept: 0, left: 19 };
    st.cta.className = st.cta.className.replace(/disabled|loading/g, "").trim(); st.cta.classList.remove("disabled");
    $$(".charge", st.cta).forEach((e) => e.remove()); $$(".t-caption", st.foot).forEach((e) => e.remove()); FOOT_CHARGE(st);
    st.foot.insertAdjacentHTML("beforeend", `<span class="t-caption muted center">${this.style === "A" && this.hold ? "Hold to play today's card. VoiceOver: double-tap." : "Tap to play today's card."}</span>`);
    const b = st.cta.cloneNode(true); st.cta.replaceWith(b); st.cta = b;       // drop earlier listeners
    const m = this.mT = measure(st); const x = this.xT = extras(st, m);
    const kind = this.style, flow = this;
    // the commit and the celebration are built now; the celebration starts at the stamp
    const commit = kind === "A" ? commitA(st, m, x) : commitB(st, m, x);
    const stampAt = kind === "A" ? commit.meta.tStamp : commit.meta.tImp;
    const cel = kind === "A" ? celebrateA(st, m, x, { chained: true }) : celebrateB(st, m, x);
    cel.onEnd = () => { cel.settle(); if (flow.phase === "celebrating" || flow.phase === "today") flow.say("celebrated", "Continue returns you to Today. Or use the tab bar: the camera pans to Profile."); };
    cel.onHaptic = (n, at, opt) => { st.haptic(n, opt); this.hapLog(n, opt); this.strip.flash(n, at + stampAt); };
    cel.onTick = (T) => this.strip.set(T);
    commit.event(stampAt, () => { flow.say("celebrating", "That is the stamp (the write resolved). The celebration is already running; tap to skip it, or press Continue."); flow.clips.push(cel); cel.mount(); cel.play(0); });
    commit.onHaptic = (n, at, opt) => { st.haptic(n, opt); this.hapLog(n, opt); this.strip.flash(n, at); };
    commit.onTick = (T) => this.strip.set(T);
    commit.mount(); this.strip.render(commit.timeline());
    this.cm = commit;
    const r = { st, clip: commit };
    bindPress({ hapLog: (n, o) => this.hapLog(n, o), clips: this.clips, push: (c) => this.clips.push(c) }, r, kind === "A" ? { hold: CH, auto: true, tapOnly: !this.hold } : { hold: commit.meta.tRel, auto: false, pressHaptic: true });
    st.cta.addEventListener("pointerdown", () => { if (this.phase === "today") this.justHeld = true; }, true);
    st.cta.addEventListener("pointerup", () => setTimeout(() => (this.justHeld = false), 60), true);   // the click that ends a hold arrives within the same task
    this.r = r;
  }
  toDone() {
    const st = this.st, c = new Clip(S.rm ? "fade" : null), x = this.xT;
    c.curve(x.refl, 0, 200, (q) => ({ opacity: f2(1 - E.in(q)), transform: `translateY(${f2(8 * E.in(q))}px)` }), { label: "pills leave", tok: "dur-fast", kind: "mint" });
    c.event(180, () => { $("[data-ptitle]", x.box).textContent = "Kept for today"; $("[data-psub]", x.box).textContent = "Day 2 opens tomorrow."; });
    c.curve(x.plaque, 180, 360, (q) => ({ transform: `translateY(${f2(jolt(q * 360, -2.5, 100, 44))}px)`, opacity: 1 }), { label: "plaque settles", tok: "jolt", kind: "mint" });
    this.footTo(c, 0, "Kept for today", "green", true);
    c.event(0, () => $$(".t-caption", st.foot).forEach((e) => (e.textContent = "Day 2 opens tomorrow")));
    this.run(c, "done"); this.say("done", "Done for today. Try the Profile tab: the camera pans to another region of the table.");
  }
  tab(to) {
    const st = this.st; if (!this.R.t || !st.tabs.firstChild || this.tabOn === to || (to === "today" && !this.tabOn && this.phase !== "profile")) return;
    const c = new Clip(S.rm ? "fade" : null), t = this.R.t, p = this.R.pr, on = to === "profile";
    if (on) { this.fillProfile(); this.base = [this.phase, $("[data-now]", this.el).innerHTML]; }
    $$(".tab", st.tabs).forEach((e, i) => e.classList.toggle("on", (i === 1) === on)); st.haptic("select"); this.hapLog("select");
    panClip(c, st, on ? t : p, on ? p : t, 0, 460, { label: on ? "pan: Today to Profile" : "pan: Profile to Today", pull: 0.04 });
    c.curve(st.foot, 0, 260, (q) => ({ transform: `translateY(${f2((on ? E.in(q) : 1 - E.out(q)) * 140)}px)` }), { label: "footer CTA steps away / back", tok: "dur-base", kind: "cam" });
    this.run(c, "tab"); this.tabOn = on ? "profile" : null;
    if (on) this.say("profile", "Profile is another region of the table. Today stays exactly as you left it; use the Today tab to pan back.");
    else this.say(this.base[0], this.base[1]);
  }
  fillProfile() {
    const p = this.R.pr, done = $$(".mast .wt .tile-piece.hue-green", this.R.t).length;
    $("[data-prof]", p).innerHTML = `<div class="stack g16">${navy(`<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div></div>` + statTiles([[String(done), "Actions done"], [String(done ? 1 : 0), "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(S.dim, 26)}<b style="font-size:17px">${S.dim.name}</b></span>`]]))}
      ${section("Your six dimensions", `<div class="card-flat">${spider(DIMS, 280)}</div>`)}</div>`;
  }
  replay() { this.mount(); }
  /** Drive the whole thing by itself (used for the screenshots, and handy for a skim). */
  async auto() {
    this.mount(); const w = (ms) => sleep(ms), click = (el) => el && el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const st = this.st; await w(300);
    click($$(".option", this.cur)[0]); await w(350 + 1500);
    $$(".option", this.cur).slice(0, 2).forEach((o) => click(o)); await w(200); click(st.cta); await w(2300);
    click(st.cta); await w(1100); click(st.cta); await w(1900); click(st.cta); await w(1500);
    if (this.hold && this.style === "A") { st.cta.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); await w(CH + 80); st.cta.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })); click(st.cta); }
    else if (this.style === "B") { st.cta.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); await w(130); st.cta.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1 })); click(st.cta); }
    else click(st.cta);
    await w(2600); click(st.cta); await w(900);
    this.tab("profile"); await w(1200); this.tab("today");
  }
}

/* ═══ escalation sketch: celebrate-week, playable ════════════════════
 * The camera's distance is the rank of the moment. A daily celebration leans 4.5% toward the track and returns. A week is
 * big enough to leave Today: the camera drops down the table to the board (4 x 5), where the week's five tiles are
 * filed in a row and its badge is dealt. A program pulls the camera right out to the night table (spec only, see table.md). */
function buildWeek(host) {
  const st = new Stage(host, { tabs: true }), lead = dimById(PROGRAM.primary);
  addToday(st, { day: 10, streak: 9, kept: 9, left: 10, deckN: 10, card: false, doneToday: true }, 0, 0);
  const row = (w) => `<span class="t-caption muted">W${w}</span>` + Array.from({ length: 5 }, (_, i) => { const n = (w - 1) * 5 + i + 1;
    return w === 1 ? tile(n, "kept") : `<span class="tile-flat" data-w${w}="${i}">${n}</span>${w === 2 ? tile(n, "kept").replace('class="ledge', 'style="display:none" data-k="' + i + '" class="ledge') : ""}`; }).join("");
  const bd = st.region("board", 0, 844, `<div class="stack g4"><span class="t-overline muted">${PROGRAM.name}</span><div class="t-heading">Your board</div></div>
    <div class="board" data-board>${[1, 2, 3, 4].map(row).join("")}</div>
    <div class="hrow wkcap" data-cap style="gap:14px;opacity:0">${dimTile(lead, 72)}<div class="stack g4 grow"><div class="t-heading">Week 2 kept</div><div class="t-body muted">${PROGRAM.weeks[1][0]}</div></div><span class="wkbadge">W2</span></div>`, "r-board");
  st.setFoot("Continue", "indigo"); st.setTabs("today");
  const reg = st.regs.today; st.reg = reg;
  const c = new Clip(S.rm ? "fade" : null);
  const track = $$(".wt > *", reg), tileEl = track[4], tr = lr(tileEl, reg), F = lr($(".face", tileEl), reg), rfx = $(".rfx", reg);
  const ring = mkEl("ring shock", "", `left:${F.cx}px;top:${F.cy}px;width:${F.w}px;height:${F.h}px;margin:${-F.h / 2}px 0 0 ${-F.w / 2}px;opacity:0`); rfx.appendChild(ring);
  // 0: the day's own stamp has just landed (the fifth tile of the week turns mint)
  c.spring(tileEl, 0, "pop", (v) => ({ transform: `translateY(${f2(-5 * (1 - v))}px) scale(${f2(lerp(0.6, 1, v))})` }), { label: "day 10 stamps the fifth tile", tok: "spring-pop", kind: "mint" });
  c.curve(ring, 0, 420, (q) => ({ transform: `scale(${f2(lerp(1, 2.6, E.out(q)))})`, opacity: f2(0.75 * (1 - E.out(q))) }), { decor: true });
  c.haptic("success", 0);
  // 260-800: the camera drops down the table to the board (the week is bigger than the day)
  c.curve(st.world, 260, 560, (q) => { const u = E.inout(q), lift = Math.sin(Math.PI * q) * 0.08; return { transform: cam(195, lerp(422, 844 + 422, u), 1 - lift) }; }, { label: "camera drops to the board", tok: "ease-in-out, 560 ms, pulls out 8%", kind: "cam", skipRM: true });
  c.event(820, () => st.setCam(195, 844 + 422, 1));
  // 900-1260: the week's five tiles are filed, 90 ms apart, a tick each, rising
  const flats = $$("[data-w2]", bd), kept = $$("[data-k]", bd);
  flats.forEach((f, i) => { const at = 900 + i * 90;
    c.event(at, () => { f.style.display = "none"; kept[i].style.display = ""; });
    c.spring(kept[i], at, "pop", (v) => ({ transform: `translateY(${f2(-6 * (1 - v))}px) scale(${f2(lerp(0.55, 1, v))})` }), { label: "the week's five tiles are filed, 90 ms apart", tok: "kept-flip, spring-pop", kind: "mint" });
    c.haptic(`tick(${i})`, at); });
  // 1480: the week's badge and the program's tile are dealt
  const cap = $("[data-cap]", bd);
  c.spring(cap, 1480, "bounce", (v) => ({ transform: `translateY(${f2(-46 * (1 - v))}px) scale(${f2(lerp(0.7, 1, v))})`, opacity: Math.min(1, v * 6) }), { label: "week badge and program tile are dealt", tok: "spring-bounce", kind: "fly" });
  c.haptic("success", 1480);
  c.mark("hold on the board (it is the reward)", 1700, 400, "rest", "wait");
  c.end = 2100; c.total = 2100;
  return { st, clip: c };
}

/* ═══ page ═════════════════════════════════════════════════════════ */
const SECTIONS = [];
function defSection(id, title, sub, lead, defs) { SECTIONS.push({ id, title, sub, lead, defs }); }

function initPage() {
  const bar = $("#bar"), page = $("#page");
  bar.innerHTML = `<b class="ttl">The Table</b><a class="back" href="../effects.html">&larr; Effects</a><span class="grp"><span class="lab">Speed</span>${[0.25, 0.5, 1].map((s) => `<button data-speed="${s}" aria-pressed="${s === S.speed}">${s}x</button>`).join("")}</span>
    <span class="grp"><button data-tg="rm" aria-pressed="${S.rm}">Reduce Motion</button><button data-tg="dark" aria-pressed="false">Dark</button></span>
    <span class="grp"><span class="lab">Today's dimension</span><span id="dims">${DIMS.map((d) => `<button data-dim="${d.id}" class="dimbtn" aria-pressed="${d.id === S.dim.id}" title="${d.name}"><i class="dim-${d.id}" style="background:var(--d-face)"></i>${d.name}</button>`).join("")}</span></span>
    <span class="grp"><button class="act" data-all>Replay all</button></span>
    <span class="grp jump">${SECTIONS.map((s) => `<a href="#${s.id}">${s.title.split(" · ")[1]}</a>`).join("")}</span>`;
  page.innerHTML = `<section class="pitch"><h1>Direction A: The Table</h1>
    <p class="big">The app's fiction is already a card game that was never staged as one. Each day you are dealt one card from your program's deck, you play it in real life, and Mark as done plays it onto your board, where it stays as a kept tile. So the app is <b>one tabletop seen from above</b>: screens are regions of the table, transitions are camera moves across it (a pan, a push in, a pull out), and the objects that exist in two places (the card, the week track, the deck) travel between regions instead of being redrawn. The feel comes from Balatro (weight, tilt, a counter that ticks as chips fly into it, escalation by sequence) and from real tabletop (a shadow that separates as a card lifts, a thud on landing).</p>
    <div class="legend"><span><i class="lg bold"></i>Bold variant</span><span><i class="lg calm"></i>Restrained variant</span><span><i class="lg hg"></i>Haptic (token name; dashed = proposed)</span><span><i class="lg fz"></i>Hit-stop (the clock holds)</span><span>Phones are 390 x 844, drawn at ${Math.round(S.scale * 100)}%. Touch the card, the buttons and the tabs: they are live.</span></div>
    <div class="haptab">${Object.entries(HAP_DOC).map(([k, v]) => `<span><b>${k}</b> ${v}</span>`).join("")}</div></section>`;
  for (const sec of SECTIONS) {
    const s = document.createElement("section"); s.className = "tsec"; s.id = sec.id;
    s.innerHTML = `<header><h2>${sec.title}<small>${sec.sub}</small></h2></header><p class="lead">${sec.lead}</p><div class="tcols"></div>`;
    page.appendChild(s);
    sec.demos = sec.defs.map((d) => (d.custom ? d.custom($(".tcols", s)) : new Demo(d, $(".tcols", s))));
  }
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.speed) { S.speed = +b.dataset.speed; $$("[data-speed]", bar).forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    if (b.dataset.tg === "rm") { S.rm = !S.rm; b.setAttribute("aria-pressed", S.rm); remountAll(); }
    if (b.dataset.tg === "dark") { const d = document.body.dataset.theme !== "dark"; document.body.dataset.theme = d ? "dark" : "light"; b.setAttribute("aria-pressed", d); }
    if (b.dataset.dim) { S.dim = dimById(b.dataset.dim); $$("[data-dim]", bar).forEach((x) => x.setAttribute("aria-pressed", x === b)); remountAll(); }
    if (b.dataset.all !== undefined) replayAll();
  });
  const h = Object.fromEntries(location.hash.slice(1).split("&").filter(Boolean).map((x) => x.split("=")));
  if (h.only) { $$(".tsec", page).forEach((s) => { s.hidden = s.id !== h.only; }); $(".pitch", page).hidden = true; }
  if (h.dark) document.body.dataset.theme = "dark";
  if (h.reduce) S.rm = true;
  if (h.dim) S.dim = dimById(h.dim);
  remountAll();
  if (h.seek !== undefined) DEMOS.forEach((d) => d.mount(+h.seek));
}
const remountAll = () => DEMOS.forEach((d) => d.mount());
const replayAll = () => DEMOS.forEach((d) => d.replay());

/* ═══ sections, in order ═══════════════════════════════════════════ */
defSection("deal", "1 · deal-in", "the day's card arriving on Today",
  "A deck sits at the table edge (top right, the program's stack, with its count). The card is drawn from it, flips as it travels, and lands on its slot. No loop on idle; the only follow-up is a one-off response to touch.", [
  { id: "deal-bold", kind: "bold", title: "Dealt from the stack", skip: true, says: "This one is yours today: it was drawn for you, and it has weight.",
    note1: "A wind-up at the deck, an arc with perspective tilt and a flip (back to front), lift (scale up, shadow detaches and blurs), contact with a squash and a thud, a settle with a wobble. The week track hops and the numeral nudges because they sit on the same table; the deck gives and its count ticks 13 to 12. About 1.1 s. Touch the card afterwards: it tilts toward the finger once.",
    note2: "One shared <code>t</code> drives the pivot (translate3d, perspective, rotateX/Y/Z, scale in one transform; perspective first for Android), a blurred shadow View (Skia Blur, or a pre-blurred radial image: cheap), 5 tile hops on the UI thread. <code>backfaceVisibility: hidden</code> on the two faces. Nothing here needs Skia. Cost: low; the blur is the only paint-heavy part.",
    build: buildDeal(DEAL.bold) },
  { id: "deal-calm", kind: "calm", title: "Drawn from the top", skip: true, says: "Same meaning, a quarter of the volume: the most frequent event stays the quietest.",
    note1: "Shorter (about 0.7 s), a lower arc, a gentle flip, a 1.5 px hop in the track, no dust ring, no numeral nudge, almost no squash. This is the version to use after the first week (see the spec: presence by day count).",
    note2: "Same code path, other constants (<code>wind 90, flight 340, arc 26, tilt 8</code>). Dealing is keyed to <code>lastDealtDay</code> exactly as in the catalogue, so a re-open is still one fade.",
    build: buildDeal(DEAL.calm) },
]);

defSection("commit", "2 · mark-done-commit", "the once-a-day press that changes the record",
  "Input is accepted on the press frame in both variants. The commit is the only moment of the day that gets a hit-stop (40 to 80 ms of the whole table holding still on contact). A write that has not resolved never counts as kept: the stamp is the write resolving (T0 of the celebration); on failure the card is lifted back and <code>warn</code> fires.", [
  { id: "commit-bold", kind: "bold", rest: 0, title: "Hold to play, then slam it down", says: "It's decided, and it counts: you charged it, threw it, and it hit the table.",
    opts: (d, host) => { host.innerHTML = `<span>Press and hold the green button in the phone, or:</span><button data-q>Single-tap path (what VoiceOver activate does)</button>`; $("[data-q]", host).onclick = () => { d.mount(0); d.r.quick(); }; },
    note1: "Hold: the card lifts a little more each frame, a ring converges on today's tile (lock-on), the button fills, and the hand feels a tick ladder (Soft, Light, Light, Medium, Medium, 110 ms apart). At full charge the card cocks for 70 ms, folds into the tile on a 170 ms slam, the table freezes 70 ms on contact, the tile turns mint at the stamp (<code>success</code>). Let go early and the card sets back. Accessible path: VoiceOver double-tap, Switch Control or Enter takes the single-tap route (one <code>tap</code>, charge skipped, same slam and stamp). Reduce Motion: one tap commits, end state at once.",
    note2: "<code>Gesture.LongPress().minDuration(0)</code> drives one shared <code>charge</code> 0 to 1 (withTiming, linear, 560 ms); the lift, ring, button fill and ticks all derive from it. At 1: <code>runOnJS(commit)</code> and a withSequence for cock and slam. React Native has no global clock, so hit-stop is a 70 ms <code>withDelay</code> on everything that starts after contact while the contact pose holds (or drive the scene off one <code>t</code> and freeze it, as this page does). <code>accessibilityActions=[{name:'activate'}]</code> runs the quick path. Cost: low.",
    build: buildCommit("A") },
  { id: "commit-calm", kind: "calm", rest: 0, title: "Press and stamp", says: "Your day is being written down: a seal is pressed onto the card.",
    note1: "No flight. The card dips 3.5 px on the press frame (<code>press</code>), the seal is released on finger-up, lands 160 ms later, the table holds for 50 ms, the card gives and springs back (a thud, a 0.9 degree rock), a ring of ink spreads, and the seal stays on the card. <code>success</code> on contact. One tap, no hold, so there is no accessibility fork. Reduce Motion: the seal is simply there.",
    note2: "One <code>progress</code>-style shared value per object (card, seal), <code>withSequence</code> for the dip and thud, the 50 ms hold is a <code>withDelay</code>. The seal is a Skia-free View: a circle, a ring View and a Phosphor check. Cost: very low.",
    build: buildCommit("B") },
]);

defSection("celebrate", "3 · celebrate-action", "what the play unleashes, plus how it escalates",
  "T0 is the stamp (the write resolving). Each variant continues the commit with the same name: bold continues the slam, restrained continues the seal. Both settle on the same end state: a mint tile in the track, three counters up by one, a plaque, three reflection pills, Continue live from frame 0. Tap anywhere that is not a pill or Continue to skip to the end.", [
  { id: "cel-bold", kind: "bold", title: "The cascade", skip: true, keepHap: ["tick(3)"], says: "That counted, and it went somewhere: chips flew into the counters, one by one, each with a tick.",
    note1: "Stamp and ring (<code>success</code>); the dimension's own figures burst out of the tile (rings for Presence, a fan for Expression, straight lines for Initiative, a fall and bounce for Resilience, a spiral for Curiosity, tidy rows for Reliability: use the dimension switch in the bar); the plaque is dealt from the tile; 12 chips fly in groups of four to the week counter, the streak piece and the days-kept counter, each group ending in a number roll and a tick that climbs (<code>tick(1)</code>, <code>(2)</code>, <code>(3)</code>); the pills are dealt like small cards. The camera leans 4.5% toward the track and eases back. About 1.25 s to rest. Tap skips.",
    note2: "Burst and chips are plain Views on a shared <code>t</code> (about 30 at peak). If that is too many on a low-end Android, one Skia <code>Atlas</code> draws all of them in one call, and the chips' bezier is a worklet. Rolls are two stacked Text on a clipped View. The camera is one <code>scale</code> on the table View about the track. Cost: medium; the only item where Skia is worth considering.",
    build: buildCel("A") },
  { id: "cel-calm", kind: "calm", title: "The keepsake", skip: true, keepHap: ["tick(1)"], says: "That counted: the card became a tile and was filed on the board.",
    note1: "The sealed card turns on its edge and comes back as the day's dimension tile (196 px), lifts, flies to the track on one arc, and is filed in its slot (<code>tap</code>), where the slot turns mint with a ring. Then the plaque rises where the card was, the counters roll without chips (<code>tick(1)</code>, <code>(2)</code>), and the pills rise. About 1.3 s. No camera move.",
    note2: "One tile View with shared-element-style math (measure the slot and the card, animate translate and scale); the flip is two <code>rotateY</code> halves. No particles, no Skia. Cost: low.",
    build: buildCel("B") },
  { id: "cel-week", kind: "esc", title: "Escalation, week: the camera drops to the board", skip: true, says: "A week is bigger than a day, so the camera leaves Today and goes down the table to the board.",
    note1: "Sketch, playable (days 5, 10 and 15 queue this after the daily one). The fifth tile stamps, the camera drops 844 px to the 4 x 5 board (pulling out 8% mid-move), the week's five tiles are filed 90 ms apart with the tick ladder (<code>tick(0)</code> to <code>(4)</code>, rising), then the week badge and the program's tile are dealt (<code>success</code>). It holds on the board; Continue pans back up. About 2.1 s, inside the 2.5 s cap. <b>Program (spec only):</b> the camera pulls right out to the night table (the one navy screen), the whole board assembles row by row, confetti falls once, the emblem is dealt last (<code>triumph</code>); see table.md.",
    note2: "Same table <code>View</code>, a second region 844 px below. The board is already mounted; only its row of flat tiles swaps for kept tiles. The camera is one translate and scale. The program version adds a navy background cross-fade on the table View. Cost: low.",
    build: buildWeek },
]);

const TR_TABLE = `<table><thead><tr><th>Transition</th><th>Camera</th><th>What persists and travels</th><th>The move</th><th>RN</th></tr></thead><tbody>
<tr><td>question to question</td><td>none: the table stays</td><td>the progress bar (springs 20 to 45%), the deck</td><td>the old card is thrown down and away (380 ms, ease-in); the next is drawn from the deck, flips, lands (the deal, tuned down). Auto-advance still 350 ms after a single pick.</td><td>Keyed <code>StepScreen</code>: <code>exiting</code> and <code>entering</code> Reanimated layout animations carry the two card moves; the bar is a shared value that outlives the step.</td></tr>
<tr><td>last question to results.scores</td><td>none</td><td>the bar leaves (it is done)</td><td>the results card is dealt like any card, then the six bars grow in order, 60 ms apart.</td><td>same as above, plus a staggered <code>scaleX</code> per bar.</td></tr>
<tr><td>results.scores to results.program</td><td>pan right, 6% pull-out mid-move (560 ms)</td><td>the two starred tokens (your two lowest) fly out of the scores and land on the program card, gaining a white rim as they reach navy</td><td>the camera moves, the scores card slides out with it, the tokens cross it.</td><td>An overlay <code>View</code> per token: measure source and target, animate in the overlay, swap on arrival. The pan is a translate on one table <code>View</code>.</td></tr>
<tr><td>results.program to bridge</td><td>pan right (560 ms)</td><td>the program card shrinks and crosses to the table edge and becomes the deck; day 1's card is then dealt from it</td><td>the card is the program's stack: "Choose this program" literally shelves it. Then <code>deal-in</code>, bold.</td><td>One overlay card, two faces cross-faded (hero, card back). Then the same deal code as Today.</td></tr>
<tr><td>bridge to Today</td><td>pan right (600 ms)</td><td>the day's card and the week track are the same objects on both screens: they are carried; the tab bar rises and the footer steps up over it</td><td>the bridge heading slides away with the camera; no deal on Today (the commit set <code>lastDealtDay</code>).</td><td>As above. The two Today views stay <code>hidden</code> until the overlay lands, so nothing flashes.</td></tr>
<tr><td>Today to celebration to Today</td><td>push in 4.5% toward the week track while the counters tick, ease back as the pills arrive</td><td>the played card, the track, the streak piece and the counters are all on Today: the celebration is Today, not a new screen</td><td>stamp, burst, chips, plaque, pills; Continue returns the table to rest (pills leave, the plaque becomes "Kept for today").</td><td>One scale on the table <code>View</code> about the track. Because the celebration is not a route, there is no overlay fade and no unmount.</td></tr>
<tr><td>Today to Profile and back</td><td>pan right or left, 4% pull-out (460 ms)</td><td>the tab bar never moves; the footer CTA steps away on Profile and back on Today</td><td>Today stays exactly as left, a region of the table.</td><td>Native tabs cannot do this; use a custom tab bar over one pager <code>View</code> (or a <code>react-native-pager-view</code>-style horizontal translate), keeping both screens mounted. This is the one place the design costs structure.</td></tr>
</tbody></table>`;
defSection("transitions", "4 · scene transitions", "a click-through in one phone",
  "Transitions only make sense in sequence, so this is one phone you can play: answer a question, continue, see your scores, choose the program, commit to day 1, play today's card, continue, switch tabs. The top bar (the quiz bar) and the footer CTA are HUD: they never move with the camera and are live during every move (a press snaps whatever is running to its end first). Use Play it for me to watch it run.", [
  { custom: (parent) => new Flow({ id: "flow", title: "From the first question to Profile", says: "The same table all the way: cards are dealt, discarded and carried; the camera pans across it; the objects that exist twice travel.", table: TR_TABLE }, parent) },
]);

document.addEventListener("DOMContentLoaded", initPage);
window.TBL = { S, DEMOS, SECTIONS, Clip, SP, EASE };
})();
