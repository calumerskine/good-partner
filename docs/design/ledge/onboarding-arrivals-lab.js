// Onboarding arrivals lab: the deck leaves the quiz. Three ways a card can arrive instead, playable side by side,
// and the deck's first entrance at program selection. TEMPORARY: delete this file, its CSS and its HTML (and the
// entries in index.html and design-gp/src/content.json) once a direction ships and its moves are in
// feel/flows/onboarding.md. Built from parts.js and screens-v2.js primitives (trayPill, roundPlate, handCard,
// noteCard, envelopeV2, navy). URL flags: #dark, #slow (¼ speed), #auto (the three phones play themselves).

// Wrapped: the reference scripts share one global scope.
(() => {
const LOW = [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id);

// The live quiz's twelve scored questions (Sanity, 2026-11-25), two per dimension, in round order.
const FREQ = ["Rarely", "Sometimes", "Often", "Almost always"];
const QS = {
  presence: [["When you're with your partner, how often are you truly present, phone away?", FREQ], ["How often do you notice your partner seems off before they say anything?", FREQ]],
  expression: [["How comfortable are you sharing your feelings with your partner?", ["I keep most things to myself", "I share some things, not others", "I share most things openly", "Very open, it comes naturally"]], ["When you have a need or frustration, how often do you voice it directly?", ["Rarely, I hope they work it out", "Sometimes, when it builds up", "Usually, fairly soon", "Almost always, in the moment"]]],
  initiative: [["How often do you plan something special for your partner?", ["Rarely", "A few times a year", "At least once a month", "All the time, I love it"]], ["When you notice a problem between you, how often do you raise it first?", ["I wait for them to raise it", "Sometimes, if it gets bad", "I usually bring it up", "As soon as I notice"]]],
  resilience: [["After an argument, how quickly do you usually reconnect?", ["It can take days or weeks", "Usually a day or two", "Within hours", "We rarely stay distant long"]], ["How do you handle it when life outside the relationship gets stressful?", ["I shut down or lash out", "I manage, but it strains us", "We navigate it reasonably well", "Stress brings us closer"]]],
  curiosity: [["How often do you ask your partner meaningful questions about their dreams, fears or day?", ["Rarely, we mostly cover logistics", "Sometimes, when prompted", "Often, I enjoy it", "It's part of how we connect"]], ["How well do you know what excites, worries or energises them right now?", ["Not very well", "I know the basics", "Pretty well", "Very well, I stay up to date"]]],
  reliability: [["When you commit to something with your partner, how often do you follow through?", ["I over-promise and under-deliver", "I try, but life gets in the way", "Most of the time", "They can count on me completely"]], ["How consistent is your emotional availability when they need you?", ["Often unavailable or distracted", "It depends on my mood", "Generally available", "Consistently there for them"]]],
};

// ── timing ───────────────────────────────────────────────────────────────
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
let SPEED = location.hash.includes("slow") ? 4 : 1;
const ms = (n) => (RM ? 0 : n * SPEED);
const EO = "cubic-bezier(.33,1,.68,1)", EI = "cubic-bezier(.32,0,.67,0)";
/** Rise's curve: quick off the mark, a long soft stop, no overshoot (text never bounces). */
const RISE = "cubic-bezier(.2,.9,.3,1)";
const POP = "cubic-bezier(.3,1.9,.5,1)";
const wait = (n) => new Promise((r) => setTimeout(r, n));
const done = (a) => a.finished.catch(() => {});
const anim = (el, frames, dur, { delay = 0, easing = EO, fill = "both" } = {}) => done(el.animate(frames, { duration: ms(dur), delay: ms(delay), easing, fill }));

// ── parts ────────────────────────────────────────────────────────────────
const top = (filled, now) => `<div class="oa-top">${iconBack()}${trayPill(filled, now)}</div>`;
const preamble = () => `${iconBack()}${head("Let's get to know you better", "A few questions about how things are now. We'll score you on six things and build your program around the lowest two.")}
  <div class="card-flat sixgrid">${DIMS.map((d) => `<span>${tokenX(d, 44)}${d.name}</span>`).join("")}</div>`;
const noteHead = `<div class="stack"><div class="t-heading">In your own words, what would a better relationship look like?</div><div class="t-caption muted">Only you see this. Optional.</div></div>`;
const hero = () => navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(dimById("presence"), 30)}${tokenX(dimById("initiative"), 30)}</div>
  <div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div>
  <div class="stack g4" style="margin-top:4px">${btn("Choose this program")}${btnText("Preview")}</div>`, "hero");
/** The program's navy card on its own deck: results.program (with the CTAs) and the overview's header (without). */
const backs = () => `<i class="oa-back b3"></i><i class="oa-back b2"></i><i class="oa-back b1"></i>`;
const deckUnder = () => `<div class="oa-deckwrap">${backs()}${hero()}<span class="oa-count">20 <span>days</span></span></div>`;
const overviewCard = () => `<div class="oa-deckwrap">${backs()}${navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(dimById("presence"), 30)}${tokenX(dimById("initiative"), 30)}</div>
  <div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div>`, "hero")}<span class="oa-count">20 <span>days</span></span></div>`;
const programBody = () => `${iconBack()}<div class="stack"><div class="t-display">Your program</div><div class="t-body muted">Built around ${dimById(LOW[0]).name} and ${dimById(LOW[1]).name}, your two lowest.</div></div>${deckUnder()}<div class="stack g12"><span class="t-overline muted">Or start with</span>${altRow()}</div>`;
const overviewBody = () => `${iconBack()}${overviewCard()}<div class="stack g12"><span class="t-overline muted">Four weeks</span>${miniTrack(weeksOf())}</div>${pathV2(weeksOf())}`;
const accountBody = () => iconBack() + head("Save your program", "Create an account so your answers and your first week are kept.") + `<div class="stack">${btnApple()}${btnOutline("Sign in with Google", googleG)}<div class="t-caption muted center" style="padding:2px 0 8px">or</div>${btnOutline("Sign up with email", icon("mail"))}</div>`;
const scoresBody = () => `${head("Here's what we found", "Here is how you scored on the six things good partners do.")}
  <div class="card-flat stack g12 oa-scores"><div class="between"><span class="t-overline muted">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores">${scoreRows(LOW)}</div></div>`;
/** The table's top-right corner, where the quiz's deck used to sit (effects-table's `.deck`: right −34, top −166,
 *  150 × 210, 9°). The sealed envelope waits there on its side, full size; the program's deck lands on it. */
const corner = () => `<div class="oa-corner oa-corner-env" hidden>${envelopeV2("")}</div>
  <div class="oa-corner oa-corner-deck" hidden>${[3, 2, 1, 0].map((i) => `<i class="dk" style="--i:${i}"><span class="dkmark">${icon("pair")}</span></i>`).join("")}<span class="dkcount"><b>20</b></span></div>`;

// ── page furniture ───────────────────────────────────────────────────────
const notes = (left, right) => `<div class="lab-notes"><div class="panel">${left}</div><div class="panel">${right}</div></div>`;
const beats = (rows) => `<table class="lab-t"><tr><th>ms</th><th>Object</th><th>Motion</th><th>Haptic</th></tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const sec = (id, title, sub, lead, body, pick = false) => `<section class="lab-sec" id="${id}"><header><h2>${title}<small>${sub}</small></h2>${pick ? `<span class="pick">${pick}</span>` : ""}</header>${lead ? `<p class="lead">${lead}</p>` : ""}${body}</section>`;

// ── the three directions ─────────────────────────────────────────────────
// Each says how the outgoing card leaves (`out`, on a copy laid over it) and how the incoming one arrives (`in`).
// `plateAt`: when the next round's plate fades up at a round's end. Card 1 → 2 inside a round is the tuck in all
// three (it is not a deal).
const DIRS = {
  rise: {
    name: "A · Rise", sub: "from below, one upward flow",
    out: (g) => anim(g, [{ transform: "none", opacity: 1 }, { transform: "translateY(-26px) scale(.97)", opacity: 0 }], 160, { easing: EI }),
    in: (h, delay = 60) => anim(h, [{ transform: "translateY(56px) rotate(1.2deg)", opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none", opacity: 1 }], 280, { delay, easing: RISE }),
    plateAt: 40,
  },
  flip: {
    name: "B · Flip", sub: "the same card turns over",
    out: (g) => anim(g, [{ transform: "perspective(1100px) rotateY(0) scale(1)" }, { transform: "perspective(1100px) rotateY(90deg) scale(1.02)" }], 140, { easing: EI }),
    in: (h, delay = 140) => anim(h, [{ transform: "perspective(1100px) rotateY(-90deg) scale(1.02)" }, { transform: "perspective(1100px) rotateY(0) scale(1)" }], 170, { delay, easing: EO }),
    plateAt: 140, plateMs: 120,
  },
  unfold: {
    name: "C · Unfold", sub: "the round's token issues its card",
    out: (g) => anim(g, [{ transform: "none", opacity: 1 }, { transform: "scale(.96)", opacity: 0 }], 140, { easing: EI }),
    in: (h, delay = 160, from) => {
      // grow out of the plate's token (or the top centre, where there is none)
      const hr = h.getBoundingClientRect();
      const ox = from ? from.left + from.width / 2 - hr.left : hr.width / 2;
      const oy = from ? from.top + from.height / 2 - hr.top : 0;
      h.style.transformOrigin = `${ox}px ${oy}px`;
      return anim(h, [{ transform: "scale(.12)", opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "scale(1)", opacity: 1 }], 300, { delay, easing: RISE }).then(() => { h.style.transformOrigin = ""; });
    },
    plateAt: 0, plateMs: 160,
  },
};

// ── a playable phone ─────────────────────────────────────────────────────
// Stages: "pre" (preamble), rounds 0..5 with card 0..1, "note". Picks auto-advance after 350 ms as shipped.
const players = {};
function mount(key) {
  const shot = document.getElementById(`s-${key}`);
  const p = { key, d: DIRS[key], shot, phone: shot.querySelector(".phone"), stage: "pre", r: 0, c: 0, busy: false, timer: 0, moves: [], t0: 0 };
  players[key] = p;
  reset(p);
}
const body = (p) => p.phone.querySelector(".body");
const foot = (p) => p.phone.querySelector(".foot");
function paint(p, filled = p.r) {
  if (p.stage === "pre") { body(p).innerHTML = preamble(); foot(p).innerHTML = btn("Continue"); return; }
  if (p.stage === "note") { body(p).innerHTML = top(Math.min(filled, 6), null) + noteHead + `<div class="oa-hand">${noteCard("", true)}</div>`; foot(p).innerHTML = btn("Skip"); return; }
  const d = DIMS[p.r], [q, o] = QS[d.id][p.c];
  // On card 2 the answered card 1 sits tucked behind it (the peek), until the round ends.
  const hand = handCard(p.c + 1, q, o);
  body(p).innerHTML = top(filled, p.r) + roundPlate(d) + (p.c === 1 ? hand.replace('<div class="qhand">', '<div class="qhand"><i class="qpeek"></i>') : hand);
  foot(p).innerHTML = btn("Continue", "indigo", "disabled");
}
function reset(p) {
  clearTimeout(p.timer);
  p.phone.querySelectorAll(".oa-fly").forEach((g) => g.remove());
  Object.assign(p, { stage: "pre", r: 0, c: 0, busy: false, moves: [] });
  paint(p);
  stats(p);
}
function stats(p) {
  const el = p.shot.parentElement.querySelector(".oa-stats");
  if (!p.moves.length) { el.innerHTML = "Press Continue, then pick answers"; return; }
  const last = p.moves.at(-1), sum = p.moves.reduce((a, m) => a + m.ms, 0);
  el.innerHTML = `Last move <b>${last.ms} ms</b> (${last.kind}) · ${p.moves.length} moves, <b>${(sum / 1000).toFixed(2)} s</b> in motion`;
}
/** A copy of an element laid over it inside the phone, to move while the real layout changes beneath. */
function fly(p, el) {
  const pr = p.phone.getBoundingClientRect(), r = el.getBoundingClientRect();
  const g = el.cloneNode(true);
  g.classList.add("oa-fly");
  Object.assign(g.style, { left: `${r.left - pr.left}px`, top: `${r.top - pr.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  p.phone.appendChild(g);
  return g;
}
const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];

