// v1 revision lab, onboarding: design §7 and the owner's docs/product/specs/onboarding-spec.md on screen. TEMPORARY, and
// it goes with the lab (see v1-revision-lab.js). It is the lab's second half in its own file: the lab calls
// R1_ONBOARDING once with the helpers the two halves share, and gets back the screens, the hands and the stills.
//
// As in the Today half, nothing is typed here that the CMS holds: the thirteen questions, their scores, the programs
// and every line of copy come from v1-revision-lab-data.js (`R.onboarding`). The count, the scoring, the ranking and
// the reason are LOOP's (v1-revision-loop.js). The one thing written here is the analysis, which the app gets from a
// model: ANALYSIS below is three hand-written stand-ins that follow the rules, one per filled-in person.

function R1_ONBOARDING(K) {
const { R, C, L, fmt, act, esc, mainBtn, linkBtn, pick, tag, later, presets } = K;
const O = R.onboarding, P = C.programScreen, QUESTIONS = O.questions;
const STEPS = L.onboardingSteps(QUESTIONS), ORDER = DIMS.map((d) => d.id);
const indexOf = (kind) => STEPS.findIndex((s) => s.kind === kind);
const nameOf = (id) => R.dimensions.find((d) => d.id === id).name;
const LIVING = ["cohabitants", "separated", "ldr"], STATES = ["thriving", "drifting", "strained"];
const F = { welcome: "onboarding/steps/welcome-step.tsx", setup: "onboarding/steps/setup-step.tsx (new)", quiz: "onboarding/steps/quiz-step.tsx", results: "onboarding/steps/results-step.tsx",
  program: "program/program-screen.tsx (locked form)", account: "onboarding/steps/account-creation-step.tsx", signin: "onboarding/sign-in.tsx (new)" };

// ── the person going through it ──────────────────────────────────────────
// dim: the dimension picked on the intro. typing: a stepper drawn mid-edit, for one still.
const fresh = (o = {}) => ({ i: 0, side: null, existing: false, living: null, rel: null, years: 0, months: 0, dim: DIMS[0].id, typing: null, answers: {}, text: "",
  analysis: { status: "idle", text: "" }, mode: "ok", programId: null, sheet: null, email: "", emailErr: false, taken: false, code: "", codeErr: false, fx: null, ...o });
const start = (o) => ({ onb: fresh({ fx: "enter", ...o }) });

function derive(o) {
  const { dimensionScores: scores, blindspotDimension } = L.quizScores({ questions: QUESTIONS, answers: o.answers });
  const complete = ORDER.every((d) => d in scores) && !!o.rel;
  const ranked = complete ? L.rankPrograms({ programs: R.programs, state: o.rel, scores }) : [];
  const recommended = ranked[0] ?? null, program = ranked.find((p) => p.id === o.programId) ?? recommended;
  const reasonOf = (p) => L.programReason({ program: p, state: o.rel, ranked, scores, copy: P, nameOf });
  const top = recommended ? L.strongest(scores, ORDER, recommended.primary) : null;
  const profile = program && o.living ? L.profileKey(o.living, o.rel, (k) => !!R.sequences[`${program.id}-${k}`]) : null;
  return { scores, blindspotDimension, complete, ranked, recommended, program, reasonOf, top, profile, start: L.startHere(ranked) };
}

// The analysis is written by a model in the app (data-model §3.9) from the 13 answers themselves, and no prompt exists
// yet. The lab has no model, so these are written by hand, one per filled-in person below (feedback round 2, §2.2).
// They follow the rules so the screen can be judged with real-looking text: about the person, a strength before the
// area to work on, a pattern across answers and never a question quoted back, two or three sentences, under 60
// words, no score, no em dash. And never the program: not its name, not the word, not its reason.
const ANALYSIS = {
  thriving: "You follow through, and it shows: what you say and what you do line up. Where your answers get quieter is the asking. You know their routines better than what is on their mind lately.",
  drifting: "You are still curious about them, and that is worth a lot. What has gone quiet is saying things out loud: the thanks, the compliment, the small I love you. It is felt, just not heard.",
  strained: "Things are hard right now, and your answers say you have kept showing up anyway: you still do what you said you would. What gets harder is staying steady once a conversation turns tense.",
};
const PROGRAM_NAMES = R.programs.map((p) => p.name);
/** Who each text was written for: that person's strength and their Start here. */
const writtenFor = (k) => (writtenFor[k] ??= (({ top, start }) => ({ top, start }))(derive(fresh(filled(k)))));
function analysisFor(o, v = derive(o)) {
  const fallback = L.analysisFallback({ state: o.rel, copy: O.results, top: nameOf(v.top), dimension: nameOf(v.recommended.primary) });
  // A hand-written text is only true of the person it was written for. Answers picked by hand in Play it that give
  // another strength or another Start here get the fallback sentence, which is built from their own result.
  const mine = writtenFor(o.rel), stub = v.top === mine.top && v.start === mine.start;
  const written = stub ? ANALYSIS[o.rel] : fallback;
  // The app keeps what the model wrote only if it passes the rules; otherwise the fallback takes its place.
  return { written: L.analysisAccepts(written, PROGRAM_NAMES) ? written : fallback, fallback, stub };
}
/** Arriving on Results: the graph at once, the analysis in a skeleton, then the text or the fallback. */
function toResults(o) {
  o.i = indexOf("results"); o.sheet = null; o.fx = "draw";
  if (o.analysis.status !== "idle") return; // cached with the answers: a return to Results does not ask again
  o.analysis = { status: "loading", text: "" };
  const { written, fallback } = analysisFor(o);
  const [ms, status, text] = o.mode === "ok" ? [1400, "shown", written] : o.mode === "slow" ? [O.results.analysisTimeout * 1000, "fallback", fallback] : [700, "fallback", fallback];
  later(ms, () => { o.analysis = { status, text }; o.fx = "analysis"; });
}

// ── the screens ──────────────────────────────────────────────────────────
const cta = (label, attrs, on = true) => (on ? mainBtn(label, attrs) : mainBtn(label, `${attrs} aria-disabled="true"`).replace('class="ledge ', 'class="ledge disabled '));
const links = (...items) => `<div class="r1links">${items.join("")}</div>`;
const emailField = (o, placeholder, error) => `<input class="field ${o.emailErr ? "error" : ""}" id="onbemail" type="email" inputmode="email" autocomplete="email" placeholder="${placeholder}" value="${esc(o.email)}">${o.emailErr ? `<span class="t-meta fielderr">${error}</span>` : ""}`;

function screen(o) {
  const v = derive(o), st = STEPS[o.i], left = L.leftCount(STEPS, o.i);
  const top = ({ back = true } = {}) => stepTopR1({ back: back ? act("obBack") : "", left: left ? fmt(O.setup.remaining, { n: left }) : "" });

  if (o.side === "signin") { const S = O.signIn;
    return { file: F.signin, body: `${top()}${stepHeadR1(S.title)}<div class="stack g12">${appleBtnR1(S.appleCta, act("obSignInWith"))}${googleBtnR1(S.googleCta, act("obSignInWith"))}${orLineR1(O.account.divider)}${emailField(o, O.account.emailPlaceholder, O.account.emailError)}</div>`,
      foot: cta(S.emailCta, act("obSendLink")) }; }
  if (o.side === "code") { const S = O.signIn;
    return { file: F.signin, body: `${top()}${stepHeadR1(S.codeTitle, fmt(o.existing ? S.codeExisting : S.codeBody, { email: `<b>${esc(o.email)}</b>` }))}
        <div class="stack"><input class="field codefield ${o.codeErr ? "error" : ""}" id="onbcode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" aria-label="6-digit code" value="${esc(o.code)}">${o.codeErr ? `<span class="t-meta fielderr center">${S.codeError}</span>` : ""}</div>`,
      foot: `${cta(S.codeCta, act("obCode"), /^\d{6}$/.test(o.code))}${links(linkBtn(S.resend, act("obResend")))}` }; }

  if (st.kind === "welcome") { const W = O.welcome;
    return { file: F.welcome, cls: "stagephone",
      // The logo is three quarters of its first size; the ring keeps its own, so there is more air between them. The
      // title's two lines and the tagline are centred under it (feedback round 2, §7).
      body: stage(`<div class="wart w-glow"><i class="wglow a"></i><i class="wglow b"></i><i class="wglow c"></i>${welcomeRingR1({ cls: o.fx === "enter" ? "fx-in" : "" })}<img class="wlogo" src="logo.png" alt="" width="162" height="162"></div>
        <div class="stack g12 wcopy"><div class="t-display">${W.title.split("\n").map(esc).join("<br>")}</div><div class="t-body muted">${W.tagline}</div></div>`),
      foot: `${mainBtn(W.cta, act("obNext"))}<div class="center" style="padding-top:6px"><button class="link" ${act("obSignIn")}>${W.signInLink}</button></div>` }; }

  if (st.kind === "setup") { const S = O.setup, set = L.togetherMonths(o) > 0;
    const num = (field, unit, max) => numStepR1({ value: o[field], unit, minus: `${act("obStep", `${field}:-1`)} data-hold`, plus: `${act("obStep", `${field}:1`)} data-hold`, atMin: o[field] <= 0, atMax: o[field] >= max,
      typed: `data-typed="obType" data-arg="${field}"`, focus: o.typing === field, cls: set ? "" : "unset" });
    return { file: F.setup, cls: o.typing ? "kbd" : "", pre: o.typing ? numpad() : "", body: `${top()}${stepHeadR1(S.title, S.subtitle)}
        ${segR1(S.livingLabel, LIVING.map((k) => ({ label: S.livingOptions[k], selected: o.living === k, act: act("obLiving", k) })))}
        ${segR1(S.stateLabel, STATES.map((k) => ({ label: S.stateOptions[k], selected: o.rel === k, act: act("obRel", k) })))}
        <div class="stack g8"><span class="t-overline">${S.timeLabel}</span><div class="steppair">${num("years", S.yearsUnit, S.maxYears)}${num("months", S.monthsUnit, 11)}</div></div>`,
      foot: cta(S.ctaText, act("obNext"), L.setupComplete({ living: o.living, state: o.rel, years: o.years, months: o.months })) }; }

  if (st.kind === "intro") { const I = O.intro;
    return { file: F.quiz, body: `${top()}${stepHeadR1(I.title, I.body)}
        <div class="wrap" style="gap:14px"><span class="metax">${icon("clock")}${I.timeChip}</span><span class="metax">${icon("check")}${I.noteChip}</span></div>
        ${dimPickerR1({ dims: DIMS.map((d) => ({ ...d, ...R.dimensions.find((x) => x.id === d.id) })), selected: o.dim, act: (id) => act("obDim", id), fx: o.fx === "dim" ? "fx-swap" : "" })}`, foot: cta(I.cta, act("obNext")) }; }

  if (st.kind === "question") { const q = QUESTIONS[st.index], picked = o.answers[q.key];
    const options = q.options.map((x) => pick(x.label, picked === x.value, `${act("obAnswer", x.value)} role="radio" aria-checked="${picked === x.value}"`)).join("");
    return { file: F.quiz, body: `${top()}${questionCardR1(q.title, options, o.fx === "next" || o.fx === "back" ? o.fx : "")}`, foot: cta(O.quiz.cta, act("obNext"), picked != null) }; }

  if (st.kind === "text") { const T = O.freeText, typed = !!o.text.trim();
    return { file: F.quiz, body: `${top()}${stepHeadR1(T.title, T.subtext)}${linedFieldR1({ id: "onbtext", placeholder: T.placeholder, value: esc(o.text), limit: T.limit })}`,
      foot: `${cta(T.cta, act("obNext"), typed)}<div class="r1links ${typed ? "gone" : ""}" id="onbskip">${linkBtn(T.skip, act("obSkip"))}</div>` }; }

  if (st.kind === "results") { const X = O.results, a = o.analysis;
    const dims = DIMS.map((d) => ({ ...d, name: nameOf(d.id), score: v.scores[d.id] }));
    return { file: F.results, body: `${stepHeadR1(X.title)}<div class="resultgraph">${spiderR1(dims, { size: 330, scores: true, draw: o.fx === "draw", mark: { id: v.start, label: X.startHere } })}</div>
        ${analysisR1(a.status === "shown" || a.status === "fallback" ? a.text : "", { fx: o.fx === "analysis" ? "fx-rise" : "" })}`, foot: cta(X.cta, act("obNext")) }; }

  if (st.kind === "program") { const p = v.program;
    const rows = p.stages.map((s, i) => stageRowR1({ label: fmt(R.config.formats.stageLine, { n: i + 1, theme: s.theme }), intent: s.intent, intensity: s.intensity, word: R.config.effort[s.intensity],
      tiles: Array.from({ length: 5 }, (_, j) => ({ n: i * 5 + j + 1, state: "later" })), locked: i > 0, cls: "preview" })).join("");
    const others = v.ranked.filter((x) => x.id !== p.id);
    return { file: F.program, body: `${top()}<div class="stack g12"><div class="stack g4"><span class="t-overline">${P.eyebrow}</span><h3 class="t-display">${p.name}</h3></div>${reasonCardR1({ dim: dimById(p.primary), reason: v.reasonOf(p) })}<span class="t-meta">${fmt(P.meta, { stages: p.stages.length, actions: p.stages.length * 5 })}</span></div>
        <div class="stack" style="gap:20px">${rows}</div>`,
      foot: `${freeBlockR1(P.freeBlock)}${cta(P.startCta, act("obNext"))}${others.length ? links(linkBtn(P.otherProgramsCta, act("obOthers"))) : ""}`,
      sheet: o.sheet === "others" ? sheetR1(P.otherProgramsTitle, `<div class="stack">${others.map((x) => programRowR1({ name: x.name, reason: v.reasonOf(x), act: act("obPick", x.id), dim: dimById(x.primary) })).join("")}</div>`, { close: act("obCloseSheet"), fx: o.fx === "sheet" ? "rise" : "" }) : "" }; }

  const A = O.account;
  return { file: F.account, body: `${top()}${stepHeadR1(A.title, A.body)}<div class="stack g12">${appleBtnR1(A.appleCta, act("obWith", "apple"))}${googleBtnR1(A.googleCta, act("obWith", "google"))}${orLineR1(A.divider)}${emailField(o, A.emailPlaceholder, A.emailError)}</div>`,
    foot: `${cta(A.emailCta, act("obEmail"))}${links(linkBtn(A.signInLink, act("obSignIn")))}` };
}

/** A drawing of the system's number pad under its Done bar, for the one still that shows a number being typed. In
 *  the app the pad is the system's; it has no return key, which is why the bar is there. */
const numpad = () => `<div class="syskbd" aria-hidden="true"><div class="kbdbar"><b>Done</b></div><div class="kbdkeys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map((k) => `<span class="${k === "" ? "none" : k === "⌫" ? "fn" : ""}">${k}</span>`).join("")}</div></div>`;

const idOf = (o) => (o.side ? `sign-in.${o.side === "code" ? "code" : "start"}` : STEPS[o.i].kind === "question" ? `question ${STEPS[o.i].index + 1} of ${QUESTIONS.length}` : STEPS[o.i].kind);
function phone(o, { id = `${idOf(o)} (live)`, live = false } = {}) {
  const s = screen(o);
  return `<div class="shot" id="s-${id.replace(/[^a-z0-9]+/gi, "-")}"><header><b>${id}</b><small>${s.file}</small></header>
    <div class="phone r1phone onb ${s.cls ?? ""} ${live ? "live" : "still"}">${s.pre ?? ""}${s.sheet ?? ""}<div class="body">${s.body}</div>${s.foot ? `<div class="foot">${s.foot}</div>` : ""}</div></div>`;
}

// ── the user's hands ─────────────────────────────────────────────────────
const read = (id, held) => { const el = document.getElementById(id); return el && typeof el.value === "string" ? el.value : held; };
const go = (o, i) => { const a = STEPS[o.i].kind, b = STEPS[i].kind; o.fx = a === "question" && b === "question" ? (i > o.i ? "next" : "back") : "enter"; o.i = i; o.sheet = null; o.moves = (o.moves ?? 0) + 1; };
const answersChanged = (o) => { o.analysis = { status: "idle", text: "" }; o.programId = null; };
/** The account exists: hand over to Today. The run is written only now, on a settled user (design §7). */
const enrolment = (o, via = "apple") => { const v = derive(o);
  // What the Me tab needs of the answers: the time together as months, the blind spot named, and how the account was
  // made. An email account is unconfirmed until its link is opened; Apple and Google hand over an address of their own.
  const account = via === "email" ? { via, email: o.email, confirmed: false } : { via, email: via === "apple" ? "sam@icloud.com" : "sam@gmail.com", confirmed: true };
  return { enrol: { programId: v.program.id, living: o.living, rel: o.rel, baseline: v.scores, togetherMonths: L.togetherMonths(o), blind: v.blindspotDimension, account } }; };

const HANDS = {
  obNext: (o) => { const st = STEPS[o.i];
    if (st.kind === "setup" && !L.setupComplete({ living: o.living, state: o.rel, years: o.years, months: o.months })) return;
    if (st.kind === "question" && o.answers[st.key] == null) return;
    if (st.kind === "text") { o.text = read("onbtext", o.text).trim(); return o.text ? toResults(o) : undefined; }
    if (st.kind !== "account") go(o, o.i + 1); },
  obSkip: (o) => { o.text = ""; toResults(o); },
  obBack: (o) => { if (o.side) { o.side = o.side === "code" && !o.existing ? "signin" : null; o.existing = false; o.codeErr = false; o.emailErr = false; o.fx = "enter"; return; }
    if (STEPS[o.i].kind === "text") o.text = read("onbtext", o.text);
    if (o.i > 0) go(o, o.i - 1); },
  obLiving: (o, v) => { o.living = v; answersChanged(o); },
  obRel: (o, v) => { o.rel = v; answersChanged(o); },
  obStep: (o, arg) => { const [field, delta] = arg.split(":"); Object.assign(o, L.stepTogether(o, field, +delta, O.setup.maxYears)); },
  // A number typed in place of the stepper's (round 2, §6): held to the same bounds, and left empty it changes nothing.
  obType: (o, arg) => { const [field, typed] = arg.split("|"); Object.assign(o, L.typeTogether(o, field, typed, O.setup.maxYears)); },
  obDim: (o, id) => { o.dim = id; o.fx = "dim"; },
  // One tap moves on (round 3, §1): the pick shows selected, and 350 ms later the next step arrives, as in the
  // 26 November build. Once only, and dropped if Back or Continue got there first. Continue stays for an answer
  // already given, and is the only way on with a screen reader (the lab has none, so it always advances).
  obAnswer: (o, v) => { const at = o.i, moves = o.moves ?? 0; o.answers[STEPS[at].key] = v; answersChanged(o);
    if (L.quizAdvances({ step: STEPS[at], screenReader: false })) later(L.QUIZ_ADVANCE, () => { if (o.i === at && (o.moves ?? 0) === moves && !o.side) go(o, at + 1); }); },
  obOthers: (o) => { o.sheet = "others"; o.fx = "sheet"; },
  obCloseSheet: (o) => { o.sheet = null; },
  obPick: (o, id) => { o.programId = +id; o.sheet = null; o.fx = "enter"; },
  obWith: (o, via) => enrolment(o, via || "apple"),
  obEmail: (o) => { o.email = read("onbemail", o.email).trim(); o.emailErr = !L.emailOk(o.email); if (o.emailErr) return;
    // An email that already has an account does not go on to Today as a second one: it signs in (design §7).
    if (o.taken) { o.side = "code"; o.existing = true; o.code = ""; o.codeErr = false; return; }
    return enrolment(o, "email"); },
  obSignIn: (o) => { o.side = "signin"; o.emailErr = false; o.fx = "enter"; },
  obSignInWith: () => ({ signedIn: true }),
  obSendLink: (o) => { o.email = read("onbemail", o.email).trim(); o.emailErr = !L.emailOk(o.email); if (!o.emailErr) { o.side = "code"; o.existing = false; o.code = ""; o.codeErr = false; } },
  obCode: (o) => { o.code = read("onbcode", o.code).replace(/\D/g, ""); if (!/^\d{6}$/.test(o.code)) return; o.codeErr = o.code === "000000"; return o.codeErr ? undefined : { signedIn: true }; },
  obResend: (o) => { o.code = ""; o.codeErr = false; },
  // what a user cannot do: the lab's own controls
  obJump: (o, i) => { o.side = null; if (STEPS[+i].kind === "results") return toResults(o); go(o, +i); },
  obPersona: (o, k) => { Object.assign(o, fresh({ mode: o.mode, taken: o.taken }), filled(k)); toResults(o); },
  obMode: (o, m) => { o.mode = m; if (STEPS[o.i].kind === "results") { o.analysis = { status: "idle", text: "" }; toResults(o); } else o.analysis = { status: "idle", text: "" }; },
  obTaken: (o, v) => { o.taken = v === "yes"; },
};
/** Typing never re-renders the phone: it would drop the caret. It moves the state and the one button that depends on it. */
function onInput(o, el) {
  const btn = () => document.querySelector("#live .foot .ledge.btn");
  if (el.id === "onbtext") { o.text = el.value; btn()?.classList.toggle("disabled", !o.text.trim()); document.getElementById("onbskip")?.classList.toggle("gone", !!o.text.trim()); }
  if (el.id === "onbemail") o.email = el.value;
  if (el.dataset?.typed === "obType") el.value = el.value.replace(/\D/g, "").slice(0, 2); // digits only, two at most; committed on leaving the field
  if (el.id === "onbcode") { el.value = o.code = el.value.replace(/\D/g, "").slice(0, 6); btn()?.classList.toggle("disabled", o.code.length !== 6); }
}

// ── three people, so a screen late in the flow can be opened without thirteen taps ──
// pattern: per dimension, which of the four answers (0 Rarely … 3 Almost always) each of its two questions gets.
const PERSONAS = {
  thriving: { label: "Thriving, together 6 years", why: "Lowest on Curiosity, their blind spot. Typed a line.", living: "cohabitants", rel: "thriving", years: 6, months: 4, blind: "curiosity",
    pattern: { presence: [2, 3], expression: [2, 2], initiative: [2, 1], resilience: [3, 2], curiosity: [1, 2], reliability: [3, 3] }, text: "More curiosity about each other, the way it was when we first met." },
  drifting: { label: "Drifting, long distance", why: "Lowest on Expression. Skipped the free text.", living: "ldr", rel: "drifting", years: 2, months: 9, blind: "presence",
    pattern: { presence: [1, 2], expression: [0, 1], initiative: [2, 2], resilience: [1, 2], curiosity: [2, 3], reliability: [2, 2] }, text: "" },
  strained: { label: "Strained, living apart", why: "The state picks the program, not a score.", living: "separated", rel: "strained", years: 11, months: 0, blind: "initiative",
    pattern: { presence: [1, 1], expression: [1, 2], initiative: [1, 1], resilience: [0, 1], curiosity: [2, 2], reliability: [2, 3] }, text: "Being able to talk without it turning into a fight." },
};
function filled(k, upTo = QUESTIONS.length) {
  const p = PERSONAS[k], seen = {}, answers = {};
  QUESTIONS.slice(0, upTo).forEach((q) => { answers[q.key] = q.isBlindSpot ? p.blind : q.options[p.pattern[q.dimension][(seen[q.dimension] = (seen[q.dimension] ?? -1) + 1)]].value; });
  return { living: p.living, rel: p.rel, years: p.years, months: p.months, answers, text: p.text };
}

// ── beside the live phone ────────────────────────────────────────────────
function panel(o) {
  const v = derive(o), pill = (name, arg, label, on, off = false) => `<button class="nf-pill ${on ? "on" : ""}" ${act(name, arg)} ${off ? "disabled" : ""}>${label}</button>`;
  const label = (s) => (s.kind === "question" ? s.index + 1 : { welcome: "Welcome", setup: "Setup", intro: "Intro", text: "Free text", results: "Results", program: "Program", account: "Account" }[s.kind]);
  const reach = (i) => i <= indexOf("setup") || (L.setupComplete({ living: o.living, state: o.rel, years: o.years, months: o.months }) && (i <= indexOf("text") ? STEPS.slice(indexOf("intro") + 1, i).every((s) => s.kind !== "question" || o.answers[s.key] != null) : v.complete));
  const left = L.leftCount(STEPS, o.i);
  const rank = !v.complete ? `<p class="nf-why">The ranking appears once the setup and all 13 questions are answered.</p>` : `<table class="lab-t"><tr><th>#</th><th>Program</th><th>Built on</th><th>Supported by</th><th>Its one reason</th></tr>
      ${v.ranked.map((p, i) => `<tr class="${p.id === v.program.id ? "isopen" : ""}"><td>${i + 1}</td><td>${p.name}${i === 0 ? " <i>(recommended)</i>" : ""}</td><td>${nameOf(p.primary)} ${v.scores[p.primary]}</td><td>${nameOf(p.supporting)} ${v.scores[p.supporting]}</td><td>${v.reasonOf(p)}</td></tr>`).join("")}</table>
      <p class="nf-why">${o.rel === "strained" ? "Strained: only these two are offered, and the reason is the state." : "Ranked by the lowest score on each program's primary dimension, ties by the supporting one, then program number."}
        Start here sits on <b>${nameOf(v.start)}</b>. Blind spot: ${v.blindspotDimension ? `${nameOf(v.blindspotDimension)} (15 off, as the app scores it now)` : "none"}. Enrols with profile <code>${v.profile}</code>.</p>`;
  return `<div class="panel nf-ctl">
    <h4>Start from</h4>${presets()}
    <h4>Answer for me <span class="nf-why">(fills the setup and all 13 answers, then opens Results)</span></h4>
    <div class="nf-presets">${Object.entries(PERSONAS).map(([k, p]) => `<button class="nf-preset" ${act("obPersona", k)}><span><span class="t-label" style="font-weight:700">${p.label}</span><br><span class="nf-why">${p.why}</span></span></button>`).join("")}</div>
    <h4>Where they are <span class="nf-why">(a step opens once the ones before it are answered)</span></h4>
    <div class="nf-row">${STEPS.map((s, i) => pill("obJump", i, label(s), i === o.i && !o.side, !reach(i))).join("")}</div>
    <div class="readout"><span><b>${left ? fmt(O.setup.remaining, { n: left }) : "hidden"}</b>the count, top right</span><span><b>${o.rel ? O.setup.stateOptions[o.rel] : "not set"}</b>right now it feels</span>
      <span><b>${L.togetherMonths(o)} months</b>time together, as stored</span><span><b>${Object.keys(o.answers).length} of ${QUESTIONS.length}</b>answered</span></div>
    <div class="nf-row"><span class="lbl">The analysis</span>${[["ok", "Written in time"], ["slow", `Slow: fallback after ${O.results.analysisTimeout} s`], ["fail", "Fails: fallback"]].map(([k, l]) => pill("obMode", k, l, o.mode === k)).join("")}</div>
    <div class="nf-row"><span class="lbl">The email</span>${[["no", "Is new"], ["yes", "Already has an account"]].map(([k, l]) => pill("obTaken", k, l, o.taken === (k === "yes"))).join("")}</div>
    <p class="nf-why">On the code screen any six digits sign in, and 000000 shows the error. Signing in opens an account that is already three actions into a program.</p>
    <h4>Why this program</h4>${rank}
  </div>`;
}

// ── the gallery: every step, still ───────────────────────────────────────
function gallery() {
  const shot = (kind, id, o) => phone(o, { id }).replace(`<b>${id}</b>`, `<b>${id}${tag(kind)}</b>`);
  const at = (kind, k, over = {}) => { const o = fresh({ ...(k ? filled(k) : {}), i: indexOf(kind), ...over }); return o; };
  const result = (k, over = {}) => { const o = at("results", k); const a = analysisFor(o); return Object.assign(o, { analysis: { status: "shown", text: a.written } }, over); };
  const q = (n, k, upTo, over = {}) => fresh({ ...filled(k, upTo), text: "", i: indexOf("intro") + n, ...over });
  const withFallback = (k) => { const o = at("results", k); return Object.assign(o, { analysis: { status: "fallback", text: analysisFor(o).fallback } }); };
  return {
    start: [
      shot("changed", "welcome", fresh()),
      shot("new", "setup · nothing set", fresh({ i: indexOf("setup") })),
      shot("new", "setup · all three set", at("setup", "drifting")),
      shot("new", "setup · typing the years", at("setup", "drifting", { years: 12, months: 0, typing: "years" })),
      shot("changed", "intro", at("intro", "drifting")),
    ].join(""),
    quiz: [
      shot("changed", "question · no answer yet", q(1, "thriving", 0)),
      shot("changed", "question · answered", q(4, "thriving", 4)),
      shot("changed", "question 13 · the blind spot", q(13, "thriving", 13)),
      shot("changed", "free-text · empty", at("text", "thriving", { text: "" })),
      shot("changed", "free-text · typed", at("text", "thriving")),
    ].join(""),
    results: [
      shot("changed", "results · thriving", result("thriving")),
      shot("changed", "results · strained", result("strained")),
      shot("new", "results · analysis being written", at("results", "drifting", { analysis: { status: "loading", text: "" } })),
      shot("new", "results · fallback", withFallback("drifting")),
    ].join(""),
    program: [
      shot("changed", "program · locked form", at("program", "thriving")),
      shot("changed", "program · strained", at("program", "strained")),
      shot("new", "sheet.other-programs", at("program", "thriving", { sheet: "others" })),
      shot("new", "program · another one picked", at("program", "thriving", { programId: 4 })),
    ].join(""),
    account: [
      shot("changed", "account", at("account", "thriving")),
      shot("changed", "account · not an email", at("account", "thriving", { email: "sam@", emailErr: true })),
      shot("changed", "sign-in", fresh({ side: "signin" })),
      shot("new", "sign-in · the code", fresh({ side: "code", email: "sam@example.com", code: "4071" })),
      shot("new", "account · the email is taken", at("account", "thriving", { side: "code", existing: true, email: "sam@example.com" })),
    ].join(""),
  };
}

return { start, phone, panel, HANDS, onInput, gallery, derive, analysisFor, PERSONAS, STEPS, idOf, filled, enrolment };
}
