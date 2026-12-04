// v1 revision lab, the end of a program: design §12 and the owner's core loop doc, section 10, on screen. TEMPORARY,
// and it goes with the lab (see v1-revision-lab.js). It is the lab's fourth slice in its own file: the lab calls
// R1_ENDING once with the helpers the halves share, and gets back the four full screens that follow action 20: the
// program moment, the sealed letter back and opened, and the next-program screen. They are drawn over the Today user
// (`s`), whose routing, purchases, second run and stills stay in v1-revision-lab.js.
//
// As everywhere in the lab, no line of copy is typed here. The moment's two lines are the celebration pool's
// (`C.celebrationLines`), its button and the letter's are `C.programEnd`, the next-program screen keeps the build's
// own copy (`C.nextProgram`), and the reason, the meta line and "See other programs" are the program screen's. What
// follows what is LOOP's (programEndStep); who is offered what is LOOP's too (nextPrograms, programReason).

function R1_ENDING(K) {
const { R, C, L, fmt, act, esc, mainBtn, ctaBtn, linkBtn, programOf, scoredDims, nextList, longDate } = K;
const E = C.programEnd, N = C.nextProgram, P = C.programScreen, LINES = C.celebrationLines, SL = R.paywall.sealedLetter, SETUP = R.onboarding.setup;
const F = { moment: "scenes/program-end.tsx (was celebrations/program-complete)", letter: "components/paywall/sealed-letter.tsx (opened)", next: "scenes/home/next-region.tsx" };
const SCREENS = ["moment", "letterBack", "letterOpen", "next"], STATES = ["thriving", "drifting", "strained"];
const nameOf = (id) => R.dimensions.find((d) => d.id === id).name;
const statsOf = (s) => fmt(LINES.programEndStats, { n: 20, days: L.daysTaken(s.run) });

/** The next-program screen for this user: the state they answer with, who that leaves, and the one on the card.
 *  The state is the check-in's first question (core loop §10); it takes effect when a program is started. */
function offer(s, d) {
  const rel = s.ui.nextRel ?? s.rel, { ranked, locked } = nextList(s, d.scores, rel);
  const program = ranked.find((p) => p.id === s.ui.pick) ?? ranked[0] ?? null;
  const reasonOf = (p) => L.programReason({ program: p, state: rel, ranked, scores: d.scores, copy: P, nameOf });
  return { rel, ranked, locked, program, reasonOf, others: ranked.filter((p) => p !== program) };
}

// The program moment: one of the two night screens. The graph is the object; the bonus lands on the program's own
// dimension, and the dashed outline is where this program started.
function moment(s, d) {
  const p = programOf(s), to = d.scores[p.primary], from = d.beforeBonus[p.primary];
  return { file: F.moment, cls: "full stagephone", foot: mainBtn(E.continueCta, act("endNext")),
    body: programMomentR1({ eyebrow: p.name, seals: stageSealsR1(p.stages.map((st) => st.theme)), title: LINES.programEnd[0], stats: statsOf(s), cls: s.ui.fx === "moment" ? "fx-moment" : "",
      graph: spiderR1(scoredDims(d.scores), { size: 330, scores: true, ghost: s.run.startScores, step: { id: p.primary, from, to } }), bonus: bonusR1({ name: nameOf(p.primary), from, to }) }) };
}
// The letter comes back as the object the user sealed, and they open it themselves.
const letterBack = (s) => ({ file: F.letter, cls: "full stagephone", foot: mainBtn(E.openLetterCta, act("openLetter")),
  body: letterBackR1({ label: SL.envelope, act: act("openLetter"), cls: s.ui.fx === "screen" ? "fx-back" : "" }) });
const letterOpen = (s) => ({ file: F.letter, cls: "full stagephone", foot: mainBtn(E.continueCta, act("endNext")),
  body: letterOpenR1({ date: fmt(E.letterDate, { date: longDate(s.letter.sealedOn) }), title: SL.title, text: esc(s.letter.text), privacy: SL.privacy, cls: s.ui.fx === "open" ? "fx-open" : "" }) });

// The next-program screen (a subscriber's): the state again, one recommended program with its one reason, the rest
// behind "See other programs".
function next(s, d) {
  const u = s.ui, o = offer(s, d), p = o.program;
  const head = `${closeTopR1(act("closeNext"))}<div class="stack g4"><span class="t-overline">${fmt(N.overline, { program: programOf(s).name })}</span><h3 class="t-display">${N.title}</h3></div>
    ${segR1(N.stateLabel, STATES.map((k) => ({ label: SETUP.stateOptions[k], selected: o.rel === k, act: act("nextRel", k) })))}`;
  const cls = `full ${u.fx === "screen" ? "fx-screen" : ""}`;
  // Nothing left that fits this state: the state can still be changed, and Today is one press away.
  if (!p) return { file: F.next, cls, body: `${head}${stateView("empty", N.emptyState.heading, "", "")}`, foot: mainBtn(N.emptyState.cta, act("closeNext")) };
  const card = nextPickR1({ name: p.name, reason: o.reasonOf(p), meta: fmt(P.meta, { stages: p.stages.length, actions: p.stages.length * 5 }), cls: u.fx === "pick" ? "fx-pick" : "",
    stages: p.stages.map((st, i) => ({ label: fmt(R.config.formats.stageLine, { n: i + 1, theme: st.theme }), intensity: st.intensity })) });
  return { file: F.next, cls, body: `${head}${card}`,
    foot: `${ctaBtn(N.chooseCta, act("startNext"), d.canStart(p.id) === "open")}${o.others.length || o.locked.length ? `<div class="r1links">${linkBtn(P.otherProgramsCta, act("nextOthers"))}</div>` : ""}` };
}
/** Behind "See other programs": the others open to this state, each with its one reason, then the ones still locked. */
function othersSheet(s, d) {
  const o = offer(s, d);
  const rows = o.others.map((x) => programRowR1({ name: x.name, reason: o.reasonOf(x), act: act("nextPick", x.id), dim: dimById(x.primary) })).join("");
  const locked = o.locked.map(({ program, toGo }) => lockedRowR1({ name: program.name, label: toGo === 1 ? N.lockedLabelOne : fmt(N.lockedLabelOther, { count: toGo }) })).join("");
  return sheetR1(P.otherProgramsTitle, `<div class="stack">${rows}${locked}</div>`, { close: act("close"), fx: s.ui.fx === "sheet" ? "rise" : "" });
}

const screen = (s, d) => ({ moment, letterBack, letterOpen, next })[s.ui.screen](s, d);
const owns = (name) => SCREENS.includes(name);
/** The screen in words, for a note pinned to the live phone. */
const idOf = (s) => ({ moment: "program moment", letterBack: "sealed letter · back at action 20", letterOpen: "sealed letter · opened", next: `next program (${s.ui.nextRel ?? s.rel})` })[s.ui.screen];

return { screen, owns, idOf, offer, othersSheet, statsOf };
}
