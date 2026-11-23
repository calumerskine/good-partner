/* Playable effects catalogue for Ledge.
 *
 * APPROACH, one for the whole page:
 *   Springs are solved analytically (damped harmonic oscillator, damping / stiffness / mass exactly as in
 *   feel/effects-catalog.md section 1.3), sampled every 10 ms into Web Animations API keyframes with linear
 *   easing. Bezier curves (ease-out and the rest) use the catalogue's cubic-bezier values directly.
 *   Composite and arrival effects run on ONE master clock: every WAAPI animation is paused and its currentTime
 *   is set from that clock, so speed (0.25x / 0.5x / 1x), the playhead on the timeline strip, scrubbing and
 *   Reduce Motion all go through one place. Touch effects (press, select, focus ...) run live on the real
 *   primitives, with every duration multiplied by the same speed factor.
 *   Timelines on each card are in milliseconds from that effect's own start. Haptics cannot be felt in a
 *   browser: they are drawn as a diamond glyph with the token name, and flashed when they would fire.
 *   Everything renders on tokens.js / ledge.css / parts.js / screens*.js primitives; nothing is re-defined here.
 */
(() => {
"use strict";
document.body.dataset.dir = "v2";
applyTokens();

const S = { speed: 1, rm: matchMedia("(prefers-reduced-motion: reduce)").matches, dim: DIMS[0], sec: "touch" };
const kk = () => 1 / S.speed;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * kk()));
const cv = (n) => getComputedStyle(document.body).getPropertyValue(n).trim();

/* ── easing and springs ─────────────────────────────────────────────── */
const EASE = { out: "cubic-bezier(.33,1,.68,1)", in: "cubic-bezier(.32,0,.67,0)", inout: "cubic-bezier(.37,0,.63,1)", fall: "cubic-bezier(.2,.6,.4,1)", linear: "linear" };
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s, Y = (s) => ((ay * s + by) * s + cy) * s;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, s = x; for (let i = 0; i < 30; i++) { const v = X(s); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = s; else hi = s; s = (lo + hi) / 2; } return Y(s); };
}
const JS = { out: bez(.33, 1, .68, 1), in: bez(.32, 0, .67, 0), lin: (t) => t };

const SPRING = { settle: { damping: 20, stiffness: 180, mass: 1 }, bounce: { damping: 16, stiffness: 200, mass: 1 }, pop: { damping: 16, stiffness: 340, mass: 1 }, card: { damping: 18, stiffness: 170, mass: 1 }, glide: { damping: 26, stiffness: 240, mass: 1, clamp: true }, settleC: { damping: 20, stiffness: 180, mass: 1, clamp: true } };
const _sp = {};
function SP(name) {
  if (_sp[name]) return _sp[name];
  const c = SPRING[name], m = c.mass || 1, w0 = Math.sqrt(c.stiffness / m), z = c.damping / (2 * Math.sqrt(c.stiffness * m)), wd = w0 * Math.sqrt(1 - z * z);
  const x = (ms) => { const t = ms / 1000; const v = 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)); return c.clamp ? Math.min(v, 1) : v; };
  let settle = 0, tail = 0, peak = 0, pv = 0;
  for (let t = 0; t < 5000; t++) { const v = x(t); if (Math.abs(v - 1) > 0.02) settle = t + 1; if (Math.abs(v - 1) > 0.0015) tail = t + 1; if (v > pv) { pv = v; peak = t; } }
  return (_sp[name] = { name, cfg: c, z, x, settle, tail: tail + 10, peak, over: (pv - 1) * 100 });
}
/** Sample a spring into keyframes: fn(x) maps spring progress (0 to 1, with overshoot) to a style object. */
function sampleSpring(sp, fn, step = 10) {
  const n = Math.ceil(sp.tail / step), out = [];
  for (let i = 0; i <= n; i++) out.push({ ...fn(i === n ? 1 : sp.x((i * sp.tail) / n)), offset: i / n });
  return out;
}
const lerp = (a, b, x) => a + (b - a) * x;

/* ── tokens, as written in the catalogue ───────────────────────────── */
const TOK = {
  "dur-instant": "0 ms", "dur-press": "90 ms", "dur-fast": "150 ms", "dur-base": "250 ms", "dur-slow": "400 ms", "dur-xslow": "600 ms",
  "dur-flip-out": "120 ms", "dur-flip-in": "160 ms", "dur-sheet-out": "220 ms", "dur-fall": "2400 ms", "dur-skeleton": "1400 ms", "dur-ambient-life": "8000 ms (5000 to 12000: tempo)", "dur-glow": "14000 / 17000 / 20000 ms",
  "delay-advance": "350 ms", "delay-spinner": "150 ms", "hold-press-min": "60 ms", "gap-haptic-min": "80 ms",
  "ease-out": "bezier(.33, 1, .68, 1)", "ease-in": "bezier(.32, 0, .67, 0)", "ease-inout": "bezier(.37, 0, .63, 1)", "ease-fall": "bezier(.2, .6, .4, 1)", "ease-linear": "linear",
  "stagger-item": "30 ms", "stagger-row": "60 ms", "stagger-base": "80 ms", "stagger-tile": "90 ms",
  "dist-rise": "12 px", "dist-nudge": "8 px", "dist-slide": "24 px", "dist-deal": "48 px", "rot-deal": "-7 deg", "press-sm": "4 px", "press-control": "6 px", "press-card": "10 px",
  "scale-marker-from": "0.3", "scale-pop-from": "0.4", "scale-drop-from": "0", "scale-squash": "0.9", "scale-ring": "0.7 to 1.35 burst, 1 to 1.22 pulse",
  "alpha-scrim": "0.42", "alpha-ambient": "0.28", "alpha-skeleton-low": "0.45",
};
const HAPN = ["select", "tap", "press", "success", "triumph", "tick", "warn"];
function tokChip(n) {
  if (n.startsWith("spring-")) { const sp = SP(n.slice(7)), c = sp.cfg; return `<span class="tk"><b>${n}</b> ${c.damping} / ${c.stiffness} / ${c.mass}${c.clamp ? " clamped" : ""} · zeta ${sp.z.toFixed(2)} · ${c.clamp ? "no overshoot" : "+" + sp.over.toFixed(1) + "%, peak " + sp.peak + " ms"} · within 2% by ${sp.settle} ms <i style="opacity:.6">(solver)</i></span>`; }
  if (HAPN.includes(n.replace(/\(.*/, ""))) return `<span class="tk hp"><i class="hg"></i><b>${n}</b></span>`;
  return `<span class="tk"><b>${n}</b> ${TOK[n] ?? ""}</span>`;
}

/* ── Clip: tracks on one master clock ─────────────────────────────── */
class Clip {
  constructor(rmMode) { this.rm = !!rmMode; this.rmMode = rmMode; this.tr = []; this.pr = []; this.ev = []; this.hp = []; this.mk = []; this.total = 0; this.end = 0; this.T = 0; this.anims = []; this.raf = 0; this.live = false; this.skipHap = []; this.onTick = null; this.onHaptic = null; this.onEnd = null; }
  _t(at, dur, beat) { this.total = Math.max(this.total, at + (beat ?? dur)); this.end = Math.max(this.end, at + dur); }
  /** One WAAPI track. o: ease, label, tok, kind, beatDur, and the Reduce Motion flags decor (hide), skipRM (omit), keep (play as is). */
  anim(el, at, dur, kf, o = {}) {
    if (!el) return this;
    if (this.rm) {
      if (o.skipRM) return this;
      if (o.decor) { el.style.display = "none"; return this; }
      if (!o.keep) {
        const f = kf[0], l = { ...kf[kf.length - 1] }; delete l.offset;
        if (this.rmMode === "fade" && f.opacity !== undefined && +f.opacity === 0) { at = 0; dur = 100; kf = [{ opacity: 0 }, { opacity: 1 }]; o = { ...o, ease: EASE.out, beatDur: 100, tok: "Fade 100 ms" }; }
        else { at = 0; dur = 0.01; kf = [l, { ...l }]; o = { ...o, beatDur: 0, ease: "linear", tok: "Snap" }; }
      }
    }
    this.tr.push({ el, at, dur, kf, o }); this._t(at, dur, o.beatDur); return this;
  }
  spring(el, at, name, fn, o = {}) {
    if (this.rm && !o.keep) return this.anim(el, at, 1, [fn(0), fn(1)], o);
    const sp = SP(name); return this.anim(el, at, sp.tail, sampleSpring(sp, fn), { ...o, beatDur: sp.settle, tok: o.tok || "spring-" + name });
  }
  /** A procedural track: fn(eased progress). For SVG geometry, counters and anything WAAPI cannot animate. */
  proc(at, dur, fn, o = {}) {
    if (this.rm) { if (o.skipRM || o.decor) return this; if (!o.keep) { at = -1; dur = 0.5; } }
    this.pr.push({ at, dur, fn, ease: o.ease || JS.lin, o, q: NaN }); this._t(at, dur); return this;
  }
  event(at, on, off) { if (this.rm) at = 0; this.ev.push({ at, on, off, state: false }); return this; }
  haptic(name, at) { if (this.rm && name.startsWith("tick")) return this; this.hp.push({ name, at, fired: false }); this._t(at, 0); return this; }
  mark(label, at, dur, tok, kind) { this.mk.push({ label, at, end: at + dur, tok, kind }); this._t(at, dur); return this; }
  timeline() {
    const m = new Map();
    for (const t of [...this.tr, ...this.pr]) {
      const o = t.o; if (!o.label) continue; const e = t.at + (o.beatDur ?? t.dur), b = m.get(o.label);
      if (b) { b.at = Math.min(b.at, t.at); b.end = Math.max(b.end, e); } else m.set(o.label, { label: o.label, at: Math.max(0, t.at), end: Math.max(e, 0), tok: o.tok, kind: o.kind });
    }
    this.mk.forEach((k, i) => m.set("#" + i, { ...k }));
    return { total: this.total, beats: [...m.values()].sort((a, b) => a.at - b.at || a.end - b.end), haps: this.hp.map((h) => ({ name: h.name, at: h.at })) };
  }
  mount() { this.anims = this.tr.map((t) => { const a = t.el.animate(t.kf, { duration: t.dur, delay: t.at, easing: t.o.ease || "linear", fill: "both" }); a.pause(); return a; }); this.seek(0); return this; }
  unmount() { this.stop(); this.anims.forEach((a) => a.cancel()); this.anims = []; this.ev.forEach((e) => { if (e.state) { e.state = false; e.off && e.off(); } }); }
  seek(T) {
    T = Math.max(0, T); this.T = T;
    for (const a of this.anims) a.currentTime = T;
    for (const p of this.pr) { const q = clamp((T - p.at) / p.dur, 0, 1); if (q !== p.q) { p.q = q; p.fn(p.ease(q)); } }
    for (const e of this.ev) { const w = T >= e.at; if (w !== e.state) { e.state = w; (w ? e.on : e.off) && (w ? e.on : e.off)(); } }
    this.onTick && this.onTick(T);
  }
  _fire(a, b) { for (const h of this.hp) if (!h.fired && h.at > a && h.at <= b) { h.fired = true; this.onHaptic && this.onHaptic(h.name, h.at); } }
  play(from = 0) {
    this.stop(); this.live = true; this.seek(from); this._fire(from > 0 ? from - 0.5 : -1, from);
    let prev = performance.now();
    const step = (now) => { const dt = (now - prev) * S.speed; prev = now; const a = this.T, T = a + dt; this._fire(a, T); this.seek(T); if (T >= this.end) return this.finish(false); this.raf = requestAnimationFrame(step); };
    this.raf = requestAnimationFrame(step);
  }
  stop() { cancelAnimationFrame(this.raf); this.live = false; }
  /** Snap to the end state. A skip fires any peak haptic that has not yet fired, once. */
  finish(skip) {
    const was = this.live; this.stop();
    if (skip && was) for (const n of this.skipHap) { const h = this.hp.find((x) => x.name === n && !x.fired); if (h) { h.fired = true; this.onHaptic && this.onHaptic(n, h.at); break; } }
    this.seek(this.end); this.onEnd && this.onEnd(!!skip);
  }
  reset() { this.stop(); this.hp.forEach((h) => (h.fired = false)); this.pr.forEach((p) => (p.q = NaN)); this.seek(0); }
}

/* ── Timeline strip ───────────────────────────────────────────────── */
class Strip {
  constructor(el, card) { this.el = el; this.card = card; this.tl = null; }
  render(tl, scrub) {
    this.tl = tl; this.scrubbable = !!scrub; this.el.classList.toggle("scrub", !!scrub);
    if (!tl) { this.el.innerHTML = `<div class="cap"><span>Timeline</span></div><p class="hint">Native in the app: the OS draws it, so there are no beats to show.</p>`; return; }
    const span = Math.max(100, tl.total * 1.03), pct = (v) => (v / span) * 100;
    const steps = [25, 50, 100, 250, 500, 1000, 2500, 5000, 10000], step = steps.find((s) => span / s <= 8) || 10000;
    let ticks = ""; for (let t = 0; t <= span; t += step) ticks += `<i style="left:${pct(t)}%"></i><b style="left:${pct(t)}%">${t}</b>`;
    const W = 520, cw = (s) => ((s.length * 6.4 + 22) / W) * 100;
    const rows = []; const hl = [];
    for (const h of [...tl.haps].sort((a, b) => a.at - b.at)) { const x0 = pct(h.at); let r = rows.findIndex((e) => e <= x0 + 0.1); if (r < 0) { r = rows.length; rows.push(0); } rows[r] = x0 + cw(h.name); hl.push({ ...h, r }); }
    const hh = Math.max(1, rows.length) * 18 + 2;
    const hap = hl.map((h) => `<span class="hap" data-n="${h.name}" data-at="${h.at}" style="left:${pct(h.at)}%;top:${2 + h.r * 18}px"><i class="hg"></i>${h.name}</span>`).join("");
    const sw = this.el.clientWidth || 520, lw = (n) => ((n * 6.3 + 8) / sw) * 100;
    const lanes = tl.beats.map((b) => {
      const x = pct(b.at), w = Math.max(pct(b.end - b.at), 0), inst = b.end - b.at <= 1, ms = `${b.at}${inst ? "" : "–" + Math.round(b.end)} ms`;
      const vars = [[`${b.label} <em>${ms}${b.tok ? " · " + b.tok : ""}</em>`, b.label.length + ms.length + (b.tok ? b.tok.length + 3 : 0) + 1], [`${b.label} <em>${ms}</em>`, b.label.length + ms.length + 1], [b.label, b.label.length]];
      const rs = 99 - (x + w), ls = x - 1; let pick = null;
      for (const v of vars) { if (lw(v[1]) <= rs) { pick = { v, right: false }; break; } if (lw(v[1]) <= ls) { pick = { v, right: true }; break; } }
      if (!pick && w > 18) pick = { v: vars[1], inside: true, max: w };
      if (!pick) pick = rs >= ls ? { v: vars[2], right: false, max: rs } : { v: vars[2], right: true, max: ls };
      const style = pick.inside ? `left:${x}%` : pick.right ? `left:${x - 0.6}%` : `left:${x + w + 0.6}%`;
      return `<div class="lane"><i class="bar ${b.kind === "wait" ? "wait" : ""} ${inst ? "inst" : ""}" style="left:${x}%;width:${w}%"></i><span class="lbl ${pick.right ? "r" : ""} ${pick.inside ? "in" : ""}" style="${style};${pick.max ? `max-width:${pick.max}%;overflow:hidden;text-overflow:ellipsis;` : ""}" title="${b.label} ${ms}${b.tok ? " · " + b.tok : ""}">${pick.v[0]}</span></div>`;
    }).join("");
    this.span = span;
    this.el.innerHTML = `<div class="cap"><span>Timeline · ms from this effect's start</span><span>${Math.round(tl.total)} ms${scrub ? " · click or drag to scrub" : ""}</span></div>
      <div class="plot"><div class="hapl" style="height:${hh}px">${hap}</div>${lanes}<div class="axis">${ticks}</div><i class="head" style="left:0%"></i></div>`;
    this.head = $(".head", this.el); this.plot = $(".plot", this.el);
  }
  set(T) {
    if (!this.tl || !this.head) return;
    this.head.style.left = clamp((T / this.span) * 100, 0, 100) + "%";
    $$(".hap", this.el).forEach((h) => h.classList.toggle("done", +h.dataset.at <= T + 0.01));
  }
  flash(name, T) {
    let best = null, bd = 1e9; $$(`.hap[data-n="${name}"]`, this.el).forEach((h) => { const d = Math.abs(+h.dataset.at - (T ?? 0)); if (T == null) { h.classList.remove("hit"); void h.offsetWidth; h.classList.add("hit"); } else if (d < bd) { bd = d; best = h; } });
    if (best) { best.classList.remove("hit"); void best.offsetWidth; best.classList.add("hit"); }
  }
}

/* ── shared helpers ───────────────────────────────────────────────── */
const RISE = [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }];
const rise = (c, el, at, label, o = {}) => c.anim(el, at, o.dur || 250, o.kf || RISE, { ease: EASE.out, label, tok: o.tok || "dur-base · dist-rise 12 px · ease-out", ...(o.extra || {}) });
const stg = (inner, o = {}) => `<div class="fxstage ${o.navy ? "stage" : ""} ${o.cls || ""}" style="${o.h ? `min-height:${o.h}px;` : ""}${o.style || ""}">${inner}</div>`;
const FP = (inner, cls = "") => `<div class="fxphone ${cls}"><div class="fxphone-in">${inner}</div></div>`;
const pillX = (label, sel = false) => `<button class="ledge soft bordered d-sm r-pill hue-gray pillx ${sel ? "selected" : ""}"><span class="face t-label">${label}</span></button>`;
const iconX = () => `<button class="ledge soft bordered d-sm r-pill hue-gray iconx" aria-label="Back"><span class="face">${icon("back")}</span></button>`;
const fsb = (light) => `<div class="fsb ${light ? "light" : ""}"><span>9:41</span><span>5G ▮▮▮</span></div>`;
const T = (label, at, dur, tok, kind) => ({ label, at, end: at + dur, tok, kind });
const lowIds = () => [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id);

