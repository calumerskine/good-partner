/* Toybox: every element is a physical toy piece with mass, gravity and springs.
 * Direction B of three motion drafts for Ledge v2. Playable: deal-in, mark-done-commit, celebrate-action, scene transitions.
 *
 * APPROACH (the same as effects.js, copied so this file stands alone):
 *   Springs are solved analytically (damped oscillator) and sampled every 10 ms into Web Animations keyframes.
 *   Everything with gravity (drops, hops, confetti, flights) is BAKED: a tiny fixed-step simulation runs once when the
 *   scene is built, and its trajectory is written out as keyframes. The playable page and the React Native port share
 *   that idea: precompute, then play on one clock (see the RN notes on each card).
 *   One master clock (Clip) drives every track, so speed, the playhead, skip and Reduce Motion all go through one place.
 *   Haptics cannot be felt in a browser: they are drawn as a diamond with the token name and flashed when they would fire.
 *   Renders on tokens.js / ledge.css / parts.js primitives. Nothing is re-defined except the props in toybox.css.
 */
(() => {
"use strict";
document.body.dataset.dir = "v2";
applyTokens();

const S = { speed: 1, rm: matchMedia("(prefers-reduced-motion: reduce)").matches, dim: dimById("presence") };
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

const SPRING = { settle: { damping: 20, stiffness: 180, mass: 1 }, bounce: { damping: 16, stiffness: 200, mass: 1 }, pop: { damping: 16, stiffness: 340, mass: 1 }, card: { damping: 18, stiffness: 170, mass: 1 },
  roll: { damping: 14, stiffness: 100, mass: 1 }, jelly: { damping: 9, stiffness: 300, mass: 1 }, thud: { damping: 13, stiffness: 420, mass: 1 } };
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
  mark(label, at, dur, tok, kind) { if (this.rm) return this; at = Math.round(at); dur = Math.round(dur); this.mk.push({ label, at, end: at + dur, tok, kind }); this._t(at, dur); return this; }
  timeline() {
    const m = new Map();
    for (const t of [...this.tr, ...this.pr]) {
      const o = t.o; if (!o.label) continue; const e = t.at + (o.beatDur ?? t.dur), b = m.get(o.label);
      if (b) { b.at = Math.round(Math.min(b.at, t.at)); b.end = Math.round(Math.max(b.end, e)); } else m.set(o.label, { label: o.label, at: Math.round(Math.max(0, t.at)), end: Math.round(Math.max(e, 0)), tok: o.tok, kind: o.kind });
    }
    this.mk.forEach((k, i) => m.set("#" + i, { ...k }));
    return { total: this.total, beats: [...m.values()].sort((a, b) => a.at - b.at || a.end - b.end), haps: this.hp.map((h) => ({ name: h.name, at: Math.round(h.at) })) };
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

/* ── toy physics, baked ────────────────────────────────────────────────
 * Weight classes. e = restitution, sq = peak squash at full-speed impact, m = how hard it knocks its neighbours,
 * hs = hit-stop (ms the contact frame is held, the weightiest pieces only).
 *   s sign (text blocks: lands softly, no wobble)  l light (token, pill, option, tile)  m medium (flat card, track)  h heavy (dealt card, navy card, celebration tile) */
const G = 9000;            // px/s^2. Phone-scale gravity: a 400 px drop takes about 300 ms.
const DT = 12;             // output keyframe step, ms
const WT = { s: { e: 0.1, sq: 0.04, m: 0.15, hs: 0 }, l: { e: 0.42, sq: 0.13, m: 0.35, hs: 0 }, m: { e: 0.26, sq: 0.2, m: 0.7, hs: 0 }, h: { e: 0.16, sq: 0.34, m: 1, hs: 44 } };
const f2 = (n) => Math.round(n * 100) / 100;
const tf = (ty, sx = 1, sy = 1, rot = 0, tx = 0) => `translate(${f2(tx)}px,${f2(ty)}px) rotate(${f2(rot)}deg) scale(${f2(sx)},${f2(sy)})`;
const eio = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const REST = tf(0);
const norm = (kf) => kf.map((k, i) => ({ ...k, offset: kf.length > 1 ? i / (kf.length - 1) : 0 }));

/** A piece falls (or is thrown) onto its floor at y = 0. y0 < 0 is above rest; y0 > 0 starts below (a toaster pop) with v0 < 0.
 *  Squash is anchored to the floor, stretch comes from speed, and the heavy class holds the contact frame (hit-stop). */
function bakeDrop(y0, w, o = {}) {
  const W = WT[w], g = o.g || G, sqk = o.sq ?? 1, ek = o.e ?? 1, H = o.H || 60, hold = (o.hs ?? 1) * W.hs, SD = 0.004;
  let y = y0, v = o.v0 || 0, t = 0, rest = false; const Y = [y], V = [v], imp = [];
  while (t < 2.6 && !rest) {
    const yp = y; v += g * SD; y += v * SD; t += SD;
    if (yp < 0 && y >= 0 && v > 0) {
      const vi = v; y = 0; imp.push({ t: t * 1000, v: vi }); v = -vi * W.e * ek;
      if (vi < 240 || (v * v) / (2 * g) < 0.7) { rest = true; v = 0; }
    }
    Y.push(y); V.push(v);
  }
  const tSim = t * 1000 + 440, t1 = imp.length ? imp[0].t : 1e9, hs = imp.length ? hold : 0, total = tSim + hs;
  const simT = (ms) => (ms <= t1 ? ms : ms <= t1 + hs ? t1 : ms - hs);
  const kf = [], ys = [];
  for (let ms = 0; ; ms += DT) {
    const m = Math.min(ms, total), ts = simT(m), i = Math.min(Y.length - 1, Math.round(ts / (SD * 1000)));
    const yy = Y[i], vv = V[i]; let sq = 0;
    for (const k of imp) { const tau = (ts - k.t) / 1000; if (tau >= 0) sq += W.sq * sqk * Math.min(1, k.v / 2600) * Math.exp(-11.8 * tau) * Math.cos(35 * tau); }
    const str = yy < -0.5 ? Math.min(0.12, W.sq * 0.45) * Math.min(1, Math.abs(vv) / 2600) : 0;
    const sy = clamp(1 + str - sq, 0.45, 1.3), sx = 1 - (sy - 1) * 0.72;
    let rot = 0;
    if (o.rot0) { if (ts < t1) rot = o.rot0 * (1 - ts / t1); else { const tau = (ts - t1) / 1000; rot = -o.rot0 * 0.22 * Math.exp(-9 * tau) * Math.sin(26 * tau); } }
    ys.push(yy);
    const fr = { transform: tf(yy + (H * (1 - sy)) / 2, sx, sy, rot) };
    if (o.fadeIn) fr.opacity = f2(clamp(m / o.fadeIn, 0, 1));
    if (m >= total) { fr.transform = REST; kf.push(fr); break; }
    kf.push(fr);
  }
  return { kf: norm(kf), ys, dur: total, imp: imp.map((k, i) => ({ t: k.t + (i ? hs : 0), v: k.v, p: W.m * Math.min(1, k.v / 2600) })), hs };
}

/** Anticipation crouch, a small hop, then gravity takes it off the floor of the screen (or, up: a spring launches it off the top). */
function bakeOut({ dist, H = 60, hop = 26, anti = 90, g = G, up = false, fade = 0, sq = 0.16, rot = 0 }) {
  const kf = []; const SQ = (s) => { const sy = 1 - sq * s; return [sy, 1 + sq * 0.72 * s]; };
  for (let ms = 0; ms < anti; ms += DT) { const [sy, sx] = SQ(eio(ms / anti)); kf.push({ transform: tf((H * (1 - sy)) / 2, sx, sy) }); }
  const v0 = up ? 0 : -Math.sqrt(2 * g * hop), a = up ? -g * 1.15 : g;
  let tau = 0, ms = anti;
  for (; ; tau += DT / 1000, ms += DT) {
    const y = v0 * tau + 0.5 * a * tau * tau, vel = Math.abs(v0 + a * tau);
    const rec = clamp(tau / 0.05, 0, 1), sy = 1 - sq * (1 - rec) + 0.11 * Math.min(1, vel / 2600) * rec, sx = 1 - (sy - 1) * 0.72;
    const fr = { transform: tf(y, sx, sy, rot * Math.min(1, tau * 3)) };
    if (fade) fr.opacity = f2(1 - clamp((tau * 1000) / fade, 0, 1));
    kf.push(fr);
    if ((!up && y >= dist) || (up && y <= -dist) || tau > 1.6) break;
  }
  return { kf: norm(kf), dur: ms };
}

/** A persistent piece reacts to impacts: damped oscillation on the independent translate/rotate properties (so it never fights a transform track). */
function bakeReact(imps, { ampY = 3, ampR = 0, f = 7.5, lam = 9, len = 640 } = {}) {
  if (!imps.length) return null; const at = Math.min(...imps.map((i) => i.t)), span = Math.max(...imps.map((i) => i.t)) - at + len, kf = [];
  for (let m = 0; m <= span; m += 14) {
    let y = 0, r = 0; for (const k of imps) { const u = (at + m - k.t) / 1000; if (u >= 0) { const e = k.p * Math.exp(-lam * u), s = Math.sin(2 * Math.PI * f * u); y += e * s * ampY; r += e * Math.sin(2 * Math.PI * f * u + 0.7) * ampR; } }
    kf.push({ translate: `0px ${f2(y)}px`, rotate: `${f2(r)}deg` });
  }
  kf[kf.length - 1] = { translate: "0px 0px", rotate: "0deg" }; return { at, dur: span, kf: norm(kf) };
}
/** A resting piece gets knocked: hop up with gravity, a smaller second bounce. imps: [{t, A}] (A in px). */
function bakeHops(imps, { Th = 0.15 } = {}) {
  if (!imps.length) return null; const at = Math.min(...imps.map((i) => i.t)), span = Math.max(...imps.map((i) => i.t)) - at + Th * 1700 + 30, kf = [];
  const hop = (u, A) => { if (u < 0) return 0; if (u < Th) return A * 4 * (u / Th) * (1 - u / Th); const w = Th * 0.7, q = (u - Th) / w; return q < 1 ? A * 0.3 * 4 * q * (1 - q) : 0; };
  for (let m = 0; m <= span; m += DT) { let y = 0; for (const k of imps) y -= hop((at + m - k.t) / 1000, k.A); kf.push({ translate: `0px ${f2(y)}px` }); }
  kf[kf.length - 1] = { translate: "0px 0px" }; return { at, dur: span, kf: norm(kf) };
}
/** Projectile from p0 to p1 over T ms whose apex is Ha px above the higher end. Returns fn(ms) -> {x, y}. */
function arc(p0, p1, Ha, T) {
  const top = Math.min(p0.y, p1.y) - Ha, D0 = Math.max(1, p0.y - top), D1 = p0.y - p1.y;
  const s = (Math.sqrt(2 * D0) + Math.sqrt(2 * Math.max(0, D0 - D1))) / (T / 1000), g = s * s, ta = Math.sqrt((2 * D0) / g), vy = -g * ta;
  return (ms) => { const q = clamp(ms / T, 0, 1), t = (q * T) / 1000; return { x: lerp(p0.x, p1.x, q), y: p0.y + vy * t + 0.5 * g * t * t }; };
}
function sampleFn(dur, fn, step = DT) { const kf = []; for (let m = 0; m < dur; m += step) kf.push(fn(m)); kf.push(fn(dur)); return norm(kf); }
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ── helpers ─────────────────────────────────────────────────────────── */
const T = (label, at, dur, tok, kind) => ({ label, at, end: at + dur, tok, kind });
const hp = (c, name, at) => c.haptic(name, c.rm ? Math.min(at, 100) : at);
const RTL = (el, fn) => el && fn(el);
/** Spring one element live (direct WAAPI), honouring speed and Reduce Motion. */
function spr(el, name, fn, delay = 0) {
  if (!el || S.rm) return null; const sp = SP(name);
  const a = el.animate(sampleSpring(sp, fn), { duration: sp.tail * kk(), delay: delay * kk(), easing: "linear", fill: "both" }); a.onfinish = () => a.cancel(); return a;
}
const popMarker = (opt) => { const m = $(".marker", opt); if (m) spr(m, "pop", (x) => ({ transform: `scale(${lerp(0.3, 1, x)})` })); };

/* ── pieces: what a tray is made of ──────────────────────────────────── */
const isCont = (c) => c.matches(".pcont, [data-group], .wt");
function collect(root) {
  const out = [];
  (function walk(el) { for (const c of el.children) { if (c.matches("[data-prop], .slotbar")) continue; if (isCont(c)) walk(c); else out.push(c); } })(root);
  return out;
}
const weightOf = (el) => el.dataset.w || (el.matches(".navycard, .deal, .slot2") ? "h" : el.matches(".card-flat, .altrow, .board") ? "m" : el.matches(".ledge, .tile-flat, .tile-piece, .pill, .chip2, .tok, .flipcell, .besttag, .odo") ? "l" : "s");
const sortReading = (els, geo) => els.map((el, i) => ({ el, g: geo[i] })).sort((a, b) => Math.round(a.g.y / 8) - Math.round(b.g.y / 8) || a.g.x - b.g.x);

/* ── screens: the trays ──────────────────────────────────────────────── */
const D = dimById, DL = () => D("presence");
const QTB = (pct) => `${iconBack()}<div class="qbar grow"><i style="width:${pct}%"></i></div>`;
const trackToy = (day, { kept = false, caption, all = false } = {}) => {
  const wk = Math.min(4, Math.ceil(day / 5)), first = (wk - 1) * 5 + 1;
  const cells = Array.from({ length: 5 }, (_, i) => { const n = first + i;
    if (n < day && !all) return tile(n, "kept");
    if (all || n === day) return `<span class="flipcell ${kept ? "landed" : ""}"><button class="ledge solid d-sm hue-indigo tile-piece today cv" tabindex="-1" aria-label="Day ${n}, today"><span class="face">${n}</span></button><span class="kp">${tile(n, "kept")}</span></span>`;
    return tile(n, "future"); });
  const pips = Array.from({ length: 4 }, (_, i) => `<i class="${i + 1 < wk ? "done" : i + 1 === wk ? "now" : ""}"></i>`).join("");
  return `<div class="stack g12 pcont"><div class="wt">${cells.join("")}</div><div class="between"><span class="t-caption muted">${caption ?? `Week ${wk} · ${PROGRAM.weeks[wk - 1][0]}`}</span><span class="pips">${pips}</span></div></div>`;
};
const slotHTML = (st, { kept = false } = {}) => `<div class="slot2 ${kept ? "kept" : ""}" data-w="h">${dealtCard(DL(), ACTION)}<div class="keptslot">${keptCard("Kept for today", `Day ${st.day + 1} opens tomorrow.`)}</div><i class="slotbar" data-prop></i></div>`;
const todayHTML = (st) => `<div class="pcont row"><div>${dayNumeral(st.day, PROGRAM.name)}</div>${st.streak ? streakPiece(st.streak) : "<span></span>"}</div>${trackToy(st.day, { kept: st.kept })}${slotHTML(st, { kept: st.kept })}`;
const odoCol = (d) => `<span class="odw"><span class="odc">${d.map((x) => `<span>${x}</span>`).join("")}</span></span>`;
const odoHTML = (n) => { const lap = [...Array(10).keys(), ...Array(10).keys()]; return `<div class="odo" data-w="l" role="img" aria-label="Day ${n}"><span class="odl">Day</span>${odoCol([Math.floor(n / 10)])}${odoCol(lap)}</div>`; };
const celHTML = (st, o = {}) => {
  const wk = o.esc === "week", lead = wk ? D(PROGRAM.primary) : DL(), n = st.day;
  return `<div class="celwrap dim-${lead.id}" data-w="h">${dimTile(lead, wk ? 168 : 180)}</div>${odoHTML(n)}
    <div class="stack g4 center" data-w="s"><div class="t-display">${wk ? "Week 1 complete" : "Another day kept"}</div><div class="t-body muted">${wk ? `${PROGRAM.name}, one week deeper.` : "That's one more day of showing up for them."}</div></div>
    ${trackToy(n, { all: wk })}
    <div class="stack g12 pcont center"><span class="t-overline muted">How did that feel?</span><div class="wrap" data-group style="justify-content:center">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`;
};
const profileHTML = (st) => {
  const who = `<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div><span class="propill">Pro</span></div>`;
  return navy(who + statTiles([[st.kept ? "1" : "0", "Actions done"], [String(st.streak || 0), "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(DL(), 26)}<b style="font-size:17px">Presence</b></span>`]])) +
    `<div class="stack g12 pcont"><span class="t-overline muted">Your six dimensions</span><div class="card-flat">${spider(DIMS, 280)}</div></div>`;
};
const SCR = {
  q1: { tbk: "quiz", pct: 20, tb: () => QTB(20), cta: { label: "Continue", hue: "indigo", disabled: true }, html: () => `<div class="t-heading">What is your living situation?</div><div class="stack" data-group>${option("Together")}${option("Long distance relationship")}${option("Living apart")}</div>` },
  q2: { tbk: "quiz", pct: 45, tb: () => QTB(45), cta: { label: "Continue", hue: "indigo", disabled: true }, html: () => `<div class="stack"><div class="t-heading">Which of these do you want more of?</div><div class="t-caption muted">Choose all that apply.</div></div><div class="stack" data-group="many">${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}${option("Feeling appreciated", false, "check")}</div>` },
  scores: { tbk: "quiz", pct: 100, tb: () => QTB(100), cta: { label: "See your program", hue: "indigo" }, bars: true,
    html: () => { const low = [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id);
      return `<div class="stack"><div class="t-display">Here's what we found</div><div class="t-body muted">Here is how you scored on the six things good partners do.</div></div><div class="card-flat stack g12"><div class="between"><span class="t-overline muted">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores">${scoreRows(low)}</div></div>`; } },
  program: { tbk: "back", tb: () => iconBack(), cta: { label: "Choose this program", hue: "indigo" },
    html: () => `<div class="stack"><div class="t-display">Your program</div><div class="t-body muted">Built around Presence and Initiative, your two lowest.</div></div>${navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(D("presence"), 30)}${tokenX(D("initiative"), 30)}</div><div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div>`, "hero")}<div class="stack g12 pcont"><span class="t-overline muted">Or start with</span>${altRow()}</div>` },
  bridge: { tbk: "back", tb: () => iconBack(), cta: { label: "Commit to day 1", hue: "indigo" }, deal: true, cls: "",
    html: (st) => `<div class="t-display">One action a day. Starting now.</div>${trackToy(1, { caption: "Week 1 of 4" })}<div class="slot2" data-w="h">${dealtCard(DL(), ACTION)}<i class="slotbar" data-prop></i></div>` },
  today: { tabs: "today", cta: (st, v) => (st.kept ? { label: "Kept for today", hue: "green", disabled: true, hint: "" } : { label: "Mark as done", hue: "green", hint: v === "A" ? "Hold to charge, or just tap" : "" }), html: todayHTML },
  cel: { cls: "mid", cta: { label: "Continue", hue: "indigo" }, custom: "cel", html: celHTML },
  profile: { tabs: "profile", html: profileHTML },
};
const ctaOf = (scr, st, v) => (typeof scr.cta === "function" ? scr.cta(st, v) : scr.cta);
const PREV = { q2: "q1", scores: "q2", program: "scores", bridge: "program" };

/* ── the Stage: one phone, persistent chrome, a tray of pieces ─────────────────
 * The top bar, the footer button and the tab bar are persistent pieces: they stay put, are usable the whole time and
 * wobble when something lands near them. The tray is what changes: its pieces hop away and the next tray's pieces drop in. */
const BOLD = { outStag: 36, anti: 90, hop: 26, inStart: 190, inStag: 56, g: G, sq: 1, e: 1, hs: 1, react: 1, slideLag: 34 };
const CALM = { outStag: 24, anti: 60, hop: 10, fade: 220, dist: 130, inStart: 150, inStag: 40, g: G * 0.8, sq: 0.6, e: 0.6, hs: 0.5, inFrom: 90, fadeIn: 90, react: 0.5, slideLag: 20 };
const CHARGE_MS = 1000;

class Stage {
  constructor(host, o = {}) {
    this.host = host; this.v = o.v || "A"; this.V = this.v === "A" ? BOLD : CALM; this.cb = o.cb || {}; this.o = o; this.st = { day: 1, streak: 0, kept: false, ...(o.st || {}) };
    host.innerHTML = `<div class="tbxwrap"><div class="fxphone"><div class="fxphone-in"><div class="shot"><div class="phone tbxp">
      <div class="fsb"><span>9:41</span><span>5G ▮▮▮</span></div><div class="tb"></div><div class="body"></div>
      <div class="foot"><button class="ledge solid r-button btn hue-indigo plunge" data-cta aria-label="Continue"><span class="face t-button"><i class="chg"></i><span class="lblrow"><span class="lbl">Continue</span><span class="cpips" hidden><i></i><i></i><i></i><i></i><i></i></span></span></span></button><span class="t-caption muted center hint"></span></div>
      <div class="tabsx">${tabbar("today")}</div><div class="fxl"></div></div></div></div></div><div class="hapbadge"></div></div>`;
    Object.assign(this, { ph: $(".phone", host), tb: $(".tb", host), body: $(".body", host), foot: $(".foot", host), cta: $("[data-cta]", host), hint: $(".hint", host), tabsx: $(".tabsx", host), fxl: $(".fxl", host) });
    this.clip = null; this.key = null; this.tray = null; this.hold = null; this.committing = false; this.timer = 0; this.oldTray = null;
    this.bind();
  }
  hap(n, at) { this.cb.hap && this.cb.hap(n, at); }
  rel(el) { const r = el.getBoundingClientRect(), p = this.ph.getBoundingClientRect(), k = p.width / 390; return { x: (r.left - p.left) / k, y: (r.top - p.top) / k, w: r.width / k, h: r.height / k, cx: (r.left - p.left + r.width / 2) / k, cy: (r.top - p.top + r.height / 2) / k }; }
  newClip() { const c = new Clip(S.rm ? "snap" : null); c.fin = []; c.skippable = true; c.onHaptic = (n, at) => this.hap(n, at); c.onTick = (T) => this.cb.tick && this.cb.tick(T); return c; }
  skipNow() { if (this.clip && this.clip.live) this.clip.finish(true); }
  /** Play a built clip; at its end the end-state is made permanent (inline) and the animations are dropped. */
  run(c, o = {}) {
    this.clip = c; c.skipHap = o.skipHap || ["success", "launch(1)", "thunk"];
    c.onEnd = (skip) => { c.fin.forEach((f) => f()); c.stop(); c.anims.forEach((a) => a.cancel()); c.anims = []; if (this.oldTray) { this.oldTray.remove(); this.oldTray = null; } this.fxl.replaceChildren(); this.clip = null; o.onEnd && o.onEnd(skip); this.cb.end && this.cb.end(skip); };
    c.mount(); this.cb.clip && this.cb.clip(c, o); c.play(); return c;
  }
  setCta(c) { const b = this.cta; b.classList.remove("hue-indigo", "hue-green", "loading"); b.classList.add("hue-" + (c.hue || "indigo")); b.classList.toggle("disabled", !!c.disabled); $(".lbl", b).textContent = c.label; $(".cpips", b).hidden = true; this.hint.textContent = c.hint || ""; b.setAttribute("aria-label", c.label); }
  applyChrome(scr, o = {}) {
    this.tb.hidden = !scr.tb; if (scr.tb && !o.keepTb) this.tb.innerHTML = scr.tb();
    const cta = ctaOf(scr, this.st, this.v); this.foot.hidden = !cta; if (cta && !o.keepCta) this.setCta(cta);
    this.tabsx.hidden = !scr.tabs; if (scr.tabs) $$(".tab", this.tabsx).forEach((t, i) => t.classList.toggle("on", (i === 0) === (scr.tabs === "today")));
    this.foot.style.paddingBottom = scr.tabs ? "6px" : "";
  }
  make(key, props) { const t = document.createElement("div"); t.className = "tray " + (SCR[key].cls || ""); t.innerHTML = SCR[key].html(this.st, props || {}); return t; }
  /** Instant: render a screen with no motion (a clean start state). */
  mount(key, props = {}) {
    if (this.clip) { this.clip.stop(); this.clip.unmount(); this.clip = null; }
    clearTimeout(this.timer); this.hold && cancelAnimationFrame(this.hold.raf); this.hold = null; this.committing = false;
    this.fxl.replaceChildren(); this.body.replaceChildren(); this.oldTray = null;
    this.key = key; this.applyChrome(SCR[key]); this.tray = this.make(key, props); this.body.append(this.tray);
    $$(".face", this.cta).forEach((f) => (f.style.transform = "")); $(".chg", this.cta).style.transform = ""; this.cta.style.transformOrigin = "";
  }
  reset(key, props = {}, st = {}) { this.st = { day: 1, streak: 0, kept: false, ...(this.o.st || {}), ...st }; this.mount(key, props); }
  ghost(el) { const g = el.cloneNode(true), r = this.rel(el); g.classList.add("ghost"); g.removeAttribute("hidden"); g.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`; this.fxl.append(g); return g; }

  /** Move to another tray. Pieces of the old one hop out, pieces of the new one drop in; the chrome reacts. Input is live from the first frame. */
  go(key, props = {}, o = {}) {
    this.skipNow(); clearTimeout(this.timer);
    const scr = SCR[key], old = SCR[this.key], dir = o.dir || 1, V = this.V, slide = o.kind === "slide", c = this.newClip();
    const oldTray = this.tray; this.oldTray = oldTray;
    const oldPcs = collect(oldTray), oldGeo = oldPcs.map((e) => this.rel(e)), oldTrayRel = this.rel(oldTray);
    const oldCta = old.cta && ctaOf(old, this.st, this.v), oldCtaRel = old.cta ? this.rel(this.cta) : null;
    const gTb = old.tb && !scr.tb ? this.ghost(this.tb) : null, gFoot = old.cta && !scr.cta ? this.ghost(this.foot) : null, gTabs = old.tabs && !scr.tabs ? this.ghost(this.tabsx) : null;
    const sameTb = !!(old.tb && scr.tb && old.tbk === scr.tbk), relabel = !!(old.cta && scr.cta);
    const oldPct = old.pct; this.key = key;
    this.applyChrome(scr, { keepTb: sameTb, keepCta: relabel });
    oldTray.classList.add("out"); const nu = this.make(key, props); this.body.append(nu); this.tray = nu;
    const bodyRel = this.rel(this.body); oldTray.style.top = oldTrayRel.y - bodyRel.y + "px"; oldTray.style.height = oldTrayRel.h + "px";
    const bodyBottom = bodyRel.y + bodyRel.h, nuPcs = collect(nu), nuGeo = nuPcs.map((e) => this.rel(e));

    /* the quiz answer hops into the progress bar */
    let barAt = V.inStart + 220;
    if (o.balls && o.balls.length && sameTb) {
      const bar = $(".qbar", this.tb), fill = $("i", bar), br = this.rel(bar), pct = scr.pct;
      o.balls.forEach((m, i) => {
        const r0 = this.rel(m), ball = document.createElement("div"); ball.className = "ball ghost"; ball.dataset.prop = ""; this.fxl.append(ball);
        const T0 = 430, at = i * 90, p1 = { x: br.x + (br.w * Math.max(oldPct, 8)) / 100 + (br.w * (pct - oldPct)) / 100 * ((i + 1) / o.balls.length) - 8, y: br.cy }, fl = arc({ x: r0.cx, y: r0.cy }, p1, 70, T0);
        const kf = sampleFn(T0 + 90, (ms) => { const q = ms / (T0 + 90), P = fl(Math.min(ms, T0)), s = ms <= T0 ? lerp(1, 0.85, ms / T0) : lerp(0.85, 0.1, (ms - T0) / 90); return { transform: `translate(${f2(P.x - 13)}px,${f2(P.y - 13)}px) rotate(${f2(q * 300)}deg) scale(${f2(s)})`, opacity: ms <= T0 ? 1 : f2(1 - (ms - T0) / 90) }; });
        c.anim(ball, at, T0 + 90, kf, { ease: "linear", decor: true, label: "answer hops into the progress bar", tok: "projectile · apex 70 px · 430 ms" });
        c.event(at, () => (m.style.visibility = "hidden"), () => (m.style.visibility = ""));
        barAt = Math.max(barAt, at + T0 - 40);
      });
    }

    /* out: the old tray's pieces crouch, hop, and fall away (or lean and slide, for a tab switch) */
    const outs = sortReading(oldPcs, oldGeo);
    outs.forEach(({ el, g }, i) => {
      if (slide) { const bk = bakeSlide(-dir, V, i, "out"); c.anim(el, i * V.slideLag, bk.dur, bk.kf, { ease: "linear", label: "old tray: leans and slides off", tok: "inertia lean · stagger " + V.slideLag + " ms" }); return; }
      const dist = V.dist ?? (dir > 0 ? bodyBottom - g.y + 12 : g.y - bodyRel.y + g.h + 12);
      const bk = bakeOut({ dist, H: g.h, hop: V.hop, anti: V.anti, up: dir < 0 && !V.dist, fade: V.fade || 0, sq: weightOf(el) === "s" ? 0.08 : 0.16 });
      c.anim(el, i * V.outStag, bk.dur, bk.kf, { ease: "linear", label: "old tray: crouch, hop, fall away", tok: "gravity · stagger " + V.outStag + " ms" });
    });

    /* chrome that leaves falls away; chrome that arrives pops up; the footer button changes its mind */
    [gTb, gFoot, gTabs].forEach((g, gi) => { if (!g) return; const kids = gi === 0 ? [...g.children] : [g]; kids.forEach((k, i) => { const r = this.rel(k) ; const bk = bakeOut({ dist: gi === 0 ? 160 : 240, H: r.h || 60, hop: 14, anti: 70, up: gi === 0, sq: 0.1 }); c.anim(k, 20 + i * 30, bk.dur, bk.kf, { ease: "linear", decor: true, label: "persistent pieces that leave fall away", tok: "gravity" }); }); });
    const arrive = (el, at, h) => { const bk = bakeDrop(110, "l", { v0: -Math.sqrt(2 * G * 124), H: h }); c.anim(el, at, bk.dur, bk.kf, { ease: "linear", label: "chrome pops up from the floor", tok: "spring-launch" }); };
    if (!old.tabs && scr.tabs) arrive(this.tabsx, V.inStart + 60, 74);
    if (!old.cta && scr.cta) arrive(this.foot, V.inStart + 30, 90);
    if (relabel) {
      const nc = ctaOf(scr, this.st, this.v), at = V.inStart + 20, face = $(".face", this.cta);
      c.event(at, () => this.setCta(nc), () => this.setCta(oldCta));
      c.spring(face, at, "pop", (x) => ({ transform: `scale(${f2(lerp(0.93, 1, x))},${f2(lerp(1.1, 1, x))})` }), { label: "footer button changes its mind", tok: "spring-pop" });
    }
    if (old.tb && scr.tb && !sameTb) [...this.tb.children].forEach((k, i) => { const bk = bakeDrop(-60, "l", { H: 40 }); c.anim(k, V.inStart + i * 40, bk.dur, bk.kf, { ease: "linear", label: "top bar pieces swap in", tok: "gravity" }); });
    if (sameTb && oldPct !== scr.pct) { const fill = $(".qbar i", this.tb); fill.style.width = scr.pct + "%"; c.spring(fill, barAt, "bounce", (x) => ({ width: f2(lerp(oldPct, scr.pct, x)) + "%" }), { label: "progress bar fills", tok: "spring-bounce" }); }

    /* in: custom scene (the celebration), or the generic tray drop in reading order */
    const persist = []; if (scr.cta) persist.push({ el: this.cta, cy: 780, ampY: 3.4 * V.react, ampR: 0.5 * V.react }); if (scr.tb && $(".qbar", this.tb)) persist.push({ el: $(".qbar", this.tb), cy: 92, ampY: 2.6 * V.react });
    if (scr.custom === "cel") addCelebrate(this, c, V.inStart, { v: this.v, esc: props.esc });
    else {
      const imps = [], pcs = []; const ins = sortReading(nuPcs, nuGeo);
      ins.forEach(({ el, g }, j) => {
        const w = weightOf(el), at = V.inStart + j * V.inStag;
        if (slide) { const bk = bakeSlide(dir, V, j, "in"); c.anim(el, at - 80, bk.dur, bk.kf, { ease: "linear", label: "new tray: slides in and settles", tok: "spring-bounce · lean ∝ speed" }); pcs.push({ el, w, cy: g.cy, landT: at + 200, g }); return; }
        if (scr.deal && el.matches(".slot2")) { const r = addDealIn(this, c, at, el, { v: this.v, g }); r.imps.forEach((k) => imps.push({ ...k, el, cy: g.cy, cx: g.cx, p: k.p * V.react })); pcs.push({ el, w, cy: g.cy, landT: r.landT, g }); return; }
        const y0 = V.inFrom ? (dir > 0 ? -V.inFrom : V.inFrom) : dir > 0 ? -(g.y - bodyRel.y + g.h + 12) : bodyBottom - g.y + 12;
        const bo = { H: g.h, g: V.g, sq: V.sq, e: V.e, hs: V.hs, fadeIn: V.fadeIn }; if (dir < 0) bo.v0 = -Math.sqrt(2 * V.g * (y0 + 14));
        const bk = bakeDrop(y0, w, bo);
        c.anim(el, at, bk.dur, bk.kf, { ease: "linear", label: "new tray: drop in, reading order", tok: "gravity · weight classes · stagger " + V.inStag + " ms" });
        bk.imp.forEach((k) => imps.push({ t: at + k.t, p: k.p * V.react, cy: g.cy, cx: g.cx, el, w }));
        pcs.push({ el, w, cy: g.cy, landT: at + (bk.imp[0] ? bk.imp[0].t : 0), g });
      });
      if (!slide) react(this, c, pcs, imps, persist);
      if (scr.bars) { const card = pcs.find((p) => p.el.matches(".card-flat")); const t0 = (card ? card.landT : V.inStart + 300) + 60; $$(".sbar i", nu).forEach((b, i) => { b.style.transformOrigin = "left"; c.spring(b, t0 + i * 70, "bounce", (x) => ({ transform: `scaleX(${f2(Math.max(0, x))})` }), { label: "score bars grow in", tok: "spring-bounce · stagger 70 ms" }); }); }
      if (slide && scr.tabs) { const tab = $$(".tab .tile", this.tabsx)[scr.tabs === "today" ? 0 : 1]; c.spring(tab, V.inStart, "pop", (x) => ({ transform: `scale(${f2(lerp(0.8, 1, x))},${f2(lerp(1.15, 1, x))})` }), { label: "tab piece pops", tok: "spring-pop" }); }
    }
    c.mark("input live", 0, 0, "the new tray and the footer take touches from frame 0");
    this.run(c, { go: key }); return c;
  }

  /* ── input ─────────────────────────────────────────────────────────── */
  bind() {
    const h = this.host, cta = this.cta;
    h.addEventListener("pointerdown", (e) => { const c = this.clip; if (c && c.live && c.skippable && !e.target.closest("[data-cta], .pill, .option, .tab, .iconbtn")) c.finish(true); }, true);
    h.addEventListener("click", (e) => this.onClick(e));
    cta.addEventListener("pointerdown", (e) => this.ctaDown(e));
    cta.addEventListener("pointerup", () => this.ctaUp());
    cta.addEventListener("pointercancel", () => this.cancelHold());
    cta.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && this.commitMode() && !e.repeat) { e.preventDefault(); this.hap("press"); this.fire(0.6, "a11y"); } });
  }
  commitMode() { return this.key === "today" && !this.st.kept && !this.committing && !this.cta.classList.contains("disabled"); }
  onClick(e) {
    const t = e.target, opt = t.closest(".option"), pill = t.closest(".pill"), tab = t.closest(".tab"), back = t.closest(".iconbtn");
    if (opt && this.tray.contains(opt)) return this.onOption(opt);
    if (pill && this.tray.contains(pill)) { $$(".pill", pill.parentElement).forEach((p) => p.classList.toggle("selected", p === pill)); this.hap("select"); return; }
    if (tab && !this.tabsx.hidden) { const to = $$(".tab", this.tabsx).indexOf(tab) === 0 ? "today" : "profile"; if (to !== this.key && (this.key === "today" || this.key === "profile")) this.go(to, {}, { kind: "slide", dir: to === "profile" ? 1 : -1 }); return; }
    if (back && this.tb.contains(back)) { const p = PREV[this.key]; if (p) this.go(p, {}, { dir: -1 }); return; }
    if (t.closest("[data-cta]")) this.onCta();
  }
  onOption(opt) {
    const grp = opt.parentElement;
    if (this.key === "q1") { if (opt.classList.contains("selected")) return; $$(".option", grp).forEach((o) => o.classList.remove("selected")); opt.classList.add("selected"); popMarker(opt); this.hap("select"); this.setEnabled(true); clearTimeout(this.timer); this.timer = setTimeout(() => this.advance(), 350 * kk()); }
    else if (this.key === "q2") { const on = opt.classList.toggle("selected"); if (on) popMarker(opt); this.hap("select"); this.setEnabled($$(".option.selected", grp).length > 0); }
  }
  setEnabled(on) { const was = !this.cta.classList.contains("disabled"); this.cta.classList.toggle("disabled", !on); if (on && !was) spr($(".face", this.cta), "pop", (x) => ({ transform: `scale(${f2(lerp(0.93, 1, x))},${f2(lerp(1.08, 1, x))})` })); }
  advance() { const k = this.key, sel = $$(".option.selected .marker", this.tray); if (k === "q1") this.go("q2", {}, { balls: sel }); else if (k === "q2") this.go("scores", {}, { balls: sel }); }
  onCta() {
    clearTimeout(this.timer); const k = this.key;
    if (k === "q1" || k === "q2") return this.advance();
    if (k === "scores") return this.go("program");
    if (k === "program") return this.go("bridge");
    if (k === "bridge") return this.go("today", {}, {});
    if (k === "cel") { this.st.kept = true; this.st.streak = Math.max(1, this.st.streak); return this.go("today"); }
  }
  ctaDown(e) {
    if (e.button > 0 || this.cta.classList.contains("disabled")) return;
    if (!this.commitMode()) { this.hap(this.key === "bridge" ? "press" : "tap"); return; }
    this.skipNow(); this.hap("press"); try { this.cta.setPointerCapture(e.pointerId); } catch (_) {}
    if (S.rm) { this.hold = { rm: true }; return; }
    this.hold = { t0: performance.now(), c: 0, ticks: 0, raf: 0 };
    if (this.v === "A") this.chargeLoop(); else this.bonkPress();
  }
  ctaUp() { const h = this.hold; if (!h) return; cancelAnimationFrame(h.raf); this.hold = null; this.fire(h.rm ? 0.6 : this.v === "A" ? Math.max(0.15, h.c) : 1); }
  cancelHold() { const h = this.hold; if (!h) return; cancelAnimationFrame(h.raf); this.hold = null; this.chargeVisual(0, 0, true); this.bonkRelease(); }
  chargeLoop() {
    const h = this.hold; if (!h) return; const now = performance.now(); h.c = clamp(((now - h.t0) * S.speed) / CHARGE_MS, 0, 1);
    this.chargeVisual(h.c, now); this.cb.tick && this.cb.tick(h.c * CHARGE_MS);
    while (h.ticks < 5 && h.c >= (h.ticks + 1) * 0.2 - 1e-6) { this.hap(`tick(${h.ticks})`); h.ticks++; }
    if (h.c >= 1) { this.hold = null; return this.fire(1); }
    h.raf = requestAnimationFrame(() => this.chargeLoop());
  }
  /** The plunger: the face sinks past its slab, the charge fills it, the card trembles on its mount (a rigid object, not a screen shake). */
  chargeVisual(c, now, clear) {
    const face = $(".face", this.cta), deal = $(".deal", this.tray); face.style.transition = clear ? "" : "none";
    if (clear) { face.style.transform = ""; $(".chg", this.cta).style.transform = ""; $(".cpips", this.cta).hidden = true; $(".lbl", this.cta).textContent = "Mark as done"; if (deal) deal.style.translate = deal.style.rotate = deal.style.scale = ""; return; }
    face.style.transform = `translateY(${f2(6 + 5 * c)}px) scale(${f2(1 + 0.03 * c)},${f2(1 - 0.04 * c)})`;
    $(".chg", this.cta).style.transform = `scaleX(${f2(c)})`;
    const pips = $$(".cpips i", this.cta), n = Math.floor(c * 5 + 1e-6); $(".cpips", this.cta).hidden = false; pips.forEach((p, i) => p.classList.toggle("on", i < n)); $(".lbl", this.cta).textContent = c >= 1 ? "Max" : `Charge ${Math.round(c * 100)}`;
    if (deal) {
      const A = 0.3 + 1.9 * c, sy = 1 - 0.08 * c, H = deal.getBoundingClientRect().height / (this.ph.getBoundingClientRect().width / 390);
      deal.style.translate = `${f2(A * (Math.sin(now * 0.052 + 1.3) + 0.5 * Math.sin(now * 0.083)))}px ${f2(A * 0.5 * Math.sin(now * 0.067) + (H * 0.08 * c) / 2)}px`;
      deal.style.rotate = `${f2((0.2 + 0.9 * c) * Math.sin(now * 0.044))}deg`; deal.style.scale = `${f2(1 + 0.03 * c)} ${f2(sy)}`;
    }
  }
  bonkPress() { const f = $(".face", this.cta); this.cta.style.transformOrigin = "50% 100%"; this.pressA = this.cta.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.06,.84)" }], { duration: 90 * kk(), easing: EASE.out, fill: "forwards" }); f.style.transition = ""; }
  bonkRelease() { if (this.pressA) { this.pressA.cancel(); this.pressA = null; } this.cta.style.transformOrigin = ""; }
  fire(c, how) {
    if (this.committing) return; this.committing = true; if (this.pressA) { this.pressA.cancel(); this.pressA = null; }
    const deal = $(".deal", this.tray); if (deal) deal.style.translate = deal.style.rotate = deal.style.scale = "";
    $(".chg", this.cta).style.transform = ""; $(".face", this.cta).style.transition = "";
    this.run(this.v === "A" ? plungeClip(this, c, how) : bonkClip(this, how), { skipHap: ["launch", "thunk"], off: this.v === "A" ? (how === "a11y" ? 0 : Math.round(c * CHARGE_MS)) : 150 });
  }
}

/** Slide with inertia: the tray accelerates, pieces lean against it and lag by index. */
function bakeSlide(dirX, V, i, mode) {
  const W = 430, kf = [];
  if (mode === "out") { const T = 280; for (let ms = 0; ms <= T; ms += DT) { const q = ms / T, e = q * q * (3 - 2 * q); kf.push({ transform: tf(0, 1, 1, dirX * -5 * Math.sin(Math.PI * q) * 1.0, dirX * W * e) }); } return { kf: norm(kf), dur: T }; }
  const sp = SP("bounce");
  for (let ms = 0; ms <= sp.tail; ms += DT) { const s = sp.x(ms), r = 1 - s; kf.push({ transform: tf(0, 1, 1, dirX * 7 * r * 0.9, dirX * W * r) }); }
  return { kf: norm(kf), dur: sp.tail };
}

/** Landing reactions: resting pieces hop, persistent pieces wobble. Object physics from the impact, not a shaken screen. */
function react(st, c, pcs, imps, persist) {
  for (const p of pcs) {
    if (p.w === "s") continue; const hs = [];
    for (const k of imps) { if (k.el === p.el || k.t <= p.landT + 20) continue; const dx = Math.abs((k.cx ?? p.g.cx) - p.g.cx), A = (6.5 * k.p) / (1 + (Math.abs(k.cy - p.cy) + 0.4 * dx) / 140); if (A > 0.9) hs.push({ t: k.t + dx / 1.1, A: Math.min(A, 12) }); }
    const b = bakeHops(hs); if (b) c.anim(p.el, b.at, b.dur, b.kf, { ease: "linear", skipRM: true, label: "neighbours hop from the landing", tok: "translate · amp ∝ weight / distance" });
  }
  for (const t of persist) {
    const list = imps.filter((k) => k.p > 0.18).map((k) => ({ t: k.t, p: k.p / (1 + Math.abs(k.cy - t.cy) / 320) })), b = bakeReact(list, { ampY: t.ampY, ampR: t.ampR || 0 });
    if (b) c.anim(t.el, b.at, b.dur, b.kf, { ease: "linear", skipRM: true, label: "persistent pieces wobble from landings", tok: "damped 7.5 Hz · object physics, not screen shake" });
  }
}

/* ═══ ITEM 1 · deal-in ═══════════════════════════════════════════════════
 * A: the card pops up out of a slot in the table like toast, overshoots, lands, wobbles on its spring.
 * B: the card is dropped from a short height, squashes on a hit-stop frame, one small bounce.
 * Either way the landing sends out a ripple: the week tiles and the streak piece hop (nearest last), the footer button wobbles. */
function addDealIn(st, c, at, slot, { v, g }) {
  const deal = $(".deal", slot), bar = $(".slotbar", slot), H = g.h, bold = v === "A"; let bk, start;
  if (bold) {
    const g2 = 7200, y0 = H + 8, up = 58; start = at + 150;
    bk = bakeDrop(y0, "h", { v0: -Math.sqrt(2 * g2 * (y0 + up)), g: g2, H, rot0: -7, sq: 1.7, fadeIn: 14 });
    c.event(0, () => slot.classList.add("toast"), () => slot.classList.remove("toast"));
    const tLand = start + bk.imp[0].t;
    c.event(tLand + 16, () => slot.classList.remove("toast"), () => slot.classList.add("toast"));
    const tClose = tLand + 90, span = tClose + 170 - at;
    c.anim(bar, at, span, sampleFn(span, (ms) => { const t = at + ms; if (t < at + 150) { const q = 1 - Math.pow(1 - (t - at) / 150, 3); return { opacity: f2(q), transform: `scaleX(${f2(lerp(0.15, 1, q))})` }; } if (t < tClose) return { opacity: 1, transform: "scaleX(1)" }; const q = eio((t - tClose) / 170); return { opacity: f2(1 - q), transform: `scaleX(${f2(lerp(1, 0.2, q))})` }; }), { ease: "linear", decor: true, label: "slot opens in the table, closes after", tok: "dur-fast 150" });
  } else {
    start = at + 100; bk = bakeDrop(-132, "h", { H, g: G * 0.8, sq: 0.7, e: 0.8, hs: 0.6, rot0: -4, fadeIn: 90 });
  }
  c.anim(deal, start, bk.dur, bk.kf, { ease: "linear", label: bold ? "card pops from the slot, overshoots, lands, wobbles" : "card drops, squashes (hit-stop), settles", tok: bold ? "ballistic · rot -7° to 0 · wobble 4 Hz" : "gravity · squash ×0.7 · hit-stop 26 ms" });
  const imps = bk.imp.map((k) => ({ t: start + k.t, p: k.p * (bold ? 2.4 : 1.2) }));
  if (bk.hs) c.mark("hit-stop on contact", start + bk.imp[0].t, bk.hs, "contact frame held (heavy class)");
  return { imps, landT: start + bk.imp[0].t };
}
function dealClip(st) {
  const c = st.newClip(), tray = st.tray, V = st.V, slot = $(".slot2", tray), sg = st.rel(slot);
  const others = collect(tray).filter((e) => e !== slot).map((el) => { const g = st.rel(el); return { el, w: weightOf(el), cy: g.cy, landT: -1, g }; });
  const r = addDealIn(st, c, 130, slot, { v: st.v, g: sg });
  const imps = r.imps.map((k) => ({ ...k, el: slot, cy: sg.cy, cx: sg.cx, p: k.p * V.react }));
  const persist = [{ el: st.cta, cy: 780, ampY: 3.8 * V.react, ampR: 0.6 * V.react }];
  react(st, c, others, imps, persist);
  c.mark("input live", 0, 0, "the card is pressable from frame 0");
  return c;
}

/* ═══ ITEM 2 · mark-done-commit ═════════════════════════════════════════ */
function commitBits(st) {
  const tray = st.tray, deal = $(".deal", tray), slot = $(".slot2", tray), cell = $(".flipcell", tray), kp = $(".kp", cell), kslot = $(".keptslot", slot);
  const Hd = slot.offsetHeight; slot.classList.add("kept"); const Hk = slot.offsetHeight; slot.classList.remove("kept");
  const tiles = $$(".wt > *", tray).filter((e) => e !== cell);
  const ghostTile = () => { const gh = document.createElement("div"); gh.className = "ghost"; const t = $(".kp .ledge", cell).cloneNode(true); t.style.pointerEvents = "none"; gh.append(t); const r = st.rel(cell); gh.style.width = r.w + "px"; gh.style.height = r.h + "px"; st.fxl.append(gh); return gh; };
  return { tray, deal, slot, cell, kp, kslot, Hd, Hk, tiles, gd: st.rel(deal), gt: st.rel(cell), ghostTile };
}
/** Everything that happens when the tile has landed: the cell turns mint, the slot closes up, the kept card drops in, the button says what happened. */
function commitLanded(st, c, K, tAt, o = {}) {
  const V = st.V;
  c.event(tAt, () => { K.cell.classList.add("landed"); K.slot.classList.add("kept"); st.st.kept = true; st.setCta({ label: "Kept for today", hue: "green", disabled: true }); },
    () => { K.cell.classList.remove("landed"); K.slot.classList.remove("kept"); st.st.kept = false; st.setCta({ label: "Mark as done", hue: "green", hint: st.v === "A" ? "Hold to charge, or just tap" : "" }); });
  c.spring(K.kp, tAt, "pop", (x) => ({ transform: `scale(${f2(lerp(0.7, 1, x))})` }), { label: "kept tile pops into the track", tok: "spring-pop" });
  c.spring(K.slot, tAt, "settle", (x) => ({ height: f2(lerp(K.Hd, K.Hk, x)) + "px" }), { skipRM: true, label: "the slot closes up", tok: "spring-settle" });
  const kb = bakeDrop(-72, "m", { H: K.Hk, g: G * 0.9, sq: V.sq, e: V.e });
  c.anim(K.kslot, tAt + 50, kb.dur, kb.kf, { ease: "linear", label: "kept card drops into the slot", tok: "gravity · weight m" });
  const hops = K.tiles.map((t) => { const g = st.rel(t), dx = Math.abs(g.cx - K.gt.cx); return { t, h: bakeHops([{ t: tAt + dx / 1.0, A: (o.amp || 8) * V.react * (1 - dx / 520) }]) }; });
  hops.forEach(({ t, h }) => h && c.anim(t, h.at, h.dur, h.kf, { ease: "linear", skipRM: true, label: "the week track ripples from the landing", tok: "translate · delay ∝ distance" }));
  const wob = bakeReact([{ t: tAt, p: 0.9 * V.react }], { ampY: 3.6, ampR: 0.5 });
  if (wob) c.anim(st.cta, wob.at, wob.dur, wob.kf, { ease: "linear", skipRM: true, label: "footer button wobbles", tok: "damped 7.5 Hz" });
  c.fin.push(() => { K.slot.style.height = ""; });
  if (st.o.chain) c.event(tAt + 110, () => setTimeout(() => st.key === "today" && st.go("cel"), 0), () => {});
}
/** A · the plunger. Hold charged it; letting go launches the card, which spins up over the track and comes down as the kept tile. */
function plungeClip(st, charge, how) {
  const c = st.newClip(), K = commitBits(st), V = st.V, tL = 72, T = Math.round(lerp(760, 1100, charge)), Ha = lerp(26, 62, charge), turns = charge < 0.5 ? 1 : 2, hs = 70;
  const p0 = { x: K.gd.cx, y: K.gd.cy }, p1 = { x: K.gt.cx, y: K.gt.cy + 2 }, fl = arc(p0, p1, Ha, T), tC = tL + T, ts = (K.gt.w / K.gd.w) * 1.15;
  const sy0 = 1 - 0.08 * charge, face = $(".face", st.cta), d0 = 6 + 5 * charge;
  const kf = [];
  for (let ms = 0; ms < tL; ms += DT) { const q = eio(ms / tL), sy = lerp(sy0, 0.8, q); kf.push({ transform: tf((K.gd.h * (1 - sy)) / 2, 1 + (1 - sy) * 0.7, sy), opacity: 1 }); }
  for (let ms = 0; ms <= T; ms += DT) {
    const q = ms / T, P = fl(ms), r = -turns * 360 * (1 - (1 - q) * (1 - q)), s = q < 0.3 ? 1 : lerp(1, ts, eio((q - 0.3) / 0.62)), st_ = ms < 150 ? lerp(1.18, 1, ms / 150) : 1;
    kf.push({ transform: `translate(${f2(P.x - p0.x)}px,${f2(P.y - p0.y)}px) rotate(${f2(r)}deg) scale(${f2(s / Math.sqrt(st_))},${f2(s * st_)})`, opacity: f2(clamp(1 - (q - 0.55) / 0.22, 0, 1)) });
  }
  kf.push({ transform: REST, opacity: 0 });
  c.anim(K.deal, 0, (kf.length - 1) * DT, norm(kf), { ease: "linear", label: "card: load, launch, spin, come down as the tile", tok: `ballistic · ${Math.round(T)} ms flight · ${turns} spin${turns > 1 ? "s" : ""} · apex ${Math.round(Ha)} px over the track` });
  /* the ghost tile takes over mid-air, lands, is squashed on a held frame, and hands over to the real tile */
  const gh = K.ghostTile(), tw = K.gt.w, th = K.gt.h, gk = [];
  for (let ms = 0; ms <= T; ms += DT) { const q = ms / T, P = fl(ms), r = -turns * 360 * (1 - (1 - q) * (1 - q)); gk.push({ transform: `translate(${f2(P.x - tw / 2)}px,${f2(P.y - th / 2)}px) rotate(${f2(r)}deg) scale(${f2(lerp(0.55, 1, eio((q - 0.3) / 0.5)))})`, opacity: f2(clamp((q - 0.5) / 0.2, 0, 1)) }); }
  for (let ms = 0; ms <= hs; ms += DT) gk.push({ transform: `translate(${f2(p1.x - tw / 2)}px,${f2(p1.y - th / 2 + (th * (1 - 0.62)) / 2)}px) scale(1.32,.62)`, opacity: 1 });
  gk.push({ transform: `translate(${f2(p1.x - tw / 2)}px,${f2(p1.y - th / 2)}px)`, opacity: 0 });
  c.anim(gh, tL, T + hs + DT, norm(gk), { ease: "linear", decor: true, label: "kept tile appears mid-air, lands (hit-stop 70 ms)", tok: "squash 1.32 × 0.62 on the contact frame" });
  c.mark("hit-stop on contact", tL + T, hs, "contact frame held");
  /* the button: lets go with a spring; shows the write */
  c.spring(face, tL - 20, "bounce", (x) => ({ transform: `translateY(${f2(lerp(d0, 0, x))}px) scale(${f2(lerp(1 + 0.03 * charge, 1, x))},${f2(lerp(1 - 0.04 * charge, 1, x))})` }), { skipRM: true, label: "button springs back up", tok: "spring-bounce" });
  c.event(tL + 150, () => st.cta.classList.add("loading"), () => st.cta.classList.remove("loading"));
  hp(c, "launch", tL); hp(c, "thunk", tC);
  commitLanded(st, c, K, tC + hs, { amp: 9 });
  c.fin.push(() => { st.cta.classList.remove("loading"); });
  c.mark("input live", 0, 0, "a tap skips to the end");
  return c;
}
/** B · the bonk. One chunky press, a huge squash; the footer piece hops into the table, the card jumps, is flattened, and coughs the tile out like a coin. */
function bonkClip(st, how) {
  const c = st.newClip(), K = commitBits(st), V = st.V, cta = st.cta, face = $(".face", cta);
  const tB = 110, hs = 54, tSwap = tB + 70 + 70 + hs / 2, T = 520, tL = tSwap, tC = tL + T, hsT = 50;
  const g = st.rel(cta), H = g.h;
  /* the footer piece: stretches, hops 10 px, comes down squashed, jellies to rest */
  const kc = []; for (let ms = 0; ms <= 60; ms += DT) { const q = eio(ms / 60); kc.push({ transform: tf(lerp(0, -12, q), 1 + lerp(0.06, -0.1, q), lerp(0.84, 1.26, q)) }); }
  for (let ms = DT; ms <= 70; ms += DT) { const q = eio(ms / 70); kc.push({ transform: tf(lerp(-12, 0, q), lerp(0.9, 1.12, q), lerp(1.26, 0.86, q)) }); }
  const jp = SP("jelly"); for (let ms = DT; ms <= jp.tail; ms += DT) { const x = jp.x(ms); kc.push({ transform: tf(0, lerp(1.12, 1, x), lerp(0.86, 1, x)) }); }
  kc.push({ transform: REST }); cta.style.transformOrigin = "50% 100%";
  c.anim(cta, 0, (kc.length - 1) * DT, norm(kc), { ease: "linear", skipRM: true, label: "button: stretch, hop, slam, jelly", tok: "squash 0.84 → 1.26 → 0.86" });
  c.fin.push(() => { cta.style.transformOrigin = ""; });
  /* bonk ring on the table */
  const ring = document.createElement("i"); ring.className = "shock dim-presence"; ring.dataset.prop = ""; ring.style.cssText = "width:200px;height:200px;border-color:var(--green-ledge)"; st.fxl.append(ring);
  c.anim(ring, 70, 420, sampleFn(420, (ms) => { const q = ms / 420, e = 1 - Math.pow(1 - q, 3); return { transform: `translate(${f2(g.cx - 100)}px,${f2(g.y - 100 + 2)}px) scale(${f2(lerp(0.2, 1.5, e))},${f2(lerp(0.2, 1.5, e) * 0.3)})`, opacity: f2(0.85 * (1 - q)) }; }), { ease: "linear", decor: true, label: "bonk ring on the table", tok: "scale 0.2 → 1.5 · 420 ms" });
  hp(c, "launch", 70);
  c.mark("hit-stop on the bonk", 60, hs + 50, "contact frame held, then the tray jolts");
  /* the card: jolts up, lands flattened on a held frame; at the bottom of the squash it swaps for the kept card */
  const kd = []; const Hh = K.gd.h;
  for (let ms = 0; ms < tB; ms += DT) kd.push({ transform: REST, opacity: 1 });
  for (let ms = 0; ms < 72; ms += DT) { const q = eio(ms / 72); kd.push({ transform: tf(-16 * q, 1 - 0.03 * q, 1 + 0.05 * q, -1.6 * q), opacity: 1 }); }
  for (let ms = 0; ms < 72; ms += DT) { const q = ms / 72, e = q * q; kd.push({ transform: tf(-16 * (1 - e) + (Hh * (1 - lerp(1.05, 1, e))) / 2, 1, lerp(1.05, 1, e), -1.6 * (1 - e)), opacity: 1 }); }
  for (let ms = 0; ms <= hs; ms += DT) kd.push({ transform: tf((Hh * (1 - 0.74)) / 2, 1.09, 0.74), opacity: 1 });
  kd.push({ transform: REST, opacity: 0 });
  c.anim(K.deal, 0, (kd.length - 1) * DT, norm(kd), { ease: "linear", label: "card: jolts, is flattened, swaps for the kept card at the bottom of the squash", tok: "squash 1.18 × 0.74 · hit-stop 54 ms" });
  /* a coin of a tile pops out of the card and arcs onto the track */
  const gh = K.ghostTile(), tw = K.gt.w, th = K.gt.h, p0 = { x: K.gd.cx, y: K.gd.y + 24 }, p1 = { x: K.gt.cx, y: K.gt.cy + 2 }, fl = arc(p0, p1, 74, T), gk = [];
  for (let ms = 0; ms <= T; ms += DT) { const q = ms / T, P = fl(ms); gk.push({ transform: `translate(${f2(P.x - tw / 2)}px,${f2(P.y - th / 2)}px) rotate(${f2(q * 540)}deg) scale(${f2(lerp(0.35, 1, 1 - Math.pow(1 - Math.min(1, q * 2.2), 2)))})`, opacity: 1 }); }
  for (let ms = 0; ms <= hsT; ms += DT) gk.push({ transform: `translate(${f2(p1.x - tw / 2)}px,${f2(p1.y - th / 2 + (th * 0.38) / 2)}px) scale(1.3,.62)`, opacity: 1 });
  gk.push({ transform: `translate(${f2(p1.x - tw / 2)}px,${f2(p1.y - th / 2)}px)`, opacity: 0 });
  c.anim(gh, tL, T + hsT + DT, norm(gk), { ease: "linear", decor: true, label: "tile pops out like a coin, arcs, lands (hit-stop 50 ms)", tok: "projectile · apex 74 px · 520 ms · one and a half spins" });
  c.mark("hit-stop on contact", tC, hsT, "contact frame held");
  hp(c, "thunk", tC);
  /* the tray jolts: neighbours hop at the bonk */
  K.tiles.concat([K.cell]).forEach((t) => { const gt = st.rel(t), dx = Math.abs(gt.cx - g.cx), b = bakeHops([{ t: tB + dx / 1.2, A: 7 * V.react * (1 - dx / 600) }]); b && c.anim(t, b.at, b.dur, b.kf, { ease: "linear", skipRM: true, label: "the tray jolts: tiles hop from the bonk", tok: "translate · delay ∝ distance" }); });
  const sj = $(".streak", K.tray); if (sj) { const b = bakeHops([{ t: tB + 40, A: 6 }]); c.anim(sj, b.at, b.dur, b.kf, { ease: "linear", skipRM: true, label: "the tray jolts: tiles hop from the bonk" }); }
  /* swap at the bottom of the squash: the kept card replaces the dealt card (state flips here; the tile lands later) */
  c.event(tSwap, () => { K.slot.classList.add("kept"); }, () => K.slot.classList.remove("kept"));
  c.spring(K.slot, tSwap, "settle", (x) => ({ height: f2(lerp(K.Hd, K.Hk, x)) + "px" }), { skipRM: true, label: "the slot closes up", tok: "spring-settle" });
  c.spring(K.kslot, tSwap, "pop", (x) => ({ transform: `scale(${f2(lerp(0.7, 1, x))},${f2(lerp(1.14, 1, x))})` }), { label: "kept card pops in", tok: "spring-pop" });
  c.event(tC + hsT, () => { K.cell.classList.add("landed"); st.st.kept = true; st.setCta({ label: "Kept for today", hue: "green", disabled: true }); }, () => { K.cell.classList.remove("landed"); st.st.kept = false; st.setCta({ label: "Mark as done", hue: "green" }); });
  c.spring(K.kp, tC + hsT, "pop", (x) => ({ transform: `scale(${f2(lerp(0.7, 1, x))})` }), { label: "kept tile pops into the track", tok: "spring-pop" });
  const wob = bakeReact([{ t: tB, p: 0.6 }, { t: tC + hsT, p: 0.8 }], { ampY: 3.4, ampR: 0.5 }); wob && c.anim(cta, wob.at, wob.dur, wob.kf, { ease: "linear", skipRM: true, label: "footer button wobbles", tok: "damped 7.5 Hz" });
  c.fin.push(() => { K.slot.style.height = ""; });
  if (st.o.chain) c.event(tC + hsT + 110, () => setTimeout(() => st.key === "today" && st.go("cel"), 0), () => {});
  c.mark("input live", 0, 0, "a tap skips to the end");
  return c;
}

/* ═══ ITEM 3 · celebrate-action ══════════════════════════════════════════
 * The tile falls from the sky onto the paper (shadow grows), lands with a giant squash on a held frame, a shockwave ring runs along the
 * floor and knocks the pieces already there, the figure shapes burst out as confetti with gravity that bounces on the floor of the frame,
 * rests and clears; the day numeral rolls like an odometer; the reflection pills drop in like tokens. Build, then rest. */
function bakeConfetti(i, n, o) {
  const r = rng(11 + i * 97), ang = lerp(o.a0, o.a1, r()) * (Math.PI / 180), sp = lerp(o.s0, o.s1, r()), size = Math.round(lerp(9, 17, r())), shapes = ["c", "q", "r", "q", "c"];
  let x = o.x, y = o.y, vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp, w = (r() - 0.5) * 1000, rot = r() * 360, rest = false; const kf = [], g = o.g, dt = 0.008, pal = o.pal;
  const clearAt = o.clear + (i / n) * o.stag;
  for (let t = 0, k = 0; t <= clearAt + 140; t += dt * 1000, k++) {
    if (!rest) {
      vy += g * dt; x += vx * dt; y += vy * dt; rot += w * dt;
      if (x < 12 || x > 378) { x = clamp(x, 12, 378); vx = -vx * 0.6; }
      if (y > o.floor - size / 2) { y = o.floor - size / 2; if (vy > 0) { vy = -vy * o.e; vx *= 0.78; w *= 0.6; if (Math.abs(vy) < 90) { vy = 0; rest = true; vx = 0; w = 0; } } }
    }
    if (k % 2 === 0) { const sc = t < clearAt ? 1 : clamp(1 - (t - clearAt) / 140, 0, 1); kf.push({ transform: `translate(${f2(x - size / 2)}px,${f2(y - size / 2)}px) rotate(${f2(rot)}deg) scale(${f2(sc)})` }); }
  }
  return { kf: norm(kf), dur: (kf.length - 1) * 16, size, shape: shapes[Math.floor(r() * shapes.length)], col: pal[Math.floor(r() * pal.length)] };
}
function addCelebrate(st, c, t0, { v, esc }) {
  const tray = st.tray, bold = v === "A", wk = esc === "week", V = st.V, n = st.st.day;
  const wrap = $(".celwrap", tray), odo = $(".odo", tray), col = $$(".odc", odo)[1], title = $("[data-w='s']", tray), track = $(".pcont .wt", tray).parentElement, tiles = $$(".wt > *", tray);
  const cells = $$(".flipcell", tray), pills = $$(".pill", tray), over = $(".t-overline", tray), tr = st.rel(tray), gw = st.rel(wrap), gtile = st.rel($(".dtile", wrap)), go_ = st.rel(odo), gti = st.rel(title);
  const B = bold ? { g: 11000, sq: 1.3, hs: 1.6, delay: 140, rot: -6 } : { g: 9000, sq: 0.8, hs: 0.5, delay: 90, rot: -3 };
  /* the scene is already on the table: the week track, waiting. It appears under the paper fade. */
  c.anim(track, t0, 120, [{ opacity: 0 }, { opacity: 1 }], { ease: EASE.out, label: "scene is set: the track waits on the table", tok: "dur-fast" });
  /* the tile falls; its shadow grows on the floor as it comes */
  const y0 = -(gw.y + gw.h + 14), bk = bakeDrop(y0, "h", { H: gw.h, g: B.g, sq: B.sq, hs: B.hs, rot0: B.rot }), tStart = t0 + B.delay, tI = tStart + bk.imp[0].t, tE = tI + bk.hs;
  c.anim(wrap, tStart, bk.dur, bk.kf, { ease: "linear", label: "tile falls and lands: giant squash", tok: `gravity ${B.g} px/s² · squash ×${B.sq} · rot ${B.rot}° to 0` });
  const sh = document.createElement("i"); sh.className = "tshadow"; sh.dataset.prop = ""; sh.style.cssText = `left:${gtile.cx - tr.x - 60}px;top:${gtile.y + gtile.h - tr.y - 12}px;z-index:0;margin:0`; tray.prepend(sh); wrap.style.zIndex = 1;
  c.anim(sh, tStart, bk.dur, bk.kf.map((f, i) => { const h = Math.max(0, -bk.ys[i]), s = 1 / (1 + h / 240), m = (i / (bk.kf.length - 1)) * bk.dur; return { transform: `scale(${f2(s * 1.1)},${f2(s)})`, opacity: f2(0.34 * s * clamp(1 - Math.max(0, m - bk.imp[0].t) / 280, 0, 1)) }; }), { ease: "linear", decor: true, label: "tile falls and lands: giant squash" });
  c.fin.push(() => sh.remove());
  c.mark("hit-stop on contact", tI, bk.hs, "contact frame held (squash 0.56 × 1.4)");
  /* shockwave ring(s) along the floor, in the tile's figure colour */
  const rings = bold ? (wk ? 3 : 2) : 1;
  for (let i = 0; i < rings; i++) {
    const ring = document.createElement("i"); ring.className = `shock dim-${wk ? PROGRAM.primary : "presence"}`; ring.dataset.prop = ""; ring.style.cssText = `width:200px;height:200px;${i === 1 ? "border-color:var(--d-face);" : ""}`; st.fxl.append(ring);
    const R = [bold ? 2.6 : 1.9, 1.9, 1.4][i], dly = i * 100, cx = gtile.cx, cy = gtile.y + gtile.h - 4;
    c.anim(ring, tE + dly, 560, sampleFn(560, (ms) => { const q = ms / 560, e = 1 - Math.pow(1 - q, 3), s = lerp(0.25, R, e); return { transform: `translate(${f2(cx - 100)}px,${f2(cy - 100)}px) scale(${f2(s)},${f2(s * 0.34)})`, opacity: f2(0.85 * (1 - q)) }; }), { ease: "linear", decor: true, label: "shockwave ring runs along the floor", tok: `scale 0.25 → ${R} · 560 ms` });
  }
  hp(c, "success", tE);
  /* what is already on the table is knocked: tiles hop outward from the landing, the footer button wobbles */
  const amp = bold ? 11 : 5.5;
  tiles.forEach((t) => { const g = st.rel(t), dx = Math.abs(g.cx - gtile.cx), b = bakeHops([{ t: tE + 20 + dx / 1.1, A: amp * (1 - dx / 700) }]); b && c.anim(t, b.at, b.dur, b.kf, { ease: "linear", skipRM: true, label: "shockwave knocks the pieces already there", tok: "translate · delay ∝ distance" }); });
  const wob = bakeReact([{ t: tE, p: bold ? 1 : 0.5 }], { ampY: 4.6, ampR: 0.8, lam: 8 }); wob && c.anim(st.cta, wob.at, wob.dur, wob.kf, { ease: "linear", skipRM: true, label: "footer button wobbles", tok: "damped 7.5 Hz · object physics" });
  /* today's tile on the track is kept (mint); a week turns all five over like dominoes */
  const flipAt = tE + (bold ? 330 : 250);
  cells.forEach((cell, i) => { const ti = flipAt + (wk ? i * 100 : 0); c.event(ti, () => cell.classList.add("landed"), () => cell.classList.remove("landed")); c.spring($(".kp", cell), ti, "pop", (x) => ({ transform: `scale(${f2(lerp(0.7, 1, x))})` }), { label: wk ? "five tiles turn mint, domino" : "today's tile turns mint", tok: "spring-pop" }); hp(c, wk ? `tick(${i})` : "tap", ti); });
  /* confetti: the dimension's figure shapes, gravity and a floor */
  const N = bold ? (wk ? 46 : 30) : 12, floor = st.rel(st.body).y + st.rel(st.body).h - 6, lead = wk ? D(PROGRAM.primary) : DL(), pal = ["var(--d-figure)", "var(--d-figure)", "var(--d-face)", "var(--green-face)", "var(--indigo-face)"];
  for (let i = 0; i < N; i++) {
    const cf = bakeConfetti(i, N, bold ? { a0: -168, a1: -12, s0: 520, s1: 1300, g: 2500, e: 0.46, x: gtile.cx, y: gtile.cy, floor, pal, clear: 1260, stag: 260 } : { a0: -135, a1: -45, s0: 340, s1: 720, g: 2300, e: 0.3, x: gtile.cx, y: gtile.cy, floor, pal, clear: 760, stag: 200 });
    const el = document.createElement("i"); el.className = `cf ${cf.shape} dim-${lead.id}`; el.dataset.prop = ""; el.style.cssText = `width:${cf.size}px;height:${cf.size}px;background:${cf.col};${cf.shape === "r" ? `color:${cf.col};border-color:${cf.col};` : ""}`; st.fxl.append(el);
    c.anim(el, tE, cf.dur, cf.kf, { ease: "linear", decor: true, label: "figure shapes burst, bounce on the floor, rest, clear", tok: `${N} pieces · precomputed trajectories · g 2500` });
  }
  /* odometer pill: dropped as a token, then the ones wheel rolls a lap and lands */
  const tOdo = tE + (bold ? 190 : 150), ob = bakeDrop(-(bold ? 150 : 90), "l", { H: go_.h, g: G * 0.9, fadeIn: 60, e: V.e }), tLand = tOdo + ob.imp[0].t, ones = n % 10, iS = (ones + 9) % 10, iE = bold ? 10 + ones : iS + 1;
  c.anim(odo, tOdo, ob.dur, ob.kf, { ease: "linear", label: "day token drops in", tok: "gravity · weight l" });
  col.style.transform = `translateY(${-iS * 42}px)`; c.fin.push(() => (col.style.transform = `translateY(${-iE * 42}px)`));
  const tRoll = tLand + 60; c.spring(col, tRoll, "roll", (x) => ({ transform: `translateY(${f2(-lerp(iS, iE, x) * 42)}px)` }), { label: "day numeral rolls like an odometer", tok: `spring · ${iE - iS} digits · 700 ms` });
  (bold ? [110, 250, 410, 590] : [150]).forEach((d, i) => hp(c, `tick(${i})`, tRoll + d));
  /* the sign and the line, then the reflection pills as tokens */
  const tT = tE + (bold ? 600 : 360), tb = bakeDrop(-26, "s", { H: gti.h, g: G * 0.7, fadeIn: 140 });
  c.anim(title, tT, tb.dur, tb.kf, { ease: "linear", label: "title and line settle", tok: "gravity · sign class (no wobble)" });
  const tP = tE + (bold ? 900 : 640), ov = bakeDrop(-40, "s", { H: 16, fadeIn: 120, g: G * 0.7 }); c.anim(over, tP - 60, ov.dur, ov.kf, { ease: "linear", label: "title and line settle", tok: "gravity · sign class (no wobble)" });
  pills.forEach((p, i) => { const g = st.rel(p), pb = bakeDrop(-(bold ? 170 : 90), "l", { H: g.h, g: G * 0.9, fadeIn: 60, e: V.e }); c.anim(p, tP + i * (bold ? 95 : 70), pb.dur, pb.kf, { ease: "linear", label: "reflection pills drop in like tokens", tok: "gravity · weight l · stagger " + (bold ? 95 : 70) + " ms" }); });
  c.mark("settled", tE + (bold ? 1700 : 1000), 0, bold ? "≈ 2.2 s from T0" : "≈ 1.4 s from T0");
  c.mark("input live: Continue and the pills are pressable from frame 0", 0, 0, "tap anywhere else to skip");
}

/* ═══ the page: cards, strips, sections ═════════════════════════════════ */
const shiftTl = (tl, d) => ({ total: tl.total + d, beats: tl.beats.map((b) => ({ ...b, at: b.at + d, end: b.end + d })), haps: tl.haps.map((h) => ({ ...h, at: h.at + d })) });
const mergeTl = (a, b) => ({ total: Math.max(a.total, b.total), beats: [...a.beats, ...b.beats].sort((x, y) => x.at - y.at || x.end - y.end), haps: [...a.haps, ...b.haps] });
const mk = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };

class VCard {
  constructor(item, vr) {
    this.item = item; this.vr = vr; this.off = 0; this.played = false; this.opt = { ...(item.opt || {}) };
    const el = (this.el = document.createElement("article")); el.className = "panel tbxcard"; el.id = `tb-${item.id}-${vr.v}`;
    el.innerHTML = `<header><h3>${vr.name}<small class="${vr.v === "A" ? "bold" : ""}">${vr.tag}</small></h3><button class="fxrp" data-rp>${icon("retry")}${item.replayLabel || "Replay"}</button></header>
      <div class="tbxctl"></div><div class="host"></div><div class="strip tbxstrip"></div>
      <div class="tbxnote"><span><b>Says:</b> ${vr.says}</span><span><b>RN build:</b> ${vr.rn}</span></div>`;
    this.strip = new Strip($(".strip", el), this);
    this.st = new Stage($(".host", el), { v: vr.v, chain: !!item.chain, st: item.st, cb: {
      hap: (n, at) => this.hap(n, at), tick: (T) => this.strip.set(T + this.off),
      clip: (c, o) => { this.off = o.off || 0; if (item.stripOnClip) this.strip.render(item.stripOnClip(this, c, o), false); }, end: () => item.onEnd && item.onEnd(this) } });
    this.renderCtl();
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-rp]")) return this.replay();
      const b = e.target.closest("[data-opt]"); if (b) { this.opt[b.dataset.opt] = b.dataset.val; this.renderCtl(); this.setup(); }
      if (e.target.closest("[data-restart]")) this.setup();
    });
  }
  renderCtl() { const it = this.item, ctl = $(".tbxctl", this.el); ctl.innerHTML = (it.opts || []).map((g) => `<span class="hint">${g.label}</span>` + g.choices.map(([v, l]) => `<button class="fxsmall ${this.opt[g.id] === v ? "on" : ""}" data-opt="${g.id}" data-val="${v}">${l}</button>`).join("")).join("") + (it.ctlExtra ? it.ctlExtra(this) : ""); }
  hap(name, at) { const b = $(".hapbadge", this.el), s = document.createElement("span"); s.textContent = name; b.appendChild(s); setTimeout(() => s.remove(), 950); this.strip.flash(name, at == null ? null : at + this.off); }
  setup() { this.off = 0; this.item.setup(this); this.played = false; }
  replay() { this.played = true; $(".hapbadge", this.el).innerHTML = ""; this.item.play(this); }
  /** Build the clip without running it, for the strip; then put the stage back. */
  dry(build) { const c = build(); const tl = c.timeline(); return tl; }
}

