/* Diorama: alternative motion direction C for Ledge v2 (good-partner).
 *
 * Every screen is a small stage built from flat layers at different depths (paper, set, pieces, foreground).
 * Layers stand up from flat like a pop-up book (rotateX about a bottom hinge, springing past upright and
 * settling), fold like origami (half-views hinged on a crease), and turn like pages (rotateY about an edge).
 * Lifting an object brings it toward you: it scales up, its face rises and its slab shows deeper.
 *
 * HOW IT IS BUILT HERE (same approach as effects.js; the solver and the Clip/Strip classes below are copied
 * from it, unmodified, so both pages run the same clock):
 *   - springs are solved analytically (damping / stiffness / mass as in feel/effects-catalog.md 1.3) and sampled
 *     into Web Animations keyframes; every effect runs on ONE master clock (speed 0.25x / 0.5x / 1x, scrubbing,
 *     Reduce Motion all go through it);
 *   - 3D is RN-shaped on purpose: each animated element carries its OWN perspective() in its own transform and
 *     nothing relies on transform-style: preserve-3d, which React Native does not have. Faces use two sibling
 *     views with backface-visibility hidden. Nesting is flat (a parent's transform flattens its children).
 *   - haptics cannot be felt in a browser: they are drawn as diamonds on the strip and flashed on the frame.
 * Everything renders on tokens.js / ledge.css / parts.js / screens*.js primitives; no colour or token is redefined.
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

/* ── easing and springs ─────────────────────────────────────────────── */
const EASE = { out: "cubic-bezier(.33,1,.68,1)", in: "cubic-bezier(.32,0,.67,0)", inout: "cubic-bezier(.37,0,.63,1)", fall: "cubic-bezier(.2,.6,.4,1)", linear: "linear" };
function bez(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (s) => ((ax * s + bx) * s + cx) * s, Y = (s) => ((ay * s + by) * s + cy) * s;
  return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, s = x; for (let i = 0; i < 30; i++) { const v = X(s); if (Math.abs(v - x) < 1e-5) break; if (v < x) lo = s; else hi = s; s = (lo + hi) / 2; } return Y(s); };
}
const JS = { out: bez(.33, 1, .68, 1), in: bez(.32, 0, .67, 0), lin: (t) => t };

const SPRING = { stand: { damping: 15, stiffness: 190, mass: 1 }, hinge: { damping: 17, stiffness: 150, mass: 1 }, fold: { damping: 24, stiffness: 210, mass: 1, clamp: true }, settle: { damping: 20, stiffness: 180, mass: 1 }, bounce: { damping: 16, stiffness: 200, mass: 1 }, pop: { damping: 16, stiffness: 340, mass: 1 }, card: { damping: 18, stiffness: 170, mass: 1 }, glide: { damping: 26, stiffness: 240, mass: 1, clamp: true }, settleC: { damping: 20, stiffness: 180, mass: 1, clamp: true } };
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


/* ── tokens: the catalogue's, plus the ones this direction proposes (marked new) ───────────── */
const TOK = {
  "dur-press": "90 ms", "dur-fast": "150 ms", "dur-base": "250 ms", "dur-slow": "400 ms", "ease-out": "bezier(.33, 1, .68, 1)", "ease-in": "bezier(.32, 0, .67, 0)", "ease-inout": "bezier(.37, 0, .63, 1)",
  "stagger-tile": "90 ms", "stagger-item": "30 ms", "stagger-base": "80 ms", "dist-rise": "12 px", "press-card": "10 px",
  "stagger-stand": "40 to 60 ms (new)", "rot-stand": "84 to 90 deg flat, hinge at the bottom edge (new)", "persp": "900 to 1100 px, on each element (new)", "hit-stop": "70 ms (new)", "lift-card": "14 px + scale 1.05 (new)", "dur-turn": "260 ms (new)",
};
const HAPN = ["select", "tap", "press", "success", "triumph", "tick", "warn", "thud"];
function tokChip(n) {
  if (n.startsWith("spring-")) { const sp = SP(n.slice(7)), c = sp.cfg, isNew = ["stand", "hinge", "fold"].includes(n.slice(7)); return `<span class="tk"><b>${n}</b>${isNew ? " (new)" : ""} ${c.damping} / ${c.stiffness} / ${c.mass}${c.clamp ? " clamped" : ""} · zeta ${sp.z.toFixed(2)} · ${c.clamp ? "no overshoot" : "+" + sp.over.toFixed(1) + "%, peak " + sp.peak + " ms"} · within 2% by ${sp.settle} ms</span>`; }
  if (HAPN.includes(n.replace(/\(.*/, ""))) return `<span class="tk hp"><i class="hg"></i><b>${n}</b>${n === "thud" ? " (new)" : ""}</span>`;
  return `<span class="tk"><b>${n}</b> ${TOK[n] ?? ""}</span>`;
}

/* ── frames, layers, small helpers ───────────────────────────────── */
const fsb = (light) => `<div class="fsb ${light ? "light" : ""}"><span>9:41</span><span>5G ▮▮▮</span></div>`;
const PH = (inner, cls = "") => `<div class="dphone ${cls}"><div class="dphone-in">${inner}</div></div>`;
const PHONE = ({ body, foot = "", tabs = "", cls = "", mid = false, pre = fsb(false) }) => `<div class="phone dscene ${tabs ? "tabs" : ""} ${cls}">${pre}<div class="body ${mid ? "mid" : ""}">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}${tabs ? tabbar(tabs) : ""}</div>`;
/** A layer = dip (neighbour reaction) > stand (stands up / lifts / flies) > lean (a response to touch). Three nested views in RN. */
const L = (cls, html, pre = "") => `<div class="dip ${cls}">${pre}<div class="stand"><div class="lean">${html}</div></div></div>`;
const rowsHist = [["06", "Ask one real question", "Insightful"], ["05", "Put the kettle on for two", "Easy"]];
function todayHTML({ day = 7, streak = 4, kept = false, hist = true, dim = S.dim } = {}) {
  return `<div class="stack g16">${L("l-num", `<div class="between" style="align-items:flex-end">${dayNumeral(day, PROGRAM.name)}${streak ? streakPiece(streak) : ""}</div>`)}${L("l-track", trackV2(day, kept))}</div>`
    + L("l-card", `<div class="cardslot">${dealtCard(dim, ACTION)}<div class="fprint"></div></div>`, `<i class="under"></i>`)
    + (hist ? L("l-hist", historyV2(rowsHist)) : "");
}
const footCta = (label = "Mark as done", hue = "green") => `<div class="l-foot">${btn(label, hue)}</div>`;
/** Box of el in the phone's own 390 px space (the frame is scaled by CSS). */
const box = (el, ref) => { const a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(), k = b.width / ref.offsetWidth; return { x: (a.left - b.left) / k, y: (a.top - b.top) / k, w: a.width / k, h: a.height / k, k }; };
const ctr = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const sinB = (x) => Math.max(0, Math.sin(Math.PI * clamp(x, 0, 1)));   // a bump: 0 to 1 to 0 across a spring's travel
const P = (p = 900) => `perspective(${p}px)`;
const OP = [{ opacity: 0 }, { opacity: 1 }];
const SHOW = (c, el, at, dur, label, o = {}) => c.anim(el, at, dur, OP, { ease: EASE.out, label, ...o });
/** A piece standing up from flat on its bottom hinge: rotateX from `from` to 0, past upright on overshoot. */
const standFn = (from, extra = () => "") => (v) => ({ transform: `${P()} rotateX(${from * (1 - v)}deg)${extra(v)}` });
const rise = (c, el, at, label, o = {}) => c.anim(el, at, o.dur || 250, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label, tok: o.tok || "dur-base · dist-rise 12 px · ease-out" });
const T = (label, at, dur, tok, kind) => ({ label, at, end: at + dur, tok, kind });
const dipTrack = (c, el, at, px, label) => c.anim(el, at, 380, [{ transform: "translateY(0) scale(1)" }, { transform: `translateY(${px}px) scale(.992)`, offset: 0.35 }, { transform: "translateY(0) scale(1)" }], { ease: EASE.out, decor: true, label, tok: "layers dip as the card comes forward" });
const icon_ = icon;

/** Live response to touch: the card leans toward the finger and springs back. Owns only the .lean wrapper. */
function wireLean(root, sel = ".l-card .lean") {
  const lean = $(sel, root); if (!lean) return;
  const set = (e) => { if (S.rm) return; const r = lean.getBoundingClientRect(), dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1), dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
    lean.style.transition = `transform ${90 * kk()}ms cubic-bezier(.33,1,.68,1)`; lean.style.transform = `${P(900)} rotateY(${(dx * 5).toFixed(2)}deg) rotateX(${(-dy * 4).toFixed(2)}deg) scale(1.012)`; };
  let down = false;
  lean.addEventListener("pointerdown", (e) => { down = true; set(e); });
  lean.addEventListener("pointermove", (e) => { if (down) set(e); });
  const up = () => { if (!down) return; down = false; lean.style.transition = `transform ${420 * kk()}ms cubic-bezier(.3,1.6,.5,1)`; lean.style.transform = ""; };
  ["pointerup", "pointerleave", "pointercancel"].forEach((n) => lean.addEventListener(n, up));
}

/* ── Variant framework: a card per variant, on the shared clock ─────────────────── */
const VARS = [], EXTRA = [];            // EXTRA: mountables registered by sections (the click-through)
class Var {
  constructor(d) {
    this.d = d; this.o = { ...(d.defaults || {}) }; this.gen = 0; this.played = false; this.clip = null; this.fx = null; this.liveRaf = 0; VARS.push(this);
    const el = document.createElement("article"); el.className = "vcard"; el.id = "v-" + d.id; this.el = el;
    el.innerHTML = `<header class="vh"><div class="stack g4"><div class="hrow" style="gap:8px;flex-wrap:wrap"><b class="vname">${d.name}</b><span class="vtag ${d.tag.toLowerCase()}">${d.tag}</span>${d.pick ? `<span class="vtag pick">Pick</span>` : ""}</div><span class="hint">${d.sub || ""}</span></div><button class="fxrp" data-rp>${icon("retry")}Replay</button></header>
      <div class="vopts"></div><div class="vwrap"><div class="vstage"></div><div class="hapbadge"></div></div>
      <div class="strip"></div><div class="toks">${(d.tokens || []).map(tokChip).join("")}</div>
      <p class="vsay"><b>Says.</b> ${d.says}</p><p class="vrn"><b>RN build.</b> ${d.rn}</p>`;
    this.sw = $(".vstage", el); this.opts = $(".vopts", el); this.badge = $(".hapbadge", el); this.strip = new Strip($(".strip", el), this);
    el.addEventListener("click", (e) => { if (e.target.closest("[data-rp]")) this.replay(); const b = e.target.closest("[data-opt]"); if (b) { this.o[b.dataset.opt] = b.dataset.val; this.mount(); this.replay(); } });
    const st = this.strip.el, sc = (e) => { if (!this.strip.scrubbable || !this.clip || !this.strip.plot) return; const r = this.strip.plot.getBoundingClientRect(), Tm = clamp((e.clientX - r.left) / r.width, 0, 1) * this.strip.span; this.clip.stop(); this.clip.hp.forEach((h) => (h.fired = h.at <= Tm)); this.clip.pr.forEach((p) => (p.q = NaN)); this.clip.seek(Tm); };
    st.addEventListener("pointerdown", (e) => { if (!this.strip.scrubbable) return; st.setPointerCapture(e.pointerId); this._sd = true; sc(e); });
    st.addEventListener("pointermove", (e) => { if (this._sd) sc(e); });
    st.addEventListener("pointerup", () => (this._sd = false));
  }
  ctx() {
    const c = this, gen = this.gen;
    return { v: c, st: c.sw, o: c.o, rm: S.rm, dim: S.dim, html: (h) => { c.sw.innerHTML = h; return c.sw.firstElementChild; }, alive: () => c.gen === gen, hap: (n, at) => c.hap(n, at), live: (t) => c.live(t),
      newClip: () => { const cl = new Clip(S.rm ? c.d.rm || "fade" : null); cl.onHaptic = (n, at) => c.hap(n, at); cl.onTick = (T) => c.strip.set(T); return cl; } };
  }
  renderOpts() { const d = this.d; if (!d.opts) { this.opts.innerHTML = ""; return; } this.opts.innerHTML = d.opts.map((g) => `<span class="hint">${g.label}:</span>` + g.choices.map(([v, l]) => `<button data-opt="${g.id}" data-val="${v}" class="${this.o[g.id] === v ? "on" : ""}">${l}</button>`).join("")).join(""); }
  mount() {
    this.unmount(); this.gen++; this.sw.innerHTML = ""; this.renderOpts();
    const r = this.d.mount(this.ctx()) || {}; this.fx = r;
    if (r.clip) { r.clip.mount(); this.clip = r.clip; }
    this.tl = r.tl || (r.clip ? r.clip.timeline() : null);
    this.strip.render(this.tl, !!r.clip && !r.noScrub);
    if (this.clip) { this.clip.seek(this.clip.end); this.strip.set(this.clip.end); } // rests on its end state until played
  }
  unmount() { this.gen++; this.clip && this.clip.unmount(); this.fx && this.fx.destroy && this.fx.destroy(); this.clip = null; cancelAnimationFrame(this.liveRaf); }
  hap(name, at) { const s = document.createElement("span"); s.textContent = name; this.badge.appendChild(s); setTimeout(() => s.remove(), 950); this.strip.flash(name, at); }
  live(total) { cancelAnimationFrame(this.liveRaf); const t0 = performance.now(); const f = (now) => { const T = (now - t0) * S.speed; this.strip.set(Math.min(T, total)); if (T < total) this.liveRaf = requestAnimationFrame(f); }; this.liveRaf = requestAnimationFrame(f); }
  replay(from) { this.played = true; this.badge.innerHTML = ""; if (this.fx.replay) this.fx.replay(from); else if (this.clip) { this.clip.reset(); this.clip.play(from || 0); } }
}
/** Drive a clip from a to b on the master clock (b < a runs it backwards: used for a failed write). */
function drive(c, a, b, done) {
  c.stop(); let prev = performance.now(); const dir = b >= a ? 1 : -1;
  const step = (now) => { const dt = (now - prev) * S.speed * dir; prev = now; const t0 = c.T, t1 = c.T + dt; if (dir > 0) c._fire(t0, Math.min(t1, b)); const reached = dir > 0 ? t1 >= b : t1 <= b; c.seek(reached ? b : t1); if (reached) return done && done(); c.raf = requestAnimationFrame(step); };
  c.seek(a); c.raf = requestAnimationFrame(step);
}