/** Animate with the page's speed (live, direct). */
const A = (el, kf, dur, ease = "linear", delay = 0, fill = "both") => el.animate(kf, { duration: Math.max(0.01, dur * kk()), delay: delay * kk(), easing: ease, fill });
function spr(el, name, fn, delay = 0, keep = false) {
  if (!el || S.rm) return null; const sp = SP(name);
  const a = el.animate(sampleSpring(sp, fn), { duration: sp.tail * kk(), delay: delay * kk(), easing: "linear", fill: keep ? "forwards" : "both" });
  if (!keep) a.onfinish = () => a.cancel(); return a;
}
const popMarker = (opt) => { const m = $(".marker", opt); if (m) spr(m, "pop", (x) => ({ transform: `scale(${lerp(0.3, 1, x)})` })); };

/** Open or close a block that pushes its siblings (LinearTransition on spring-settle). wrap > inner. */
function setBlock(wrap, show, o = {}) {
  const inner = wrap.firstElementChild;
  wrap.getAnimations().forEach((a) => a.cancel()); $$(":scope, :scope *", inner).forEach((e) => e.getAnimations().forEach((a) => a.cancel()));
  const cur = wrap.getBoundingClientRect().height, tgt = show ? inner.offsetHeight : 0;
  wrap.style.height = tgt + "px"; inner.style.opacity = show ? "" : "0";
  if (S.rm) { if (S.rm && !show) inner.style.opacity = "0"; return; }
  const sp = SP("settle");
  wrap.animate(sampleSpring(sp, (x) => ({ height: Math.max(0, lerp(cur, tgt, x)) + "px" })), { duration: sp.tail * kk(), easing: "linear" });
  if (show) (o.items ? [...inner.children] : [inner]).forEach((it, i) => A(it, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], 250, EASE.out, i * 30));
  else { A(inner, [{ opacity: 1 }, { opacity: 0 }], 150, EASE.in, 0, "forwards"); }
}

/** Press behaviour for a .ledge piece: 90 ms ease-out travel, spring-bounce release (not before 60 ms), input accepted on the press frame. */
function bindPress(el, o = {}) {
  const face = el.querySelector(":scope > .face") || el; let anim = null, downAt = 0, timer = 0, down = false;
  const scaleMode = o.scale;
  const depth = () => (scaleMode ? 0 : parseFloat(getComputedStyle(el).getPropertyValue("--depth")) || 6);
  const val = () => { const t = getComputedStyle(face).transform; if (t === "none") return scaleMode ? 1 : 0; const m = new DOMMatrix(t); return scaleMode ? m.a : m.m42; };
  const mk = (v) => (scaleMode ? `scale(${v})` : `translateY(${v}px)`);
  const stop = () => { const v = val(); if (anim) { anim.cancel(); anim = null; } face.style.transform = (scaleMode ? v === 1 : v === 0) ? "" : mk(v); return v; };
  const rest = scaleMode ? 1 : 0, target = () => (scaleMode ? 0.94 : depth());
  function pressIn() {
    if (el.classList.contains("loading") || el.classList.contains("disabled")) return false;
    clearTimeout(timer); const y0 = stop(); down = true; downAt = performance.now(); face.style.transform = "";
    if (S.rm) face.style.transform = mk(target());
    else anim = face.animate([{ transform: mk(y0) }, { transform: mk(target()) }], { duration: 90 * kk(), easing: EASE.out, fill: "forwards" });
    if (o.hap && o.hap !== "—" && o.fire) o.fire(o.hap);
    o.live && o.live(); o.onDown && o.onDown(); return true;
  }
  function release(fire) {
    if (!down) return; down = false;
    const wait = Math.max(0, 60 * kk() - (performance.now() - downAt));
    timer = setTimeout(() => {
      const y0 = stop(); face.style.transform = ""; if (S.rm) return;
      const sp = SP("bounce"); anim = face.animate(sampleSpring(sp, (x) => ({ transform: mk(lerp(y0, rest, x)) })), { duration: sp.tail * kk(), easing: "linear" });
      anim.onfinish = () => { anim = null; };
    }, wait);
    if (fire) o.onUp && o.onUp();
  }
  el.addEventListener("pointerdown", (e) => { if (e.button > 0) return; try { el.setPointerCapture(e.pointerId); } catch (_) {} pressIn(); });
  el.addEventListener("pointerup", (e) => { const r = el.getBoundingClientRect(); release(e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4); });
  el.addEventListener("pointercancel", () => release(false));
  el.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); pressIn(); } });
  el.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") release(true); });
  return { down: pressIn, up: () => release(true), reset: () => { clearTimeout(timer); stop(); face.style.transform = ""; down = false; } };
}
const press = (x, el, o = {}) => bindPress(el, { fire: x.hap, live: () => o.total && x.live(o.total), ...o });

/* ── Card framework ───────────────────────────────────────────────── */
const FX = [];
const fx = (d) => FX.push(d);
const SECS = [
  { id: "touch", title: "Touch", sub: "Touch and state" },
  { id: "transitions", title: "Transitions", sub: "Arrival and transitions" },
  { id: "progress", title: "Progress", sub: "Progress and data" },
  { id: "today", title: "Today", sub: "The daily card" },
  { id: "keep", title: "Keep", sub: "Kept days, weeks and programs" },
  { id: "composites", title: "Composites", sub: "Celebrations and bookends" },
];
const CARDS = [];
const visible = new Set();

class Card {
  constructor(d) {
    this.d = d; this.o = { ...(d.defaults || {}) }; this.gen = 0; this.played = false; this.clip = null; this.fx = null; this.liveRaf = 0;
    const el = document.createElement("article"); el.className = "spec fxcard fx"; el.id = "fx-" + d.id; el.dataset.sec = d.sec; this.el = el;
    el.innerHTML = `<header class="fxhead"><div class="stack g4"><div class="hrow" style="gap:8px;flex-wrap:wrap"><b class="fxname">${d.id}</b><span class="tier ${d.tier}">${d.tier}</span>${d.sig ? `<span class="sig">${d.sig}</span>` : ""}${d.native ? `<span class="sig nat">native in the app</span>` : ""}</div><p class="says">${d.says}</p></div>${d.stageless ? "" : `<button class="fxrp" data-rp>${icon("retry")}Replay</button>`}</header>
      <div class="fxbody"><div class="fxleft ${d.phone ? "ph" : ""}"><div class="fxopts"></div><div class="fxsw"></div><div class="hapbadge"></div></div>
      <div class="fxinfo"><div class="strip"></div><div class="toks">${(d.tokens || []).map(tokChip).join("")}</div><p class="rmnote"><b>Reduce Motion:</b> ${d.rmText || ""}</p><p class="honest">${d.note || ""}</p></div></div>`;
    this.sw = $(".fxsw", el); this.opts = $(".fxopts", el); this.badge = $(".hapbadge", el);
    this.strip = new Strip($(".strip", el), this);
    el.addEventListener("click", (e) => { if (e.target.closest("[data-rp]")) this.replay(); const b = e.target.closest("[data-opt]"); if (b) { this.o[b.dataset.opt] = b.dataset.val; this.mount(); this.replay(); } });
    const st = this.strip.el;
    const sc = (e) => { if (!this.strip.scrubbable || !this.clip || !this.strip.plot) return; const r = this.strip.plot.getBoundingClientRect(); const Tm = clamp((e.clientX - r.left) / r.width, 0, 1) * this.strip.span; this.clip.stop(); this.clip.hp.forEach((h) => (h.fired = h.at <= Tm)); this.clip.pr.forEach((p) => (p.q = NaN)); this.clip.seek(Tm); };
    st.addEventListener("pointerdown", (e) => { if (!this.strip.scrubbable) return; st.setPointerCapture(e.pointerId); this._sd = true; sc(e); });
    st.addEventListener("pointermove", (e) => { if (this._sd) sc(e); });
    st.addEventListener("pointerup", () => (this._sd = false));
  }
  ctx() {
    const c = this, gen = this.gen;
    return {
      card: c, st: c.sw, ctl: c.opts, rm: S.rm, dim: S.dim, o: c.o, ph: !!c.d.phone,
      html: (h) => { c.sw.innerHTML = h; return c.sw.firstElementChild; },
      alive: () => c.gen === gen, hap: (n) => c.hap(n), live: (t) => c.live(t),
      newClip: () => { const cl = new Clip(S.rm ? c.d.rm || "snap" : null); cl.onHaptic = (n, at) => c.hap(n, at); cl.onTick = (T) => c.strip.set(T); return cl; },
    };
  }
  renderOpts() {
    const d = this.d; if (!d.opts) return;
    this.opts.innerHTML = d.opts.map((g) => `<span class="hint" style="align-self:center">${g.label}:</span>` + g.choices.map(([v, l]) => `<button data-opt="${g.id}" data-val="${v}" class="${this.o[g.id] === v ? "on" : ""}">${l}</button>`).join("")).join("");
  }
  mount() {
    this.unmount(); this.gen++; this.sw.innerHTML = ""; this.renderOpts();
    this.el.classList.remove("live");
    const r = this.d.mount(this.ctx()) || {}; this.fx = r;
    if (r.clip) { r.clip.mount(); this.clip = r.clip; }
    this.tl = r.tl || (r.clip ? r.clip.timeline() : null);
    this.strip.render(this.tl, !!r.clip && !r.noScrub);
    if (this.clip) this.strip.set(0);
  }
  unmount() { this.gen++; this.clip && this.clip.unmount(); this.fx && this.fx.destroy && this.fx.destroy(); this.clip = null; cancelAnimationFrame(this.liveRaf); }
  hap(name, at) { const s = document.createElement("span"); s.textContent = name; this.badge.appendChild(s); setTimeout(() => s.remove(), 950); this.strip.flash(name, at); }
  live(total) {
    cancelAnimationFrame(this.liveRaf); const t0 = performance.now(); this.strip.set(0);
    const f = (now) => { const T = (now - t0) * S.speed; this.strip.set(Math.min(T, total)); if (T < total) this.liveRaf = requestAnimationFrame(f); };
    this.liveRaf = requestAnimationFrame(f);
  }
  replay(from) {
    if (this.d.stageless) return; this.played = true; this.badge.innerHTML = ""; this.el.classList.add("live");
    if (this.fx.replay) this.fx.replay(from); else if (this.clip) { this.clip.reset(); this.clip.play(from || 0); }
  }
  endState() { if (this.clip) this.clip.seek(this.clip.end); }
}

/* ── effects: TOUCH ────────────────────────────────────────────────── */
fx({ id: "ledge-press", sec: "touch", tier: "T0", says: "This piece is solid and you pushed it into its slab.",
  tokens: ["dur-press", "ease-out", "spring-bounce", "press-sm", "press-control", "press-card", "hold-press-min", "tap", "select", "press"],
  rm: "snap", rmText: "Snap: face jumps to depth on touch-down and back on release.",
  note: "Press and hold any piece. The action would fire on finger-up, never after the spring. Reduce Motion Snap is live. Pills and the back icon use a 4 px slab (flat icon button: scale 0.94). Hit areas are 44 pt in the app, via hitSlop.",
  mount(x) {
    const cells = [["button · 6 px", "tap", btn("Continue")], ["commit button · 6 px", "press", btn("Mark as done", "green")], ["option · 6 px", "select", option("Together", false)], ["pill · 4 px", "select", pillX("Easy")], ["icon button · 4 px", "tap", iconX()], ["icon button, flat · scale .94", "tap", `<button class="iconbtn flatx" aria-label="Back">${icon("back")}</button>`], ["kept tile · 4 px", "tap", tile(3, "kept")], ["streak · 4 px", "tap", streakPiece(4)], ["disabled · no travel", "—", btn("Continue", "indigo", "disabled")]];
    x.html(stg(`<div class="pcells">${cells.map(([l, h, m]) => `<div class="pcell" data-hap="${h}"><span class="plabel">${l} · <code>${h}</code></span>${m}</div>`).join("")}</div>`));
    const ctrls = [];
    $$(".pcell", x.st).forEach((c) => { const el = c.querySelector(".ledge,.iconbtn"); if (!el || el.classList.contains("disabled")) return; ctrls.push(press(x, el, { hap: c.dataset.hap, total: 620, scale: el.classList.contains("iconbtn") })); });
    const tl = { total: 620, beats: [T("press-in, face to slab depth", 0, 90, "dur-press · ease-out"), T("finger down (release is not earlier than 60)", 90, 90, "hold-press-min 60", "wait"), T("release spring (finger-up at 180)", 180, SP("bounce").settle, "spring-bounce"), T("onPress fires on finger-up", 180, 0, "")], haps: [{ name: "tap", at: 0 }] };
    return { tl, replay: async () => { const g = x.alive; for (const i of [0, 2]) { if (!g()) return; ctrls[i].down(); x.live(620); await sleep(200); ctrls[i].up(); await sleep(520); } } };
  } });

fx({ id: "select-mark", sec: "touch", tier: "T0", says: "This one is yours.",
  tokens: ["dur-instant", "spring-pop", "scale-marker-from", "dur-fast", "select"], rm: "snap", rmText: "Snap: marker appears filled at full size.",
  note: "Selection is accepted on the press frame (haptic on press-in, not release). Re-tapping a selected radio travels but does not pop and has no haptic. A checkbox deselect un-fills over 150 ms with no pop. The marker scale is a spring-pop, 0.3 to 1 (peak about 1.15).",
  mount(x) {
    x.html(stg(`<div class="stack" data-g="r">${option("Together")}${option("Long distance relationship")}${option("Living apart")}</div><div class="stack" data-g="c">${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}</div><div class="wrap" data-g="p">${pillX("Easy")}${pillX("Insightful")}${pillX("Challenging")}</div>`));
    const choose = (el) => {
      const kind = el.dataset.kind || "pill", sel = el.classList.contains("selected");
      if (kind === "check") { if (sel) { const m = $(".marker", el); m.classList.add("unfill"); el.classList.remove("selected"); setTimeout(() => m.classList.remove("unfill"), 170 * kk()); } else { el.classList.add("selected"); if (!S.rm) popMarker(el); x.hap("select"); } return; }
      if (sel) return;
      $$(".selected", el.closest("[data-g]")).forEach((o) => o.classList.remove("selected")); el.classList.add("selected"); if (kind !== "pill" && !S.rm) popMarker(el); x.hap("select");
    };
    const ctrls = $$(".ledge", x.st).map((el) => press(x, el, { onDown: () => { choose(el); x.live(520); } }));
    const els = $$(".ledge", x.st);
    const tl = { total: 520, beats: [T("frame, slab and marker fill, same frame", 0, 0, "dur-instant"), T("marker pop 0.3 to 1", 0, SP("pop").settle, "spring-pop"), T("previous radio loses its frame, same frame", 0, 0, "")], haps: [{ name: "select", at: 0 }] };
    const reset = () => { els.forEach((e) => e.classList.remove("selected")); };
    return { tl, replay: async () => { reset(); for (const i of [1, 3, 4, 7]) { if (!x.alive()) return; ctrls[i].down(); await sleep(120); ctrls[i].up(); await sleep(650); } } };
  } });