async function timed(p, kind, fn) {
  p.busy = true;
  const t = performance.now();
  await fn();
  p.moves.push({ kind, ms: Math.round((performance.now() - t) / SPEED) });
  stats(p);
  p.busy = false;
}

/** Preamble → round 1, card 1: no deck. The card arrives the direction's way; plate and tray rise with it. */
const start = (p) => timed(p, "preamble → card", async () => {
  const g = fly(p, body(p));
  p.stage = "round";
  paint(p);
  const plateTok = body(p).querySelector(".rplate .tok");
  await Promise.all([
    anim(g, [{ opacity: 1 }, { opacity: 0, transform: "translateY(-12px)" }], 150, { easing: EI }).then(() => g.remove()),
    anim(body(p).querySelector(".oa-top"), [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 60 }),
    anim(body(p).querySelector(".rplate"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 220, { delay: 60 }),
    p.d.in(body(p).querySelector(".qhand"), 100, plateTok?.getBoundingClientRect()),
  ]);
});

/** Card 1 → card 2 of a round: the tuck. Card 1 dips down and right to the tuck pose on top, its face fading; at
 *  120 it hands over (a 50 ms cross-fade, so the z swap never pops) to the blank card behind, which settles into
 *  the peek pose. Card 2 comes forward from the peek, as the shipped turn. The same in every direction. */
const TUCK = { pose: "translate(12px,40px) rotate(2.8deg) scale(.97)", peek: "translate(7px,10px) rotate(2.2deg)", downMs: 120, swapMs: 50, settleMs: 180, inMs: 240 };
const turn = (p) => timed(p, "tuck", async () => {
  const g = fly(p, body(p).querySelector(".qcard"));
  p.c = 1;
  paint(p);
  const peek = body(p).querySelector(".qpeek");
  peek.style.visibility = "hidden";
  await Promise.all([
    anim(g, [{ transform: "none" }, { transform: TUCK.pose }], TUCK.downMs, { easing: EI, fill: "forwards" })
      .then(() => { peek.style.visibility = ""; anim(peek, [{ transform: TUCK.pose }, { transform: TUCK.peek }], TUCK.settleMs, { easing: EO }); return anim(g, [{ opacity: 1 }, { opacity: 0 }], TUCK.swapMs, { fill: "forwards" }); })
      .then(() => g.remove()),
    ...[...g.children].map((c) => anim(c, [{ opacity: 1 }, { opacity: 0 }], 90, { delay: 30, fill: "forwards" })),
    anim(body(p).querySelector(".qcard"), [{ transform: TUCK.peek }, { transform: "none" }], TUCK.inMs),
    wait(ms(TUCK.downMs + TUCK.settleMs)),
  ]);
});

/** A round's end: the card leaves the direction's way, the token flies to its socket (shipped ROUND), the next
 *  round's hand arrives the direction's way. After round 6 the note arrives the same way. */
const roundEnd = (p) => timed(p, p.r === 5 ? "round 6 → note" : "round end", async () => {
  const from = p.r, hand = body(p).querySelector(".qhand"), tok = body(p).querySelector(".rplate .tok");
  const t0 = tok.getBoundingClientRect();
  const gh = fly(p, hand), gt = fly(p, tok), gp = fly(p, body(p).querySelector(".rplate .stack"));
  tok.style.visibility = "hidden";
  const full = from === 0 || from === 5;
  p.r += 1; p.c = 0;
  if (p.r > 5) p.stage = "note";
  paint(p, from);
  const s = body(p).querySelectorAll(".qtray > *")[from].getBoundingClientRect();
  const [sx, sy] = mid(s), [tx, ty] = mid(t0), dx = sx - tx, dy = sy - ty, k = s.width / t0.width, lift = full ? 28 : 16;
  const nb = body(p);
  const moves = [
    p.d.out(gh).then(() => gh.remove()),
    anim(gp, [{ opacity: 1 }, { opacity: 0 }], 150, { easing: EI, fill: "forwards" }).then(() => gp.remove()),
    anim(gt, [{ transform: "none" }, { transform: `translate(${dx / 2}px,${dy / 2 - lift}px) scale(${(1 + k) / 2})`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(${k})` }], full ? 380 : 280, { easing: EO, fill: "forwards" })
      .then(() => { gt.remove(); land(p, from); }),
  ];
  if (p.stage === "note") {
    moves.push(anim(nb.querySelector(".stack"), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 240, { delay: p.d.plateAt }));
    moves.push(p.d.in(nb.querySelector(".oa-hand"), undefined, null));
  } else {
    const plate = nb.querySelector(".rplate");
    moves.push(anim(plate, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], p.d.plateMs ?? 240, { delay: p.d.plateAt }));
    // Unfold waits for the plate's token to be there before the card grows out of it
    moves.push(p.d.in(nb.querySelector(".qhand"), undefined, plate.querySelector(".tok").getBoundingClientRect()));
  }
  await Promise.all(moves);
});
function land(p, i) {
  const t = body(p).querySelector(".qtray");
  if (!t) return;
  t.outerHTML = trayPill(i + 1, p.stage === "note" ? null : p.r);
  const el = body(p).querySelectorAll(".qtray > *")[i];
  el.animate([{ transform: "scale(.55)" }, { transform: "scale(1.12)", offset: 0.6 }, { transform: "scale(1)" }], { duration: ms(380), easing: POP });
}

async function advance(p) {
  if (p.busy) return;
  if (p.stage === "round" && p.c === 0) await turn(p);
  else if (p.stage === "round") await roundEnd(p);
  if (auto && p.stage === "note") { p.timer = setTimeout(() => { reset(p); autoStep(p); }, RM ? 600 : 1400 * SPEED); return; }
  autoStep(p);
}

// ── auto play: all three phones at once, the same picks ──────────────────
let auto = location.hash.includes("auto");
function autoStep(p) {
  if (!auto) return;
  clearTimeout(p.timer);
  p.timer = setTimeout(() => {
    if (p.stage === "pre") return p.phone.querySelector(".foot .btn").click();
    const o = body(p).querySelectorAll(".qcard .option");
    o[(p.r + p.c * 2) % o.length]?.click();
  }, (RM ? 300 : 520) * SPEED);
}

// ── the deck's debut: note sealed → scores → program → overview → account ───
const deb = { stage: "sealed", busy: false, env: true };
const dphone = () => document.querySelector("#s-debut .phone");
const dbody = () => dphone().querySelector(".body");
const INOUT = "cubic-bezier(.37,0,.63,1)";
/** Motion.camera.pan (shipped): 560 ms on inOut, both screens a full width, the view pulling out 6% mid-move. */
const PAN = { ms: 560, pull: 0.06 };
/** Motion.table.shelve (shipped): 520 ms on inOut, lifting 20, turning to 9°, face down by the end; the pan starts 60 in. */
const SHELVE = { ms: 520, lift: 20, turn: 9, panAt: 60 };
const FOOT = { sealed: () => btn("See what we found"), skipped: () => btn("Skip"), scores: () => btn("See your program"), program: () => "", overview: () => btn("Create account &amp; start week 1"), account: () => "" };
function debutPaint() {
  const b = dbody();
  b.innerHTML = {
    sealed: () => top(6, null) + head("Sealed") + `<div class="oa-envslot" style="display:flex;justify-content:center;padding-top:20px">${envelopeV2("Opens on your last day")}</div>`,
    skipped: () => top(6, null) + noteHead + `<div class="oa-hand">${noteCard("", true)}</div>`,
    scores: scoresBody, program: programBody, overview: overviewBody, account: accountBody,
  }[deb.stage]();
  dphone().querySelector(".foot").innerHTML = FOOT[deb.stage]();
}
const cornerEl = (k) => dphone().querySelector(`.oa-corner-${k}`);
function debutReset(env = deb.env) {
  dphone().querySelectorAll(".oa-fly").forEach((g) => g.remove());
  Object.assign(deb, { stage: env ? "sealed" : "skipped", busy: false, env });
  cornerEl("env").hidden = true;
  cornerEl("deck").hidden = true;
  debutPaint();
  document.querySelectorAll("[data-debut-env]").forEach((b) => b.classList.toggle("ghost", (b.dataset.debutEnv === "1") !== env));
}
/** A copy of an element laid over it, in the phone's coordinates. */
function ghost(el) {
  const p = dphone(), pr = p.getBoundingClientRect(), r = el.getBoundingClientRect(), g = el.cloneNode(true);
  g.classList.add("oa-fly");
  Object.assign(g.style, { left: `${r.left - pr.left}px`, top: `${r.top - pr.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  p.appendChild(g);
  return g;
}
const local = (r) => { const pr = dphone().getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; };
/** The shipped reading pan. `before(nb)` runs on the new screen before it moves (to hide a carried object). */
async function pan(to, { dir = 1, before, also = [] } = {}) {
  const b = dbody(), g = ghost(b);
  deb.stage = to;
  debutPaint();
  before?.(b, g);
  const k = 1 - PAN.pull;
  await Promise.all([
    anim(g, [{ transform: "none" }, { transform: `translateX(${-dir * 50}%) scale(${k})`, offset: 0.5 }, { transform: `translateX(${-dir * 100}%)` }], PAN.ms, { easing: INOUT, fill: "forwards" }).then(() => g.remove()),
    anim(b, [{ transform: `translateX(${dir * 100}%)` }, { transform: `translateX(${dir * 50}%) scale(${k})`, offset: 0.5 }, { transform: "none" }], PAN.ms, { easing: INOUT }),
    ...also.map((f) => f()),
  ]);
}
/** The deck builds under the program's card: three backs slide out, the card lifts, “20 days” fades in. Once. */
function build(wrap) {
  const bs = [...wrap.querySelectorAll(".oa-back")].reverse();
  const count = wrap.querySelector(".oa-count");
  count.style.visibility = "hidden";
  return Promise.all([
    ...bs.map((x, i) => anim(x, [{ transform: "none" }, { transform: getComputedStyle(x).transform }], 260, { delay: 80 + i * 50, easing: POP })),
    anim(wrap.querySelector(".navycard"), [{ transform: "none" }, { transform: "translateY(-3px)", offset: 0.4 }, { transform: "none" }], 260, { delay: 80 }),
    wait(ms(300)).then(() => { count.style.visibility = ""; return anim(count, [{ opacity: 0, transform: "translateY(-4px)" }, { opacity: 1, transform: "none" }], 180); }),
  ]);
}
/** The card and its deck shelve into the corner (shipped toBridge), landing on the envelope and hiding it; the
 *  account pans in 60 ms after the press. The corner is the table, not the screen: it does not pan. */
async function shelve() {
  const wrap = dbody().querySelector(".oa-deckwrap"), r = local(wrap.getBoundingClientRect());
  const deck = cornerEl("deck");
  deck.hidden = false;
  deck.style.visibility = "hidden";
  const d = local(deck.getBoundingClientRect()); // rotated box; its centre is the deck's centre
  const tx = d.x + d.w / 2 - 75, ty = d.y + d.h / 2 - 105;
  const fly = document.createElement("div");
  fly.className = "oa-fly oa-shelf";
  Object.assign(fly.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  const face = wrap.cloneNode(true);
  Object.assign(face.style, { position: "absolute", left: 0, top: 0, width: `${r.w}px`, margin: 0, transformOrigin: "0 0" });
  fly.innerHTML = `<i class="dk"><span class="dkmark">${icon("pair")}</span></i>`;
  fly.appendChild(face);
  dphone().appendChild(fly);
  wrap.style.visibility = "hidden";
  const s = Math.min(150 / r.w, 210 / r.h);
  const flight = anim(fly, [
    { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, transform: "rotate(0)" },
    { top: `${(r.y + ty) / 2 - SHELVE.lift}px`, offset: 0.5 },
    { left: `${tx}px`, top: `${ty}px`, width: "150px", height: "210px", transform: `rotate(${SHELVE.turn}deg)` },
  ], SHELVE.ms, { easing: INOUT, fill: "forwards" });
  const turnOver = anim(face, [{ transform: "scale(1)", opacity: 1 }, { opacity: 1, offset: 0.25 }, { transform: `scale(${s})`, opacity: 0 }], SHELVE.ms * 0.7, { easing: INOUT, fill: "forwards" });
  await wait(ms(SHELVE.panAt));
  await Promise.all([
    pan("account"),
    Promise.all([flight, turnOver]).then(() => {
      fly.remove();
      deck.style.visibility = "";
      cornerEl("env").hidden = true; // covered; gone with the deck on top
      return anim(deck, [{ transform: "rotate(9deg) translate(-4px,-10px)" }, { transform: "rotate(9deg)" }], 320, { easing: POP });
    }),
  ]);
}
async function debutNext(to) {
  if (deb.busy || deb.stage === "account") return;
  deb.busy = true;
  const b = dbody();
  if (deb.stage === "sealed" || deb.stage === "skipped") {
    // Rise: the note screen lifts away, the scores card rises. The envelope goes up to the corner, full size,
    // turning onto its side to wait where the deck will land.
    const env = b.querySelector(".oa-envslot .envelope");
    const gOld = ghost(b);
    gOld.querySelector(".envelope")?.style.setProperty("visibility", "hidden");
    let gEnv = null, from = null;
    if (env) { from = local(env.getBoundingClientRect()); gEnv = ghost(env); }
    deb.stage = "scores";
    debutPaint();
    const moves = [
      DIRS.rise.out(gOld).then(() => gOld.remove()),
      anim(dbody().querySelector(".stack"), [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], 240, { delay: 60 }),
      DIRS.rise.in(dbody().querySelector(".oa-scores"), 120),
      ...[...dbody().querySelectorAll(".sbar i")].map((bar, i) => { bar.style.transformOrigin = "left"; return anim(bar, [{ transform: "scaleX(0)" }, { transform: "none" }], 600, { delay: 420 + i * 80 }); }),
    ];
    if (gEnv) {
      const c = cornerEl("env");
      c.hidden = false;
      c.style.visibility = "hidden";
      const t = local(c.querySelector(".envelope").getBoundingClientRect());
      const dx = t.x + t.w / 2 - (from.x + from.w / 2), dy = t.y + t.h / 2 - (from.y + from.h / 2);
      moves.push(anim(gEnv.querySelector(".when"), [{ opacity: 1 }, { opacity: 0 }], 120, { fill: "forwards" }));
      moves.push(anim(gEnv, [{ transform: "rotate(-6deg)" }, { transform: `translate(${dx * 0.45}px,${dy * 0.55 - 24}px) rotate(-40deg)`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) rotate(-81deg)` }], 460, { easing: EO, fill: "forwards" })
        .then(() => { gEnv.remove(); c.style.visibility = ""; }));
    }
    await Promise.all(moves);
  } else if (deb.stage === "scores") {
    await pan("program", { before: (nb) => { nb.querySelectorAll(".oa-back").forEach((x) => (x.style.visibility = "hidden")); } });
    const wrap = dbody().querySelector(".oa-deckwrap");
    wrap.querySelectorAll(".oa-back").forEach((x) => (x.style.visibility = ""));
    await build(wrap);
  } else if (deb.stage === "program" && to === "account") {
    await shelve();
  } else if (deb.stage === "program") {
    // Preview: the card and its deck glide up and become the overview's header while the rest pans. One object:
    // its CTAs fade in the first third and the card closes up to the header's height as it travels.
    const oldWrap = dbody().querySelector(".oa-deckwrap"), a = local(oldWrap.getBoundingClientRect());
    const gA = ghost(oldWrap), card = gA.querySelector(".navycard"), cta = card.lastElementChild;
    const cardH = card.getBoundingClientRect().height;
    let to = null, toCardH = 0, real = null;
    await pan("overview", {
      before: (nb, g) => {
        g.querySelector(".oa-deckwrap").style.visibility = "hidden";
        real = nb.querySelector(".oa-deckwrap");
        to = local(real.getBoundingClientRect());
        toCardH = real.querySelector(".navycard").getBoundingClientRect().height;
        real.style.visibility = "hidden";
      },
      also: [
        () => anim(gA, [{ transform: "none", height: `${a.h}px` }, { transform: `translate(${to.x - a.x}px,${to.y - a.y}px)`, height: `${to.h}px` }], PAN.ms, { easing: INOUT, fill: "forwards" }),
        () => { card.style.overflow = "hidden"; return anim(card, [{ height: `${cardH}px` }, { height: `${toCardH}px` }], PAN.ms, { easing: INOUT, fill: "forwards" }); },
        () => anim(cta, [{ opacity: 1 }, { opacity: 0 }], PAN.ms * 0.35, { fill: "forwards" }),
      ],
    });
    gA.remove();
    real.style.visibility = "";
  } else if (deb.stage === "overview") {
    await shelve();
  }
  deb.busy = false;
}

// ── the page ─────────────────────────────────────────────────────────────
function renderLab() {
  applyTokens();
  const livePhone = (key) => `<div class="oa-col oa-live"><h3>${DIRS[key].name}<small>${DIRS[key].sub}</small></h3>${phone(key, "playable", "", { foot: " " })}<div class="oa-stats"></div></div>`;

  const flow = [
    ["Welcome → preamble", "night-exit", "night-exit (unchanged)"],
    ["Preamble → round 1, card 1", "<span class='was'>draw from the deck (450)</span>", "<b>rise</b>: plate and tray fade up, the hand rises (≈ 380)"],
    ["Card 1 → card 2, same round", "<span class='was'>turn: card 1 slides left and fades (240)</span>", "<b>tuck</b>: card 1 goes behind card 2 and stays as the peek (300)"],
    ["Round end → next round", "<span class='was'>throw + deck draw (610)</span>", "<b>rise</b>: card lifts away, token to its socket, next hand rises (≈ 380, the token's flight)"],
    ["Round 6 → blind spot / note", "<span class='was'>deck draw, note stock</span>", "<b>rise</b>, note stock"],
    ["Back, inside a round / across a round", "unturn / undraw + unthrow (250 cap)", "<b>untuck</b> / <b>sink</b>: the card drops back down 56 px and fades (200), the previous one comes back down from above (240). Still capped at 250"],
    ["Note (sealed) → scores", "<span class='was'>envelope trades into the corner deck</span>", "the envelope goes up to the <b>corner</b>, full size and on its side; scores card rises; tray → rows (unchanged)"],
    ["Note (skipped) → scores", "<span class='was'>deck</span>", "scores card rises"],
    ["Scores → program", "pan", "pan (unchanged), then <b>the deck's debut</b>: three backs slide out under the chosen program's card, “20 days”"],
    ["Program → overview (Preview)", "pan", "pan; the card and its deck glide to the overview's new header"],
    ["Program or overview → account", "pan; the card shelves to the corner deck (from results.program only)", "the same shelve <b>from either screen</b>; the deck lands on the envelope and hides it. Account / trial / bridge: unchanged (deckHeld)"],
  ];

  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>Onboarding arrivals lab</h1>
    <p>The deck now stays off the table until the program is chosen. Before that, nothing is dealt: cards arrive by a move that is cheap to see twelve times. <b>Rise is chosen</b>; Flip and Unfold stay for comparison. All three play the real six rounds, with the new tuck inside each round. Pick answers, or press <button class="labbtn" data-auto>Play all three</button><button class="labbtn ghost" data-reset>Restart</button> Use ¼× in the toolbar to read a move frame by frame. As shipped: <a class="link" href="feel/flows/onboarding.md">Flow: onboarding</a>, <a class="link" href="index.html#sc-onboarding">Onboarding screens</a>.</p></div>
  <div class="lab-cols">
    <div class="panel"><h3>The brief</h3>${list(["No deck on the preamble, the quiz, the note or the scores.", "Cards come in some other way.", "Quick, smooth and painless on the twelfth repeat."])}</div>
    <div class="panel"><h3>What “painless to repeat” means here</h3>${list(["Under 400 ms from pick-plus-350 to a live card; the shipped round end is 610.", "One direction of travel per move, no arc, no wind-up, no overshoot on anything with text.", "The landing that varies (the token in its socket) stays the accent; the card itself is plain.", "Input live from the first frame; a touch mid-move snaps it to the end (as shipped)."])}</div>
    <div class="panel"><h3>What stays</h3>${list(["Rounds, plate, tray, the token flight. (The turn inside a round becomes the tuck, below.)", "The note and the seal. Only where the envelope goes changes.", "Everything from program selection on: the deck, the shelve, the bridge's deal of day 1."])}</div>
  </div>

  ${sec("compare", "Side by side", "same picks, three arrivals", "", `<div class="oa-row">${livePhone("rise")}${livePhone("flip")}${livePhone("unfold")}</div>`)}

  ${sec("a", "A · Rise", "the hand comes up from under the footer", "The answered card lifts away and fades; the next hand rises 56 px from below into its place while the token flies up to the tray. Everything in a round's end travels <b>up</b>, toward the tray, so the quiz reads as one current rather than a set of separate deliveries. No 3D, no scaling text: the card is legible on every frame.",
    notes(`<h4>Beats: a round's end (T0 = auto-advance, 350 after the pick)</h4>${beats([
      ["0–160", "Answered hand", "Lifts 26 px, scale .97, fades (<code>ease-in</code>)", "none (the pick's <code>select</code> fired)"],
      ["0–280 / 380", "Plate token", "To its socket, shipped <code>ROUND.flight</code> (low between rounds, full for 1 and 6)", "none"],
      ["40–280", "Next plate", "Rises 10 px and fades in", "none"],
      ["60–340", "Next hand", "From +56 px, 1.2°, opacity 0 → 1 by 35%; <code>bezier(.2,.9,.3,1)</code>, no overshoot", "none"],
      ["280 / 380", "Socket", "Token lands, <code>spring-pop</code> (shipped)", "none"],
    ])}<h4 style="margin-top:8px">Back (sink)</h4>${list(["The live card drops 40 px and fades (200, <code>ease-in</code>); the previous card comes down from −26 px into place (240). Capped at 250, nothing flies, as the shipped rule."])}`,
    `<h4>Why this one</h4>${list(["Fastest settled time: 340 ms of card motion, 380 overall with the full token flight.", "Shortest travel that still reads as a new object arriving, not a fade.", "Works for every card shape: hand, note stock, scores card, blind spot.", "Simplest in RN: one <code>translateY</code> + opacity per layer, no perspective (Android-safe)."])}
     <h4>Risks</h4>${list(["Close to a generic list animation if the token's landing is not felt; keep the token flight as the round's accent.", "On a short screen the hand starts partly behind the footer: clip it to the body, as drawn."])}`), "Chosen 2026-11-26")}

  ${sec("tuck", "The tuck", "inside a round, the answered card goes behind", "Card 1 no longer slides off to the left and fades. It dips down and right, its face fading, and is tucked neatly behind card 2, where it stays as the card peeking out until the round ends; then the hand of two lifts away together (Rise). Nothing leaves the hand mid-round, so a round reads as one object: two cards, worked through. Played in all three phones above.",
    notes(`<h4>Beats: card 1 → card 2 (T0 = auto-advance, 350 after the pick)</h4>${beats([
      ["0–120", "Card 1 (on top)", "To the tuck pose: 12 px right, 40 px down, 2.8°, scale .97 (<code>ease-in</code>)", "none (the pick's <code>select</code> fired)"],
      ["30–120", "Card 1's face", "Question and options fade out: by the swap it is a blank card back", "none"],
      ["0–240", "Card 2", "From the peek pose (7, 10 px, 2.2°) to flat: the shipped <code>TURN.inMs</code>", "none"],
      ["120–170", "Swap", "Card 1 on top cross-fades to the same blank card behind card 2 (the z swap, never a pop)", "none"],
      ["120–300", "Card 1 (behind)", "Settles from the tuck pose into the peek pose (<code>ease-out</code>)", "none"],
      ["300", "Rest", "Card 2 live from 120 (shipped <code>TURN.live.turn</code>); card 1 is the peek", ""],
    ])}<h4 style="margin-top:8px">Back (untuck), capped at 250 as shipped</h4>${list(["The peek dips to the tuck pose behind card 2 (100), cross-fades on top with its face returning (40), and rises to flat (110), while card 2 goes back to the peek pose (200)."])}`,
    `<h4>Why</h4>${list(["Nothing is discarded mid-round: the answered card is kept, which is what the hand is.", "The travel is shorter than the old slide (40 px against 58) and it ends somewhere, so the eye is not pulled off the left edge twelve times.", "The peek now means something: it is your last answer, not a hint of a card to come."])}
     <h4>Changes</h4>${list(["<code>TURN</code> in <code>motion-rounds.ts</code>: <code>x / y / rz</code> (−54, 22, −6°) become a <code>tuck</code> pose (12, 40, 2.8°, .97) with <code>downMs 120</code>, <code>swapMs 50</code>, <code>settleMs 180</code>; <code>inMs</code>, <code>peek</code>, <code>live</code> unchanged.", "<code>QuestionCard</code>: card 2 renders card 1's back as its peek (today the peek is shown only on card 1).", "<code>step-transition.ts</code>: <code>turn-out</code> / <code>unturn-in</code> poses; the names stay."])}`))}

  ${sec("b", "B · Flip", "not chosen", "The same card turns over to the next question. One card the whole way through. At a round's end it turns on its vertical axis; the plate swaps at the edge-on frame. It feels like a single object being worked, which is very calm, but the move is identical every time and half of it shows nothing.",
    notes(`<h4>Beats</h4>${beats([
      ["0–140", "Hand", "rotateY 0 → 90°, scale 1.02 (<code>ease-in</code>)", "none"],
      ["140–260", "Plate", "Cross-fades at the edge-on frame", "none"],
      ["140–310", "Hand", "rotateY −90° → 0 (<code>ease-out</code>), the new question", "none"],
    ])}`,
    `<h4>Trade-offs</h4>${list(["Shortest total (310), and nothing moves across the screen.", "Text is unreadable for ~100 ms around the edge; with a hand of two cards it reads like the turn, so rounds feel less distinct.", "3D rotation in RN needs <code>perspective</code> first in the transform array and is the riskiest on Android."])}`))}

  ${sec("c", "C · Unfold", "not chosen", "The round's token issues its card. The plate's token is the source: the new hand grows out of it, so the dimension visibly hands you its question. The most 'game' of the three, and it explains the plate, but scaling a card full of text is the hardest to read in motion and the plate has to arrive first, so it is the slowest.",
    notes(`<h4>Beats</h4>${beats([
      ["0–140", "Answered hand", "Scale .96, fades", "none"],
      ["0–160", "Next plate", "Fades up (token first)", "none"],
      ["160–460", "Next hand", "Scale .12 → 1 about the token's centre, opacity by 30%", "none"],
    ])}`,
    `<h4>Trade-offs</h4>${list(["Gives the plate a job and ties each question to its dimension.", "460 ms: the slowest, and it grows from the same corner every time.", "Text scaling mid-motion: fine at 300 ms on a fast phone, worth a device check on a slow one."])}`))}

  ${sec("debut", "The deck's debut", "program selection is where the deck first appears", `With no deck in the quiz, the program screen introduces it: the chosen program's navy card sits on its own deck of 20, and the deck builds under it as the screen lands. The sealed note goes up to the table's top-right corner, where the quiz's deck used to sit: full size, on its side, at the deck's 9°. It waits there through the scores and the program, and when the program is chosen its deck shelves into that corner and lands on top of it, hiding it completely. The note is filed under the program it belongs to and comes back out of that deck on the last day. Use the phone's own buttons (Choose this program, Preview) or <button class="labbtn" data-debut>Next</button><button class="labbtn ghost" data-debut-reset>Restart</button><button class="labbtn" data-debut-env="1">With a sealed note</button><button class="labbtn ghost" data-debut-env="0">Note skipped</button>`,
    `<div class="oa-row"><div class="oa-col oa-debut">${phone("debut", "note → scores → program → overview → account", "", { foot: " ", pre: corner() })}</div>
      <div class="oa-col" style="flex:1;min-width:420px">${notes(`<h4>Beats: note (sealed) → scores</h4>${beats([
      ["0–160", "Note screen", "Lifts and fades (Rise's out). “Sealed” is now a display title, the same size as “Here's what we found”", "the CTA's <code>tap</code>"],
      ["0–460", "Envelope", "Arcs up to the top-right corner (the old deck's box: right −34, top −166, 150 × 210), turning from −6° to −81° (on its side, at the deck's 9°). Full size; mostly off the screen. “Opens on your last day” fades in the first 120", "none"],
      ["120–400", "Scores card", "Rises", "none"],
      ["450 →", "Tray tokens → rows, bars", "Unchanged", "none"],
    ])}<h4 style="margin-top:8px">Beats: scores → program</h4>${beats([
      ["0–560", "Screens", "The shipped reading pan (<code>camera.pan</code>: 560, inOut, 6% pull-out mid-move), the same move as every other reading step. The corner does not pan: it is the table, not the screen", "<code>tap</code>"],
      ["640–1000", "Three card backs", "Slide out from under the navy card, 50 ms apart, <code>spring-pop</code>; the card lifts 3 px", "none"],
      ["860–1040", "“20 days”", "Fades in under the stack", "none"],
    ])}<h4 style="margin-top:8px">Beats: program → overview (Preview)</h4>${beats([
      ["0–560", "Screens", "The same pan", "<code>tap</code>"],
      ["0–560", "Card and deck", "Glide straight up to the overview's header instead of panning, as one object: the CTAs fade over the first 200 and the card closes up to the header's height on the same curve", "none"],
    ])}<h4 style="margin-top:8px">Beats: choose (Choose this program, or the overview's Create account &amp; start week 1)</h4>${beats([
      ["0–520", "Card and deck", "Shelve (shipped <code>table.shelve</code>): shrink to the corner deck's box, lift 20, turn to 9°, face down by 70%", "<code>tap</code>"],
      ["60–620", "Screens", "Pan to account (shipped <code>panAt</code> 60)", "none"],
      ["520", "Corner", "The deck lands on the envelope (<code>spring-pop</code>, the shipped <code>land</code>) and covers it completely: same box, same angle", "none"],
    ])}`,
      `<h4>The overview, redesigned</h4>${list(["Its top is the program card on its deck, the same shape as on results.program, without the CTAs (they are the footer's). The weeks follow under it: the mini track, then the path.", "So the deck is on screen at every step from program selection onward, and the overview's Create account &amp; start week 1 can shelve it into the corner exactly as Choose this program does. No more gap where the card has to appear from nowhere."])}
       <h4>Why the envelope is on its side</h4>${list(["Upright it is 216 wide, wider than the deck's 150, so the deck could never cover it. On its side it is 142 × 216 inside the deck's 150 × 210 (nudged 5 px up, and the stack's fanned backs add 9 px below), so the deck hides it with no sliver showing.", "It keeps its full size the whole time. What shows of it is the same corner the deck showed."])}
       <h4>Open</h4>${list(["Should the deck count say “20 days” or nothing?", "Back from account to the overview: the card comes back out of the corner deck (shipped, reversed); the envelope reappears under it. Not playable here."])}`)}</div></div>`)}

  ${sec("flow", "Flow strip", "every move that touched the deck, before and after (with A)", "", `<div class="panel" style="padding:12px 16px"><table class="lab-t"><tr><th>Move</th><th>Shipped</th><th>Proposed</th></tr>${flow.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></div>`)}

  <section class="lab-sec" id="build"><header><h2>Build notes</h2></header>
    <div class="lab-notes">
      <div class="panel"><h4>What changes in the app (with A)</h4>${list([
        "<code>step-transition.ts</code>: <code>deck</code>, <code>draw</code>, <code>undraw</code> for question cards become <code>rise</code> / <code>sink</code>; <code>throw</code> / <code>unthrow</code> become <code>lift</code> / <code>unlift</code>. <code>turn</code>, <code>pan</code>, night moves unchanged. The check gains the new names.",
        "<code>wizard.tsx</code>: no <code>&lt;Deck&gt;</code> before <code>results.program</code>. A corner layer (outside the panned regions, like <code>deckHeld</code>) holds the sealed envelope from the seal on; <code>noteExchanges</code> retargets the envelope to it (full size, rotating to −81°). The deck mounts in the same layer on the shelve, over the envelope.",
        "<code>results-step.tsx</code>: the shelve also runs from the overview. <code>program-overview-step.tsx</code>: the header becomes the program card on its deck (a <code>ProgramCard</code> shared with results, CTAs optional), carried from results.program on Preview.",
        "<code>results-step.tsx</code> (program part): the deck under the hero, and a <code>debutPlayed</code> flag so the build plays once.",
        "Docs: <code>feel/flows/onboarding.md</code> §3 rows 2–6, 4.4.9, 4.4.10, 4.5; the rounds spec's decision 6 (“the envelope trades into the deck”) is superseded.",
      ])}</div>
      <div class="panel"><h4>Reduce Motion</h4>${list(["Every arrival is a 150 ms cross-fade; the token appears in its socket; the deck is at rest with the envelope already under it."])}
        <h4>Not verified</h4>${list(["A device, a real finger, VoiceOver on the corner envelope (decoration: say nothing, as the deck).", "Rise on a 360 dp phone at font scale 1.15, where the hand starts behind the footer.", "Flip's perspective on a low-end Android."])}</div>
    </div></section>`;

  ["rise", "flip", "unfold"].forEach(mount);
  debutReset(true);
  syncSet();
}

const syncSet = () => {
  document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });
  document.querySelectorAll("[data-speed]").forEach((b) => b.classList.toggle("on", +b.dataset.speed === SPEED));
};

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { const [k, v] = set.dataset.set.split(":"); document.body.dataset[k] = v; return syncSet(); }
  const sp = e.target.closest("[data-speed]");
  if (sp) { SPEED = +sp.dataset.speed; return syncSet(); }
  if (e.target.closest("[data-reset]")) { auto = false; return Object.values(players).forEach(reset); }
  if (e.target.closest("[data-auto]")) {
    auto = true;
    Object.values(players).forEach((p) => { reset(p); autoStep(p); });
    document.getElementById("compare").scrollIntoView({ block: "start", behavior: RM ? "auto" : "smooth" });
    return;
  }
  if (e.target.closest("[data-debut]")) return debutNext();
  if (e.target.closest("[data-debut-reset]")) return debutReset();
  const envBtn = e.target.closest("[data-debut-env]");
  if (envBtn) return debutReset(envBtn.dataset.debutEnv === "1");
  if (e.target.closest("#s-debut .foot .btn")) return debutNext();
  if (e.target.closest("#s-debut .navycard .btn")) return debutNext("account");
  if (e.target.closest("#s-debut .btn-text")) return debutNext("overview");

  const shot = e.target.closest(".oa-live .shot");
  if (!shot) return;
  const p = players[shot.id.slice(2)];
  if (!p || p.busy) return;
  if (p.stage === "pre" && e.target.closest(".foot .btn")) return start(p).then(() => autoStep(p));
  if (p.stage === "note" && e.target.closest(".foot .btn")) return reset(p);
  const pick = e.target.closest(".qcard .option");
  if (!pick || p.stage !== "round") return;
  [...pick.parentElement.children].forEach((c) => c.classList.toggle("selected", c === pick));
  foot(p).innerHTML = btn("Continue");
  clearTimeout(p.timer);
  p.timer = setTimeout(() => advance(p), (RM ? 150 : 350) * SPEED);
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
if (auto) Object.values(players).forEach(autoStep);
})();