/* ═════════ 1. deal-in ═════════ */
const dealScene = (x) => { x.html(PH(PHONE({ body: todayHTML({ dim: x.dim }), foot: footCta(), tabs: "today" }))); return $(".phone", x.st); };
const layer = (ph, cls) => ({ dip: $(`.${cls}`, ph), stand: $(`.${cls} > .stand`, ph), under: $(`.${cls} > .under`, ph) });
function skipOnTouch(x, c, ph) { ph.addEventListener("pointerdown", () => { if (c.live) c.finish(true); }, true); }

const dealA = {
  id: "deal-a", name: "A · Stand-up", tag: "Bold", pick: true, sub: "The day's set assembles back to front, then the card stands up off the table.",
  tokens: ["spring-stand", "spring-card", "spring-pop", "stagger-stand", "rot-stand", "persp", "lift-card", "dur-base"], rm: "fade",
  says: "Today's set is built in front of you, back layer first; the card is the last piece up, leans past upright and settles, and the layers behind it dip as it comes forward. Touch it and it leans to your finger.",
  rn: "Each layer is two nested Animated.Views (dip, stand), one shared clock; stand = { perspective: 900 } first in the array, then rotateX with transformOrigin bottom (Android needs perspective first). Cheap: 3 layers and 5 tile Views. The lean is a gesture-handler pan that sets two shared values.",
  mount(x) {
    const ph = dealScene(x), c = x.newClip(), num = layer(ph, "l-num"), trk = layer(ph, "l-track"), card = layer(ph, "l-card"), hist = layer(ph, "l-hist"), foot = $(".l-foot", ph);
    c.spring(num.stand, 0, "card", standFn(66), { label: "layer 1: numeral and streak stand", tok: "spring-card · rot-stand" }); SHOW(c, num.stand, 0, 90, "layer 1: numeral and streak stand");
    c.spring(trk.stand, 50, "card", standFn(66), { label: "layer 2: week track base stands", tok: "spring-card · rot-stand" }); SHOW(c, trk.stand, 50, 90, "layer 2: week track base stands");
    $$(".l-track .wt > *", ph).forEach((t, i) => { c.spring(t, 120 + 40 * i, "pop", standFn(80), { label: "tiles stand, 40 ms apart", tok: "spring-pop · stagger-stand" }); SHOW(c, t, 120 + 40 * i, 80, "tiles stand, 40 ms apart"); });
    // the card: lies flat on the table, stands up, leans past upright, settles
    c.spring(card.stand, 190, "stand", (v) => ({ transform: `${P()} translateY(${18 * (1 - v) - 12 * sinB(v)}px) rotateX(${88 * (1 - v)}deg) scale(${0.94 + 0.06 * v + 0.03 * sinB(v)})` }), { label: "card stands up, +13% past upright", tok: "spring-stand · lift-card" });
    SHOW(c, card.stand, 190, 70, "card stands up, +13% past upright"); SHOW(c, card.under, 190, 70, "card stands up, +13% past upright");
    // neighbours react as it comes forward
    dipTrack(c, num.dip, 330, 4, "layers behind dip as it comes forward"); dipTrack(c, trk.dip, 350, 4, "layers behind dip as it comes forward"); dipTrack(c, hist.dip, 370, 3, "layers behind dip as it comes forward");
    c.spring(foot, 330, "pop", standFn(62), { label: "footer CTA stands (live from here)", tok: "spring-pop" }); SHOW(c, foot, 330, 90, "footer CTA stands (live from here)");
    c.mark("card lands about 420 ms; settled", 640, 0, ""); skipOnTouch(x, c, ph); wireLean(ph);
    return { clip: c };
  } };
const dealB = {
  id: "deal-b", name: "B · Lift forward", tag: "Restrained", sub: "Only the card moves: it comes up out of depth, the masthead dips once.",
  tokens: ["spring-card", "dur-fast", "stagger-base", "dist-rise", "persp"], rm: "fade",
  says: "One object arrives: the card rises from behind the page toward you, its face lifting off its slab, and the masthead gives a few pixels as it passes. Quiet enough to play every day.",
  rn: "A single stand wrapper: perspective 900, translateY, rotateX 20 to 0 and scale on spring-card, opacity on dur-fast. The masthead dip is one shared value. Same lean as A. No split views.",
  mount(x) {
    const ph = dealScene(x), c = x.newClip(), num = layer(ph, "l-num"), trk = layer(ph, "l-track"), card = layer(ph, "l-card"), foot = $(".l-foot", ph);
    c.spring(card.stand, 160, "card", (v) => ({ transform: `${P()} translateY(${36 * (1 - v) - 10 * sinB(v)}px) rotateX(${20 * (1 - v)}deg) scale(${0.9 + 0.1 * v + 0.02 * sinB(v)})` }), { label: "card rises out of depth", tok: "spring-card · dist-deal" });
    SHOW(c, card.stand, 160, 150, "card rises out of depth", { tok: "dur-fast" }); SHOW(c, card.under, 160, 150, "card rises out of depth");
    dipTrack(c, num.dip, 300, 3, "masthead dips once"); dipTrack(c, trk.dip, 320, 3, "masthead dips once");
    c.anim(foot, 320, 250, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label: "footer CTA rises (live from here)", tok: "dur-base · dist-rise" });
    c.mark("lands about 410 ms", 560, 0, ""); skipOnTouch(x, c, ph); wireLean(ph);
    return { clip: c };
  } };

/* ═════════ 2. mark-done-commit ═════════ */
/** One track on absolute time: fn(t ms) returns the style at t. Sampled every 10 ms; unlabelled (beats are marked by hand). */
const eIn = (x) => x * x * x, eOut = (x) => 1 - (1 - x) ** 3, eIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2), q01 = (t, a, d) => clamp((t - a) / d, 0, 1);
function abs(c, el, end, fn, o = {}) {
  if (!el) return c; const n = Math.ceil(end / 10), kf = [];
  for (let i = 0; i <= n; i++) kf.push({ ...fn(Math.min(end, i * 10)), offset: i / n });
  return c.anim(el, 0, end, kf, { ease: "linear", ...o });
}
const spx = (name, t) => (t <= 0 ? 0 : SP(name).x(t));
/** Neighbours hold a few pixels lower while the piece is down (hit-stop), then spring back. */
function dipHold(c, ph, at, hold, px, end) {
  [["l-num", 1], ["l-track", 0.8], ["l-hist", 0.5]].forEach(([cl, k], i) => abs(c, $(`.${cl}`, ph), end, (t) => { const a = at + i * 15; return { transform: `translateY(${t < a ? 0 : t < a + hold ? px * k : px * k * (1 - spx("pop", t - a - hold))}px)` }; }));
}
/** The kept tile lands in today's slot: press-in, hit-stop, release; the slot turns mint; a ring; the neighbours dip. */
function landing(c, ph, LAND, END, o = {}) {
  const slot = $(".tile-piece.today", ph), face = $(".face", slot), num = face.textContent, ring = $(".slotring", ph), sb = box(slot, ph);
  c.event(LAND, () => { slot.classList.remove("today", "hue-indigo"); slot.classList.add("hue-green", "just"); face.innerHTML = icon("check"); }, () => { slot.classList.add("today", "hue-indigo"); slot.classList.remove("hue-green", "just"); face.textContent = num; });
  slot.style.transformOrigin = "50% 100%";
  abs(c, slot, END, (t) => ({ transform: `scale(${t < LAND ? 1 : t < LAND + 70 ? 0.86 : 0.86 + 0.14 * spx("pop", t - LAND - 70)})` }));
  Object.assign(ring.style, { left: sb.x + "px", top: sb.y + "px", width: sb.w + "px", height: sb.h - 4 + "px" });
  abs(c, ring, END, (t) => { const p = q01(t, LAND, 380); return t < LAND ? { opacity: 0, transform: "scale(.9)" } : { opacity: 0.9 * (1 - p), transform: `scale(${0.9 + 0.7 * eOut(p)})` }; }, { decor: true });
  dipHold(c, ph, LAND, 70, 3, END);
  const kept = $(".keptslot", ph), fp = $(".fprint", ph);
  abs(c, kept, END, (t) => { const v = spx("card", t - LAND - 120); return t < LAND + 120 ? { opacity: 0, transform: `${P()} rotateX(70deg)` } : { opacity: Math.min(1, v * 6), transform: `${P()} rotateX(${70 * (1 - v)}deg)` }; });
  abs(c, fp, END, (t) => ({ opacity: Math.min(q01(t, o.fpAt, 120), 1 - q01(t, LAND + 120, 120)) }), { decor: true });
  c.haptic("thud", LAND);
  c.mark("lands: press-in, hit-stop 70 ms, release", LAND, 70 + 280, "spring-pop · hit-stop");
  c.mark("kept card stands in the footprint", LAND + 120, 400, "spring-card");
  return { slot, sb };
}
function commitScene(x, kind) {
  const body = todayHTML({ dim: x.dim }).replace('<div class="fprint"></div>', `<div class="fprint"></div><div class="keptslot">${keptCard("Kept for today", "Day 8 opens tomorrow.")}</div>${kind === "b" ? `<div class="stampring"></div><div class="mintface"><span>${icon("check")}</span></div>` : ""}`);
  x.html(PH(PHONE({ body, foot: `<div class="l-foot"><div class="fnotice" style="display:none">${icon("warn")}Couldn't save today. Try again.</div>${btn("Mark as done", "green")}</div>`, tabs: "today" })));
  const ph = $(".phone", x.st); ph.insertAdjacentHTML("beforeend", `<i class="slotring"></i>`);
  return ph;
}
/** Replay: success runs straight through; a failed write runs to the write, warns, and plays itself backwards. */
function commitReplay(x, c, ph, WRITE) {
  const notice = $(".fnotice", ph), btnEl = $(".l-foot .btn", ph);
  return (from) => {
    c.reset(); notice.style.display = "none"; btnEl.classList.remove("loading");
    if (x.o.w !== "fail") return c.play(0);
    drive(c, 0, WRITE, () => { x.hap("warn", WRITE); notice.style.display = "flex"; setTimeout(() => drive(c, WRITE, 0, () => { btnEl.classList.remove("loading"); }), 500 * kk()); });
  };
}
const commitOpts = [{ id: "w", label: "Write", choices: [["ok", "resolves"], ["fail", "fails (warn, plays back)"]] }];