fx({ id: "switch-toggle", sec: "touch", tier: "T0", native: true, says: "This is on now.", tokens: ["select", "inline-reveal"].filter((n) => n === "select"), rm: "snap", rmText: "Native.",
  note: "Native control in the app: iOS animates the thumb and emits its own selection haptic (Android gets select from the app). The slide here is a 200 ms stand-in drawn with the reference's switch, not a specified motion. The time chips appear by inline-reveal.",
  mount(x) {
    x.html(stg(`<div class="card-flat stack g12"><div class="between"><span class="t-body grow">A nudge when the day's action is still waiting.</span><span class="switch off" role="switch" aria-checked="false" tabindex="0"></span></div><div class="xwrap"><div class="xin" style="padding-top:2px"><div class="wrap">${pillX("Morning")}${pillX("Evening", true)}${pillX("Night")}</div></div></div></div>`));
    const sw = $(".switch", x.st), wrap = $(".xwrap", x.st); wrap.style.height = "0px";
    const set = (on) => { sw.classList.toggle("off", !on); sw.setAttribute("aria-checked", on); setBlock(wrap, on, { items: false }); };
    sw.addEventListener("click", () => { const on = sw.classList.contains("off"); set(on); x.hap("select"); x.live(500); });
    return { tl: { total: 500, beats: [T("native thumb slide (OS)", 0, 200, "native"), T("track colour: border-strong to lavender", 0, 200, "native")], haps: [{ name: "select", at: 0 }] },
      replay: async () => { set(false); await sleep(300); set(true); x.hap("select"); x.live(500); } };
  } });

fx({ id: "field-focus", sec: "touch", tier: "T0", says: "You're typing here.", tokens: ["dur-fast", "ease-out"], rm: "snap", rmText: "Snap.",
  note: "Border colour only: no lift, no scale. A field has no slab. Click into a field and out again. In the app the screen also scrolls the field above the keyboard (native).",
  mount(x) {
    x.html(stg(`<div class="stack"><span class="t-label">How many years have you been together?</span>${field("Enter a number")}</div><div class="stack">${textarea("Write a few words…")}</div>`));
    const f = $(".field", x.st);
    $$(".field", x.st).forEach((e) => { e.addEventListener("focus", () => x.live(1300)); });
    return { tl: { total: 1300, beats: [T("border card-ledge to lavender", 0, 150, "dur-fast · ease-out"), T("blur reverses it", 1000, 150, "dur-fast · ease-out")], haps: [] },
      replay: async () => { f.blur(); await sleep(200); f.focus({ preventScroll: true }); x.live(1300); await sleep(1000); f.blur(); } };
  } });

const ERR_MSG = `<div class="fmsg">${icon("warn")}<span>Please enter a response.</span></div>`;
fx({ id: "field-error", sec: "touch", tier: "T1", says: "That didn't go through, and nothing is lost. No UI shakes, anywhere.",
  tokens: ["dur-instant", "dur-base", "dist-nudge", "ease-out", "spring-settle", "dur-fast", "warn"], rm: "snap", rmText: "Snap: message appears at once.",
  note: "Press Continue with the field empty, then type a letter. Never on blur, never while typing; no translateX, no red flash. Colour is never the only cue: border, icon and text.",
  mount(x) {
    x.html(stg(`<div class="stack"><span class="t-label">What's one thing you wish your partner knew?</span>${textarea("Write a few words…")}</div><div class="xwrap"><div class="xin" style="padding-top:0">${ERR_MSG}</div></div><div style="padding-top:2px">${btn("Continue")}</div>`));
    const ta = $("textarea", x.st), wrap = $(".xwrap", x.st), b = $(".btn", x.st);
    const err = () => { ta.classList.add("error"); ta.focus({ preventScroll: true }); setBlock(wrap, true); x.hap("warn"); x.live(2000); };
    const clear = () => { if (!ta.classList.contains("error")) return; ta.classList.remove("error"); setBlock(wrap, false); };
    press(x, b, { hap: "tap", onUp: () => { if (!ta.value.trim()) err(); } });
    ta.addEventListener("input", clear);
    return { tl: { total: 2000, beats: [T("border to danger red", 0, 0, "dur-instant"), T("message rises 8 px, fades in", 0, 250, "dur-base · dist-nudge · ease-out"), T("siblings push down", 0, SP("settle").settle, "spring-settle"), T("next keystroke: border back at once, message fades", 1700, 150, "dur-fast")], haps: [{ name: "warn", at: 0 }] },
      replay: async () => { ta.value = ""; clear(); wrap.style.height = "0px"; await sleep(200); err(); await sleep(1700); ta.value = "A"; clear(); await sleep(300); ta.value = ""; } };
  } });

const NOTICE = `<div class="notice">${icon("warn")}<span>Couldn't save today. Try again.</span></div>`;
fx({ id: "inline-notice", sec: "touch", tier: "T1", says: "Something outside your control went wrong. Your day is safe.",
  tokens: ["dur-base", "dist-nudge", "ease-out", "spring-settle", "dur-fast", "warn"], rm: "snap", rmText: "Snap.",
  note: "Press the button: the write fails. It stays until the next attempt, which removes it first. No toasts, anywhere.",
  mount(x) {
    x.html(stg(`<div class="xwrap"><div class="xin" style="padding-top:0;padding-bottom:14px">${NOTICE}</div></div>${btn("Mark as done", "green")}`));
    const wrap = $(".xwrap", x.st), b = $(".btn", x.st); let open = false;
    const fail = async () => { if (open) { setBlock(wrap, false); await sleep(180); } if (!x.alive()) return; open = true; setBlock(wrap, true); x.hap("warn"); x.live(1000); };
    press(x, b, { hap: "tap", onUp: fail });
    return { tl: { total: 1000, beats: [T("notice rises 8 px, fades in", 0, 250, "dur-base · dist-nudge"), T("siblings push", 0, SP("settle").settle, "spring-settle"), T("next attempt removes it", 800, 150, "dur-fast")], haps: [{ name: "warn", at: 0 }] },
      replay: async () => { open = false; wrap.style.height = "0px"; await sleep(100); fail(); } };
  } });

fx({ id: "inline-reveal", sec: "touch", tier: "T1", says: "You asked for this, so here it is.", tokens: ["dur-base", "dist-nudge", "ease-out", "stagger-item", "spring-settle", "dur-fast"], rm: "snap", rmText: "Snap, no layout animation.",
  note: "Click the button to reveal, again to remove. Siblings below shift on spring-settle; the choice that caused it stays put.",
  mount(x) {
    x.html(stg(`<div>${btnOutline("Sign up with email", icon("mail"))}</div><div class="xwrap"><div class="xin" style="padding-top:4px"><div class="stack">${field("Email")}</div><div class="stack">${field("Password")}</div></div></div><div class="center">${link("Already have an account? Sign in")}</div>`));
    const wrap = $(".xwrap", x.st); let open = false;
    const toggle = (on) => { open = on ?? !open; setBlock(wrap, open, { items: true }); x.live(700); };
    $(".btn-outline", x.st).addEventListener("click", () => toggle());
    return { tl: { total: 700, beats: [T("block rises 8 px, fades in", 0, 250, "dur-base · dist-nudge"), T("items stagger", 0, 280, "stagger-item 30 ms"), T("siblings shift", 0, SP("settle").settle, "spring-settle")], haps: [] },
      replay: async () => { open = false; wrap.style.height = "0px"; await sleep(100); toggle(true); } };
  } });

fx({ id: "button-loading", sec: "touch", tier: "T2", says: "I heard you; it's writing.", tokens: ["delay-spinner", "dur-fast", "ease-linear"], rm: "snap", rmText: "The spinner stays (native ActivityIndicator, the only in-flight signal). The label swap is a Snap.",
  note: "Press either button. A request that finishes before 150 ms shows nothing, so a fast write never flickers. The face does not travel while loading and presses are ignored. Spinner: 20 px, 3 px stroke, 800 ms per turn, linear.",
  mount(x) {
    x.html(stg(`<div class="stack"><span class="plabel">write takes 1.4 s</span>${btn("Save today")}</div><div class="stack"><span class="plabel">write takes 80 ms (nothing shows)</span>${btn("Save quickly")}</div>`));
    const [b1, b2] = $$(".btn", x.st);
    const run = async (b, ms) => { if (b.classList.contains("loading")) return; let pending = true; setTimeout(() => { pending = false; }, ms * kk()); await sleep(150); if (pending && x.alive()) { b.classList.add("loading"); await sleep(ms - 150); b.classList.remove("loading"); } };
    press(x, b1, { hap: "tap", total: 1600, onUp: () => run(b1, 1400) }); press(x, b2, { hap: "tap", onUp: () => run(b2, 80) });
    return { tl: { total: 1650, beats: [T("wait before showing anything", 0, 150, "delay-spinner 150", "wait"), T("label fades out, spinner fades in", 150, 150, "dur-fast"), T("spinning, 800 ms per turn", 300, 1100, "ease-linear"), T("spinner out, label back", 1400, 150, "dur-fast")], haps: [] },
      replay: async () => { b1.classList.remove("loading"); x.live(1650); run(b1, 1400); } };
  } });

fx({ id: "button-enable", sec: "touch", tier: "T0", says: "Now you can.", tokens: ["dur-fast", "ease-out", "select"], rm: "snap", rmText: "Snap.",
  note: "The disabled flag clears on frame 0, so the press works immediately; only the opacity eases. Pick or clear an answer. Reverses if the answer is cleared.",
  mount(x) {
    x.html(stg(`<div class="stack"><div class="t-heading">Which of these do you want more of?</div>${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}${option("Less tension at home", false, "check")}</div>${btn("Continue", "indigo", "disabled")}`));
    const opts = $$(".option", x.st), b = $(".btn", x.st), sync = () => b.classList.toggle("disabled", !opts.some((o) => o.classList.contains("selected")));
    const pick = (o) => { if (o.classList.contains("selected")) { o.classList.remove("selected"); } else { o.classList.add("selected"); popMarker(o); x.hap("select"); } sync(); x.live(400); };
    opts.forEach((o) => press(x, o, { onDown: () => pick(o) }));
    return { tl: { total: 400, beats: [T("opacity 0.5 to 1; disabled clears on frame 0", 0, 150, "dur-fast · ease-out"), T("select-mark on the answer", 0, SP("pop").settle, "spring-pop")], haps: [{ name: "select", at: 0 }] },
      replay: async () => { opts.forEach((o) => o.classList.remove("selected")); sync(); await sleep(200); pick(opts[0]); } };
  } });

/* ── effects: TRANSITIONS ──────────────────────────────────────────── */
const PAPER_Q = (n = 0) => `<div class="stack"><div class="t-heading">What is your living situation?</div><div class="stack">${["Together", "Long distance relationship", "Living apart"].map((o) => option(o)).join("")}</div></div>`;
const Q2 = `<div class="stack"><div class="t-heading">How many years have you been together?</div>${field("Enter a number")}</div>`;
const READ = `<div class="rb t-display">Your program</div><div class="rb card-flat stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body muted">${PROGRAM.length}</div></div><div class="rb card-flat stack g4"><div class="t-label">Week 1</div><div class="t-caption muted">${PROGRAM.weeks[0][0]}</div></div>`;
const steps = (a, b) => `<div class="steps" style="min-height:300px"><div class="sOld" style="position:absolute;inset:0">${a}</div><div class="sNew" style="position:absolute;inset:0;opacity:0">${b}</div></div>`;

function stepMount(x, dir) {
  const fwd = dir === "fwd", kind = fwd ? x.o.kind : "q", b0 = fwd ? 20 : 45, b1 = fwd ? 45 : 20;
  x.html(stg(`${quizTop(b0)}${fwd ? steps(PAPER_Q(), kind === "reading" ? READ : Q2) : steps(Q2, PAPER_Q())}<div>${fwd ? btn("Continue") : `<span class="hint">Press the back icon above.</span>`}</div>`, { h: 470 }));
  const play = () => { x.card.replay(); };
  press(x, $(fwd ? ".btn" : ".iconbtn", x.st), { hap: fwd ? "tap" : "tap", scale: !fwd, onUp: () => setTimeout(play, 0) });
  const sOld = $(".sOld", x.st), sNew = $(".sNew", x.st), fill = $(".qbar i", x.st), c = x.newClip();
  c.anim(sOld, 0, 150, [{ opacity: 1, transform: "translateX(0)" }, { opacity: 0, transform: `translateX(${fwd ? -12 : 12}px)` }], { ease: EASE.in, label: "old step out", tok: "dur-fast · dist-rise 12 · ease-in" });
  if (fwd && kind === "reading") $$(".rb", sNew).forEach((b, i) => rise(c, b, 100 + 80 * i, "reading step: content-rise blocks", { tok: "stagger-base 80 · dur-base" }));
  else c.anim(sNew, 100, 250, [{ opacity: 0, transform: `translateX(${fwd ? 24 : -24}px)` }, { opacity: 1, transform: "translateX(0)" }], { ease: EASE.out, label: fwd ? "question step in, one group" : "previous step in, one group", tok: "dur-base · dist-slide 24 · ease-out" });
  c.spring(fill, fwd ? 0 : 0, fwd ? "settle" : "settleC", (v) => ({ width: lerp(b0, b1, v) + "%" }), { label: "progress-spring", tok: fwd ? "spring-settle" : "spring-settle, overshootClamping" });
  c.mark("new controls live", 100, 0, "");
  return { clip: c };
}
fx({ id: "step-advance", sec: "transitions", tier: "T0", says: "On to the next one.", tokens: ["dur-fast", "ease-in", "dur-base", "ease-out", "dist-slide", "dist-rise", "stagger-base", "spring-settle"], rm: "fade", rmText: "Fade: 100 ms cross-fade, no translate, no stagger.",
  defaults: { kind: "q" }, opts: [{ id: "kind", label: "Step type", choices: [["q", "Question step"], ["reading", "Reading step"]] }],
  note: "Press Continue to replay. The quiz top row (back icon and bar) stays still; only the bar springs.",
  mount: (x) => stepMount(x, "fwd") });
fx({ id: "step-back", sec: "transitions", tier: "T0", says: "Back to where you were.", tokens: ["dur-fast", "ease-in", "dur-base", "ease-out", "dist-slide", "spring-settle"], rm: "fade", rmText: "Fade: 100 ms.",
  note: "Press the back icon to replay. One group on every step type (nothing is new, so nothing rises or staggers). The bar retreats on spring-settle with overshootClamping.",
  mount: (x) => stepMount(x, "back") });