/* ── the four items ────────────────────────────────────────────────── */
const HOLD_TL = (off) => {
  const beats = [T("hold: the face sinks past its slab, the charge fills the button", 0, off, "press-depth 6 → 11 px · charge read: pips + number"), T("card squashes under the charge and trembles on its mount", 0, off, "tremble ≤ 2.2 px · rigid, text moves with the card"), T("button: charge read", 0, off, "5 pips · 'Charge 60' · 'Max'")];
  const haps = [{ name: "press", at: 0 }]; for (let i = 0; i < 5; i++) if (200 * (i + 1) <= off + 1) haps.push({ name: `tick(${i})`, at: 200 * (i + 1) });
  return { total: off, beats, haps };
};
const BONK_TL = () => ({ total: 150, beats: [T("finger down: footer piece squashes, face sinks", 0, 90, "scale 1.06 × 0.84 · 90 ms ease-out"), T("finger held (never earlier than 60 ms)", 90, 60, "hold-press-min", "wait")], haps: [{ name: "press", at: 0 }] });

const ITEMS = [
  { id: "deal-in", sec: "deal", title: "deal-in", sub: "the day's card arrives on Today", st: { day: 7, streak: 4 }, autoplay: true,
    say: "This is yours today, and it is a physical thing: it has weight, it lands, and the table around it feels the landing. Silent (arrivals carry no haptic), skippable by touch, no idle loop. The only after-life is a one-off boop when you poke it.",
    variants: [
      { v: "A", name: "Toaster", tag: "Bold", says: "The table opens a slot and your card pops out of it, overshoots, lands heavy, rocks on its spring. The week tiles hop outward from the landing, the streak piece hops, the footer button wobbles.", rn: "A masked View (overflow hidden) + an absolute slot bar. The card is one Animated.View with a baked keyframe array (withSequence of withTiming segments, or one shared progress mapped through a precomputed table in a worklet). 7 neighbour tiles each get a delayed withSequence hop. About 10 animated views, no Skia." },
      { v: "B", name: "Drop", tag: "Restrained", says: "The card is dropped from a short height, squashes flat on a held contact frame, one small bounce. The ripple is smaller; the footer button barely stirs. This is the daily version.", rn: "One shared value for fall (Gravity as withTiming + Easing.in(quad), then a bounce table), a scale pair for squash. Same neighbour hops at half amplitude. Cheapest option: 1 card view + 6 small hops." } ],
    pick: "<b>Pick: B for the daily deal, A reserved for the bridge (day 1) only.</b> Opening the app is the most frequent event in the product, so it must be the quietest (catalogue rule). A is the signature: the first card you are ever dealt gets the toaster, every later day gets the drop. Both keep the same neighbours reacting, so the room feels the same.",
    setup(card) { card.st.reset("today"); card.strip.render(card.dry(() => dealClip(card.st)), false); card.st.reset("today"); },
    play(card) { card.st.reset("today"); const c = dealClip(card.st); card.strip.render(c.timeline(), false); card.st.run(c, { skipHap: [] }); } },

  { id: "mark-done-commit", sec: "commit", title: "mark-done-commit", sub: "the once-a-day commit on “Mark as done”", st: { day: 7, streak: 4 }, replayLabel: "Replay (auto-hold)", interactive: true, autoplay: true,
    say: "I am writing this day down, and it costs a little effort to do so. Input is accepted on the press frame (the <code>press</code> haptic fires at touch-down), the write begins on release, and a tap skips to the end. A hold is a bonus, never a gate: a quick tap commits with the small launch, and VoiceOver's activate fires it at medium charge.",
    variants: [
      { v: "A", name: "Plunger", tag: "Bold · hold", says: "Press and hold: the button sinks deeper than its slab, the card trembles and squashes, a rising <code>tick</code> ladder plays and the button reads out the charge. Let go and the card launches, spins over the track and comes down as the kept tile (hit-stop on contact, squash). Hold to full and it fires itself.", rn: "Pressable onPressIn starts a withTiming(1, 1000) charge; ticks via runOnJS at 20% steps; onPressOut(charge) launches. A11y: <code>accessibilityActions=[activate]</code> fires at 0.6 with no hold. Launch is a precomputed arc (a worklet sampling a quadratic) driving translate, rotate and scale on one card; the ghost tile is the real tile view cross-faded. No Skia." },
      { v: "B", name: "Bonk", tag: "Restrained · single press", says: "One chunky press: the button flattens (huge squash), hops, and slams the table. The card jumps, is flattened on a held frame, swaps for the kept card at the bottom of the squash, and coughs the tile out like a coin onto the track.", rn: "Standard Pressable, no gesture. onPressIn squash (withTiming 90 ms) then a baked sequence on release. The ring is a Skia circle or a scaled View. Cheapest, and nothing to discover: a normal tap works the same way for everyone." } ],
    pick: "<b>Pick: A (plunger), with the single-tap alternative built in from day one.</b> The commit is the only moment each day that is a deliberate act, so it earns weight. A short press still works and lands the same end state, so the hold can never be a barrier. If playtesting shows people read the hold as a delay, fall back to B, which keeps most of the physical payoff with no new behaviour.",
    stripOnClip(card, c, o) { return mergeTl(card.vr.v === "A" ? HOLD_TL(o.off) : BONK_TL(), shiftTl(c.timeline(), o.off)); },
    setup(card) {
      card.st.reset("today"); const A = card.vr.v === "A", off = A ? CHARGE_MS : 150;
      const c = card.dry(() => (A ? plungeClip(card.st, 1) : bonkClip(card.st))); card.strip.render(mergeTl(A ? HOLD_TL(off) : BONK_TL(), shiftTl(c, off)), false); card.st.reset("today"); },
    play(card) {
      card.st.reset("today"); const st = card.st; st.ctaDown({ button: 0, pointerId: -1 }); card.strip.render(card.vr.v === "A" ? HOLD_TL(1000) : BONK_TL(), false);
      setTimeout(() => st.ctaUp(), (card.vr.v === "A" ? CHARGE_MS + 40 : 170) * kk()); } },

  { id: "celebrate-action", sec: "celebrate", title: "celebrate-action", sub: "daily · skippable by tap · settled in about 2.3 s", st: { day: 7, streak: 4 }, autoplay: true,
    opts: [{ id: "esc", label: "Escalation", choices: [["day", "Day"], ["week", "Week (sketch)"]] }], opt: { esc: "day" },
    say: "A little piñata. It is built, then it rests: the tile lands, the room is knocked, the shapes burst and fall, the numeral rolls, the pills drop in like tokens, and then it is still. Continue and the pills are live from frame 0; a tap on empty space finishes it.",
    variants: [
      { v: "A", name: "Piñata", tag: "Bold", says: "The tile falls from the sky as its shadow grows, lands with a giant squash on a held frame, and a shockwave runs along the floor, knocking the week tiles outward. 30 figure shapes burst, bounce off the footer line and the frame walls, rest, then pop away. The day numeral rolls a full lap and lands.", rn: "Tile and all pieces: baked keyframes on shared values. Confetti: 30 trajectories precomputed at mount (about 2 ms in JS) and played as one Skia Atlas (or 30 Views if you want to stay out of Skia). Rings are scaled Skia circles. Cost: one Canvas for ≈2 s. See spec for the live-sim alternative." },
      { v: "B", name: "Plink", tag: "Restrained", says: "Same sequence, smaller everything: moderate squash, a single ring, 12 shapes tumbling out rather than bursting, one bounce on the floor, a one-notch odometer. This is the version day 6 onward gets.", rn: "Same builder, parameters only: 12 Views instead of an Atlas, so no Skia needed. Confetti trajectories are the same function with a lower speed band." } ],
    pick: "<b>Pick: A, with a decay rule: days 1 to 5 get the piñata, then it steps down to B's parameters until the week and program moments, which go bigger.</b> It is the one rare big moment per day, so contrast matters: if everything is loud, nothing is. Week and program escalate by <i>scale and sequence</i> using the same pieces (see below).",
    ctlExtra: () => "",
    setup(card) { const esc = card.opt.esc; card.st.reset("cel", { esc }, { day: esc === "week" ? 5 : 7 }); const c = card.dry(() => { const c = card.st.newClip(); addCelebrate(card.st, c, 0, { v: card.vr.v, esc }); return c; }); card.strip.render(c, false); card.st.reset("cel", { esc }, { day: esc === "week" ? 5 : 7 }); },
    play(card) { const esc = card.opt.esc; card.st.reset("cel", { esc }, { day: esc === "week" ? 5 : 7 }); const c = card.st.newClip(); addCelebrate(card.st, c, 0, { v: card.vr.v, esc }); card.strip.render(c.timeline(), false); card.st.run(c, { skipHap: ["success"] }); } },

  { id: "scenes", sec: "scenes", title: "Scene transitions", sub: "a click-through: quiz, results, bridge, Today, commit, celebration, Today, Profile", st: { day: 1 }, chain: true, replayLabel: "Restart",
    say: "A screen is a tray of pieces on a table. Leaving: each piece crouches, hops and falls off the edge, top to bottom. Arriving: the next tray's pieces drop in from the ceiling in reading order, heavy ones squash, and the top bar, the progress bar and the footer button stay put and wobble when something lands near them. Everything is pressable the moment it appears; tapping empty space skips. Click through it with the real buttons.",
    variants: [
      { v: "A", name: "Hop and drop", tag: "Bold", says: "Answer a question and the marker leaves the option as a ball, arcs into the progress bar and the bar springs full. Results, bridge and Today are trays; the bridge deals the day's card with the toaster; commit is the plunger (hold the footer button); the celebration is the piñata; the tab switch slides the tray with inertia lean.", rn: "Single-screen stage with a keyed tray (not expo-router pushes): the wizard already swaps by <code>key</code>, so give the keyed StepScreen <code>exiting</code>/<code>entering</code> animations built from the baked tables. Tabs stay native; the slide is a Today/Profile content wrapper using <code>entering</code>/<code>exiting</code> on focus. Persistent chrome sits outside the keyed view." },
      { v: "B", name: "Settle", tag: "Restrained", says: "Same story at half the distance: pieces crouch and fade as they fall 130 px, new pieces drop 90 px with a single soft landing, commit is the bonk, celebration is the plink. Nothing is faster than 400 ms to a first touch.", rn: "The same stage and the same tables with the CALM parameter set (distance, g, squash, react scaled). One implementation, two tunings, so a 'reduce motion' middle setting is just the CALM set." } ],
    pick: "<b>Pick: A for onboarding (the user sees it once), the slide for the Today and Profile tabs, B's pacing as the default once the program is running.</b> Onboarding is where a first impression is made and nobody is in a hurry; day 15's Today should feel like a quiet table, not a fairground.",
    stripOnClip(card, c) { return c.timeline(); },
    onEnd(card) { const ks = ["q1", "q2", "scores", "program", "bridge", "today", "cel", "profile"], k = card.st.key, ix = ks.indexOf(k), kept = card.st.st.kept; const li = $$(".tbxsteps li", card.el); li.forEach((e, i) => { e.classList.toggle("on", i === ix || (k === "today" && kept && i === 7)); e.classList.toggle("done", i < ix); }); },
    ctlExtra: () => `<ul class="tbxsteps"><li>Quiz 1</li><li>Quiz 2</li><li>Results</li><li>Program</li><li>Bridge</li><li>Today</li><li>Celebration</li><li>Today, kept · Profile</li></ul>`,
    setup(card) { card.st.reset("q1"); card.strip.render({ total: 100, beats: [], haps: [] }, false); const s = $(".strip .hint", card.el); $(".strip", card.el).innerHTML = `<div class="cap"><span>Timeline · the last transition</span><span>click through to fill</span></div><p class="hint">Each move you make draws its own beats here: out, in, landings, the chrome.</p>`; $$(".tbxsteps li", card.el).forEach((e, i) => { e.className = i === 0 ? "on" : ""; }); },
    play(card) { this.setup(card); } },
];