function commitFold(c, ph, WRITE, LAND, END) {
    const deal = $(".l-card .deal", ph), cb = box(deal, ph), R = parseFloat(getComputedStyle($(".front > .face", deal)).borderTopLeftRadius) || 20, hw = cb.w / 2, hh = cb.h / 2;
    const cl = (top) => { const n = deal.cloneNode(true); n.classList.remove("flipped"); n.style.cssText = `position:absolute;left:0;top:${top}px;width:${cb.w}px;margin:0;pointer-events:none`; return n.outerHTML; };
    const slot = $(".tile-piece.today", ph), sb = box(slot, ph), sC = ctr(sb), Fc = { x: cb.x + 0.75 * cb.w, y: cb.y + 0.75 * cb.h };
    const rig = document.createElement("div"); rig.className = "rig"; rig.style.cssText = `left:${cb.x}px;top:${cb.y}px;width:${cb.w}px;height:${cb.h}px`;
    rig.innerHTML = `<div class="rbot" style="left:0;top:${hh}px;width:${cb.w}px;height:${hh}px">${cl(-hh)}</div>
      <div class="rflap" style="left:0;top:0;width:${cb.w}px;height:${hh}px"><div class="rff">${cl(0)}</div><div class="rfb mint" style="border-radius:${R}px ${R}px 0 0"></div></div>
      <div class="m2 l mint" style="left:0;top:${hh}px;width:${hw}px;height:${hh}px;border-radius:0 0 0 ${R}px;display:none"></div><div class="m2 r mint" style="left:${hw}px;top:${hh}px;width:${hw}px;height:${hh}px;border-radius:0 0 ${R}px 0;display:none"></div>
      <i class="rcheck" style="left:${0.75 * cb.w - 32}px;top:${0.75 * cb.h - 32}px">${icon("check")}</i>`;
    const slab = document.createElement("i"); slab.className = "rigslab"; slab.style.cssText = `left:${cb.x + 6}px;top:${cb.y + cb.h - 32}px;width:${cb.w - 12}px;height:34px`;
    ph.append(slab, rig);
    const ff = $(".rff", rig), fb = $(".rfb", rig), rbot = $(".rbot", rig), rflap = $(".rflap", rig), ml = $(".m2.l", rig), mr = $(".m2.r", rig), chk = $(".rcheck", rig);
    const sHx = 0.5, sHy = 0.5, sDx = sb.w / hw, sDy = sb.h / hh, dxH = sC.x - Fc.x, dyH = sC.y - 82 - Fc.y, dyD = sC.y - Fc.y;
    // the card is replaced by the rig on frame 0, then the card leaves a footprint
    c.event(0, () => (deal.style.visibility = "hidden"), () => (deal.style.visibility = ""));
    abs(c, rig, END, (t) => {
      const l = eOut(q01(t, 0, 110)), f = eIO(q01(t, 660, 260)), g = eIn(q01(t, WRITE, LAND - WRITE)), lf = l * (1 - f);
      const x_ = dxH * f, y_ = dyH * f + (dyD - dyH) * g;
      const sx = 1 + (sHx - 1) * f + (sDx - sHx) * g, sy = 1 + (sHy - 1) * f + (sDy - sHy) * g;
      return { opacity: t >= LAND ? 0 : 1, transform: `translate(${x_}px,${y_ - 14 * lf}px) scale(${sx * (1 + 0.05 * lf)},${sy * (1 + 0.05 * lf)})` };
    }, { decor: true });
    abs(c, $(".l-card > .under", ph), END, () => ({ opacity: 0 }), { decor: true });
    abs(c, slab, END, (t) => ({ opacity: Math.min(eOut(q01(t, 0, 110)), 1 - q01(t, 120, 140)) }), { decor: true });
    const a1 = (t) => 180 * eIO(q01(t, 120, 260));
    abs(c, ff, END, (t) => ({ transform: `perspective(1100px) rotateX(${-a1(t)}deg)` }), { decor: true });
    abs(c, fb, END, (t) => ({ transform: `perspective(1100px) rotateX(${-a1(t)}deg) rotateY(180deg)` }), { decor: true });
    abs(c, ml, END, (t) => ({ transform: `perspective(1100px) rotateY(${180 * eIO(q01(t, 400, 250))}deg)` }), { decor: true });
    c.event(385, () => { rbot.style.display = rflap.style.display = "none"; ml.style.display = mr.style.display = ""; }, () => { rbot.style.display = rflap.style.display = ""; ml.style.display = mr.style.display = "none"; });
    abs(c, chk, END, (t) => ({ opacity: t < 650 ? 0 : 1, transform: `scale(${spx("pop", t - 650)})` }), { decor: true });
    c.event(150, () => $(".l-foot .btn", ph).classList.add("loading"), () => $(".l-foot .btn", ph).classList.remove("loading"));
    c.event(LAND, () => $(".l-foot .btn", ph).classList.remove("loading"));
    c.haptic("press", 0); c.haptic("tick(0)", 385); c.haptic("tick(1)", 650);
    c.mark("press-in on the button; lift: card comes toward you", 0, 110, "dur-press · lift-card"); c.mark("fold 1: top half folds forward onto the bottom", 120, 260, "ease-inout · persp 1100");
    c.mark("fold 2: left half folds onto the right", 400, 250, "ease-inout · persp 1100"); c.mark("check pops; tile shrinks and hovers over its slot", 650, 270, "spring-pop");
    c.mark("write pending: tile holds in the air", 920, WRITE - 920 + 0.1, "delay-spinner", "wait"); c.mark("drops on the slot", WRITE, LAND - WRITE, "ease-in");
    landing(c, ph, LAND, END, { fpAt: 100 });
}

const commitA = {
  id: "commit-a", name: "A · Fold and drop", tag: "Bold", pick: true, sub: "The card lifts, folds itself in half and in half again into a mint tile, and the tile drops onto its slot.", defaults: { w: "ok" }, opts: commitOpts,
  tokens: ["press", "tick(0)", "tick(1)", "thud", "warn", "spring-pop", "spring-card", "persp", "hit-stop", "lift-card", "delay-spinner"], rm: "fade",
  says: "Your day is being written down: the card is folded away into the small thing you keep. The tile hovers over its slot while the write is pending (never optimistic), drops when it resolves, and the slot goes mint with a hit-stop. A failed write unfolds the card back.",
  rn: "Needs split views: four quarter-views of the card (clip each with overflow hidden and a counter-offset child). Step 1 is two Views with its own perspective and a hinge (translate, rotateX, translate back; faces are two siblings with backfaceVisibility hidden); step 2 folds a flat group with rotateY. No preserve-3d anywhere. Cost: the card's subtree rendered 2x for ~600 ms. Verify the text stays crisp on Android.",
  mount(x) {
    const ph = commitScene(x, "a"), c = x.newClip(), WRITE = 1000, LAND = 1130, END = 1750;
    commitFold(c, ph, WRITE, LAND, END);
    ph.addEventListener("pointerdown", (e) => { if (e.target.closest(".foot")) return; if (c.live && c.T < 920) c.play(920); }); // a tap skips to the hover; the write is never skipped
    $(".l-foot .btn", ph).addEventListener("click", () => x.v.replay());
    return { clip: c, replay: commitReplay(x, c, ph, WRITE) };
  } };

const commitB = {
  id: "commit-b", name: "B · Stamp", tag: "Restrained", sub: "The card presses flat into the page like a stamp, then goes into its slot as the tile.", defaults: { w: "ok" }, opts: commitOpts,
  tokens: ["press", "thud", "warn", "spring-pop", "hit-stop", "lift-card", "persp", "delay-spinner"], rm: "fade",
  says: "A single, decisive gesture: the card lifts a hair, stamps down flat (hit-stop, a mint ring spreads on the paper) and holds while the write is pending; on resolve it tosses into its slot like a token. A failed write lifts the card back off the page.",
  rn: "One animated card View plus a mint overlay: translateY, scale and a perspective rotateX arc on the flight; the ring is a border View. No split views, no new geometry. Single tap; a hold-to-stamp (charge ring, 400 ms) is possible later and must keep this tap as its accessible alternative.",
  mount(x) {
    const ph = commitScene(x, "b"), c = x.newClip(), WRITE = 700, FL = 700, LAND = 1010, END = 1650;
    const dipC = $(".l-card", ph); dipC.append($(".keptslot", ph), $(".fprint", ph));
    const deal = $(".l-card .deal", ph), cb = box(deal, ph), cC = ctr(cb), slot = $(".tile-piece.today", ph), sb = box(slot, ph), sC = ctr(sb);
    const card = layer(ph, "l-card"), mint = $(".mintface", ph), sr = $(".stampring", ph), mcheck = $(".mintface span", ph);
    card.stand.style.transformOrigin = "50% 50%";
    const dx = sC.x - cC.x, dy = sC.y - cC.y, sx = sb.w / cb.w, sy = sb.h / cb.h;
    abs(c, card.stand, END, (t) => {
      const l = eOut(q01(t, 0, 110)), s = eIn(q01(t, 110, 60)), p = eIO(q01(t, FL, LAND - FL)), arc = Math.sin(Math.PI * p);
      const y = -12 * l + 16 * s + dy * p - 70 * arc, sc = 1 + 0.04 * l - 0.075 * s;
      return { opacity: t >= LAND ? 0 : 1, transform: `${P()} translate(${dx * p}px,${y}px) rotateX(${38 * arc}deg) scale(${sc + (sx - 1) * p},${sc + (sy - 1) * p})` };
    });
    abs(c, card.under, END, (t) => ({ opacity: Math.min(eOut(q01(t, 0, 110)), 1 - q01(t, 120, 50)) }), { decor: true });
    abs(c, mint, END, (t) => ({ opacity: q01(t, 170, 110) }), { decor: true });
    abs(c, mcheck, END, (t) => ({ transform: `scale(${spx("pop", t - 200)})` }), { decor: true });
    abs(c, sr, END, (t) => { const p = q01(t, 170, 340); return { opacity: t < 170 ? 0 : 0.9 * (1 - p), transform: `scale(${1 + 0.09 * eOut(p)})` }; }, { decor: true });
    dipHold(c, ph, 170, 70, 3, END);
    c.event(150, () => $(".l-foot .btn", ph).classList.add("loading"), () => $(".l-foot .btn", ph).classList.remove("loading")); c.event(LAND, () => $(".l-foot .btn", ph).classList.remove("loading"));
    c.haptic("press", 0); c.haptic("thud", 170);
    c.mark("press-in on the button; the card lifts a hair", 0, 110, "dur-press · lift-card"); c.mark("stamps flat: face onto its slab, ring on the paper", 110, 340, "ease-in · hit-stop 70");
    c.mark("write pending: card stays pressed, mint", 300, WRITE - 300, "delay-spinner", "wait"); c.mark("tosses into the slot", FL, LAND - FL, "ease-inout · persp 900");
    landing(c, ph, LAND, END, { fpAt: FL });
    ph.addEventListener("pointerdown", (e) => { if (e.target.closest(".foot")) return; if (c.live && c.T < 300) c.play(300); });
    $(".l-foot .btn", ph).addEventListener("click", () => x.v.replay());
    return { clip: c, replay: commitReplay(x, c, ph, WRITE) };
  } };