fx({ id: "content-rise", sec: "transitions", tier: "T0", says: "This screen is laid out for you, in reading order.", tokens: ["stagger-base", "stagger-item", "dist-rise", "dur-base", "ease-out", "dur-fast"], rm: "fade", rmText: "Fade: 100 ms opacity, no delay, no translate.",
  defaults: { rep: "0" }, opts: [{ id: "rep", label: "Arrival", choices: [["0", "First time"], ["1", "Repeat (seen today)"]] }],
  note: "Touch the stage while it plays: a touch-down snaps the pending blocks to their end state. Hit-testing follows the transform, so you can press during the rise. Blocks below the fold render in place without animating. Footer CTA rises last.",
  mount(x) {
    x.html(stg(`<div class="cr0 stack"><div class="t-overline muted">Your program</div><div class="t-display">Let's get to know you</div></div><div class="cr1 card-flat stack g4"><div class="t-label">Four to six minutes</div><div class="t-caption muted">No wrong answers.</div></div><div class="cr2 stack">${[1, 2, 3, 4].map((i) => `<div class="cri card-flat t-body">Row ${i}</div>`).join("")}</div><div class="cr3 card-flat t-caption muted">Below the fold: renders in place, no animation.</div><div class="crf">${btn("Continue")}</div>`, { h: 560 }));
    const c = x.newClip(), rep = x.o.rep === "1";
    if (rep) { c.anim(x.st.firstElementChild, 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "repeat arrival: one fade, no rise", tok: "dur-fast" }); }
    else {
      rise(c, $(".cr0", x.st), 0, "block 0"); rise(c, $(".cr1", x.st), 80, "block 1 (stagger-base 80)");
      $$(".cri", x.st).forEach((r, i) => rise(c, r, 160 + 30 * i, i ? "block 2 rows (stagger-item 30)" : "block 2 rows (stagger-item 30)"));
      rise(c, $(".crf", x.st), 320, "footer CTA, last (cap 320)");
    }
    x.st.addEventListener("pointerdown", () => { if (c.live) c.finish(true); });
    return { clip: c };
  } });

fx({ id: "quiz-auto-advance", sec: "transitions", tier: "T0", says: "Your answer counted. Moving on.", tokens: ["delay-advance", "spring-pop", "dur-fast", "dur-base", "spring-settle", "select"], rm: "fade", rmText: "Same 350 ms (it is timing, not motion); the step change is a Fade.",
  defaults: { pick: null },
  note: "Pick an answer. At 350 ms the marker is within 5% of rest (283 ms), so the pick has been seen. With VoiceOver or Switch Control on there is no auto-advance (Continue is shown). A different pick inside 350 ms restarts the countdown.",
  mount(x) {
    const pick = x.o.pick == null ? null : +x.o.pick;
    x.html(stg(`${quizTop(20)}${steps(PAPER_Q(), Q2)}<span class="hint">Pick one answer.</span>`, { h: 450 }));
    const opts = $$(".sOld .option", x.st);
    opts.forEach((o, i) => press(x, o, { onDown: () => { x.card.o.pick = i; x.card.mount(); x.card.played = true; x.card.fx.play(); } }));
    const c = x.newClip(); c.rm = c.rm;
    if (pick != null) {
      opts[pick].classList.add("selected");
      c.spring($(".marker", opts[pick]), 0, "pop", (v) => ({ transform: `scale(${lerp(0.3, 1, v)})` }), { label: "select-mark", tok: "spring-pop" }); c.haptic("select", 0);
      c.mark("delay-advance", 0, 350, "delay-advance 350", "wait");
      c.anim($(".sOld", x.st), 350, 150, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-12px)" }], { ease: EASE.in, label: "step-advance: old out", tok: "dur-fast · ease-in" });
      c.anim($(".sNew", x.st), 450, 250, [{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label: "step-advance: new in", tok: "dur-base · dist-slide · ease-out" });
      c.spring($(".qbar i", x.st), 350, "settle", (v) => ({ width: lerp(20, 45, v) + "%" }), { label: "progress-spring", tok: "spring-settle" });
    } else c.mark("pick an answer to start", 0, 0, "");
    return { clip: c, play: () => { c.reset(); c.play(0); }, replay: () => { if (pick == null) { x.card.o.pick = 1; x.card.mount(); x.card.fx.play(); } else { c.reset(); c.play(0); } } };
  } });

fx({ id: "push-forward", sec: "transitions", tier: "T0", native: true, stageless: true, says: "A deeper screen, and its way home.", tokens: [], rm: "snap", rmText: "Native.",
  note: "Not shown: the native iOS push (about 350 ms, parallax, interactive swipe-back), drawn by the OS. Any pushed route uses it; none defines its own.",
  mount: (x) => { x.html(`<div class="cutnote">Native iOS push, about 350 ms. Do not override.</div>`); return { tl: null }; } });
fx({ id: "push-back", sec: "transitions", tier: "T0", native: true, stageless: true, says: "A deeper screen, and its way home.", tokens: [], rm: "snap", rmText: "Native.",
  note: "Not shown: native iOS back with interactive swipe, drawn by the OS.",
  mount: (x) => { x.html(`<div class="cutnote">Native swipe-back. Do not override.</div>`); return { tl: null }; } });
fx({ id: "tab-switch", sec: "transitions", tier: "T0", native: true, stageless: true, says: "Two rooms, one tap apart.", tokens: [], rm: "snap", rmText: "Native.",
  note: "Not shown: the native tab bar has no custom animation. Content does not replay its entrance; scroll position is kept; first focus per session plays content-rise once (see that card).",
  mount: (x) => { x.html(`<div class="cutnote">Native tab bar. No custom animation.</div>`); return { tl: null }; } });

fx({ id: "overlay-fade", sec: "transitions", tier: "T0", says: "Something is on top of this, or the app is changing rooms.", tokens: ["dur-fast", "dur-base", "ease-out", "ease-in"], rm: "fade", rmText: "Fade: 100 ms.",
  defaults: { d: "150" }, opts: [{ id: "d", label: "Enter", choices: [["150", "Celebration, 150 ms"], ["250", "Paywall or root swap, 250 ms"]] }],
  note: "The overlay is interactive from frame 0 and sits on an opaque canvas, so Today never flashes through. The tab bar is covered; a chained week or the finale ignores touch-downs for its own fade (rule 15, arrival guard). Exit is 150 ms ease-in, with the screen beneath already in its new state.",
  mount(x) {
    x.html(stg(`${masthead(7, 4, trackV2(7))}<p class="t-caption muted">Today, beneath.</p><div class="ovl"><div class="t-display">Another day kept</div><div class="t-body muted">An opaque overlay.</div></div>`, { h: 330 }));
    const D = +x.o.d, c = x.newClip(), tot = 1150;
    c.anim($(".ovl", x.st), 0, tot, [{ opacity: 0, easing: EASE.out }, { opacity: 1, offset: D / tot }, { opacity: 1, offset: 1000 / tot, easing: EASE.in }, { opacity: 0 }], { label: "overlay enters", tok: `${D === 150 ? "dur-fast" : "dur-base"} · ease-out` });
    c.mark("overlay exits (screen beneath already new)", 1000, 150, "dur-fast · ease-in");
    return { clip: c };
  } });

const NIGHT_BODY = `<div class="t-display">Program complete</div><div class="t-body" style="color:var(--stage-muted)">Twenty days, every one kept.</div>`;
fx({ id: "night-enter", sec: "transitions", tier: "T4", says: "The room goes quiet.", tokens: ["dur-slow", "ease-out"], rm: "fade", rmText: "Fade: 100 ms; everything shown at once.",
  note: "Nothing else is visible until 600 ms: the hold that makes the finale land. A tap anywhere snaps to the end. The status bar goes light at 200 ms. In the app the navy ground is an overlay whose opacity fades; paper is never tweened to navy as a colour.",
  mount(x) {
    x.html(stg(`${fsb(false)}<div style="height:30px"></div>${masthead(20, 20, board(21))}<div class="nightov"><div class="nhold" style="opacity:0">${NIGHT_BODY}</div></div>`, { h: 400 }));
    const c = x.newClip(), ov = $(".nightov", x.st), bar = $(".fsb", x.st);
    ov.style.background = "transparent"; const g = document.createElement("i"); g.style.cssText = "position:absolute;inset:0;background:var(--stage);z-index:-1"; ov.appendChild(g);
    c.anim(g, 0, 400, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "navy ground arrives", tok: "dur-slow · ease-out" });
    c.event(200, () => bar.classList.add("light"), () => bar.classList.remove("light")); c.mark("status bar to light", 200, 0, "");
    rise(c, $(".nhold", x.st), 600, "title and line (after the hold)"); c.mark("hold: nothing visible", 0, 600, "", "wait");
    return { clip: c };
  } });

fx({ id: "night-exit", sec: "transitions", tier: "T1", says: "Back into daylight.", tokens: ["dur-fast", "ease-in", "dur-slow", "ease-out"], rm: "fade", rmText: "Fade: 100 ms.",
  note: "Welcome to next step shown. Program to Profile also switches the tab under the overlay at 0 and starts spider-draw at 250 ms. The new screen's controls are live from 150 ms. For welcome the ground is an interpolated colour (navy to canvas) from a shared night value.",
  mount(x) {
    x.html(stg(`${fsb(true)}<div style="height:30px"></div><div class="nxn stack"><div class="rb t-display">Let's get to know you</div><div class="rb card-flat t-body">A few questions about how things are now.</div></div><div class="nxo" style="position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px;text-align:center;color:#fff"><div class="nxc"><div class="t-display">Welcome to The Good Partner</div></div></div>`, { h: 420, style: "background:var(--stage)" }));
    const c = x.newClip(), st = x.st.firstElementChild, bar = $(".fsb", x.st);
    c.anim(st, 0, 400, [{ backgroundColor: cv("--stage") }, { backgroundColor: cv("--canvas") }], { ease: EASE.out, label: "ground navy to paper", tok: "dur-slow · ease-out" });
    c.anim($(".nxc", x.st), 0, 150, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-12px)" }], { ease: EASE.in, label: "night content out", tok: "dur-fast · ease-in" });
    $$(".rb", x.st).forEach((b, i) => rise(c, b, 150 + 80 * i, "new content-rise from 150"));
    c.event(200, () => bar.classList.remove("light"), () => bar.classList.add("light")); c.mark("status bar to dark", 200, 0, "");
    return { clip: c };
  } });