const SECS = [
  { id: "deal", title: "deal-in", sub: "1 · Today" }, { id: "commit", title: "mark-done-commit", sub: "2 · Today" },
  { id: "celebrate", title: "celebrate-action", sub: "3 · the daily piñata" }, { id: "scenes", title: "Scene transitions", sub: "4 · click-through" },
];

const CARDS = [];
function buildPage() {
  const pitch = `<p class="tbxpitch"><b>Toybox.</b> Ledge is already chunky: every pressable thing is a solid piece on a slab. Take that literally. Every element is a toy with mass, gravity and a spring: small tokens hop lightly, the dealt card lands heavy, signs settle without a wobble. A screen is a <b>play tray</b>: leaving, its pieces crouch, hop and fall off the edge; arriving, the next tray's pieces drop in from the ceiling, in reading order, and bounce to rest. The top bar, the progress bar and the footer button are persistent pieces that stay put, stay pressable, and wobble when something lands next to them. The big moments (the commit, the celebration) are rare and loud; everything else is quiet. The wobbling is object physics (a rigid body knocked by an impact), never a shaken screen: text moves only because the piece carrying it moves.</p>
    <div class="tbxlegend"><span>weight s: sign (text), lands soft, no wobble</span><span>l: token, pill, tile</span><span>m: card</span><span>h: dealt card, tile: squash + hit-stop</span><span>persistent chrome wobbles</span></div>`;
  const how = `<div class="intro"><div class="panel"><h3>How to read this page</h3><ul><li>Each item has a <b>Bold</b> and a <b>Restrained</b> variant side by side, on the real Ledge v2 pieces. Replay re-runs a card; speed, Reduce Motion and dark are global.</li><li><b>Springs</b> are solved analytically and sampled into Web Animations keyframes. <b>Gravity</b> (drops, hops, confetti, the launch arc) is a small fixed-step simulation <i>baked once into keyframes</i>, the same approach the React Native port would take (precompute, then play on one clock).</li><li>Timeline strips are in ms from the effect's start; a diamond marks a haptic with its token name. Commit cards are <b>interactive</b>: press and hold the footer button (A), or press it (B).</li></ul></div>
    <div class="panel"><h3>Player floor, kept</h3><ul><li>Input is never blocked: the new tray and the footer take touches from frame 0; tap empty space to skip any effect.</li><li>Every effect has a Reduce Motion form (Snap) landing on the same end state; ticks drop out, the success haptic stays.</li><li>No flashes: the only bright change is a single ring and a tile turning mint. Trembling and wobbling are bounded rigid-body motion (≤ 2.2 px, ≤ 12 px hops), not camera shake.</li><li>Browsers cannot feel haptics: they are flashed as diamonds.</li></ul></div></div>`;
  const secs = ITEMS.map((it) => `<section class="tbxsec" id="sec-${it.sec}"><header><h2>${it.title}<small>${it.sub}</small></h2></header><p class="tbxsay">${it.say}</p><div class="tbxpair" data-pair></div><div class="tbxpick">${it.pick}</div></section>`).join("");
  $("#page").innerHTML = pitch + how + secs + `<section class="tbxsec" id="sec-esc"><header><h2>Week and program escalate from the daily<small>sketch</small></h2></header><div class="tbxesc"></div></section>`;
  $("#page .tbxesc").innerHTML = `<div class="panel" style="padding:16px 20px"><p class="tbxsay" style="margin:0 0 10px">The same pieces, a bigger sequence. The Week (sketch) toggle on the celebrate card plays the first rung; the program rung is specified only.</p>
    <table class="esc"><thead><tr><th></th><th>Day</th><th>Week (playable sketch)</th><th>Program (spec only)</th></tr></thead><tbody>
    <tr><th>Stage</th><td>Paper</td><td>Paper</td><td>Night (navy) screen</td></tr>
    <tr><th>Tile</th><td>180 px dimension tile, falls, squash ×1.3</td><td>168 px lead tile of the program, same fall</td><td>The emblem falls from higher, is caught by the board: 20 tiles hop into place row by row</td></tr>
    <tr><th>Floor</th><td>1 or 2 rings</td><td>3 rings</td><td>Rings run up the walls as well</td></tr>
    <tr><th>Confetti</th><td>30 (12 when calm)</td><td>46</td><td>90, two bursts, 400 ms apart; pieces pile on the floor then are swept off by the next screen</td></tr>
    <tr><th>Track</th><td>today's tile turns mint, one pop</td><td>five tiles turn over like dominoes, <code>tick(0..4)</code> ladder</td><td>the whole board domino-flips, <code>tick</code> ladder repeating, then <code>triumph</code> on the emblem landing</td></tr>
    <tr><th>Rest</th><td>≈ 2.3 s</td><td>≈ 2.8 s (cap 3.0)</td><td>≈ 4 s, skippable by tap at any frame</td></tr></tbody></table></div>`;
  ITEMS.forEach((it) => { const pair = $(`#sec-${it.sec} [data-pair]`); it.variants.forEach((vr) => { const card = new VCard(it, vr); card.item = it; CARDS.push(card); pair.appendChild(card.el); }); });
  CARDS.forEach((c) => c.setup());
}
function buildBar() {
  $("#bar").innerHTML = `<b class="tbxttl">Toybox</b><a class="back" href="../effects.html">&larr; Effects</a><span class="hint" style="font:500 13px Gabarito;color:var(--muted)">direction B · chunky physical toys</span>
    <div class="grp"><span class="t-overline muted">Speed</span>${[0.25, 0.5, 1].map((v) => `<button data-speed="${v}">${v}&times;</button>`).join("")}</div>
    <div class="grp"><button id="rm" aria-pressed="false">Reduce Motion</button><button id="dk" aria-pressed="false">Dark</button></div>
    <div class="grp"><button id="ra" class="act">Replay all</button></div>
    <div class="grp jump">${SECS.map((s) => `<a href="#sec-${s.id}">${s.title}</a>`).join("")}</div>`;
}
function syncBar() {
  $$("[data-speed]").forEach((b) => b.classList.toggle("on", +b.dataset.speed === S.speed));
  $("#rm").setAttribute("aria-pressed", S.rm); $("#dk").setAttribute("aria-pressed", document.body.dataset.theme === "dark");
  document.body.classList.toggle("fxrm", S.rm); document.body.style.setProperty("--k", 1 / S.speed);
}
const hash = location.hash;
if (hash.includes("dark")) document.body.dataset.theme = "dark";
if (/#.*rm\b/.test(hash) || hash.includes("&rm")) S.rm = true;
const sm = hash.match(/speed=([0-9.]+)/); if (sm) S.speed = +sm[1] || 1;
const NOAUTO = hash.includes("noauto");
const visible = new Set();
function init() {
  buildBar(); buildPage(); syncBar();
  const io = new IntersectionObserver((es) => es.forEach((e) => { const c = CARDS.find((k) => k.el === e.target); if (!c) return; if (e.isIntersecting) { visible.add(c); if (!c.played && c.item.autoplay && !NOAUTO) c.replay(); } else visible.delete(c); }), { threshold: 0.6 });
  CARDS.forEach((c) => io.observe(c.el));
  document.addEventListener("click", (e) => {
    const sp = e.target.closest("[data-speed]"); if (sp) { S.speed = +sp.dataset.speed; return syncBar(); }
    if (e.target.closest("#rm")) { S.rm = !S.rm; syncBar(); return CARDS.forEach((c) => c.setup()); }
    if (e.target.closest("#dk")) { document.body.dataset.theme = document.body.dataset.theme === "dark" ? "light" : "dark"; syncBar(); return CARDS.forEach((c) => c.setup()); }
    if (e.target.closest("#ra")) return CARDS.filter((c) => c.item.id !== "scenes").forEach((c) => c.replay());
  });
  window.TBX = { S, CARDS, ITEMS, Stage, Clip };
  document.body.dataset.fxready = "1";
}
document.fonts.ready.then(init);
})();