/* ═════════ 3. celebrate (action, week, program) ═════════ */
const trackOnly = (day, kept) => { const t = document.createElement("div"); t.innerHTML = trackV2(day, kept); return t.querySelector(".wt").outerHTML; };
const flipNum = (from, to) => `<span class="fnum"><span class="fh nt"><b>${to}</b></span><span class="fh ob"><b>${from}</b></span><span class="fh ot"><b>${from}</b></span><span class="fh nb"><b>${to}</b></span></span>`;
const cover_ = (n) => `<button class="ledge solid d-sm hue-indigo tile-piece" tabindex="-1" aria-hidden="true"><span class="face">${n}</span></button>`;
const fcell_ = (n) => `<span class="flipcell">${cover_(n)}${tile(n, "kept")}</span>`;
// paper cut-outs standing behind the tile: [left, top, w, h, shape, colour, rot, drift]
const FIGS_DAY = [[-30, 50, 150, 150, "disc", "--d-edge", 0, 0], [256, 0, 84, 84, "sq", "--d-face", 14, 10], [246, 150, 100, 100, "ring", "--d-figure", 0, 16], [-14, 196, 120, 40, "pill", "--d-figure", -8, 14], [104, -8, 44, 44, "disc", "--d-face", 0, 6]];
const FIGS_WEEK = [...FIGS_DAY, [-18, -6, 70, 70, "sq", "--d-figure", -10, 8], [300, 96, 58, 58, "disc", "--d-edge", 0, 12]];
const FIGS_B = [FIGS_DAY[0], FIGS_DAY[2]];
const figHTML = (f) => `<div class="fg ${f[4]}" style="left:${f[0]}px;top:${f[1]}px;width:${f[2]}px;height:${f[3]}px;--c:var(${f[5]});--r:${f[6]}deg"><i class="shape"></i><i class="sw"></i></div>`;
const doorsHTML = (ts, hue = "kept", glyph = icon("check")) => { const h = ts / 2, ck = ts * 0.46; return ["l", "r"].map((s) => `<div class="door ${s} ${hue}" style="width:${h}px;height:${ts}px;left:${s === "l" ? 0 : h}px"><div class="df cover-${hue}" style="width:${h}px;height:${ts}px"><span class="dck" style="width:${ck}px;height:${ck}px;top:${(ts - ck) / 2}px;left:${s === "l" ? h - ck / 2 : -ck / 2}px">${glyph}</span></div><div class="db" style="width:${h}px;height:${ts}px"></div></div>`).join(""); };

/** The HTML of a daily or weekly celebration on paper. Tier: day | week. */
function celHTML({ tier = "day", variant = "a", d = S.dim, day = 7 } = {}) {
  const week = tier === "week", ts = week ? 168 : 196, figs = week ? FIGS_WEEK : variant === "a" ? FIGS_DAY : FIGS_B, lead = week ? dimById(PROGRAM.primary) : d;
  const stageH = 250, tl = (350 - ts) / 2, tt = (stageH - ts) / 2;
  const stage = `<div class="cstage dim-${lead.id}" style="--ts:${ts}px;height:${stageH}px">${figs.map(figHTML).join("")}
    <div class="tw" style="left:${tl}px;top:${tt}px;width:${ts}px;height:${ts}px"><i class="tslab"></i><i class="cring"></i><div class="tbox" style="width:${ts}px;height:${ts}px">${dimTile(lead, ts)}<i class="sw"></i></div></div>
    ${variant === "a" || week ? `<div class="doors" style="left:${tl}px;top:${tt}px;width:${ts}px;height:${ts}px">${doorsHTML(ts)}</div>` : ""}</div>`;
  const track = week ? `<div class="wt">${[6, 7, 8, 9, 10].map(fcell_).join("")}</div>` : trackOnly(day, true);
  return `${stage}<div class="stack g4 center"><div class="t-display b1">${week ? "Week 2 complete" : "Another day kept"}</div><div class="t-body muted b2">${week ? "Quality of attention, one week deeper." : "That's one more day of showing up for them."}</div></div>
    <div class="hrow b3" style="justify-content:center;gap:12px">${flipNum(week ? 1 : day - 1, week ? 2 : day)}<span class="t-label muted">${week ? "weeks kept" : day === 1 ? "day kept" : "days kept"}</span></div>
    <div class="b4">${track}</div>
    ${week ? `<div class="hrow b5" style="justify-content:center;gap:14px"><span class="wkbadge">W2</span><span class="t-label bl">Quality of attention, kept</span></div>` : `<div class="stack g12 b5" style="align-items:center"><span class="t-overline muted">How did that feel?</span><div class="wrap pillgrp" style="justify-content:center">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`}`;
}
/** Tracks of a daily or weekly celebration on clip c. opts.from = { x, y, w } (the kept tile's rect in the phone) it grows out of. */
function celClip(c, ph, { tier = "day", variant = "a", from = null, ref = null } = {}) {
  const week = tier === "week", A_ = variant === "a" || week, ts = week ? 168 : 196, END = week ? 2100 : A_ ? 1750 : 1500;
  const st = $(".cstage", ph), tw = $(".tw", st), tbox = $(".tbox", st), tslab = $(".tslab", st), cring = $(".cring", st), doors = $(".doors", st), figs = $$(".fg", st);
  const OPEN = 240, POP = A_ ? 330 : 190, SWEEP = A_ ? 560 : 330, TITLE = A_ ? 640 : 520, FLIPAT = A_ ? 800 : 640, TRACK = A_ ? 980 : 800, PILLS = A_ ? 1200 : 960;
  // 1. the kept tile comes forward off the table (A), or the tile itself stands up (B)
  if (A_) {
    const sb = box(st, ref || ph), fr = from ? { dx: from.x + from.w / 2 - (sb.x + sb.w / 2), dy: from.y + from.w / 2 - (sb.y + sb.h / 2), s: from.w / ts } : { dx: 0, dy: 190, s: 0.35 };
    abs(c, doors, END, (t) => { const p = spx("bounce", t), lift = sinB((t - 120) / 140); return { opacity: 1 - q01(t, 520, 140), transform: `translate(${fr.dx * (1 - p)}px,${fr.dy * (1 - p)}px) scale(${(fr.s + (1 - fr.s) * p) * (1 + 0.05 * lift)})` }; }, { decor: true });
    $$(".door", doors).forEach((dr, i) => {
      const df = $(".df", dr), db = $(".db", dr), left = i === 0, h = ts / 2, cx = left ? h / 2 : -h / 2, sgn = left ? -1 : 1;
      abs(c, df, END, (t) => ({ transform: `perspective(1000px) rotateY(${sgn * 114 * spx("hinge", t - OPEN)}deg)` }), { decor: true });
      abs(c, db, END, (t) => ({ transform: `perspective(1000px) rotateY(${sgn * 114 * spx("hinge", t - OPEN)}deg) translateX(${cx}px) rotateY(180deg) translateX(${-cx}px)` }), { decor: true });
    });
    c.mark("kept tile comes forward, closed (anticipation)", 0, OPEN, "spring-bounce · lift-card");
    c.mark("the page springs open: two halves hinge out", OPEN, 360, "spring-hinge · persp 1000");
    abs(c, tbox, END, (t) => ({ opacity: t < OPEN + 20 ? 0 : 1, transform: `scale(${0.8 + 0.2 * spx("bounce", t - POP)})` }));
  } else {
    c.spring(tbox, POP - 10, "stand", (v) => ({ transform: `${P(1000)} rotateX(${84 * (1 - v)}deg)` }), { label: "the tile stands up from flat", tok: "spring-stand · rot-stand" }); SHOW(c, tbox, POP - 10, 70, "the tile stands up from flat");
  }
  abs(c, tslab, END, (t) => { const l = sinB((t - POP) / 340); return { opacity: l > 0.02 ? 1 : 0, transform: `translateY(${14 * l}px)` }; }, { decor: true });
  c.anim(cring, POP, 400, [{ transform: "scale(.7)", opacity: 0 }, { transform: "scale(.7)", opacity: 0.9, offset: 0.001 }, { transform: "scale(1.35)", opacity: 0 }], { ease: EASE.out, decor: true, label: "ring in the tile's figure colour", tok: "scale-ring · dur-slow" });
  c.haptic("success", c.rm ? 100 : POP); c.skipHap = ["success"];
  // 2. the figures stand up, back to front, a little parallax drift each
  const FS = A_ ? [260, 300, 340, 380, 420, 440, 460] : [110, 150];
  figs.forEach((fg, i) => { const f = (week ? FIGS_WEEK : A_ ? FIGS_DAY : FIGS_B)[i], at = FS[i] ?? 400, dr = f[7]; c.spring(fg, at, "stand", (v) => ({ transform: `${P(900)} translateX(${dr * (1 - v)}px) rotateX(${88 * (1 - v)}deg) rotate(${f[6]}deg)` }), { label: "layers stand up, back to front", tok: "spring-stand · stagger-stand · parallax drift" }); SHOW(c, fg, at, 70, "layers stand up, back to front"); });
  // 3. one light sweep across the layers; the back ones are slower (parallax)
  const sws = [...figs.map((f) => $(".sw", f)), $(".sw", tbox)];
  sws.forEach((sw, i) => { const last = i === sws.length - 1; c.anim(sw, SWEEP + (last ? 40 : 30 * i), last ? 460 : 760 - 90 * i, [{ transform: "translateX(-260%) skewX(-18deg)" }, { transform: "translateX(560%) skewX(-18deg)" }], { ease: EASE.inout, decor: true, label: "light sweep crosses the layers (parallax)", tok: "ease-inout · back layers slower" }); });
  // 4. words, counter, track, pills or badge
  rise(c, $(".b1", ph), TITLE, "content-rise: title"); rise(c, $(".b2", ph), TITLE + 80, "content-rise: line");
  const fn = $(".fnum", ph), ot = $(".ot", fn), ob = $(".ob", fn), nb = $(".nb", fn);
  abs(c, ot, END, (t) => ({ opacity: t >= FLIPAT && t < FLIPAT + 120 ? 1 : 0, transform: `${P(500)} rotateX(${-90 * eIn(q01(t, FLIPAT, 120))}deg)` }), { decor: false });
  abs(c, ob, END, (t) => ({ opacity: t < FLIPAT + 120 ? 1 : 0 }));
  abs(c, nb, END, (t) => ({ opacity: t < FLIPAT + 120 ? 0 : 1, transform: `${P(500)} rotateX(${90 * (1 - eOut(q01(t, FLIPAT + 120, 150)))}deg)` }));
  abs(c, $(".nt", fn), END, (t) => ({ opacity: 1 }));
  c.haptic("tap", FLIPAT + 120); c.mark("the numeral flips like a page counter", FLIPAT, 270, "dur-flip-out 120 · dur-flip-in 150");
  rise(c, $(".b3", ph), FLIPAT - 40, "content-rise: counter row", { dur: 120 });
  if (week) {
    $$(".flipcell", ph).forEach((cell, i) => { const [cv, kp] = cell.children, s = TRACK + 90 * i; c.anim(cv, s, 120, [{ transform: `${P(700)} rotateY(0)` }, { transform: `${P(700)} rotateY(90deg)` }], { ease: EASE.in, decor: true, label: "five tiles turn mint, 90 ms apart", tok: "kept-flip · stagger-tile" }); c.anim(kp, s + 120, 160, [{ transform: `${P(700)} rotateY(-90deg)` }, { transform: `${P(700)} rotateY(0)` }], { ease: EASE.out, label: "five tiles turn mint, 90 ms apart", tok: "kept-flip · stagger-tile" }); if (!c.rm) c.haptic(`tick(${i})`, s + 120); });
    c.spring($(".wkbadge", ph), 1560, "bounce", (v) => ({ transform: `scale(${v})` }), { label: "W2 badge drops", tok: "spring-bounce" }); rise(c, $(".bl", ph), 1640, "content-rise: badge label"); c.mark("settled", 2000, 0, "");
  } else {
    $$(".wt > *", ph).forEach((t, i) => { c.spring(t, TRACK + 40 * i, "pop", standFn(80), { label: "week track stands, 40 ms apart", tok: "spring-pop · stagger-stand" }); SHOW(c, t, TRACK + 40 * i, 80, "week track stands, 40 ms apart"); });
    const pg = $(".pillgrp", ph), wrap = pg.closest(".b5"); $$(".pill", pg).forEach((p, i) => { c.spring(p, PILLS + 60 * i, "pop", standFn(84), { label: "reflection pills stand (live from here)", tok: "spring-pop · stagger-stand" }); SHOW(c, p, PILLS + 60 * i, 80, "reflection pills stand (live from here)"); });
    rise(c, $(".t-overline", wrap), PILLS - 40, "content-rise: prompt", { dur: 150 });
    wrap.style.pointerEvents = "none"; c.event(PILLS, () => (wrap.style.pointerEvents = ""), () => (wrap.style.pointerEvents = "none"));
    $$(".pill", pg).forEach((p) => { p.onpointerdown = () => { $$(".pill", pg).forEach((q) => q.classList.toggle("selected", q === p)); c.onHaptic && c.onHaptic("select", c.T); }; });
    c.mark("settled", A_ ? 1500 : 1300, 0, "");
  }
  return c;
}
/** Tap anywhere that is not the footer or a visible pill snaps the sequence. */
function celSkip(x, c, ph) { ph.addEventListener("pointerdown", (e) => { if (e.target.closest(".foot, .pill")) return; if (c.live) c.finish(true); }); }
function celScene(x, o) {
  const week = o.tier === "week";
  x.html(PH(PHONE({ body: celHTML({ ...o, d: x.dim }), foot: btn("Continue"), mid: true, cls: "cel" })));
  return $(".phone", x.st);
}
const celA = {
  id: "cel-a", name: "A · Pop-up page", tag: "Bold", pick: true, sub: "The kept tile comes forward, the page springs open, the figures stand up around the tile.", rm: "fade",
  tokens: ["success", "tap", "select", "spring-bounce", "spring-hinge", "spring-stand", "spring-pop", "scale-ring", "persp", "stagger-stand", "dur-base"],
  says: "Build, then rest. The mint tile you just made comes forward and opens like a page; the day's tile pops forward on a growing slab, paper figures stand up behind it in depth order, one light sweep crosses the layers, the counter flips, the pills stand up, and everything stops. Tap to skip; it settles by about 1.5 s.",
  rn: "Two door Views (each: front and back plane with backfaceVisibility hidden, own perspective, hinge via translate pairs), 5 to 7 figure Views on one shared clock, the sweep a skewed translucent View per layer clipped by overflow hidden. 25 animated Views, no split content, no Skia needed. Text never rotates (it rises and fades).",
  mount(x) { const o = { tier: "day", variant: "a" }, ph = celScene(x, o), c = x.newClip(); celClip(c, ph, o); celSkip(x, c, ph); return { clip: c }; } };