fx({ id: "night-return", sec: "transitions", tier: "T1", says: "Back into the quiet room.", tokens: ["dur-fast", "ease-in", "dur-slow", "ease-out", "dur-base", "dist-slide", "tap"], rm: "fade", rmText: "Fade: 100 ms; the ground swaps with the fade; field and glow still.",
  note: "step-back whose destination is the welcome step. The same shared night value as night-exit, reversed: paper to navy over 400 ms while welcome arrives as the step-back group at 100 ms. The welcome field and glow resume from where they paused with no re-arrival (not drawn here: see welcome-ambient). Welcome has no back.",
  mount(x) {
    x.html(stg(`${fsb(false)}<div style="height:30px"></div><div class="nrO stack"><div class="t-heading">Let's get to know you better</div><div class="t-body muted">A few questions about how things are now.</div></div><div class="nrN" style="position:absolute;left:20px;right:20px;top:118px;color:#fff;display:flex;flex-direction:column;gap:12px"><div class="t-display">Welcome to The Good Partner</div><div class="t-body" style="color:var(--stage-muted)">Six things good partners do.</div><div style="padding-top:10px">${btn("Get started")}</div></div><div style="position:absolute;left:20px;top:56px">${iconBack()}</div>`, { h: 400 }));
    const c = x.newClip(), st = x.st.firstElementChild, bar = $(".fsb", x.st);
    c.anim(st, 0, 400, [{ backgroundColor: cv("--canvas") }, { backgroundColor: cv("--stage") }], { ease: EASE.out, label: "ground paper to navy (night 0 to 1)", tok: "dur-slow · ease-out" });
    c.anim($(".nrO", x.st), 0, 150, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(12px)" }], { ease: EASE.in, label: "outgoing step: step-back exit leg", tok: "dur-fast · ease-in" });
    c.anim($(".nrN", x.st), 100, 250, [{ opacity: 0, transform: "translateX(-24px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label: "welcome arrives as step-back group", tok: "dur-base · dist-slide 24 · ease-out" });
    c.event(200, () => bar.classList.add("light"), () => bar.classList.remove("light")); c.mark("status bar to light", 200, 0, ""); c.mark("controls live", 100, 0, ""); c.haptic("tap", 0);
    return { clip: c };
  } });

/* sheets */
const SHEET = () => keptSheet(dimById("presence"), { day: 6, title: "Ask one real question", feelWord: "Insightful", date: "Tue 18 Nov" });
function sheetStage(x, open) {
  x.html(stg(`${masthead(7, 4, trackV2(7))}<p class="t-caption muted">${open ? "Tap day 6, a kept tile." : "The kept-day sheet is open."}</p>${SHEET()}`, { h: 600 }));
  const sheet = $(".sheet", x.st), scrim = $(".sheet-scrim", x.st), h = sheet.offsetHeight;
  return { sheet, scrim, h };
}
function dismissClip(x, sheet, scrim, h) {
  const c = x.newClip();
  c.anim(sheet, 0, 220, [{ transform: "none" }, { transform: `translateY(${h}px)` }], { ease: EASE.in, label: "sheet down", tok: "dur-sheet-out · ease-in" });
  c.anim(scrim, 0, 150, [{ opacity: 1 }, { opacity: 0 }], { ease: EASE.out, label: "scrim fades", tok: "dur-fast" });
  return c;
}
fx({ id: "sheet-open", sec: "transitions", tier: "T1", native: true, says: "Here is that day.", tokens: ["press-sm", "alpha-scrim", "dur-base", "spring-glide", "tap"], rm: "fade", rmText: "Fade: sheet and scrim fade 100 ms, no slide.",
  note: "In the app this is the native formSheet (iOS drives the spring, drag and Reduce Motion). Shown here with the fallback numbers: scrim 250 ms, sheet on spring-glide, no overshoot. Press the day-6 tile. Close with X.",
  phone: false,
  mount(x) {
    const { sheet, scrim, h } = sheetStage(x, true); const c = x.newClip();
    c.spring(sheet, 150, "glide", (v) => ({ transform: `translateY(${h * (1 - v)}px)` }), { label: "sheet glides up", tok: "spring-glide" });
    c.anim(scrim, 150, 250, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "scrim to 0.42", tok: "dur-base · alpha-scrim" });
    c.haptic("tap", 0); c.mark("tile press-in", 0, 90, "dur-press");
    const tileEl = $(".tile-piece", x.st); const pc = tileEl ? press(x, tileEl, { hap: "tap", onUp: () => { c.reset(); c.play(150); } }) : null;
    const close = () => { c.stop(); const d = dismissClip(x, sheet, scrim, h); c.unmount(); d.mount(); d.play(0); cur = d; d.onEnd = () => {}; };
    let cur = c;
    $(".iconbtn", x.st).addEventListener("click", close); scrim.addEventListener("click", close);
    return { clip: c, replay: async () => { if (cur !== c) { cur.unmount(); c.mount(); cur = c; } c.reset(); pc.down(); await sleep(150); pc.up(); }, destroy() { cur !== c && cur.unmount(); } };
  } });

fx({ id: "sheet-drag", sec: "transitions", tier: "T0", says: "It follows your finger.", tokens: ["spring-glide", "dur-sheet-out", "alpha-scrim"], rm: "snap", rmText: "Unchanged (direct manipulation); release snaps.",
  note: "Drag the sheet down, then release. Follows 1:1 downward, rubber-banded at 0.15 upward; scrim tracks the offset. Release dismisses past 30% of the height or faster than 800 px/s, otherwise it springs back on spring-glide. Only needed if the native formSheet is not used.",
  mount(x) {
    const { sheet, scrim, h } = sheetStage(x, false); let y0 = 0, off = 0, t0 = 0, vy = 0, last = 0, drag = false;
    const apply = (o) => { off = o; sheet.style.transform = `translateY(${o}px)`; scrim.style.opacity = clamp(1 - o / h, 0, 1); };
    const settle = (to, ms, spring) => {
      const from = off; sheet.getAnimations().forEach((a) => a.cancel());
      if (S.rm) { apply(to); return; }
      const a = spring ? sheet.animate(sampleSpring(SP("glide"), (v) => ({ transform: `translateY(${lerp(from, to, v)}px)` })), { duration: SP("glide").tail * kk(), easing: "linear" }) : sheet.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], { duration: ms * kk(), easing: EASE.in });
      scrim.animate([{ opacity: scrim.style.opacity || 1 }, { opacity: to ? 0 : 1 }], { duration: (spring ? 260 : 150) * kk(), easing: EASE.out });
      a.onfinish = () => apply(to);
    };
    sheet.style.touchAction = "none";
    sheet.addEventListener("pointerdown", (e) => { if (e.target.closest(".iconbtn")) return; sheet.getAnimations().forEach((a) => a.cancel()); drag = true; sheet.setPointerCapture(e.pointerId); y0 = e.clientY - off; last = e.clientY; t0 = performance.now(); vy = 0; x.live(600); });
    sheet.addEventListener("pointermove", (e) => { if (!drag) return; const dy = e.clientY - y0; vy = ((e.clientY - last) / Math.max(1, performance.now() - t0)) * 1000; last = e.clientY; t0 = performance.now(); apply(dy > 0 ? dy : dy * 0.15); });
    sheet.addEventListener("pointerup", () => { if (!drag) return; drag = false; (off > h * 0.3 || vy > 800) ? settle(h, 220, false) : settle(0, 0, true); });
    $(".iconbtn", x.st).addEventListener("click", () => settle(h, 220, false));
    return { tl: { total: 700, beats: [T("follows finger 1:1 (up: rubber-band 0.15)", 0, 300, "direct manipulation"), T("release: spring back, or dismiss", 300, SP("glide").settle, "spring-glide · or dur-sheet-out 220")], haps: [] },
      replay: async () => { apply(0); await sleep(150); for (let i = 0; i <= 12; i++) { if (!x.alive()) return; apply((h * 0.18 * i) / 12); await sleep(16); } await sleep(150); settle(0, 0, true); } };
  } });

fx({ id: "sheet-dismiss", sec: "transitions", tier: "T0", says: "Done looking.", tokens: ["dur-sheet-out", "ease-in", "dur-fast"], rm: "fade", rmText: "Fade: 100 ms.",
  note: "Close button, scrim tap, drag past the threshold or Android back; the native formSheet handles it in the app. The sheet carries drag velocity in the app; here it starts from rest. A touch mid-dismiss re-opens it from the current offset (not reproduced).",
  mount(x) {
    const { sheet, scrim, h } = sheetStage(x, false); const c = dismissClip(x, sheet, scrim, h);
    const go = () => { x.card.replay(); };
    $(".iconbtn", x.st).addEventListener("click", go); scrim.addEventListener("click", go);
    return { clip: c };
  } });

/* ── effects: PROGRESS ─────────────────────────────────────────────── */
fx({ id: "progress-spring", sec: "progress", tier: "T0", says: "You are further along.", tokens: ["spring-settle", "spring-settleC"].filter((n) => n === "spring-settle"), rm: "snap", rmText: "Snap.",
  note: "Use Next and Back. The bar retargets from wherever it is; going back clamps (no overshoot). The lit top edge rides the fill. In the app width is animated (12 px high), so the rounded caps do not distort.",
  mount(x) {
    x.html(stg(`${quizTop(20)}<div class="t-heading">What is your living situation?</div><div class="wrap"><button class="fxsmall" data-b="back">Back</button><button class="fxsmall" data-b="next">Next step</button></div>`));
    const fill = $(".qbar i", x.st), track = $(".qbar", x.st); let pct = 20;
    const to = (p, back) => {
      const tw = track.getBoundingClientRect().width, from = fill.getBoundingClientRect().width; pct = clamp(p, 0, 100); fill.getAnimations().forEach((a) => a.cancel()); fill.style.width = pct + "%";
      if (S.rm) return; const sp = SP(back ? "settleC" : "settle");
      fill.animate(sampleSpring(sp, (v) => ({ width: clamp(lerp(from, (pct / 100) * tw, v), 0, tw) + "px" })), { duration: sp.tail * kk(), easing: "linear" }); x.live(500);
    };
    x.st.addEventListener("click", (e) => { const b = e.target.closest("[data-b]"); if (!b) return; b.dataset.b === "next" ? to(pct + 20) : to(pct - 20, true); });
    return { tl: { total: 520, beats: [T("bar width to target %", 0, SP("settle").settle, "spring-settle (3% overshoot, clamped at 100%)")], haps: [] }, replay: async () => { fill.style.width = "20%"; await sleep(100); to(45); } };
  } });

const scoreCard = (low = []) => `<div class="card-flat scores">${scoreRows(low)}</div>`;
const rowsOf = (root) => $$(".srow", root);
function addBars(c, rows, t0) { rows.forEach((r, i) => c.anim($(".sbar i", r), t0 + Math.min(80 * i, 320), 600, [{ transform: "translateX(-100%)" }, { transform: "none" }], { ease: EASE.out, label: "bars slide in, row i at min(80 x i, 320)", tok: "dur-xslow · stagger-base · ease-out" })); }
function addCount(c, rows, t0) { rows.forEach((r, i) => { const el = $(".sval", r); c.proc(t0 + Math.min(80 * i, 320), 600, (p) => { el.textContent = Math.round(DIMS[i].score * p); }, { ease: JS.out, label: "numbers count 0 to score", tok: "dur-xslow · ease-out" }); }); }
function addStartHere(c, rows, barsT0) {
  rows.forEach((r, i) => {
    if (!r.classList.contains("low")) return; const at = barsT0 + Math.min(80 * i, 320) + 600;
    r.classList.add("pre"); c.event(at, () => r.classList.remove("pre"), () => r.classList.add("pre"));
    c.anim(r, at, 250, [{ backgroundColor: "rgba(0,0,0,0)" }, { backgroundColor: cv("--canvas-subtle") }], { ease: EASE.out, label: `wash and star, row ${DIMS[i].name} at its bar end`, tok: "dur-base · ease-out" });
    c.spring($(".lowstar", r), at + 100, "pop", (v) => ({ transform: `scale(${lerp(0.4, 1, v)})`, opacity: v > 0 ? 1 : 0 }), { label: `wash and star, row ${DIMS[i].name} at its bar end`, tok: "dur-base · spring-pop" });
  });
}
fx({ id: "score-bars-grow", sec: "progress", tier: "T1", says: "Here is how you scored.", tokens: ["stagger-base", "dur-xslow", "ease-out"], rm: "snap", rmText: "Snap: full length.",
  note: "Timeline is from this effect's own start; inside results-reveal it starts at 400 ms. Row i starts min(80 x i, 320) later (rows 4 and 5 both at 320), in dimension order, not score order. The last bar ends at 920 here, 1320 inside results-reveal. Touch snaps bars to final. The fill is translated inside a rounded overflow-hidden track, so the leading cap stays round (no scaleX distortion).",
  mount(x) { x.html(stg(scoreCard(), { h: 0 })); const c = x.newClip(); addBars(c, rowsOf(x.st), 0); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "count-up", sec: "progress", tier: "T1", says: "The number is earned by the bar.", tokens: ["dur-xslow", "ease-out", "stagger-base"], rm: "snap", rmText: "Snap: final number.",
  note: "Integers only, tabular numerals so width does not jitter. In the app this is an animated TextInput (editable false) with the final value as the accessibility label, so VoiceOver never reads a half-counted number; a screen reader is not reproducible here.",
  mount(x) { x.html(stg(scoreCard(), { h: 0 })); const c = x.newClip(), rows = rowsOf(x.st); addBars(c, rows, 0); addCount(c, rows, 0); return { clip: c }; } });
fx({ id: "start-here-highlight", sec: "progress", tier: "T1", says: "Begin here.", tokens: ["dur-base", "ease-out", "spring-pop", "scale-pop-from"], rm: "snap", rmText: "Snap.",
  note: "Fires per low row at that row's own bar end (the two lowest scores). The bars play first as a neighbour. Non-colour cue is the star and the heavier name; the wash is neutral, not periwinkle.",
  mount(x) { x.html(stg(scoreCard(lowIds()), { h: 0 })); const c = x.newClip(), rows = rowsOf(x.st); addBars(c, rows, 0); addCount(c, rows, 0); addStartHere(c, rows, 0); return { clip: c }; } });

const spiderGeom = () => { const size = 300, ctr = size / 2, R = size * 0.3, pt = (i, r) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [ctr + r * Math.cos(a), ctr + r * Math.sin(a)]; }; return { size, ctr, R, pt, pts: (rad) => rad.map((r, i) => pt(i, r).join(",")).join(" ") }; };
const SPIDER_BASE = [30, 45, 38, 50, 22, 41];
function spiderMarkup(variant) {
  const { size, ctr, R, pt, pts } = spiderGeom(), line = "stroke=\"var(--border)\" stroke-width=\"2\"";
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size}px;display:block;margin:0 auto">
    <polygon class="r1" fill="none" ${line}/><polygon class="r2" fill="none" ${line}/>${DIMS.map(() => `<line class="sp" x1="${ctr}" y1="${ctr}" x2="${ctr}" y2="${ctr}" ${line}/>`).join("")}
    ${variant ? `<polygon class="bl" points="${pts(SPIDER_BASE.map((s) => (R * s) / 100))}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/>` : ""}
    <polygon class="pg" fill="var(--indigo-face)" fill-opacity="${variant ? 0.3 : 0}" stroke="var(--indigo-ledge)" stroke-width="3" stroke-linejoin="round"/>
    ${DIMS.map((d) => `<circle class="vt" r="6" fill="var(--${d.hue}-face)" stroke="var(--canvas)" stroke-width="2" opacity="0"/>`).join("")}
    ${DIMS.map((d, i) => { const [lx, ly] = pt(i, R + 26); return `<text class="lb" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" style="font:600 11px Gabarito;fill:var(--muted)">${d.name}</text>`; }).join("")}</svg>`;
}
/** Tracks for a spider drawn by spiderMarkup. Plain: axes 0, labels 150, polygon 200, fill 600 (all + t0). Baseline variant: now polygon moves 400 to 1300 (absolute). */
function spiderWire(c, root, variant, t0) {
  const { R, pt, pts } = spiderGeom(), scores = DIMS.map((d) => d.score);
  const r1 = $(".r1", root), r2 = $(".r2", root), sp = $$(".sp", root), pg = $(".pg", root), vt = $$(".vt", root), lb = $$(".lb", root);
  const setPoly = (rad) => { pg.setAttribute("points", pts(rad)); vt.forEach((v, i) => { const [a, b] = pt(i, rad[i]); v.setAttribute("cx", a); v.setAttribute("cy", b); }); };
  const axes = (p) => { r1.setAttribute("points", pts(Array(6).fill(R * p))); r2.setAttribute("points", pts(Array(6).fill(R * 0.5 * p))); sp.forEach((l, i) => { const [a, b] = pt(i, R * p); l.setAttribute("x2", a); l.setAttribute("y2", b); }); };
  if (!variant) {
    axes(0); setPoly(scores.map(() => 0));
    c.proc(t0, 250, axes, { ease: JS.out, label: "axes draw", tok: "dur-base · ease-out" });
    lb.forEach((l) => c.anim(l, t0 + 150, 300, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label: "labels fade and rise 8 px", tok: "dist-nudge · 300 ms" }));
    c.proc(t0 + 200, 600, (p) => { setPoly(scores.map((s) => (R * s * p) / 100)); vt.forEach((v) => v.setAttribute("opacity", p > 0 ? 1 : 0)); }, { ease: JS.out, label: "polygon draws centre to scores", tok: "dur-xslow · ease-out" });
    c.anim(pg, t0 + 600, 250, [{ fillOpacity: 0 }, { fillOpacity: 0.3 }], { ease: EASE.out, label: "fill fades in", tok: "dur-base" });
  } else {
    axes(1); setPoly(SPIDER_BASE.map((s) => (R * s) / 100)); vt.forEach((v) => v.setAttribute("opacity", 1));
    c.proc(400, 900, (p) => setPoly(scores.map((s, i) => (R * lerp(SPIDER_BASE[i], s, p)) / 100)), { ease: JS.out, label: "now polygon moves baseline to now", tok: "900 ms · ease-out" });
    c.mark("baseline polygon at rest (muted, dashed)", 0, 400, "", "wait");
  }
}
function spiderBuild(x, variant) {
  x.html(stg(`<div class="card-flat">${spiderMarkup(variant)}</div>`));
  const c = x.newClip(); spiderWire(c, x.st, variant, 0);
  x.st.addEventListener("pointerdown", () => c.live && c.finish(true));
  return { clip: c };
}
fx({ id: "spider-draw", sec: "progress", tier: "T1", says: "This is the shape of you. In the program-complete variant: this is how you've changed.", tokens: ["dur-base", "dur-xslow", "dist-nudge", "ease-out"], rm: "snap", rmText: "Snap: finished chart (and both polygons in the variant).",
  defaults: { v: "0" }, opts: [{ id: "v", label: "Variant", choices: [["0", "Plain"], ["1", "Baseline to now"]] }],
  note: "Settled at about 1.0 s. In the app this is Skia, started from focus, once per session. Baseline scores here are illustrative, not data. Tap snaps to the end.",
  mount: (x) => spiderBuild(x, x.o.v === "1") });

fx({ id: "mini-track-pop", sec: "progress", tier: "T1", says: "Four weeks, one path.", tokens: ["spring-pop", "scale-pop-from", "stagger-tile"], rm: "snap", rmText: "Snap.",
  note: "Disc k pops 0.4 to 1 on spring-pop, 90 ms apart, left to right. Connectors are static. Touch snaps.",
  mount(x) { x.html(stg(`<div class="t-heading">${PROGRAM.name}</div>${miniTrack(weeksOf())}<span class="t-caption muted">${PROGRAM.length}</span>`)); const c = x.newClip(); $$(".minitrack > .tok", x.st).forEach((d, i) => c.spring(d, 90 * i, "pop", (v) => ({ transform: `scale(${lerp(0.4, 1, v)})` }), { label: "discs pop, k x 90 ms", tok: "spring-pop · stagger-tile" })); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });

fx({ id: "skeleton-pulse", sec: "progress", tier: "T0", says: "Loading, in the shape of what's coming. The only idle loop.", tokens: ["dur-skeleton", "ease-inout", "alpha-skeleton-low", "dur-fast"], rm: "static", rmText: "Static at opacity 1.",
  note: "The whole skeleton pulses as one unit and never outlives the load. Three cycles are shown, then data arrives and it cross-fades over 150 ms. One shared value per skeleton group in the app (withRepeat, cancelled on unmount).",
  mount(x) {
    const sk = `<div class="stack g16"><div class="between" style="align-items:flex-end"><div class="stack">${skel("120px", 14, 7)}${skel("150px", 56, 12)}</div>${skel("120px", 42, 999)}</div><div class="wt">${Array.from({ length: 5 }, () => skel("100%", 56, 14)).join("")}</div>${skel("100%", 180, 20)}</div>`;
    x.html(stg(`<div class="layers"><div class="skg">${sk}</div><div class="content">${masthead(7, 4, trackV2(7))}<div class="t-heading" style="margin-top:14px">${ACTION.title}</div></div></div>`));
    const c = x.newClip(), sg = $(".skg", x.st), ct = $(".content", x.st);
    if (c.rm) { c.anim(sg, 4200, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true, label: "cross-fade to content", tok: "Fade 100 ms" }); c.anim(ct, 4200, 100, [{ opacity: 0 }, { opacity: 1 }], { keep: true, label: "cross-fade to content" }); }
    else {
      const tot = 4350, kf = []; for (let i = 0; i < 3; i++) { kf.push({ opacity: 1, offset: (i * 1400) / tot, easing: EASE.inout }, { opacity: 0.45, offset: (i * 1400 + 700) / tot, easing: EASE.inout }); }
      kf.push({ opacity: 1, offset: 4200 / tot, easing: EASE.out }, { opacity: 0, offset: 1 });
      c.anim(sg, 0, tot, kf, { label: "pulse 1 to 0.45 to 1, as one unit", tok: "dur-skeleton 1400 · ease-inout" });
      c.anim(ct, 4200, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "data arrives: cross-fade", tok: "dur-fast" });
    }
    return { clip: c };
  } });

/* ── effects: TODAY ────────────────────────────────────────────────── */
fx({ id: "deal-in", sec: "today", tier: "T1", sig: "Signature S2", says: "This is yours today.", tokens: ["spring-card", "dist-deal", "rot-deal", "dur-fast", "dur-base", "stagger-base"], rm: "fade", rmText: "Fade: card appears in place over 100 ms.",
  note: "Plays once per new day-number, never on repeat opens (the most frequent event is the quietest). Starts 160 ms after Today mounts; here that is 0. The card is pressable from frame 0 and a touch snaps it. Footer CTA arrives at 320 ms. No haptic: the app opening is not a touch.",
  mount(x) {
    x.html(stg(`${masthead(7, 4, trackV2(7))}${dealtCard(x.dim, ACTION)}<div class="dcta">${btn("Mark as done", "green")}</div>`));
    const c = x.newClip(), d = $(".deal", x.st);
    c.spring(d, 0, "card", (v) => ({ transform: `translateY(${-48 * (1 - v)}px) rotate(${-7 * (1 - v)}deg)` }), { label: "card deals in", tok: "spring-card · dist-deal 48 · rot-deal -7" });
    c.anim(d, 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "card deals in" }); c.mark("lands at about 410 ms", 410, 0, "");
    rise(c, $(".dcta", x.st), 320, "footer CTA rises");
    x.st.addEventListener("pointerdown", () => c.live && c.finish(true));
    return { clip: c };
  } });

fx({ id: "card-flip", sec: "today", tier: "T1", sig: "Signature S2", says: "Turn it over: here is why.", tokens: ["press-card", "spring-card", "tap", "dur-press"], rm: "fade", rmText: "Fade: 100 ms cross-fade between faces, no rotation.",
  note: "Press and release the card. tap on the press frame only, no second haptic at the midpoint. Tap mid-flip reverses from the current angle.",
  mount(x) {
    x.html(stg(dealtCard(x.dim, ACTION)));
    const flip = $(".flip", x.st), cards = $$(".card-piece", x.st); let to = 0, anim = null;
    const ang = () => { const t = getComputedStyle(flip).transform; if (t === "none") return 0; const m = new DOMMatrix(t); let a = (Math.atan2(m.m31, m.m11) * 180) / Math.PI; if (a < -20) a += 360; return a; };
    const go = (a1) => {
      const a0 = ang(); flip.getAnimations().forEach((a) => a.cancel()); to = a1; flip.style.transform = `rotateY(${a1}deg)`;
      if (S.rm) { const f = a1 > 90 ? cards[1] : cards[0]; f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 100 * kk() }); flip.style.transform = `rotateY(${a1}deg)`; return; }
      const sp = SP("card"); anim = flip.animate(sampleSpring(sp, (v) => ({ transform: `rotateY(${lerp(a0, a1, v)}deg)` })), { duration: sp.tail * kk(), easing: "linear" });
    };
    const ctrls = cards.map((cd) => press(x, cd, { hap: "tap", total: 620, onUp: () => go(to === 0 ? 180 : 0) }));
    return { tl: { total: 620, beats: [T("press-in on the container", 0, 90, "press-card 10 px"), T("inner view rotateY 0 to 180", 150, SP("card").settle, "spring-card (5% overshoot, about 9 deg past flat)"), T("faces swap at 90 deg", 150 + 130, 0, "")], haps: [{ name: "tap", at: 0 }] },
      replay: async () => { flip.getAnimations().forEach((a) => a.cancel()); flip.style.transform = ""; to = 0; await sleep(100); ctrls[0].down(); await sleep(150); ctrls[0].up(); } };
  } });

fx({ id: "today-ring-pulse", sec: "today", tier: "T1", says: "This one is today.", tokens: ["scale-ring", "dur-slow", "ease-out"], rm: "static", rmText: "Static: no emanating ring.",
  note: "A second ring emanates once, 1 to 1.22, fading 0.5 to 0; the steady ring (3 px canvas gap plus 3 px lavender) stays. No bob, no repeat. Inside day-arrival it starts at 420 ms.",
  mount(x) {
    x.html(stg(`${trackV2(7)}`)); const f = $(".tile-piece.today > .face", x.st); const r = document.createElement("i"); r.className = "pulsering"; f.appendChild(r);
    const c = x.newClip(); c.anim(r, 0, 400, [{ transform: "scale(1)", opacity: 0.5 }, { transform: "scale(1.22)", opacity: 0 }], { ease: EASE.out, decor: true, label: "second ring emanates, once", tok: "scale-ring 1 to 1.22 · dur-slow" }); c.mark("steady ring stays", 0, 400, "", "wait");
    return { clip: c };
  } });

fx({ id: "mark-done-commit", sec: "today", tier: "T2", says: "Your day is being written down.", tokens: ["press-control", "press", "delay-spinner", "dur-fast", "warn"], rm: "snap", rmText: "Same sequence; the spinner stays; fades per entry.",
  defaults: { fail: "0" }, opts: [{ id: "fail", label: "Write", choices: [["0", "Succeeds"], ["1", "Fails"]] }],
  note: "Press Mark as done. Never optimistic: a failed write never counts as a kept day, no celebration, no streak change. The write resolving is T0 of celebrate-action. A second press is ignored while loading. The write here is a timer, not a request.",
  mount(x) {
    const fail = x.o.fail === "1";
    x.html(stg(`<div class="stack g4"><span class="t-caption muted">Day 7</span><div class="t-heading">${ACTION.title}</div></div><div class="xwrap"><div class="xin" style="padding-top:0;padding-bottom:14px">${NOTICE}</div></div>${btn("Mark as done", "green")}<div class="out" style="min-height:30px"></div>`));
    const b = $(".btn", x.st), wrap = $(".xwrap", x.st), out = $(".out", x.st); let busy = false;
    const go = async () => { if (busy) return; busy = true; out.innerHTML = ""; setBlock(wrap, false); await sleep(150); if (!x.alive()) return; b.classList.add("loading"); await sleep(1100); if (!x.alive()) return; b.classList.remove("loading");
      if (fail) { setBlock(wrap, true); x.hap("warn"); } else out.innerHTML = `<span class="chipnote">${icon("check")}Write resolved: T0 of celebrate-action</span>`; busy = false; };
    const pc = press(x, b, { hap: "press", total: 1500, onUp: go });
    const tl = { total: 1500, beats: [T("press-in", 0, 90, "dur-press"), T("finger-up: the write starts", 150, 0, ""), T("wait before showing a spinner", 150, 150, "delay-spinner", "wait"), T("button-loading", 300, 1100, "label out, spinner in"), fail ? T("fails: inline-notice, button usable", 1400, 250, "warn") : T("write resolves = T0 of celebrate-action", 1400, 0, "")], haps: [{ name: "press", at: 0 }, ...(fail ? [{ name: "warn", at: 1400 }] : [])] };
    return { tl, replay: async () => { b.classList.remove("loading"); busy = false; out.innerHTML = ""; wrap.style.height = "0px"; await sleep(100); pc.down(); await sleep(150); pc.up(); } };
  } });

fx({ id: "streak-roll", sec: "today", tier: "T1", says: "One more.", tokens: ["dur-fast", "dur-base", "ease-in", "ease-out", "spring-pop", "scale-squash"], rm: "snap", rmText: "Snap.",
  defaults: { w: "45" }, opts: [{ id: "w", label: "Number", choices: [["45", "4 to 5"], ["910", "9 to 10 (piece grows)"]] }],
  note: "Rolls only when the number increases while Today is visible; first mount never rolls. A decrease or a reset snaps with no animation: a loss is never animated (try Reset).",
  mount(x) {
    const [a, b] = x.o.w === "45" ? [4, 5] : [9, 10];
    x.html(stg(`<div class="between"><div>${streakPiece(a).replace(`<b>${a}</b>`, `<b class="roll"><span>${a}</span><span>${b}</span></b>`)}</div><button class="fxsmall" data-reset>Reset to 0 (snaps)</button></div><span class="hint">Replay rolls ${a} to ${b}.</span>`));
    const piece = $(".streak", x.st), roll = $(".roll", x.st), [o, n] = $$(".roll > span", x.st);
    const meas = (t) => { const m = document.createElement("span"); m.style.cssText = "position:absolute;visibility:hidden;font:900 20px Gabarito"; m.textContent = t; document.body.appendChild(m); const w = m.offsetWidth; m.remove(); return w; };
    const wa = meas(a), wb = meas(b); roll.style.width = wa + "px";
    const c = x.newClip();
    c.anim(o, 0, 150, [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-20px)", opacity: 0 }], { ease: EASE.in, label: "old number up and out", tok: "dur-fast · ease-in" });
    c.anim(n, 60, 250, [{ transform: "translateY(20px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { ease: EASE.out, label: "new number in, 60 ms later", tok: "dur-base · ease-out" });
    c.spring(piece, 0, "pop", (v) => ({ transform: `scale(${lerp(0.9, 1, v)})` }), { label: "piece squash 0.9 to 1", tok: "spring-pop · scale-squash" });
    if (wa !== wb) c.spring(roll, 0, "settle", (v) => ({ width: lerp(wa, wb, v) + "px" }), { label: "piece grows (LinearTransition)", tok: "spring-settle" });
    $(".fxsmall[data-reset]", x.st).addEventListener("click", () => { c.unmount(); o.textContent = "0"; o.style.cssText = n.style.cssText = ""; n.style.opacity = 0; roll.style.width = meas("0") + "px"; });
    return { clip: c };
  } });

/* ── effects: KEEP (shared building blocks, also used by the composites) ─── */
const celTile = (d, size) => `<div class="celwrap dim-${d.id}"><i class="celring"></i>${dimTile(d, size)}</div>`;
function addTileDrop(c, el, at) {
  c.spring(el, at, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "tile-drop", tok: "spring-bounce · scale 0 to 1, peak 1.12" });
  c.anim(el, at, 60, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "tile-drop", tok: "spring-bounce · scale 0 to 1, peak 1.12" });
}
function addRing(c, el, at) {
  c.anim(el, at, 400, [{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(.7)", opacity: 0.9, offset: 0.001 }, { transform: "scale(1.35)", opacity: 0 }], { ease: EASE.out, decor: true, label: "ring-burst", tok: "scale-ring .7 to 1.35 · dur-slow · figure colour" });
  c.haptic("success", c.rm ? 100 : at);
}
const kept = (n) => tile(n, "kept");
const cover = (n, today) => `<button class="ledge solid d-sm hue-indigo tile-piece ${today ? "today" : ""}" tabindex="-1" aria-hidden="true"><span class="face">${n}</span></button>`;
const fcell = (n, today) => `<span class="flipcell">${cover(n, today)}${kept(n)}</span>`;
const trackHTML = (cells, cap, wk) => `<div class="stack g12"><div class="wt">${cells.join("")}</div><div class="between"><span class="t-caption muted">${cap}</span><span class="pips">${[1, 2, 3, 4].map((i) => `<i class="${i < wk ? "done" : i === wk ? "now" : ""}"></i>`).join("")}</span></div></div>`;
const dayTrack = () => trackHTML([kept(6), fcell(7, true), tile(8, "future"), tile(9, "future"), tile(10, "future")], `Week 2 · ${PROGRAM.weeks[1][0]}`, 2);
const weekTrackCel = () => trackHTML([6, 7, 8, 9, 10].map((n) => fcell(n, false)), "Week 2 of 4", 2);
/** Lavender cover turns to the mint kept piece. ladder: week tick(i) haptics; else one tap at the turn. */
function addFlip(c, cells, t0, step, ladder) {
  cells.forEach((cell, i) => {
    const [cv_, kp] = cell.children, s = t0 + step * i;
    c.anim(cv_, s, 120, [{ transform: "rotateY(0)" }, { transform: "rotateY(90deg)" }], { ease: EASE.in, decor: true, label: "kept-flip", tok: "dur-flip-out 120 · ease-in, then dur-flip-in 160 · ease-out" });
    c.anim(kp, s + 120, 160, [{ transform: "rotateY(-90deg)" }, { transform: "rotateY(0)" }], { ease: EASE.out, label: "kept-flip", tok: "dur-flip-out 120 · ease-in, then dur-flip-in 160 · ease-out" });
    if (!c.rm) c.haptic(ladder ? `tick(${i})` : "tap", s + 120);
  });
}
const confettiHTML = (n = 54) => `<div class="confetti">${Array.from({ length: n }, (_, i) => `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 30}%;background:var(--${DIMS[i % 6].hue}-face)"></i>`).join("")}</div>`;
function addConfetti(c, root, at, H) {
  $$(".confetti i", root).forEach((p, i) => {
    const r0 = (i * 47) % 180, s = at + (i % 9) * 60;
    c.anim(p, s, 2400, [{ transform: `translateY(-40px) rotate(${r0}deg)` }, { transform: `translateY(${H + 40}px) rotate(${r0 + 540}deg)` }], { ease: EASE.fall, decor: true, label: "confetti-fall (54 pieces)", tok: "dur-fall 2400 · ease-fall · delay (i mod 9) x 60" });
    c.anim(p, s, 2400, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { decor: true, label: "confetti-fall (54 pieces)", tok: "dur-fall 2400 · ease-fall · delay (i mod 9) x 60" });
  });
}
const celBoard = () => `<div class="board">${[1, 2, 3, 4].map((w) => `<span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, () => `<span class="ledge solid d-sm hue-green tile-piece" aria-hidden="true"><span class="face">${icon("check")}</span></span>`).join("")}`).join("")}</div>`;
function addBoard(c, root, tilesAt, labelAt) {
  $$(".board > .tile-piece", root).forEach((t, i) => c.spring(t, tilesAt + 60 * Math.floor(i / 5), "bounce", (v) => ({ transform: `scale(${v})` }), { label: "board tiles land, row r at 60 x r", tok: "spring-bounce · stagger-row 60" }));
  $$(".board > .t-caption", root).forEach((l) => rise(c, l, labelAt, "week labels W1 to W4"));
}

fx({ id: "tile-drop", sec: "keep", tier: "T3", sig: "Signature S1", dim: true, says: "Today's own tile lands.", tokens: ["spring-bounce", "scale-drop-from"], rm: "snap", rmText: "Snap: tile at rest.",
  note: "Scale 0 to 1 on spring-bounce: reaches 1 at about 186 ms, peaks 1.12 at 269 ms. No haptic on the drop (success fires with ring-burst). In celebrate-action it starts at 200 ms. Pick a dimension in the top bar. Tap snaps.",
  mount(x) { x.html(stg(celTile(x.dim, 196))); const c = x.newClip(); addTileDrop(c, $(".dtile", x.st), 0); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "ring-burst", sec: "keep", tier: "T3", sig: "Signature S1", dim: true, says: "It landed.", tokens: ["scale-ring", "dur-slow", "ease-out", "success"], rm: "static", rmText: "Static: not rendered.",
  note: "A ring in the dimension's figure colour bursts once; the tile does not react. success fires on its first frame. In celebrate-action it starts at 420 ms. A skip before it fires success once at the skip.",
  mount(x) { x.html(stg(celTile(x.dim, 196))); const c = x.newClip(); c.skipHap = ["success"]; addRing(c, $(".celring", x.st), 0); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "kept-flip", sec: "keep", tier: "T3", sig: "Signature S1", says: "That day is kept. Lavender (act) turns mint (done).", tokens: ["dur-flip-out", "dur-flip-in", "ease-in", "ease-out", "stagger-tile", "tap", "tick(step)"], rm: "snap", rmText: "Snap: tiles are already mint.",
  defaults: { m: "day" }, opts: [{ id: "m", label: "Mode", choices: [["day", "Day: one tile"], ["week", "Week: five tiles"]] }],
  note: "Two halves, 120 + 160 = 280 ms, no overshoot; the lit top edge turns with the face. Day: tap at the turn. Week: tick(i) at each turn, 90 ms apart (Android flattens the ladder). tick glyphs are the ladder soft, light, light, medium, medium.",
  mount(x) { const wk = x.o.m === "week"; x.html(stg(wk ? weekTrackCel() : dayTrack())); const c = x.newClip(); addFlip(c, $$(".flipcell", x.st), 0, 90, wk); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "badge-drop", sec: "keep", tier: "T3", says: "Week N is done.", tokens: ["spring-bounce", "dur-base"], rm: "snap", rmText: "Snap.",
  note: "The 64 px mint badge scales 0 to 1 on spring-bounce; the label runs content-rise 80 ms later. No haptic (the ticks ended and success already fired).",
  mount(x) { x.html(stg(`<div class="hrow" style="justify-content:center;gap:14px;padding:40px 0"><span class="wkbadge">W2</span><span class="t-label bl">Quality of attention, kept</span></div>`)); const c = x.newClip(); c.spring($(".wkbadge", x.st), 0, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "badge-drop", tok: "spring-bounce" }); rise(c, $(".bl", x.st), 80, "label rises at +80"); return { clip: c }; } });
fx({ id: "emblem-drop", sec: "keep", tier: "T4", says: "The program is yours.", tokens: ["spring-bounce", "triumph"], rm: "snap", rmText: "Snap; triumph fires once at about 100 ms.",
  note: "The 132 px lavender emblem with the two-shapes mark; a 6 px navy rim is a border. triumph: first heavy on the landing (about 190 ms in, T0 + 890 inside celebrate-program), the second 140 ms later. Tap snaps; triumph still fires once if it has not yet.",
  mount(x) { x.html(stg(`<div class="celwrap" style="padding:50px 0"><span class="emblem">${icon("pair")}</span></div>`, { navy: true })); const c = x.newClip(); c.skipHap = ["triumph"]; c.spring($(".emblem", x.st), 0, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "emblem-drop", tok: "spring-bounce, peak 1.12" }); if (c.rm) c.haptic("triumph", 100); else { c.haptic("triumph", 190); c.haptic("triumph", 330); } x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "board-assemble", sec: "keep", tier: "T4", says: "Twenty days, every one kept.", tokens: ["spring-bounce", "stagger-row", "dist-rise", "dur-base"], rm: "snap", rmText: "Snap.",
  note: "Four rows of five mint tiles; the five tiles in a row land together, rows 60 ms apart. Week labels rise first. No haptic: twenty tiles would be Haptic Mush, and triumph already fired. In celebrate-program labels are at 900 and tiles from 950.",
  mount(x) { x.html(stg(celBoard(), { navy: true, cls: "fxboard" })); const c = x.newClip(); addBoard(c, x.st, 50, 0); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });
fx({ id: "confetti-fall", sec: "keep", tier: "T4", says: "A small shower, once.", tokens: ["dur-fall", "ease-fall", "ease-linear"], rm: "static", rmText: "Static: not rendered.",
  note: "54 pieces, 8 x 14 px, radius 2, coloured by the six dimension faces in turn; start x = (i x 37) mod 100 %, y = (i x 53) mod 30 %, rotation (i x 47) mod 180 deg, delay (i mod 9) x 60 ms; once; unmounted at 3580 ms (700 + up to 480 delay + 2400). In the app: one Skia canvas, one clock. A tap removes it.",
  mount(x) { x.html(stg(confettiHTML(), { navy: true, h: 420 })); const c = x.newClip(); addConfetti(c, x.st, 0, 420); x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c }; } });

/* ── effects: COMPOSITES ───────────────────────────────────────────── */
const CEL = "components/events/";
const pillGroup = () => `<div class="stack g12 b4" style="align-items:center"><span class="t-overline muted">How did that feel?</span><div class="wrap pillgrp" style="justify-content:center">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`;
/** Tap anywhere that is not Continue or a visible pill snaps; Continue leaves by overlay-fade exit. */
function celWire(x, c, ph, o = {}) {
  const guard = o.guard || 0, foot = $(".foot", ph);
  x.st.addEventListener("pointerdown", (e) => { if (c.live && c.T < guard) return; if (e.target.closest(".foot, .pill")) return; if (c.live) c.finish(true); });
  if (guard) { foot.style.pointerEvents = "none"; c.event(guard, () => (foot.style.pointerEvents = ""), () => (foot.style.pointerEvents = "none")); }
  const body = $(".body", ph), cont = $(".foot .btn", ph);
  press(x, cont, { hap: o.tapHap, onUp: () => { c.stop(); [body, foot].forEach((el) => A(el, [{ opacity: 1 }, { opacity: 0 }], 150, EASE.in, 0, "forwards")); setTimeout(() => { [body, foot].forEach((el) => el.getAnimations().filter((a) => !c.anims.includes(a)).forEach((a) => a.cancel())); c.seek(c.end); }, 900 * kk()); } });
  const pg = $(".pillgrp", ph); if (pg) { const wrap = pg.closest(".b4"); wrap.style.pointerEvents = "none"; c.event(1240, () => (wrap.style.pointerEvents = ""), () => (wrap.style.pointerEvents = "none")); $$(".pill", pg).forEach((p) => p.addEventListener("pointerdown", () => { $$(".pill", pg).forEach((q) => q.classList.toggle("selected", q === p)); x.hap("select"); })); }
}
fx({ id: "celebrate-action", sec: "composites", tier: "T3", sig: "Signature S1", dim: true, wide: true, phone: true, says: "Daily, settled in 1.5 s, short and skippable. T0 is the write resolving, not the press. On paper, the day's tile.",
  tokens: ["dur-fast", "spring-bounce", "scale-ring", "dur-slow", "dur-flip-out", "dur-flip-in", "stagger-base", "press", "success", "tap", "select"], rm: "fade", rmText: "Fade 100 ms, everything shown, tile already mint; success fires once at about 100 ms.",
  note: "Before T0: the press on Mark as done (mark-done-commit, press haptic). Tap anywhere that is not Continue or a visible pill: snaps every beat to its end and fires success once if it has not yet. Continue leaves by an overlay-fade exit and cancels pending haptics. Pills are inert until visible. Track before flip.",
  mount(x) {
    const d = x.dim;
    x.html(FP(phone("celebration.action", CEL + "action-complete-event.tsx", `${celTile(d, 196)}<div class="stack g4 center"><div class="t-display b1">Another day kept</div><div class="t-body muted b2">That's one more day of showing up for them.</div></div><div class="b3">${dayTrack()}</div>${pillGroup()}`, { mid: true, foot: btn("Continue"), pre: fsb(false) })));
    const ph = $(".phone", x.st), c = x.newClip(); c.skipHap = ["success"];
    c.anim($(".body", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)", tok: "dur-fast 150" }); c.anim($(".foot", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)" });
    addTileDrop(c, $(".dtile", ph), 200); addRing(c, $(".celring", ph), 420);
    rise(c, $(".b1", ph), 600, "content-rise: title"); rise(c, $(".b2", ph), 680, "content-rise: line"); rise(c, $(".b3", ph), 760, "content-rise: week track");
    addFlip(c, $$(".flipcell", ph), 1040, 90, false);
    rise(c, $(".b4", ph), 1240, "content-rise: pills"); c.mark("settled", 1490, 0, "");
    celWire(x, c, ph); return { clip: c };
  } });
