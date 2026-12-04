// v1 revision lab, the Me tab: design §13 on screen. TEMPORARY, and it goes with the lab (see v1-revision-lab.js).
// It is the lab's fifth slice in its own file: the lab calls R1_ME once with the helpers the halves share, and gets
// back the tab's body and its sheets. They are drawn for the Today user (`s`): the tab bar, the hands that change a
// setting, what signing out does and the stills stay in v1-revision-lab.js.
//
// As everywhere in the lab, no line of copy is typed here. The tab's own lines are `R.me` (the profile page's v1
// group: progress, identity, settings) and the lines of the build it keeps are `R.me.kept`. A dimension's insight
// line is its score band's (`R.dimensions[].bands`). What is shown follows LOOP: gains, together, strongest, lowest,
// blindSpotFact, bandOf, needsConfirm.

function R1_ME(K) {
const { R, C, L, fmt, act, esc, mainBtn, linkBtn, stub, programOf, scoredDims, longDate } = K;
const M = R.me, P = M.progress, I = M.identity, S = M.settings, A = M.account, B = M.kept, SL = R.paywall.sealedLetter;
const FILE = "scenes/home/profile-region.tsx";
const ORDER = R.dimensions.map((d) => d.id);
const bandsOf = (id) => R.dimensions.find((d) => d.id === id).bands;

/** Everything the tab says about this user, from the same state Today reads. */
function facts(s, d) {
  const scores = d.scores, gains = L.gains(scores, s.baseline);
  const t = L.together({ months: s.togetherMonths, sinceKey: s.joinedOn, nowKey: L.keyOf(s.now) });
  const unit = { years: B.yearsTogether, year: B.yearTogether, months: I.monthsTogether, month: I.monthTogether };
  return { scores, gains, moved: Object.keys(gains).length > 0,
    done: s.history.reduce((n, h) => n + h.completions.length, 0) + s.run.completions.length,
    line: [B.living[s.living], t ? fmt(unit[t.unit], { n: t.n }) : ""].filter(Boolean).join(" · "),
    // Focus is what the program in hand is built on. Where to grow is the lowest score. They are often the same.
    focus: programOf(s).primary, top: L.strongest(scores, ORDER), low: L.lowest(scores, ORDER), blind: L.blindSpotFact(s.blind, scores, ORDER) };
}
const insightOf = (id, score) => { const band = L.bandOf(bandsOf(id), score); return band ? fmt(P.insightLine, { dimension: dimById(id).name, band: band.copy }) : dimById(id).name; };

function head(s, d, f, { empty = false } = {}) {
  const focus = dimById(f.focus);
  const stats = statTilesR1([
    { value: `<b>${empty ? B.empty : f.done}</b>`, label: B.statActions },
    { value: empty ? `<b>${B.empty}</b>` : fmt(P.statThisWeekValue, { n: `<b>${d.pos.thisWeek}</b>`, target: d.pos.target }), label: P.statThisWeekLabel },
    { value: empty ? `<b>${B.empty}</b>` : `${tokenX(focus, 24)}<b class="statname">${focus.name}</b>`, label: B.statFocus, wide: true },
  ]);
  // An address Apple has hidden is a relay nobody recognises: the card then says how they signed in.
  const who = L.hiddenEmail(s.account) ? fmt(A.signedInWith, { provider: "Apple" }) : esc(s.account.email);
  return identityR1({ account: who, line: f.line, pro: s.ent === "premium" ? B.pro : "", stats });
}
const confirmRow = (s) => (L.needsConfirm(s.account)
  ? quietRowR1({ text: I.confirmEmail, link: I.confirmResend, act: act("meResend"), done: s.ui.resent ? fmt(I.confirmSent, { email: esc(s.account.email) }) : "" }) : "");

/** The graph is Results' graph, on today's scores. Once anything has moved, the quiz result is the dashed outline
 *  and each score that grew carries its gain. Nothing is shown at zero. */
function graph(s, f) {
  const gains = Object.fromEntries(Object.entries(f.gains).map(([id, n]) => [id, fmt(P.gain, { n })]));
  return `<div class="stack g12"><span class="t-overline">${B.chartTitle}</span><div class="card-flat megraph">
    ${spiderR1(scoredDims(f.scores), { size: 330, scores: true, ghost: f.moved ? s.baseline : null, gains })}${f.moved ? ghostLegendR1(P.baselineLegend) : ""}</div></div>`;
}
function insights(f) {
  const rows = [{ dim: dimById(f.top), label: B.strongest, line: insightOf(f.top, f.scores[f.top]) }, { dim: dimById(f.low), label: B.grow, line: insightOf(f.low, f.scores[f.low]) }];
  if (f.blind) rows.push({ dim: dimById(f.blind.picked), label: B.blindSpot,
    line: fmt(f.blind.kind === "match" ? B.blindSpotMatch : B.blindSpotDiffer, { picked: dimById(f.blind.picked).name, lowest: dimById(f.blind.lowest).name }) });
  return insightsR1(rows);
}
/** Three settings, on the tab itself. The two times decide the day whether or not notifications are allowed; the
 *  offers switch needs them, so it rests until they are. A morning time changed today says when it takes over. */
function settings(s, d) {
  const allowed = s.notif === "allowed", changedToday = s.settings.morningChangedOn === d.key;
  const under = s.notif === "refused" ? `<div class="setnote"><span class="t-meta">${B.notificationsOff}</span><div class="r1links">${linkBtn(B.openSettings, act("meOpenSettings"))}</div></div>`
    : s.notif === "unasked" ? `<div class="r1links">${linkBtn(S.turnOn, act("meTurnOn"))}</div>` : "";
  return `<div class="stack g12"><span class="t-overline">${S.title}</span><div class="stack">
    ${settingRowR1({ label: S.morningTime, sub: changedToday ? S.morningFromTomorrow : S.morningSub, value: L.clock(s.settings.morning), act: act("meTime", "morning") })}
    ${settingRowR1({ label: S.eveningTime, sub: S.eveningSub, value: L.clock(s.settings.evening), act: act("meTime", "evening") })}
    ${switchRowR1({ label: S.offers, on: allowed && s.offers, off: !allowed, act: act("meOffers") })}</div>${under}</div>`;
}
/** The letter, once it has been opened at action 20: kept here to read again. Before that it is sealed, and there
 *  is no row: the point of sealing it is not reading it early. */
const letterDate = (s) => fmt(C.programEnd.letterDate, { date: longDate(s.letter.sealedOn) });
const letterRow = (s) => (s.letter.sealed && s.letter.opened ? settingRowR1({ label: A.letterLabel, sub: letterDate(s), act: act("meLetter") }) : "");
// Deleting the account sits beside Sign out, as quiet as it: both stores require a way to do it from inside the app.
const account = (s) => `<div class="stack">${s.ent === "premium" ? `<button class="btn-outline t-button" ${act("meManage")}>${B.manage}</button>` : ""}<div class="r1links">${linkBtn(B.signOut, act("meSignOut"))}${linkBtn(A.deleteLink, act("meDelete"))}</div></div>`;

function body(s, d) {
  const f = facts(s, d);
  // No scores to read (an account from before the revision that never finished the quiz): the build's state, with no
  // button. There is no quiz to send anyone back to.
  if (s.ui.empty) return { file: FILE, foot: "", body: `${head(s, d, f, { empty: true })}${confirmRow(s)}<div class="card-flat">${stateView("empty", B.noScores, "", "")}</div>${settings(s, d)}${account(s)}` };
  return { file: FILE, foot: "", body: `${head(s, d, f)}${confirmRow(s)}${graph(s, f)}${insights(f)}${letterRow(s)}${settings(s, d)}${account(s)}` };
}

/** The sheets only this tab opens. The morning time uses Today's own sheet. */
function sheet(s) {
  const u = s.ui, close = act("close");
  if (u.sheet === "evening") { const t = u.pickTime ?? s.settings.evening;
    return sheetR1(S.eveningTitle, `${timeStepR1(L.clock(t), { minus: act("stepEvening", -15), plus: act("stepEvening", 15), typed: 'data-typed="typeEvening"' })}${mainBtn(C.feedback.noteSave, act("saveEvening"))}`, { close }); }
  if (u.sheet === "signout") {
    // An account whose email was never confirmed lives on this phone only: signing out discards it. The safe way out
    // is then the main button, and Sign out is the quiet one, in the colour of something that cannot be undone.
    if (L.needsConfirm(s.account)) return sheetR1(I.signOutTitle, `${mainBtn(B.cancel, close)}<div class="r1links sheetlinks"><button class="danger" ${act("meSignOutGo")}>${B.signOut}</button></div>`, { close, sub: I.signOutUnconfirmed });
    return sheetR1(I.signOutTitle, `${mainBtn(B.signOut, act("meSignOutGo"))}<div class="r1links sheetlinks">${linkBtn(B.cancel, close)}</div>`, { close, sub: I.signOutBody });
  }
  // Deleting cannot be undone, so the safe way out is the main button, as for an unconfirmed account signing out. A
  // subscriber is told that the store goes on billing: deleting the account does not cancel the subscription.
  if (u.sheet === "delete") return sheetR1(A.deleteTitle, `${s.ent === "premium" ? `<p class="t-body deletenote">${A.deleteSubscription}</p>` : ""}${mainBtn(B.cancel, close)}<div class="r1links sheetlinks"><button class="danger" ${act("meDeleteGo")}>${A.deleteCta}</button></div>`, { close, sub: A.deleteBody });
  if (u.sheet === "letter") return sheetR1(SL.title, `<div class="notecard letter read"><p>${esc(s.letter.text)}</p></div><span class="t-meta hrow lettermeta">${icon("lock")}${SL.privacy}</span>`, { close, sub: letterDate(s) });
  if (u.sheet === "manage") return sheetR1(B.manage, stub("The store's own subscription screen opens here (RevenueCat's Customer Center), as in the build. Nothing of it is drawn in the lab."), { close });
  return null;
}

/** The tab in words, for a note pinned to the live phone. */
const idOf = (s) => `me${s.ui.empty ? " · no scores" : ""}`;

return { body, sheet, facts, idOf, FILE };
}