const celB = {
  id: "cel-b", name: "B · Stand-up tile", tag: "Restrained", sub: "No page: the tile stands up on a growing slab with two figures behind it.", rm: "fade",
  tokens: ["success", "tap", "select", "spring-stand", "spring-pop", "scale-ring", "persp", "dur-base"],
  says: "The same build-then-rest in half the parts: the tile stands up from flat, leans past upright and settles; two figures stand behind it, a single sweep crosses, the counter flips and the pills stand. Settles by about 1.3 s.",
  rn: "One tile View, two figure Views and a sweep; the rest is the existing content-rise. About 10 animated Views. The cheapest way to be less bland than a drop-and-ring.",
  mount(x) { const o = { tier: "day", variant: "b" }, ph = celScene(x, o), c = x.newClip(); celClip(c, ph, o); celSkip(x, c, ph); return { clip: c }; } };
const celWeek = {
  id: "cel-week", name: "Week · wider spread", tag: "Escalation", sub: "Sketch, playable: same grammar, seven layers across the full width, five tiles turning mint.", rm: "fade",
  tokens: ["success", "tick(0)", "tick(4)", "spring-bounce", "spring-hinge", "spring-stand", "stagger-tile"],
  says: "Week complete escalates by spread, not by a new idea: the program's lead tile, seven layers reaching past the tile's width, and the week's five tiles turning mint 90 ms apart (the existing tick ladder), then the W2 badge. Settled by about 2.0 s.",
  rn: "Same builder as the daily with a longer figure list; the five kept-flips are the existing ones. About 30 animated Views for 2 s, dropped to 4 figures first if frames drop.",
  mount(x) { const o = { tier: "week", variant: "a" }, ph = celScene(x, o), c = x.newClip(); celClip(c, ph, o); celSkip(x, c, ph); return { clip: c }; } };

/* program: the night-screen pop-up book */
const NAVY_FIGS = DIMS.map((d, i) => { const a = [[16, 96, 54], [284, 80, 60], [60, 14, 40], [250, 8, 46], [150, -10, 38], [-8, 150, 46]][i]; return `<div class="fg disc nightfig" style="left:${a[0]}px;top:${a[1]}px;width:${a[2]}px;height:${a[2]}px;--c:var(--${d.hue}-face);--r:0deg"><i class="shape"></i><i class="sw"></i></div>`; }).join("");
const celProgram = {
  id: "cel-program", name: "Program · the book opens", tag: "Escalation", sub: "Sketch, playable: the night screen is a pop-up book; the emblem stands up from the fold and the board unfolds row by row.", rm: "fade",
  tokens: ["triumph", "spring-stand", "spring-hinge", "stagger-stand", "dur-fall"],
  says: "Once per program, and the only place the whole stage goes dark. A closed navy book opens at the centre; the emblem stands up from the fold (two heavy beats), six small figures stand in the six dimension faces, confetti falls once, and the 4 x 5 board unfolds a row at a time. The CTA appears last.",
  rn: "Doors and figures as the daily; the board is four row Views each standing up (rotateX, bottom hinge) with its five tiles; confetti is the existing one Skia pass (54 pieces, one clock). Halve the confetti first if frames drop.",
  mount(x) {
    const board = `<div class="board">${[1, 2, 3, 4].map((w) => `<span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, () => `<span class="ledge solid d-sm hue-green tile-piece" aria-hidden="true"><span class="face">${icon("check")}</span></span>`).join("")}`).join("")}</div>`;
    const conf = `<div class="confetti">${Array.from({ length: 54 }, (_, i) => { const d = DIMS[i % 6]; return `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 30}%;background:var(--${d.hue}-face);transform:rotate(${(i * 47) % 180}deg)"></i>`; }).join("")}</div>`;
    const cst = `<div class="cstage nightstage" style="height:200px;--ts:150px">${NAVY_FIGS}<div class="tw" style="left:100px;top:25px;width:150px;height:150px"><span class="emblem">${icon("pair")}</span></div><div class="doors" style="left:100px;top:25px;width:150px;height:150px">${doorsHTML(150, "book", icon("pair"))}</div></div>`;
    x.html(PH(PHONE({ cls: "stagephone cel pcel", pre: fsb(true), foot: btn("See how you've changed"), body: stage(`${conf}${cst}<div class="stack g4 center"><div class="t-display b1">${PROGRAM.name}, complete</div><div class="t-body muted b2">Twenty days, every one kept.</div></div>${board}`) })));
    const ph = $(".phone", x.st), c = x.newClip(), END = 2000, st = $(".cstage", ph);
    const doors = $(".doors", st), emb = $(".emblem", st), figs = $$(".fg", st), foot = $(".foot", ph);
    abs(c, doors, END, (t) => { const p = spx("bounce", t - 200), op = 1 - q01(t, 700, 140); return { opacity: op, transform: `translateY(${120 * (1 - p)}px) scale(${0.5 + 0.5 * p})` }; }, { decor: true });
    $$(".door", doors).forEach((dr, i) => { const left = i === 0, h = 75, cx = left ? h / 2 : -h / 2, sgn = left ? -1 : 1; abs(c, $(".df", dr), END, (t) => ({ transform: `perspective(1000px) rotateY(${sgn * 114 * spx("hinge", t - 520)}deg)` }), { decor: true }); abs(c, $(".db", dr), END, (t) => ({ transform: `perspective(1000px) rotateY(${sgn * 114 * spx("hinge", t - 520)}deg) translateX(${cx}px) rotateY(180deg) translateX(${-cx}px)` }), { decor: true }); });
    c.mark("the closed book rises, then opens at the centre", 200, 620, "spring-bounce · spring-hinge");
    c.spring(emb, 560, "stand", (v) => ({ transform: `${P(900)} rotateX(${86 * (1 - v)}deg)` }), { label: "emblem stands up from the fold", tok: "spring-stand" }); SHOW(c, emb, 560, 70, "emblem stands up from the fold");
    figs.forEach((fg, i) => { c.spring(fg, 640 + 40 * i, "stand", (v) => ({ transform: `${P(900)} rotateX(${88 * (1 - v)}deg)` }), { label: "six faces stand around it", tok: "spring-stand · stagger-stand" }); SHOW(c, fg, 640 + 40 * i, 70, "six faces stand around it"); });
    $$(".confetti i", ph).forEach((p, i) => { const r0 = (i * 47) % 180, s = 640 + (i % 9) * 60; c.anim(p, s, 2400, [{ transform: `translateY(-40px) rotate(${r0}deg)` }, { transform: `translateY(860px) rotate(${r0 + 540}deg)` }], { ease: EASE.fall || "cubic-bezier(.2,.6,.4,1)", decor: true, label: "confetti falls once (54 pieces)", tok: "dur-fall 2400" }); c.anim(p, s, 2400, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { decor: true }); });
    rise(c, $(".b1", ph), 820, "content-rise: title"); rise(c, $(".b2", ph), 900, "content-rise: line");
    const rows = [1, 2, 3, 4]; rows.forEach((r) => { const els = $$(".board > *", ph).slice((r - 1) * 6, r * 6); els.forEach((e) => { c.spring(e, 1000 + 70 * (r - 1), "pop", standFn(82), { label: "board rows unfold, row by row", tok: "spring-pop · stagger-row" }); SHOW(c, e, 1000 + 70 * (r - 1), 80, "board rows unfold, row by row"); }); });
    c.anim(foot, 1380, 250, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { ease: EASE.out, label: "CTA appears last", tok: "dur-base" });
    if (c.rm) c.haptic("triumph", 100); else { c.haptic("triumph", 720); c.haptic("triumph", 860); } c.skipHap = ["triumph"];
    c.mark("settled", 1700, 0, ""); ph.addEventListener("pointerdown", (e) => { if (e.target.closest(".foot")) return; if (c.live) c.finish(true); });
    return { clip: c };
  } };