fx({ id: "celebrate-week", sec: "composites", tier: "T3", wide: true, phone: true, says: "Weekly, settled in about 2.0 s (cap 2.5 s). Day 5 queues this after celebrate-action; they play in sequence.",
  tokens: ["dur-fast", "spring-bounce", "scale-ring", "dur-flip-out", "dur-flip-in", "stagger-tile", "success", "tick(step)"], rm: "fade", rmText: "Fade 100 ms, everything shown; the tick ladder is dropped and one success is kept at about 100 ms.",
  note: "The week's lead tile is the program's primary dimension (the dimension picker applies to celebrate-action). Five lavender tiles turn mint 90 ms apart with tick(0..4) at each turn; escalation inside a tier uses one channel (haptic step and order, not size). Tap anywhere to skip, except during the 150 ms arrival guard (rule 15): the causing finger is still on the footer, so touch-downs on the skip and the CTA are ignored while it fades in.",
  mount(x) {
    const d = dimById(PROGRAM.primary);
    x.html(FP(phone("celebration.week", CEL + "week-complete-event.tsx", `${celTile(d, 168)}<div class="stack g4 center"><div class="t-display b1">Week 2 complete</div><div class="t-body muted b2">${PROGRAM.name}, one week deeper. Consistency is the whole trick.</div></div><div class="b3">${weekTrackCel()}</div><div class="hrow b5" style="justify-content:center;gap:14px"><span class="wkbadge">W2</span><span class="t-label bl">Quality of attention, kept</span></div>`, { mid: true, foot: btn("Continue"), pre: fsb(false) })));
    const ph = $(".phone", x.st), c = x.newClip(); c.skipHap = ["success"];
    c.anim($(".body", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)", tok: "dur-fast 150" }); c.anim($(".foot", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)" });
    addTileDrop(c, $(".dtile", ph), 200); addRing(c, $(".celring", ph), 420);
    rise(c, $(".b1", ph), 600, "content-rise: title"); rise(c, $(".b2", ph), 680, "content-rise: line"); rise(c, $(".b3", ph), 760, "content-rise: five tiles");
    addFlip(c, $$(".flipcell", ph), 1040, 90, true);
    c.spring($(".wkbadge", ph), 1700, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "badge-drop", tok: "spring-bounce" }); rise(c, $(".bl", ph), 1780, "content-rise: badge label"); c.mark("settled", 2030, 0, "");
    celWire(x, c, ph, { guard: 150 }); return { clip: c };
  } });
fx({ id: "celebrate-program", sec: "composites", tier: "T4", wide: true, phone: true, says: "Once per program. The night screen. Settled in 1.5 s; confetti unmounted at 3580 ms. No ring.",
  tokens: ["dur-slow", "spring-bounce", "stagger-row", "dur-fall", "ease-fall", "triumph"], rm: "fade", rmText: "Fade 100 ms, end state, no confetti; triumph once at about 100 ms.",
  note: "Nothing is visible but the navy ground until 600 ms. The CTA is hidden and inert until its content-rise at 1240 (a touch on its place before then is a skip; after a skip it is visible and live at once); it leaves via night-exit into Profile. Tap anywhere skips (removes confetti; triumph still fires once), except during the 400 ms arrival guard of night-enter (rule 15). If frames drop in the app, confetti halves to 27 pieces first; text, tile, emblem and haptics are never culled.",
  mount(x) {
    x.html(FP(phone("celebration.program", CEL + "program-complete-event.tsx", stage(`${confettiHTML()}<div class="celwrap"><span class="emblem">${icon("pair")}</span></div><div class="stack g4 center"><div class="t-display b1">${PROGRAM.name}, complete</div><div class="t-body muted b2">Twenty days, every one kept. Here's how you've changed.</div></div>${celBoard()}`), { cls: "stagephone", foot: btn("See how you've changed"), pre: fsb(false) })));
    const ph = $(".phone", x.st), c = x.newClip(), bar = $(".fsb", ph); c.skipHap = ["triumph"];
    c.anim(ph, 0, 400, [{ backgroundColor: cv("--canvas") }, { backgroundColor: cv("--stage") }], { ease: EASE.out, label: "night-enter: navy ground", tok: "dur-slow · ease-out" });
    c.event(200, () => bar.classList.add("light"), () => bar.classList.remove("light"));
    rise(c, $(".b1", ph), 600, "content-rise: title"); rise(c, $(".b2", ph), 680, "content-rise: line");
    c.spring($(".emblem", ph), 700, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "emblem-drop", tok: "spring-bounce" });
    addConfetti(c, ph, 700, 844);
    if (c.rm) c.haptic("triumph", 100); else { c.haptic("triumph", 890); c.haptic("triumph", 1030); }
    addBoard(c, ph, 950, 900); c.mark("composed", 1490, 0, ""); c.mark("confetti unmounted", 3580, 0, "");
    const foot = $(".foot", ph); rise(c, foot, 1240, "content-rise: CTA (hidden and inert until now)"); foot.style.pointerEvents = "none"; c.event(1240, () => (foot.style.pointerEvents = ""), () => (foot.style.pointerEvents = "none"));
    x.st.addEventListener("pointerdown", (e) => { if (c.live && c.T < 400) return; if (c.live && !e.target.closest(".foot")) c.finish(true); });
    return { clip: c };
  } });

fx({ id: "day-arrival", sec: "composites", tier: "T1", sig: "Signature S2 (carries deal-in)", dim: true, wide: true, phone: true, says: "Today is set out for you.",
  tokens: ["stagger-base", "dist-rise", "dur-base", "spring-card", "dist-deal", "scale-ring", "dur-slow", "dur-fast"], rm: "fade", rmText: "Fade: 100 ms.",
  defaults: { m: "first" }, opts: [{ id: "m", label: "Open", choices: [["first", "First open of the day"], ["repeat", "Cold re-open, same day"], ["day1", "First run (day 1: no deal-in, no streak)"]] }],
  note: "Settled at about 0.75 s. A cold re-open the same day is one 150 ms fade of the whole screen and nothing else; foreground or tab focus the same day plays nothing (the most frequent event is the quietest). On day 1 the card takes its content-rise slot at 160 and Begin day 1 is the CTA. Day 1's deal plays on the bridge, so Today does not deal it again. A touch snaps it. Footer CTA at 320 ms.",
  mount(x) {
    const d = x.dim, m = x.o.m;
    x.html(FP(phone("today.day-arrival", "app/today.tsx", `<div class="stack g16"><div class="between da1" style="align-items:flex-end">${dayNumeral(m === "day1" ? 1 : 7, PROGRAM.name)}${m === "day1" ? "" : streakPiece(4)}</div><div class="da2">${trackV2(m === "day1" ? 1 : 7)}</div></div>${dealtCard(d, ACTION)}`, { tabs: "today", foot: btn(m === "day1" ? "Begin day 1" : "Mark as done", "green") })));
    const ph = $(".phone", x.st), c = x.newClip(), body = $(".body", ph), foot = $(".foot > .btn", ph), deal = $(".deal", ph);
    if (m === "repeat") { c.anim(body, 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "one 150 ms fade, nothing else", tok: "dur-fast" }); c.anim(foot, 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "one 150 ms fade, nothing else" }); }
    else {
      rise(c, $(".da1", ph), 0, "numeral and streak rise"); rise(c, $(".da2", ph), 80, "week track rises");
      if (m !== "day1") { c.spring(deal, 160, "card", (v) => ({ transform: `translateY(${-48 * (1 - v)}px) rotate(${-7 * (1 - v)}deg)` }), { label: "deal-in", tok: "spring-card" }); c.anim(deal, 160, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "deal-in" }); }
      else rise(c, deal, 160, "card rises (already dealt on the bridge)");
      rise(c, foot, 320, "footer CTA");
      const f = $(".tile-piece.today > .face", ph); if (f) { const r = document.createElement("i"); r.className = "pulsering"; f.appendChild(r); c.anim(r, 420, 400, [{ transform: "scale(1)", opacity: 0.5 }, { transform: "scale(1.22)", opacity: 0 }], { ease: EASE.out, decor: true, label: "today-ring-pulse", tok: "scale-ring 1 to 1.22 · dur-slow" }); }
      c.mark("settled", 750, 0, "");
    }
    x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c };
  } });

fx({ id: "results-reveal", sec: "composites", tier: "T1", wide: true, phone: true, says: "Here is what we found.", tokens: ["stagger-base", "dist-rise", "dur-base", "dur-xslow", "spring-pop"], rm: "fade", rmText: "Fade 100 ms then final state.",
  note: "Header rises, then the scores card at 160 ms, then bars and numbers at 400 ms, then start-here on each of the two lowest rows at that row's own bar end (the last bar ends at 1320), then the footer at 1400; settled at about 1.6 to 1.7 s. The program is its own step, results.program, reached by step-advance. Any touch snaps to final.",
  mount(x) {
    x.html(FP(phone("results.scores", "components/onboarding/steps/results-step.tsx", `<div class="stack"><div class="t-display rr1">Here's what we found</div><div class="t-body muted rr1">Your scores across six things good partners do.</div></div><div class="rr2 card-flat scores">${scoreRows(lowIds())}</div>`, { foot: btn("See your program") })));
    const ph = $(".phone", x.st), c = x.newClip(), rows = rowsOf(ph);
    rise(c, $(".rr1", ph).parentElement, 0, "header rises"); rise(c, $(".rr2", ph), 160, "scores card rises");
    addBars(c, rows, 400); addCount(c, rows, 400); addStartHere(c, rows, 400); rise(c, $(".foot", ph), 1400, "footer CTA rises last"); c.mark("settled", 1650, 0, "");
    x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c };
  } });