/* ═════════ 4. scene transitions: a click-through ═════════ */
const lowSt = [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id), w1St = dimById(lowSt[0]);
const hdr = (title, sub) => `<div class="stack"><div class="t-display">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>`;
const keptSlotHTML = (h) => h.replace('<div class="fprint"></div>', `<div class="fprint"></div><div class="keptslot">${keptCard("Kept for today", "Day 2 opens tomorrow.")}</div>`);
const todayKeptHTML = () => `<div class="stack g16">${L("l-num", `<div class="between" style="align-items:flex-end">${dayNumeral(1, PROGRAM.name)}${streakPiece(1)}</div>`)}${L("l-track", trackV2(1, true))}</div>${L("l-card", keptCard("Kept for today", "Day 2 opens tomorrow."))}`;
const whoCard = () => navy(`<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div><span class="propill">Pro</span></div>` + statTiles([["1", "Actions done"], ["1", "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(dimById("presence"), 26)}<b style="font-size:17px">Presence</b></span>`]]));
const heroCard = () => navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(dimById("presence"), 30)}${tokenX(dimById("initiative"), 30)}</div><div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div><div class="stack g4" style="margin-top:4px">${btn("Choose this program")}</div>`, "hero");
const SD = {
  q1: { top: 20, foot: { label: "Continue", hue: "indigo", disabled: true }, body: () => `<div class="t-heading">What is your living situation?</div><div class="stack" data-group>${option("Together")}${option("Long distance relationship")}${option("Living apart")}</div>` },
  q2: { top: 45, foot: { label: "Continue", hue: "indigo", disabled: true }, body: () => `<div class="stack"><div class="t-heading">Which of these do you want more of?</div><div class="t-caption muted">Choose all that apply.</div></div><div class="stack" data-group="many">${option("Feeling heard", false, "check")}${option("Time that's just ours", false, "check")}${option("Less tension at home", false, "check")}${option("More affection", false, "check")}</div>` },
  scores: { foot: { label: "See your program", hue: "indigo" }, body: () => hdr("Here's what we found", "Here is how you scored on the six things good partners do.") + `<div class="card-flat stack g12"><div class="between"><span class="t-overline muted">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores">${scoreRows(lowSt)}</div><p class="t-body muted">Your <b style="color:var(--content)">curiosity</b> score suggests you've settled into assumptions about who your partner is.</p></div>` },
  program: { foot: null, back: "scores", body: () => `${iconBack()}${hdr("Your program", `Built around ${dimById(lowSt[0]).name} and ${dimById(lowSt[1]).name}, your two lowest.`)}${heroCard()}<div class="stack g12"><span class="t-overline muted">Or start with</span>${altRow()}</div>` },
  bridge: { foot: { label: "Commit to day 1", hue: "indigo" }, back: "program", body: () => `${iconBack()}<div class="stack g12"><div>${chip(w1St)}</div><div class="t-display">One action a day. Starting now.</div></div>${weekTrack(1, { caption: "Week 1 of 4" })}${dealtCard(w1St, ACTION)}` },
  today: { tabs: "today", foot: { label: "Mark as done", hue: "green" }, body: () => keptSlotHTML(todayHTML({ day: 1, streak: 0, hist: false, dim: w1St })) },
  kept: { tabs: "today", foot: null, body: () => todayKeptHTML() },
  cel: { overlay: true, mid: true, cls: "cel", foot: { label: "Continue", hue: "indigo" }, body: () => celHTML({ tier: "day", variant: "a", d: w1St, day: 1 }) },
  profile: { tabs: "profile", foot: null, body: () => whoCard() + section("Your six dimensions", `<div class="card-flat">${spider(DIMS, 300)}</div>`) },
};
const NAMES = { q1: "quiz question 1", q2: "quiz question 2", scores: "results.scores", program: "results.program", bridge: "bridge", today: "Today", kept: "Today (kept)", cel: "celebration", profile: "Profile" };

function mountClick(host) {
  const st = { cur: "q1", busy: false, clip: null, lock: 0, todayId: "today", gen: 0, picks: new Set(), timer: 0 };
  host.innerHTML = `<div class="ct"><div class="ctl"><div class="vwrap"><div class="ctstage"></div><div class="hapbadge"></div></div>
    <div class="ctbtns"><button class="fxrp" data-restart>${icon("retry")}Restart</button><button class="fxrp" data-tour>${icon("flip")}Play the tour</button></div></div>
    <div class="ctr"><div class="stack g12"><div class="t-subhead">Click through it</div><ol class="ctsteps"><li>Pick an answer (it advances after 350 ms), or press Continue.</li><li>Choose a few on the next question and Continue.</li><li>See your program, Choose this program.</li><li>Commit to day 1.</li><li>Mark as done: the card folds, the celebration rises from the board.</li><li>Continue, then use the Today and Profile tabs.</li></ol>
    <p class="hint">Back icons work too. The top bar, the footer button and the tab bar are live from about 100 ms into every transition; a press during one skips it first. The quiz-to-results and onboarding steps between "Choose this program" and the bridge (overview, account, trial) are not shown.</p></div>
    <div class="ctlog"><div class="cap"><b class="ctname">Last transition</b><span class="ctmeta"></span></div><div class="strip"></div></div></div></div>`;
  const stageEl = $(".ctstage", host), badge = $(".hapbadge", host), strip = new Strip($(".strip", host), null), nameEl = $(".ctname", host), metaEl = $(".ctmeta", host);
  strip.render(null, false);
  const emptyStrip = () => { strip.el.innerHTML = `<div class="cap"><span>Timeline of the last transition</span></div><p class="hint">Make a move in the frame; its beats and haptics are drawn here, from 0 ms.</p>`; };
  emptyStrip();
  const hap = (n, at) => { const s = document.createElement("span"); s.textContent = n; badge.appendChild(s); setTimeout(() => s.remove(), 950); strip.flash(n, at); };
  let root, view, topEl, footEl, footIn, tabsEl, slotring;
  const footBtn = () => $(".l-foot .btn", footEl);
  const setFoot = (f) => { const b = footBtn(); if (!f) return; b.className = b.className.replace(/hue-\w+/, "hue-" + (f.hue || "indigo")); $(".face > span", b).textContent = f.label; b.classList.toggle("disabled", !!f.disabled); };
  const setTop = (pct) => { topEl.innerHTML = pct ? quizTop(pct) : ""; };
  const setTabs = (w) => { tabsEl.innerHTML = tabbar(w || "today"); root.classList.toggle("hastabs", !!w); };
  const mkScreen = (id) => {
    const d = SD[id], el = document.createElement("div");
    el.className = `dscreen ${d.overlay ? "overlay" : ""} ${d.top ? "hastop" : ""} ${d.tabs ? "pbt" : d.foot ? "pbf" : ""}`; el.dataset.id = id;
    el.innerHTML = `<div class="body ${d.mid ? "mid" : ""} ${d.cls || ""}">${d.body()}</div>`; return el;
  };
  function build() {
    stageEl.innerHTML = PH(`<div class="phone dstage">${fsb(false)}<div class="dtop"></div><div class="dview"></div><div class="dfoot"><div class="dfoot-in"><div class="l-foot">${btn("Continue")}</div></div></div><div class="dtabs"></div><i class="slotring"></i></div>`, "ctphone");
    root = $(".phone", stageEl); view = $(".dview", root); topEl = $(".dtop", root); footEl = $(".dfoot", root); footIn = $(".dfoot-in", root); tabsEl = $(".dtabs", root); slotring = $(".slotring", root);
    st.cur = "q1"; st.busy = false; st.picks.clear(); st.todayId = "today"; setTop(20); setTabs(null); setFoot(SD.q1.foot); footIn.classList.remove("gone"); view.append(mkScreen("q1"));
  }
  const newClip = () => { const c = new Clip(S.rm ? "fade" : null); c.onHaptic = hap; c.onTick = (T) => strip.set(T); return c; };
  const cur = () => $(`.dscreen[data-id="${st.cur}"]`, view);
  const ID = (cls, el) => $(cls, el);
  const isPiece = (e) => e.matches(".option, .card-flat, .stage, .deal, .wt, .altrow, .btn, .iconbtn, .navycard, .scores, .stack[data-group]") || e.querySelector(".option, .deal, .card-flat");

  /** The new screen's pieces arrive in depth order: text rises, pieces stand up. */
  function arrive(c, n, at, o = {}) {
    const items = []; $$(".body > *", n).forEach((e) => { if (e.matches("[data-group]")) [...e.children].forEach((q) => items.push(q)); else items.push(e); });
    items.forEach((e, i) => { const t = at + (o.gap ?? 50) * i;
      if (e.classList.contains("celpart")) return;
      if (isPiece(e) && !e.matches(".wt")) { c.spring(e, t, "pop", standFn(o.angle ?? 62), { label: "pieces stand up, back to front", tok: "spring-pop · stagger-stand" }); SHOW(c, e, t, 90, "pieces stand up, back to front"); }
      else rise(c, e, t, "text rises, in depth order", { dur: 220 }); });
  }
  /** Footer, tab bar and top row: persistent chrome that changes state inside the transition. */
  function chrome(c, from, to, o = {}) {
    const f = SD[from], t = SD[to], fb = footBtn(), at = o.at ?? 0;
    // top row
    if (f.top && t.top) abs(c, $(".qbar i", topEl), 420, (tt) => ({ width: `${f.top + (t.top - f.top) * spx("settle", tt)}%` }), { decor: false });
    else if (!f.top && t.top) { c.spring(topEl, at + 100, "pop", standFn(70), { label: "top row stands up", tok: "spring-pop" }); SHOW(c, topEl, at + 100, 80, "top row stands up"); }
    // footer: slides when the tab bar comes or goes, then flips or stands or folds
    if (!!f.tabs !== !!t.tabs) c.anim(footEl, at, 260, [{ transform: `translateY(${t.tabs ? 98 : -98}px)` }, { transform: "none" }], { ease: EASE.out, label: "footer slides to its new seat", tok: "dur-base", decor: false });
    if (f.foot && t.foot && (f.foot.label !== t.foot.label || f.foot.hue !== t.foot.hue)) {
      c.event(at + 95, () => setFoot(t.foot), () => setFoot(f.foot));
      abs(c, footIn, at + 260, (tt) => { const u = tt - at; return { transform: `${P(900)} rotateX(${u < 95 ? -88 * eIn(clamp(u / 95, 0, 1)) : 88 * (1 - eOut(q01(u, 100, 150)))}deg)` }; }, { label: "footer button flips to its new label", tok: "dur-base · persp 900" });
      c.mark("footer button flips to its new label", at, 260, "dur-base");
    } else if (!f.foot && t.foot) { setFoot(t.foot); footIn.classList.remove("gone"); c.spring(footIn, at + 120, "pop", standFn(62), { label: "footer stands up (live)", tok: "spring-pop" }); SHOW(c, footIn, at + 120, 80, "footer stands up (live)"); }
    else if (f.foot && !t.foot) { c.anim(footIn, at, 200, [{ opacity: 1, transform: `${P(900)} rotateX(0)` }, { opacity: 0, transform: `${P(900)} rotateX(64deg)` }], { ease: EASE.in, label: "footer folds down", tok: "ease-in", keep: false }); }
    // tab bar
    if (!f.tabs && t.tabs) { c.spring(tabsEl, at + 160, "pop", standFn(70), { label: "tab bar stands up", tok: "spring-pop" }); SHOW(c, tabsEl, at + 160, 90, "tab bar stands up"); }
    else if (f.tabs && !t.tabs) c.anim(tabsEl, at, 200, [{ opacity: 1, transform: `${P(900)} rotateX(0)` }, { opacity: 0, transform: `${P(900)} rotateX(64deg)` }], { ease: EASE.in, label: "tab bar folds down", tok: "ease-in" });
    else if (f.tabs && t.tabs && f.tabs !== t.tabs) { c.event(at + 90, () => (tabsEl.innerHTML = tabbar(t.tabs)), () => (tabsEl.innerHTML = tabbar(f.tabs))); }
  }
  function finalize(to, extra) {
    const t = SD[to]; st.cur = to;
    $$(".dscreen", view).forEach((e) => { if (e.dataset.id !== to) e.remove(); });
    const n = cur(); if (n) { n.style.cssText = ""; }
    setTop(t.top || null); setTabs(t.tabs || null); if (t.foot) { setFoot(t.foot); footIn.classList.remove("gone"); } else footIn.classList.add("gone");
    footEl.style.cssText = ""; root.classList.toggle("hastabs", !!t.tabs);
    if (to === "today" || to === "kept") st.todayId = to;
    st.busy = false; extra && extra();
  }
  const rec = (name, c, lockMs) => { nameEl.textContent = name; metaEl.textContent = ` · input live from ${lockMs} ms`; strip.render(c.timeline(), false); };

  function go(to, kind, o = {}) {
    if (st.busy) { if (st.clip && st.clip.live) st.clip.finish(true); if (st.busy) return; }
    const from = st.cur, fromEl = cur(), n = mkScreen(to), c = newClip(); st.busy = true; st.clip = c; st.gen++;
    let lock = 100, end = null; const K = o.dir === -1 ? -1 : 1;
    // the footer's final label is applied by an event, the rest of the chrome is staged here
    if (SD[to].top && !SD[from].top) setTop(SD[to].top); else if (SD[to].top && SD[from].top) { const bar = $(".qbar i", topEl); bar.style.width = SD[to].top + "%"; }
    if (!SD[to].tabs && SD[from].tabs) { /* tabs fold down in chrome */ } else if (SD[to].tabs && !SD[from].tabs) setTabs(SD[to].tabs); else if (SD[to].tabs) setTabs(SD[from].tabs);
    root.classList.toggle("hastabs", !!SD[to].tabs);
    footEl.style.cssText = "";
    if (kind === "turn") {
      view.insertBefore(n, fromEl); fromEl.style.transformOrigin = "0 50%"; fromEl.style.zIndex = 3;
      c.anim(fromEl, 0, 240, [{ transform: `${P(1400)} rotateY(0)`, opacity: 1 }, { transform: `${P(1400)} rotateY(-70deg)`, opacity: 1, offset: 0.65 }, { transform: `${P(1400)} rotateY(-88deg)`, opacity: 0 }], { ease: EASE.in, skipRM: true, label: "old page turns away on its spine", tok: "dur-turn · ease-in · persp 1400" });
      if (c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
      arrive(c, n, 90); chrome(c, from, to, { at: 0 });
      if (to === "scores") $$(".sbar i", n).forEach((b, i) => { b.style.transformOrigin = "0 50%"; c.anim(b, 380 + 80 * i, 450, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { ease: EASE.out, label: "score bars grow, in order", tok: "dur-xslow · stagger-base" }); });
    } else if (kind === "turnback") {
      view.append(n); n.style.transformOrigin = "0 50%";
      c.anim(n, 0, 280, [{ transform: `${P(1400)} rotateY(-88deg)`, opacity: 0 }, { transform: `${P(1400)} rotateY(-70deg)`, opacity: 1, offset: 0.25 }, { transform: `${P(1400)} rotateY(0)`, opacity: 1 }], { ease: EASE.out, label: "the previous page turns back over", tok: "dur-turn · ease-out · persp 1400" });
      c.anim(fromEl, 100, 180, [{ opacity: 1 }, { opacity: 0 }], { ease: EASE.in, keep: true, label: "old page recedes" }); chrome(c, from, to, { at: 0 });
    } else if (kind === "set") {
      if (K > 0) {
        view.append(n);
        fromEl.style.transformOrigin = "50% 30%";
        c.anim(fromEl, 0, 230, [{ transform: `${P(1000)} translateY(0) rotateX(0) scale(1)`, opacity: 1 }, { transform: `${P(1000)} translateY(-16px) rotateX(14deg) scale(.9)`, opacity: 0 }], { ease: EASE.in, skipRM: true, label: "old set slides back into depth", tok: "ease-in · persp 1000" });
        n.style.transformOrigin = "50% 70%";
        c.spring(n, 60, "card", (v) => ({ transform: `${P(1000)} translateY(${44 * (1 - v)}px) rotateX(${-12 * (1 - v)}deg) scale(${0.94 + 0.06 * v})` }), { label: "new set rises forward", tok: "spring-card · persp 1000" }); SHOW(c, n, 60, 110, "new set rises forward");
        // parallax inside the set: nearer pieces travel further
        $$(".body > *", n).forEach((e, i) => c.spring(e, 80 + 40 * i, "card", (v) => ({ transform: `translateY(${(10 + 10 * i) * (1 - v)}px)` }), { label: "layers travel at different speeds (parallax)", tok: "spring-card · stagger-stand" }));
        if (to === "scores") $$(".sbar i", n).forEach((b, i) => { b.style.transformOrigin = "0 50%"; c.anim(b, 380 + 80 * i, 450, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { ease: EASE.out, label: "score bars grow, in order", tok: "dur-xslow" }); });
      } else {
        view.insertBefore(n, fromEl);
        fromEl.style.transformOrigin = "50% 70%";
        c.anim(fromEl, 0, 230, [{ transform: `${P(1000)} translateY(0) rotateX(0) scale(1)`, opacity: 1 }, { transform: `${P(1000)} translateY(40px) rotateX(-12deg) scale(.96)`, opacity: 0 }], { ease: EASE.in, skipRM: true, label: "this set steps forward and away", tok: "ease-in" });
        if (c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
        n.style.transformOrigin = "50% 30%";
        c.spring(n, 60, "card", (v) => ({ transform: `${P(1000)} translateY(${-14 * (1 - v)}px) rotateX(${14 * (1 - v)}deg) scale(${0.92 + 0.08 * v})` }), { label: "the earlier set comes back out of depth", tok: "spring-card" }); SHOW(c, n, 60, 110, "the earlier set comes back out of depth");
      }
      if (K > 0 && c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
      chrome(c, from, to, { at: 0 });
    } else if (kind === "commit") {
      view.insertBefore(n, fromEl); const oldDeal = $(".deal", fromEl), newDeal = $(".l-card .deal", n), a = box(oldDeal, root), b = box(newDeal, root);
      const kids = [...fromEl.querySelector(".body").children].filter((e) => !e.matches(".deal"));
      kids.slice().reverse().forEach((e, i) => { e.style.transformOrigin = "50% 100%"; c.anim(e, i * 40, 220, [{ transform: `${P(900)} rotateX(0)`, opacity: 1 }, { transform: `${P(900)} rotateX(78deg)`, opacity: 0 }], { ease: EASE.in, skipRM: true, label: "the bridge set is struck, nearest piece first", tok: "ease-in · stagger-stand" }); });
      if (c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
      const dx = b.x - a.x, dy = b.y - a.y; oldDeal.style.zIndex = 4;
      abs(c, oldDeal, 700, (t) => { const p = spx("card", t - 120); return { opacity: t >= 520 ? 0 : 1, transform: `translate(${dx * p}px,${dy * p - 10 * sinB(p)}px) scale(${1 + 0.03 * sinB(p)})` }; }, { decor: true });
      abs(c, $(".l-card .stand", n), 800, (t) => ({ opacity: t < 520 ? 0 : 1, transform: `scale(${0.985 + 0.015 * spx("pop", t - 520)})` }));
      c.mark("the card keeps its place in your hand and travels to its seat", 120, 400, "spring-card · lift-card");
      c.spring($(".l-num > .stand", n), 250, "card", standFn(66), { label: "Today's layers stand up around it", tok: "spring-card · rot-stand" }); SHOW(c, $(".l-num > .stand", n), 250, 90, "Today's layers stand up around it");
      c.spring($(".l-track > .stand", n), 300, "card", standFn(66), { label: "Today's layers stand up around it", tok: "spring-card" }); SHOW(c, $(".l-track > .stand", n), 300, 90, "Today's layers stand up around it");
      $$(".l-track .wt > *", n).forEach((t, i) => { c.spring(t, 360 + 40 * i, "pop", standFn(80), { label: "tiles stand, 40 ms apart", tok: "spring-pop" }); SHOW(c, t, 360 + 40 * i, 80, "tiles stand, 40 ms apart"); });
      c.haptic("press", 0); c.haptic("tap", 520); chrome(c, from, to, { at: 0 }); lock = 120;
    } else if (kind === "strike") {
      view.insertBefore(n, fromEl); fromEl.style.transformOrigin = "50% 100%";
      c.anim(fromEl, 0, 240, [{ transform: `${P(1100)} rotateX(0)`, opacity: 1 }, { transform: `${P(1100)} rotateX(78deg)`, opacity: 1, offset: 0.85 }, { transform: `${P(1100)} rotateX(80deg)`, opacity: 0 }], { ease: EASE.in, skipRM: true, label: "the pop-up folds back down into the board", tok: "ease-in · persp 1100" });
      if (c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
      n.style.transformOrigin = "50% 60%";
      c.spring(n, 80, "card", (v) => ({ transform: `${P(1000)} rotateX(${10 * (1 - v)}deg) scale(${0.94 + 0.06 * v})` }), { label: "Today comes forward again", tok: "spring-card" }); c.anim(n, 80, 120, [{ opacity: 0.3 }, { opacity: 1 }], { ease: EASE.out, label: "Today comes forward again" });
      c.spring($(".l-card > .stand", n), 220, "stand", standFn(76), { label: "the kept card stands in the footprint", tok: "spring-stand" }); SHOW(c, $(".l-card > .stand", n), 220, 80, "the kept card stands in the footprint");
      c.haptic("tap", 0); chrome(c, from, to, { at: 0 }); lock = 100;
    } else if (kind === "turntable") {
      const d = to === "profile" ? 1 : -1;
      view.append(n); fromEl.style.transformOrigin = "50% 50%"; n.style.transformOrigin = "50% 50%";
      c.anim(fromEl, 0, 300, [{ transform: `${P(1200)} translateX(0) rotateY(0) scale(1)`, opacity: 1 }, { transform: `${P(1200)} translateX(${-38 * d}%) rotateY(${-60 * d}deg) scale(.84)`, opacity: 0 }], { ease: EASE.inout, skipRM: true, label: "the set turns away on the turntable", tok: "ease-inout · persp 1200" });
      c.spring(n, 30, "card", (v) => ({ transform: `${P(1200)} translateX(${38 * d * (1 - v)}%) rotateY(${60 * d * (1 - v)}deg) scale(${0.84 + 0.16 * v})` }), { label: "the next set turns to face you", tok: "spring-card · persp 1200" }); SHOW(c, n, 30, 110, "the next set turns to face you");
      if (c.rm) c.anim(fromEl, 0, 100, [{ opacity: 1 }, { opacity: 0 }], { keep: true });
      chrome(c, from, to, { at: 0 }); c.haptic("tap", 0); lock = 80;
    }
    st.lock = performance.now() + lock * kk(); st.nextId = to;
    c.mount(); c.onEnd = () => { c.unmount(); finalize(to); };
    rec(`${NAMES[from]} to ${NAMES[to]}: ${kind}`, c, lock); c.play(0);
  }

  /** Today to celebration: the card folds into the kept tile, drops on its slot, and at the landing the celebration rises from the board. */
  function markDone() {
    if (st.busy) { if (st.clip && st.clip.live) st.clip.finish(true); if (st.busy) return; }
    st.busy = true; const c = newClip(), WRITE = 1000, LAND = 1130, todayEl = cur(); st.clip = c; st.gen++;
    commitFold(c, root, WRITE, LAND, LAND + 12);
    c.event(LAND, () => startCel(todayEl), () => {});
    c.onEnd = () => { c.unmount(); const dl = $(".l-card .deal", todayEl); if (dl) dl.style.visibility = "hidden"; const sl = $(".tile-piece.today", todayEl); if (sl) { sl.classList.remove("today", "hue-indigo"); sl.classList.add("hue-green", "just"); $(".face", sl).innerHTML = icon("check"); } };
    c.mount(); st.lock = performance.now() + 100 * kk(); rec("Today to celebration: mark-done-commit (fold and drop), then the pop-up rises", c, 0); c.play(0);
  }
  function startCel(todayEl) {
    const slot = $(".l-track .tile-piece.today, .l-track .tile-piece.just", root), sb = box(slot, root), ov = mkScreen("cel"), c = newClip(); st.cur = "cel"; st.clip = c;
    view.append(ov); ov.style.transformOrigin = "50% 100%"; todayEl.style.transformOrigin = "50% 40%";
    celClip(c, ov, { tier: "day", variant: "a", from: { x: sb.x, y: sb.y, w: sb.w }, ref: root });
    abs(c, ov, 2000, (t) => ({ opacity: q01(t, 0, 90), transform: `${P(1100)} rotateX(${78 * (1 - spx("stand", t))}deg)` }));
    c.anim(todayEl, 0, 320, [{ transform: "none", opacity: 1 }, { transform: `${P(1000)} rotateX(10deg) scale(.94)`, opacity: 0.4 }], { ease: EASE.out, decor: true, label: "the board tilts back", tok: "ease-out" });
    c.mark("the pop-up page stands up out of the board", 0, 420, "spring-stand · persp 1100");
    const f = SD.today, t = SD.cel; footEl.style.cssText = ""; chrome(c, "today", "cel", { at: 0 });
    root.classList.remove("hastabs");
    // the tab bar sits under the pop-up; the celebration's own skip: tap anywhere that is not the footer or a pill
    ov.addEventListener("pointerdown", (e) => { if (e.target.closest(".pill")) return; if (c.live) c.finish(true); });
    c.mount(); c.onEnd = () => { c.unmount(); todayEl.remove(); finalize("cel"); setTabs(null); };
    st.busy = true; st.lock = performance.now(); strip.render(c.timeline(), false); metaEl.textContent = " · Continue is live from frame 0"; c.play(0);
  }

  // ── input ──────────────────────────────────────────────────────────
  const live = () => performance.now() >= st.lock;
  root0();
  function root0() { build(); }
  host.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-restart]")) { clearTimeout(st.timer); if (st.clip && st.clip.live) st.clip.stop(); build(); strip.render(null, false); emptyStrip(); nameEl.textContent = "Last transition"; metaEl.textContent = ""; return; }
    if (t.closest("[data-tour]")) return tour();
    if (!root.contains(t)) return;
    const id = st.cur;
    if (t.closest(".l-foot .btn")) {
      if (st.busy && !live()) return; const b = footBtn(); if (b.classList.contains("disabled")) return;
      if (id === "q1" || id === "q2") return go(id === "q1" ? "q2" : "scores", "turn");
      if (id === "scores") return go("program", "set");
      if (id === "bridge") return go("today", "commit");
      if (id === "today") return markDone();
      if (id === "cel") return go("kept", "strike");
      return;
    }
    if (id === "program" && t.closest(".navycard .btn")) { if (st.busy && !live()) return; return go("bridge", "set"); }
    const ib = t.closest(".iconbtn, .iconbtn *"); if (ib && !st.busy) { const b = SD[id].back; if (b) return go(b, "set", { dir: -1 }); }
    if (ib && (id === "q2")) return go("q1", "turnback");
    const op = t.closest(".option");
    if (op && (id === "q1" || id === "q2")) {
      if (st.busy) return; const many = id === "q2";
      if (!many) { $$(".option", view).forEach((q) => q.classList.toggle("selected", q === op)); } else { op.classList.toggle("selected"); }
      const m = $(".marker", op); if (!op.classList.contains("selected") && many) { /* unselect */ } else if (m && !S.rm) m.animate(sampleSpring(SP("pop"), (x) => ({ transform: `scale(${lerp(0.3, 1, x)})` })), { duration: SP("pop").tail * kk(), easing: "linear" });
      hap("select", 0); const any = $$(".option.selected", view).length > 0; footBtn().classList.toggle("disabled", !any);
      if (!many) { clearTimeout(st.timer); st.timer = setTimeout(() => { if (st.cur === "q1" && !st.busy) go("q2", "turn"); }, 350 * kk()); }
      return;
    }
    const tab = t.closest(".tab");
    if (tab && (id === "today" || id === "kept" || id === "profile")) { const want = tab.textContent.trim().toLowerCase().startsWith("today") ? "today" : "profile"; if (want === "today" && (id === "today" || id === "kept")) return; if (want === "profile" && id === "profile") return; if (st.busy && !live()) return; return go(want === "profile" ? "profile" : st.todayId, "turntable"); }
    const deal = t.closest(".deal"); if (deal && !st.busy) { deal.classList.toggle("flipped"); hap("tap", 0); }
  });
  const idle = () => new Promise((r) => { const f = () => (st.busy ? setTimeout(f, 60) : r()); f(); });
  const waitCur = (id) => new Promise((r) => { const f = () => (st.cur === id && !st.busy ? r() : setTimeout(f, 60)); f(); });
  async function tour() {
    build(); strip.render(null, false); emptyStrip(); const q = (s) => $(s, root); const fb = () => footBtn().click();
    await sleep(300); q(".option").click(); await waitCur("q2"); await sleep(350);
    $$(".option", view)[0].click(); await sleep(150); $$(".option", view)[1].click(); await sleep(400); fb(); await waitCur("scores"); await sleep(900);
    fb(); await waitCur("program"); await sleep(600); $(".navycard .btn", view).click(); await waitCur("bridge"); await sleep(600);
    fb(); await waitCur("today"); await sleep(600); fb(); await waitCur("cel"); await sleep(2300);
    fb(); await waitCur("kept"); await sleep(700); $$(".tab", root)[1].click(); await waitCur("profile"); await sleep(700); $$(".tab", root)[0].click(); await waitCur("kept");
  }
  window.CT = { st, go, markDone, build, idle, tour, click: (s) => { const e = $(s, root); e && e.click(); return !!e; }, root: () => root, seek: (T) => { st.clip.stop(); st.clip.seek(T); strip.set(T); }, strip };
  return { remount() { build(); }, replay() { tour(); } };
}

/* ═════════ sections ═════════ */
const SECS = [
  { id: "s-deal", title: "1 · deal-in", sub: "the day's card arriving on Today", vars: [dealA, dealB] },
  { id: "s-commit", title: "2 · mark-done-commit", sub: "the once-a-day commit on Mark as done", vars: [commitA, commitB] },
  { id: "s-cel", title: "3 · celebrate-action", sub: "daily, with a sketch of how week and program escalate", vars: [celA, celB] },
  { id: "s-cel2", title: "3b · celebrate-week and celebrate-program", sub: "escalation, playable sketches of variant A's grammar", vars: [celWeek, celProgram] },
  { id: "s-trans", title: "4 · scene transitions", sub: "a mini click-through: every transition below is real", intro: "Pages <b>turn</b> between quiz questions, reading steps <b>slide back into depth</b> while the next set rises forward, the bridge's card <b>keeps its place in your hand</b> while the set around it is struck and Today's is built, the celebration <b>rises out of the board</b> and folds back into it, and the two tabs sit on a <b>turntable</b>. The top bar, footer button and tab bar stay put and stay live.", vars: [], after: `<div class="vcard" id="ct-host"></div>`, mountExtra: (sec) => EXTRA.push(mountClick($("#ct-host", sec))) },
];

/* ═════════ page ═════════ */
const hash = location.hash;
if (hash.includes("dark")) document.body.dataset.theme = "dark";
if (/#.*rm\b/.test(hash) || hash.includes("&rm")) S.rm = true;
const dm = hash.match(/dim=(\w+)/); if (dm && dimById(dm[1])) S.dim = dimById(dm[1]);
window.__noauto = hash.includes("noauto");
const sp = hash.match(/speed=([\d.]+)/); if (sp) S.speed = +sp[1];

const bar = $("#bar"), page = $("#page");
bar.innerHTML = `<b class="ttl">Diorama</b><a class="back" href="../effects.html">&larr; Effects</a>
  <div class="grp"><span class="t-overline muted">Speed</span>${[0.25, 0.5, 1].map((s) => `<button data-speed="${s}">${s}x</button>`).join("")}</div>
  <div class="grp"><button id="rm" aria-pressed="false">Reduce Motion</button><button id="dk" aria-pressed="false">Dark</button></div>
  <div class="grp"><span class="t-overline muted">Dimension</span>${DIMS.map((d) => `<button class="dimbtn" data-dim="${d.id}" title="${d.name}"><i style="background:var(--${d.hue}-face)"></i>${d.name}</button>`).join("")}</div>
  <div class="grp"><button id="all" class="act">${icon("retry")}Replay all</button></div>
  <div class="grp jump"><a href="#s-deal">deal-in</a><a href="#s-commit">mark-done-commit</a><a href="#s-cel">celebrate</a><a href="#s-trans">transitions</a></div>`;


page.innerHTML = `<section class="intro"><div class="panel pitch"><h3>C · Diorama: layered scenes in depth</h3>
  <p>Each screen is a small stage built from flat layers at different depths: the paper, the set behind, the pieces, the foreground. Scenes are <b>built and struck</b> like a pop-up book. On arrival the layers stand up from flat, back to front, past upright and settling, with a little perspective; on leaving they fold down or the whole set turns like a page. Objects carry their depth: lifting something brings it toward you (it scales up, its face rises, its slab shows deeper), and the layers behind it give a few pixels. Warmer and more storybook than arcade; the visual identity is untouched (flat colour, slabs, no shadows), only the staging moves. One idea runs through all four items: <b>the day is dealt as a card, folded into a kept tile, and unfolded again as the celebration.</b></p></div>
  <div class="panel"><h3>How to read this page</h3><ul><li>Each item shows a bold and a restrained variant on one clock. Replay, scrub the strip, or tap inside a frame to skip.</li><li>Diamonds are haptics; they flash on the frame when they would fire. <b>thud</b> is the one new token.</li><li>Reduce Motion: no rotation, no perspective, no parallax; a 100 ms fade to the same end state.</li><li>Frames are 390 x 844, scaled.</li></ul></div></section>`
  + SECS.map((s) => `<section class="fxsec" id="${s.id}"><header><h2>${s.title}<small>${s.sub}</small></h2></header>${s.intro ? `<p class="secintro">${s.intro}</p>` : ""}<div class="vgrid" data-grid="${s.id}"></div>${s.after || ""}</section>`).join("");

SECS.forEach((s) => { const g = $(`[data-grid="${s.id}"]`); (s.vars || []).forEach((d) => { const v = new Var(d); g.appendChild(v.el); }); s.mountExtra && s.mountExtra($(`#${s.id}`)); });

function syncBar() {
  $$("[data-speed]", bar).forEach((b) => b.setAttribute("aria-pressed", +b.dataset.speed === S.speed));
  $$("[data-dim]", bar).forEach((b) => b.setAttribute("aria-pressed", b.dataset.dim === S.dim.id));
  $("#rm").setAttribute("aria-pressed", S.rm); $("#dk").setAttribute("aria-pressed", document.body.dataset.theme === "dark");
  document.body.classList.toggle("rm", S.rm);
}
function remountAll() { VARS.forEach((v) => { v.mount(); }); EXTRA.forEach((e) => e.remount && e.remount()); }
bar.addEventListener("click", (e) => {
  const sb = e.target.closest("[data-speed]"); if (sb) { S.speed = +sb.dataset.speed; syncBar(); return; }
  const db = e.target.closest("[data-dim]"); if (db) { S.dim = dimById(db.dataset.dim); syncBar(); return remountAll(); }
  if (e.target.closest("#rm")) { S.rm = !S.rm; syncBar(); return remountAll(); }
  if (e.target.closest("#dk")) { document.body.dataset.theme = document.body.dataset.theme === "dark" ? "light" : "dark"; syncBar(); return remountAll(); }
  if (e.target.closest("#all")) { VARS.forEach((v) => v.replay()); EXTRA.forEach((x) => x.replay && x.replay()); }
});
syncBar(); remountAll();

// each variant plays once, the first time at least half of it is on screen
const io = new IntersectionObserver((es) => es.forEach((en) => { if (!en.isIntersecting) return; const v = VARS.find((q) => q.el === en.target); if (v && !v.played && !window.__noauto) { v.replay(); } io.unobserve(en.target); }), { threshold: 0.55 });
VARS.forEach((v) => io.observe(v.el));

// test hooks (also useful in the console)
window.DIO = { S, VARS, EXTRA, remountAll, seek(id, T) { const v = VARS.find((q) => q.d.id === id); v.clip.stop(); v.clip.hp.forEach((h) => (h.fired = h.at <= T)); v.clip.pr.forEach((p) => (p.q = NaN)); v.clip.seek(T); v.strip.set(T); return v.clip.end; }, end(id) { const v = VARS.find((q) => q.d.id === id); return v.clip && v.clip.end; } };
})();