const WFILE = "components/onboarding/steps/welcome-step.tsx";
fx({ id: "welcome-ambient", sec: "composites", tier: "T1", wide: true, phone: true, says: "Six things, alive around the one thing.",
  tokens: ["dur-ambient-life", "dur-glow", "dist-rise", "dur-base", "stagger-base"], rm: "snap", rmText: "Static: the field shown still at full opacity, glow at its rest pose, no loops.",
  defaults: { life: "8" }, opts: [{ id: "life", label: "Tempo", choices: [["12", "Slow 12 s"], ["8", "Medium 8 s"], ["5", "Quick 5 s"]] }],
  note: "A lavender glow drifting over 14 to 20 s and 34 faint periwinkle shapes, each fading in, drifting and fading out on its own cycle at the tempo above (Medium is the default). Held still until the card plays. In the app each shape is a Reanimated loop; the glow's blur needs Skia or a pre-rendered image; the loops pause when the screen loses focus (not reproduced). Ambient: no timeline, no skip.",
  mount(x) {
    const life = +x.o.life;
    x.html(FP(phone("welcome", WFILE, stage(`<div class="wart w-glow"><i class="wglow a"></i><i class="wglow b"></i><i class="wglow c"></i><img class="wlogo" src="logo.png" alt="" width="216" height="216"></div><div class="stack g12"><div class="t-display">Welcome to The Good Partner</div><div class="t-body muted">Six things good partners do. One small action a day to get better at them.</div></div>`), { cls: "stagephone wfx", pre: `${welcomeField(life)}<i class="wscrim"></i>`, foot: `${btn("Get started")}<div class="center" style="padding-top:6px">${link("Already have an account? Sign in")}</div>` })));
    const ph = $(".phone", x.st), c = x.newClip();
    rise(c, $(".wart", ph), 0, "logo rises"); rise(c, $(".stack.g12", ph), 80, "title and body rise"); rise(c, $(".foot", ph), 160, "button rises");
    c.mark("each shape: fade in (to 22%), drift, fade out", 0, life * 1000, `life ${life} s ±30%, staggered`, "wait");
    c.mark("glow drifts (not to scale)", 0, life * 1000, "14 to 20 s, loops", "wait");
    return { clip: c, noScrub: true };
  } });

fx({ id: "day-rollover", sec: "composites", tier: "T1", wide: true, phone: true, says: "A new day has opened for you.", tokens: ["dur-fast", "ease-in", "stagger-base", "spring-card", "dur-slow"], rm: "fade", rmText: "Fade: 100 ms out, 100 ms in.",
  note: "Today is visible and showing done, and the day number changes (foreground check or refetch). The whole content group fades out, then day-arrival plays from its own 0 at 150 ms; settled at about 970 ms. If Today is not visible the arrival waits and plays as day-arrival. A touch snaps it.",
  mount(x) {
    const d = x.dim;
    x.html(FP(phone("today.day-rollover", "app/today.tsx", `<div class="layers"><div class="drO stack g16">${masthead(7, 5, trackV2(7, true))}${keptCard("Kept for today", "Day 8 opens tomorrow.")}</div><div class="drN stack g16" style="align-self:start"><div class="stack g16"><div class="between dr1" style="align-items:flex-end">${dayNumeral(8, PROGRAM.name)}${streakPiece(5)}</div><div class="dr2">${trackV2(8)}</div></div>${dealtCard(d, ACTION)}</div></div>`, { tabs: "today", foot: btn("Mark as done", "green") })));
    const ph = $(".phone", x.st), c = x.newClip(), foot = $(".foot > .btn", ph), deal = $(".deal", ph);
    c.anim($(".drO", ph), 0, 150, [{ opacity: 1 }, { opacity: 0 }], { ease: EASE.in, label: "old group fades out", tok: "dur-fast · ease-in" });
    const o = 150;
    c.anim($(".drN", ph), 0, 151, [{ opacity: 0 }, { opacity: 0, offset: 150 / 151 }, { opacity: 1 }], { label: "new group appears", kind: "wait" });
    rise(c, $(".dr1", ph), o, "day-arrival from its own 0: numeral, streak"); rise(c, $(".dr2", ph), o + 80, "day-arrival: week track");
    c.spring(deal, o + 160, "card", (v) => ({ transform: `translateY(${-48 * (1 - v)}px) rotate(${-7 * (1 - v)}deg)` }), { label: "day-arrival: deal-in", tok: "spring-card" }); c.anim(deal, o + 160, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "day-arrival: deal-in" });
    rise(c, foot, o + 320, "day-arrival: footer CTA");
    const f = $(".drN .tile-piece.today > .face", ph); if (f) { const r = document.createElement("i"); r.className = "pulsering"; f.appendChild(r); c.anim(r, o + 420, 400, [{ transform: "scale(1)", opacity: 0.5 }, { transform: "scale(1.22)", opacity: 0 }], { ease: EASE.out, decor: true, label: "day-arrival: today-ring-pulse", tok: "scale-ring" }); }
    c.mark("settled", 970, 0, "");
    x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c };
  } });

fx({ id: "celebrate-error", sec: "composites", tier: "T1", wide: true, phone: true, says: "We couldn't show it, and your day is still kept.", tokens: ["dur-fast", "ease-in", "dur-base", "tap"], rm: "fade", rmText: "Fade: 100 ms.",
  note: "A celebration that cannot be built (no snapshot and a failed queue fetch, an unknown event type, a render error). Always on paper, whatever the tier. No haptic on arrival (not a failed press); tap on the button's press frame. Nothing to skip. Back to Today is live from frame 0; it leaves by overlay-fade exit.",
  mount(x) {
    x.html(FP(phone("celebration.error", "components/state-view.tsx", `<div class="pe1">${stateView("error", "Couldn't load your celebration.", "Your day is still kept.")}</div>`, { mid: true, foot: btn("Back to Today"), pre: fsb(false) })));
    const ph = $(".phone", x.st), c = x.newClip();
    c.anim($(".body", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)", tok: "dur-fast 150" }); c.anim($(".foot", ph), 0, 150, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "overlay-fade (enter)" });
    rise(c, $(".pe1", ph), 0, "StateView: mark and copy as one content-rise group");
    celWire(x, c, ph, { tapHap: "tap" }); return { clip: c };
  } });

fx({ id: "profile-arrival", sec: "composites", tier: "T1", wide: true, phone: true, says: "This is you, and (after the finale) this is how you've changed.", tokens: ["dur-base", "dur-xslow", "ease-out", "stagger-base", "dist-nudge"], rm: "fade", rmText: "Snap for numbers and chart; Fade 100 ms for blocks.",
  defaults: { m: "tab" }, opts: [{ id: "m", label: "Form", choices: [["tab", "Tab form (first focus)"], ["finale", "Finale form (after program complete)"]] }],
  note: "Tab form: T0 at focus. Finale form: T0 at the CTA finger-up; the baseline polygon is at rest and spider-draw runs baseline to now from 400 to 1300. Baseline scores here are illustrative, not data. Repeat focus plays nothing. Below-the-fold blocks render in place (the phone clips them).",
  mount(x) {
    const fin = x.o.m === "finale", S0 = fin ? 150 : 0, who = `<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div><span class="propill">Pro</span></div>`;
    const note = (label, d, copy) => `<div class="card-flat hrow" style="gap:14px;align-items:flex-start">${tokenX(d, 40)}<div class="stack g4"><span class="t-caption muted">${label}</span><div class="t-subhead">${d.name}</div><div class="t-caption muted">${copy}</div></div></div>`;
    x.html(FP(phone("profile.arrival", "app/profile.tsx", `<div class="pa1">${navy(who + statTiles([["12", "Actions done"], ["4", "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(dimById("presence"), 26)}<b style="font-size:17px">Presence</b></span>`]]))}</div><div class="pa2">${section("Your six dimensions", `<div class="card-flat">${spiderMarkup(fin)}</div>`)}</div><div class="pa3 stack g12">${note("Strongest", dimById("resilience"), "Solid, but your partner can always hear it more.")}</div>`, { tabs: "profile" })));
    const ph = $(".phone", x.st), c = x.newClip();
    rise(c, $(".pa1", ph), S0, "navy card rises"); rise(c, $(".pa2", ph), fin ? 230 : 80, "spider card rises"); rise(c, $(".pa3", ph), fin ? 310 : 160, "notes rise");
    [["12", 12], ["4", 4]].forEach((_, i) => { const el = $$(".stat > b", ph)[i], v = [12, 4][i]; if (el) c.proc(S0, 600, (p) => { el.textContent = Math.round(v * p); }, { ease: JS.out, label: "count-up 0 to value", tok: "dur-xslow · ease-out" }); });
    spiderWire(c, ph, fin, fin ? 0 : 80); c.mark("settled", fin ? 1300 : 1000, 0, "");
    x.st.addEventListener("pointerdown", () => c.live && c.finish(true)); return { clip: c };
  } });


/* ── page ─────────────────────────────────────────────────────────── */
const hash = location.hash;
if (hash.includes("dark")) document.body.dataset.theme = "dark";
if (/#.*rm\b/.test(hash) || hash.includes("&rm")) S.rm = true;
const hm = hash.match(/dim=([a-z]+)/); if (hm && dimById(hm[1])) S.dim = dimById(hm[1]);
const sm = hash.match(/speed=([0-9.]+)/); if (sm) S.speed = +sm[1] || 1;
const NOAUTO = hash.includes("noauto") || hash.includes("seek=");

function buildBar() {
  $("#bar").innerHTML = `<a class="back" href="index.html">&larr; Design system</a><b class="ttl">Effects</b>
    <div class="grp"><span class="t-overline muted">Speed</span>${[0.25, 0.5, 1].map((v) => `<button data-speed="${v}">${v}&times;</button>`).join("")}</div>
    <div class="grp"><button id="rm" aria-pressed="false">Reduce Motion</button><button id="dk" aria-pressed="false">Dark</button></div>
    <div class="grp"><button id="ra" class="act"></button></div>
    <div class="grp"><span class="t-overline muted">Dimension</span><span id="dims" class="wrap" style="gap:4px"></span></div>
    <div class="grp jump">${SECS.map((s) => `<a href="#sec-${s.id}">${s.title}</a>`).join("")}</div>`;
}
function syncBar() {
  $$("[data-speed]").forEach((b) => b.classList.toggle("on", +b.dataset.speed === S.speed));
  $("#rm").setAttribute("aria-pressed", S.rm); $("#dk").setAttribute("aria-pressed", document.body.dataset.theme === "dark");
  $("#ra").textContent = "Replay all in section: " + SECS.find((s) => s.id === S.sec).title;
  $("#dims").innerHTML = DIMS.map((d) => `<button class="dimbtn ${d === S.dim ? "on" : ""}" data-dim="${d.id}"><i style="background:var(--${d.hue}-face);box-shadow:0 0 0 1.5px var(--content)"></i>${d.name}</button>`).join("");
  document.body.classList.toggle("fxrm", S.rm); document.body.style.setProperty("--k", 1 / S.speed);
}
function buildPage() {
  const intro = `<div class="intro"><div class="panel"><h3>How to read this page</h3><span class="muted">Every effect from the <a class="link" href="feel/effects-catalog.md">effects catalogue</a> at its specified timing, on the real primitives, colours and fonts. Nothing autoplays on load: a card plays once when it first scrolls into view; <b>Replay</b> plays it again. Touch effects are live: press and hold.</span>
    <ul><li><b>Springs:</b> solved analytically from damping / stiffness / mass, sampled every 10 ms into Web Animations keyframes (linear easing). Bezier tokens use their cubic-bezier values. Composites run on one master clock, so speed, the playhead and scrubbing share it. Click or drag a timeline strip to scrub.</li>
    <li><b>Timeline strips</b> are in milliseconds from each effect's own start; inside a composite the same effect is offset (noted on the card). A diamond marks a haptic beat with its token name.</li>
    <li><b>Reduce Motion</b> plays each effect's specified form (Snap, Fade 100 ms or Static). It starts from your OS setting.</li></ul></div>
    <div class="panel"><h3>Browser limits</h3><ul><li><b>Haptics:</b> a flashing diamond only. Nothing vibrates.</li><li><b>Real Reanimated physics:</b> these are the same spring equations, not the same integrator; overshoot and settle times are printed from the solver beside each spring token.</li><li><b>Native motion:</b> push, tab switch, the switch thumb and the formSheet are drawn by the OS, so they are noted, not faked.</li><li><b>Skia:</b> confetti and spider are DOM / SVG here.</li><li><b>Screen readers, hit-testing under transforms, Android shadows:</b> not reproducible.</li></ul></div></div>`;
  $("#page").innerHTML = (window.FXK && FXK.introExtra ? FXK.introExtra() : "") + intro + SECS.map((s) => `<section class="fxsec" id="sec-${s.id}" data-sec="${s.id}"><header><h2>${s.title}<small>${s.sub}</small></h2><button class="fxrp" data-rps="${s.id}">${icon("retry")}Replay all in section</button></header><div class="fxgrid"></div></section>`).join("");
  FX.forEach((d) => { const card = new Card(d); CARDS.push(card); $(`#sec-${d.sec} .fxgrid`).appendChild(card.el); });
}
function remountAll(only) {
  CARDS.forEach((c) => { if (only && !only(c)) return; const was = c.played; c.mount(); c.el.classList.remove("live"); if (was) c.endState(); });
  CARDS.forEach((c) => { if ((!only || only(c)) && visible.has(c) && !NOAUTO && c.played) c.replay(); });
}
function init() {
  buildBar(); buildPage(); syncBar();
  CARDS.forEach((c) => c.mount());
  const io = new IntersectionObserver((es) => es.forEach((e) => { const c = CARDS.find((k) => k.sw === e.target); if (!c) return; if (e.isIntersecting) { visible.add(c); if (!c.played && !NOAUTO) c.replay(); } else visible.delete(c); }), { threshold: 0.35 });
  CARDS.forEach((c) => io.observe(c.sw));
  document.addEventListener("click", (e) => {
    const sp = e.target.closest("[data-speed]"); if (sp) { S.speed = +sp.dataset.speed; return syncBar(); }
    if (e.target.closest("#rm")) { S.rm = !S.rm; syncBar(); return remountAll(); }
    if (e.target.closest("#dk")) { document.body.dataset.theme = document.body.dataset.theme === "dark" ? "light" : "dark"; syncBar(); return remountAll(); }
    const dm = e.target.closest("[data-dim]"); if (dm) { S.dim = dimById(dm.dataset.dim); syncBar(); return remountAll((c) => c.d.dim); }
    if (e.target.closest("#ra")) return CARDS.filter((c) => c.d.sec === S.sec).forEach((c) => c.replay());
    const rs = e.target.closest("[data-rps]"); if (rs) return CARDS.filter((c) => c.d.sec === rs.dataset.rps).forEach((c) => c.replay());
  });
  const secs = $$(".fxsec"); const onScroll = () => { let cur = secs[0]; secs.forEach((s) => { if (s.getBoundingClientRect().top <= 120) cur = s; }); if (cur.dataset.sec !== S.sec) { S.sec = cur.dataset.sec; $("#ra").textContent = "Replay all in section: " + SECS.find((s) => s.id === S.sec).title; } };
  addEventListener("scroll", onScroll, { passive: true });
  const sk = hash.match(/seek=([a-z-]+)@([0-9]+)/);
  if (sk) { const c = CARDS.find((k) => k.d.id === sk[1]); if (c) { c.played = true; c.el.scrollIntoView(); c.el.classList.add("live"); if (c.clip) { c.clip.hp.forEach((h) => (h.fired = h.at <= +sk[2])); c.clip.seek(+sk[2]); } } }
  window.FXP = { S, CARDS, FX, Clip, SP, remountAll };
  document.body.dataset.fxready = "1";
}
/* Extension point: a later script (effects-table.js) adds springs, tokens and cards before the page is built.
   init waits for DOMContentLoaded, which fires only after every synchronous script has run. */
window.FXK = { S, FX, fx, SECS, SPRING, TOK, HAPN, Clip, SP, sampleSpring, bez, EASE, JS, lerp, clamp, sleep, kk, cv, $, $$, A, spr, press, bindPress, rise, stg, FP, fsb, T, tokChip, Card };
const boot = () => document.fonts.ready.then(init);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
