// Screens, v2 — "Blush & navy" × "Category tiles" (colours from tokens.js).
// One rule set for every screen:
//   • PAPER for reading. Blush paper, white cards, navy ink: almost every screen is this.
//   • One NAVY ANCHOR card a screen, at most: the thing that is about you or chosen for you — the
//     recommended program (results), the pitch (paywall), your identity (profile). Built with
//     stage(…, "navycard"), so every primitive on it follows the navy tokens.
//   • The NIGHT screen (full navy) only for the two bookends: welcome, and program complete.
//   • A dimension's colour fills a ground only when the moment is that dimension's: the dealt card's
//     band and its own celebration tile. Everywhere else it is a token (a disc with its glyph).
//   • A slab means it presses. Lavender means act or chosen-for-you. Mint means done.
//   • Back is a top-left icon; the footer holds one action. Difficulty is the effort meter; a
//     reflection ("Insightful") is plain words. Nothing is colour-coded without an icon or a word.

const QUIZ_FILE = "components/onboarding/steps/quiz-step.tsx";
const navy = (inner, cls = "") => stage(inner, `navycard ${cls}`);
const weeksOf = () => PROGRAM.weeks.map(([t, outc, dimId, lvl], i) => ({ t, outc, d: dimById(dimId), lvl, n: i + 1 }));
const miniTrack = (weeks) => `<div class="minitrack onpaper" data-anim="track">${weeks.map((w) => tokenX(w.d, 44, `<b>${w.n}</b>`)).join("<i></i>")}</div>`;
const pathV2 = (weeks) => `<div class="path">${weeks.map((w) => `<div class="pstep"><div class="pnode">${tokenX(w.d, 40, `<b>${w.n}</b>`)}</div><div class="card-flat stack g4 grow"><div class="t-subhead">${w.t}</div><div class="t-caption muted">${w.outc}</div><div class="between" style="margin-top:6px">${dimLabel(w.d)}${effort(w.lvl)}</div></div></div>`).join("")}</div>`;
/** Today's masthead, on paper: the day number, the streak piece, this week's tiles. */
const masthead = (day, streak, trackHtml) => `<div class="stack g16"><div class="between" style="align-items:flex-end">${dayNumeral(day, PROGRAM.name)}${streak ? streakPiece(streak) : ""}</div>${trackHtml}</div>`;
const wkOf = (day) => Math.min(4, Math.ceil(Math.min(day, 20) / 5));
/** The week's five tiles alone, no caption row: the bridge's track (it carries to Today's). */
const tilesOnly = (day) => weekTrack(day).replace(/<div class="between">[\s\S]*<\/div><\/div>$/, "</div>");
/** The program's deck at the top right: no count (the board says how long the program is). */
const deckStack = () => `<div class="deckstack" aria-hidden="true"><i></i><i></i><i></i></div>`;
/** The board with its theme lines (spec §6.6), as the bridge draws it before anything is kept: week 1 "· now"
 *  with its outcome, the weeks ahead plain with the day they open, nothing pressing. */
const boardLines = (day) => `<section class="boardlines stack g12"><div class="stack" style="gap:2px"><span class="t-overline muted">The board</span><span class="t-caption muted">${PROGRAM.weeks.length} weeks · ${PROGRAM.weeks.length * 5} daily actions</span></div><div class="stack g8">${PROGRAM.weeks.map(([theme, outc], i) => {
  const w = i + 1, now = w === wkOf(day), first = i * 5 + 1;
  const line = now ? `<span class="now"><i></i>${theme} · now</span><span class="t-caption muted">${outc}</span>` : `<span class="between t-caption muted"><span>${theme}</span><span>Day ${first}</span></span>`;
  return `<div class="stack g8"><div class="bline">${line}</div><div class="board"><span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, (_, j) => tile(first + j, tileState(first + j, day, false))).join("")}</div></div>`;
}).join("")}</div></section>`;
const trackV2 = (day, kept = false) => weekTrack(day, { kept, caption: `Week ${wkOf(day)} · ${PROGRAM.weeks[wkOf(day) - 1][0]}` }).replace('<div class="wt">', '<div class="wt" data-anim="ring">');

// ── The quiz's rounds and the sealed note ───────────────────────────────────
// The quiz is six rounds, one per dimension, under a tray of six sockets (it replaced the progress bar). A round is
// a plate (the dimension's token, its name and one line) over a hand of two cards: the second peeks out behind the
// first, and two pips say which is in front. A round's token flies from the plate to its socket. The open-text
// question is a note on lined card stock that the player may seal into an envelope; it comes back on the first
// program's last day. Draft copy: the one-liners live in Sanity (`config.dimensions[].summary`).
const SUMMARY = {
  presence: "Being here, not just nearby.", expression: "Saying what you feel and need.", initiative: "Going first, without being asked.",
  resilience: "Coming back after the hard moments.", curiosity: "Still finding out who they are.", reliability: "Doing what you said you would.",
};
const NOTE_TEXT = "Less time on our phones in the evening. Laughing like we used to";
/** The HUD's tray: a pill of six sockets in round order. A token sits in each finished round's socket; the current
 *  round's socket wears a dashed ring (`now`). It shows position, never a score. */
const trayPill = (filled, now = null) => `<div class="qtray" role="img" aria-label="${filled} of 6 rounds done">${DIMS.map((d, i) => (i < filled ? tokenX(d, 28) : `<i class="qsock ${i === now ? "now" : ""}"></i>`)).join("")}</div>`;
/** The quiz's top row: back, and the tray beside it. Before round 1 the sockets are empty with no ring. */
const quizTrayTop = (filled, now = null) => `<div class="hrow" style="gap:14px">${iconBack()}${trayPill(filled, now)}</div>`;
/** A round's plate: the token (56), the name and one line. It stays for both of the round's cards. */
const roundPlate = (d) => `<div class="rplate">${tokenX(d, 56)}<div class="stack g4"><div class="t-heading">${d.name}</div><div class="t-caption muted">${SUMMARY[d.id]}</div></div></div>`;
/** One card of a round's hand. Card 1 has card 2 peeking behind it; the pips sit at the top, no "1 of 2" text. */
const handCard = (n, question, options, sel = -1) => `<div class="qhand">${n < 2 ? '<i class="qpeek"></i>' : ""}<div class="qcard"><span class="qpips" aria-hidden="true">${[1, 2].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span><div class="t-subhead">${question}</div><div class="stack" data-group>${options.map((o, i) => option(o, i === sel)).join("")}</div></div></div>`;
/** The note: lined stock, one corner squared, leaning, the words on the rules. */
const noteCard = (text, writing = true) => `<div class="notecard">${text}${writing ? '<i class="caret"></i>' : ""}</div>`;
/** The envelope: card stock, a darker flap, the label, and a seal that is a slab disc pressed in and kept down. */
const envelopeV2 = (label) => `<div class="envelope" role="img" aria-label="${label}"><span class="ledge solid d-sm r-pill hue-indigo static selected envseal"><span class="face">${icon("pair")}</span></span><span class="t-overline muted when">${label}</span></div>`;

function onboardingV2(dim) {
  const O = "components/onboarding/steps/";
  const low = [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id);
  const w1 = dimById(low[0]);
  const weeks = weeksOf();
  const head = (title, sub, over = "") => `<div class="stack">${over ? `<span class="t-overline muted">${over}</span>` : ""}<div class="t-display">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>`;
  const hero = navy(`${bestTag()}<div class="hrow" style="gap:6px">${tokenX(dimById("presence"), 30)}${tokenX(dimById("initiative"), 30)}</div>
    <div class="stack g4"><div class="t-heading">${PROGRAM.name}</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div>
    <div class="stack g4" style="margin-top:4px">${btn("Choose this program")}${btnText("Preview")}</div>`, "hero");
  const timelineV2 = `<div class="card-flat">${[["Today", "Everything opens", "All six dimensions and a daily action, free."], ["Day 5", "Week one complete", "Five actions kept. Your first week is done."], ["Day 7", "Your call", "Subscribe to keep going, or stop there. We won't charge you without asking."]]
    .map(([l, t, b], i, a) => `<div class="hrow" style="align-items:stretch;gap:14px"><div style="display:flex;flex-direction:column;align-items:center;width:16px"><i style="width:16px;height:16px;border-radius:999px;background:${i ? "var(--border-strong)" : "var(--indigo-face)"};flex:none;margin-top:3px"></i>${i < a.length - 1 ? `<i style="width:3px;flex:1;background:var(--border);margin:4px 0"></i>` : ""}</div><div class="stack g4" style="padding-bottom:${i < a.length - 1 ? 18 : 0}px"><span class="t-caption muted">${l}</span><span class="t-label">${t}</span><span class="t-caption muted">${b}</span></div></div>`).join("")}</div>`;

  return [
    phone("welcome", O + "welcome-step.tsx", stage(`<div class="wart w-glow"><i class="wglow a"></i><i class="wglow b"></i><i class="wglow c"></i><img class="wlogo" src="logo.png" alt="" width="216" height="216"></div>
      <div class="stack g12"><div class="t-display">Welcome to The Good Partner</div><div class="t-body muted">Six things good partners do. One small action a day to get better at them.</div></div>`),
      { cls: "stagephone wfx", pre: `${welcomeField()}<i class="wscrim"></i>`, foot: `${btn("Get started")}<div class="center" style="padding-top:6px">${link("Already have an account? Sign in")}</div>` }),
    phone("quiz-preamble", QUIZ_FILE, `${iconBack()}` + head("Let's get to know you better", "A few questions about how things are now. We'll score you on six things and build your program around the lowest two.") +
      `<div class="wrap" style="gap:14px"><span class="metax">${icon("clock")}4–6 minutes</span><span class="metax">${icon("check")}No wrong answers</span></div><div class="card-flat sixgrid">${DIMS.map((d) => `<span>${tokenX(d, 44)}${d.name}</span>`).join("")}</div>`, { foot: btn("Continue"), anim: "rise" }),
    phone("quiz-select_one", QUIZ_FILE, quizTrayTop(0) + `<div class="t-heading">What is your living situation?</div><div class="stack" data-group>${option("Together", true)}${option("Long distance relationship")}${option("Living apart")}</div>`, { foot: btn("Continue") }),
    phone("quiz-select_many", QUIZ_FILE, quizTrayTop(0) + `<div class="stack"><div class="t-heading">Which of these do you want more of?</div><div class="t-caption muted">Choose all that apply.</div></div><div class="stack" data-group="many">${option("Feeling heard", true, "check")}${option("Time that's just ours", true, "check")}${option("Less tension at home", false, "check")}${option("More affection", false, "check")}</div>`, { foot: btn("Continue") }),
    phone("quiz-number", QUIZ_FILE, quizTrayTop(0) + `<div class="t-heading">How many years have you been together?</div>` + field("Enter a number", "focus", "6"), { foot: btn("Continue") }),
    // A round: round 2's two cards. The tray holds round 1's token; the plate's label starts "Presence done".
    phone("quiz-round-1", QUIZ_FILE, quizTrayTop(1, 1) + roundPlate(dimById("expression")) +
      handCard(1, "How comfortable are you sharing your feelings with your partner?", ["I keep most things to myself", "I share some things, not others", "I share most things openly", "Very open, it comes naturally"]), { foot: btn("Continue", "indigo", "disabled") }),
    phone("quiz-round-2", QUIZ_FILE, quizTrayTop(1, 1) + roundPlate(dimById("expression")) +
      handCard(2, "When you have a need or frustration, how often do you voice it directly?", ["Rarely, I hope they work it out", "Sometimes, when it builds up", "Usually, fairly soon", "Almost always, in the moment"], 2), { foot: btn("Continue") }),
    // The note (the open-text question, optional): writing, then sealed. The footer reads Skip, then Seal it, then See what we found.
    phone("quiz-note", QUIZ_FILE, quizTrayTop(6) + `<div class="stack"><div class="t-heading">In your own words, what would a better relationship look like?</div><div class="t-caption muted">Only you see this.</div></div>${noteCard(NOTE_TEXT)}`, { foot: btn("Seal it") }),
    phone("quiz-note.sealed", QUIZ_FILE, quizTrayTop(6) + `<div class="stack"><div class="t-heading">Sealed</div></div><div style="display:flex;justify-content:center;padding-top:36px">${envelopeV2("Opens on your last day")}</div>`, { foot: btn("See what we found") }),
    phone("results.scores", O + "results-step.tsx", head("Here's what we found", "Here is how you scored on the six things good partners do.") +
      `<div class="card-flat stack g12"><div class="between"><span class="t-overline muted">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores" data-anim="bars">${scoreRows(low)}</div>
      <p class="t-body muted">Your <b style="color:var(--content)">curiosity</b> score suggests you've settled into assumptions about who your partner is.</p></div>`, { foot: btn("See your program"), anim: "rise" }),
    phone("results.program", O + "results-step.tsx", `${iconBack()}<div class="stack"><div class="t-display">Your program</div><div class="t-body muted">Built around ${dimById(low[0]).name} and ${dimById(low[1]).name}, your two lowest.</div></div>${hero}<div class="stack g12"><span class="t-overline muted">Or start with</span>${altRow()}</div>`, { anim: "rise" }),
    phone("program-overview", O + "program-overview-step.tsx", `${iconBack()}<div class="stack g4"><span class="t-overline muted">Your program</span><div class="t-display">${PROGRAM.name}</div><div class="wrap muted" style="gap:14px;margin-top:4px">${meta()}</div></div>
      ${miniTrack(weeks)}${pathV2(weeks)}`, { foot: btn("Create account &amp; start week 1") }),
    phone("account-creation", O + "account-creation-step.tsx", iconBack() + head("Save your program", "Create an account so your answers and your first week are kept.") + `<div class="stack">${btnApple()}${btnOutline("Sign in with Google", googleG)}<div class="t-caption muted center" style="padding:2px 0 8px">or</div>${btnOutline("Sign up with email", icon("mail"))}</div><div class="center">${link("Already have an account? Sign in")}</div>`),
    phone("account-creation.email", O + "account-creation-step.tsx", iconBack() + head("Save your program", "Create an account so your answers and your first week are kept.") + `<div class="stack g12">${field("Email", "", "calum@example.com")}${field("Password (6+ characters)", "focus")}<span class="t-caption danger">Connection problem. Check your network and try again.</span>${btn("Create account")}</div><div class="center">${link("Already have an account? Sign in")}</div>`),
    phone("trial", O + "paywall-step.tsx", `${iconBack()}` + head("Your first week is on us", "Start your 7-day free trial. No card needed today.") + timelineV2, { foot: btn("Start my free week") }),
    phone("bridge", O + "bridge-step.tsx", `<div class="between" style="align-items:flex-start">${iconBack()}${deckStack()}</div><div class="stack g12">${dimLabel({ ...w1, name: `Targeting ${w1.name}` })}<div class="t-display">Your first action</div></div>${tilesOnly(1)}` +
      `${dealtCard(w1, ACTION)}<div class="card-flat stack g4"><span class="t-label">Why this one</span><span class="t-body muted">${w1.name}, your lowest score: ${w1.score}.</span></div>${boardLines(1)}`, { foot: btn("Start day 1") }),
  ].join("");
}

function paywallV2() {
  const P = "components/paywall/paywall-screen.tsx";
  const head = `<div class="stack"><div class="t-display">Invest in your relationship</div><div class="t-body muted">Your free week is done. Keep the daily loop going.</div></div>`;
  const pitch = navy(`<span class="t-overline muted">With Pro</span>${ticks(["A new action every day, matched to you", "All six dimensions, tracked over time", "Every program, unlocked"])}`);
  const plans = `<div class="stack" data-group>${plan("Annual", "Only $6.66 / month", "$79.99", "Save 33%", true)}${plan("Monthly", "", "$9.99")}</div>`;
  const links = (dismiss) => `<div class="stack g12" style="align-items:center">${link("Restore purchase")}<div class="wrap" style="gap:24px">${link("Terms of Service")}${link("Privacy Policy")}</div>${dismiss ? link("Not now") : ""}</div>`;
  const foot = (label) => `${btn(label)}<span class="t-caption muted center">Billed through the App Store. Cancel anytime in Settings.</span>`;
  return [
    phone("paywall.prompt", P, head + pitch + plans + links(true), { foot: foot("Continue") }),
    phone("paywall.gate", P, head + pitch + plans + `<span class="t-caption danger">Purchase failed. Please try again.</span>` + links(false), { foot: foot("Continue") }),
    phone("paywall.nothing-to-sell", P, head + stateView("offline", "Plans aren't available right now.", "Check your connection and try again. You can keep going in the meantime.") + links(false), { foot: foot("Continue") }),
  ].join("");
}

/** Today: a paper masthead (day, streak, this week); the action is dealt onto the paper below. */
function todayV2(dim) {
  const T = "app/today.tsx";
  const rows = [["06", "Ask one real question", "Insightful"], ["05", "Put the kettle on for two", "Easy"], ["04", "Name one thing you noticed", "Challenging"]];
  const sheet = keptSheet(dimById("presence"), { day: 6, title: "Ask one real question", feelWord: "Insightful", date: "Tue 18 Nov" });
  return [
    phone("today.first-run", T, masthead(1, 0, trackV2(1)) + dealtCard(dim, ACTION), { tabs: "today", foot: `${btn("Begin day 1", "green")}<span class="t-caption muted center">Your first tile fills when you finish.</span>` }),
    phone("today.mid-streak", T, masthead(7, 4, trackV2(7)) + dealtCard(dim, ACTION) + historyV2(rows), { tabs: "today", foot: btn("Mark as done", "green"), anim: "rise" }),
    phone("today.kept-day", T, masthead(7, 4, trackV2(7)) + dealtCard(dim, ACTION), { tabs: "today", pre: sheet }),
    phone("today.done", T, masthead(7, 5, trackV2(7, true)) + keptCard("Kept for today", "Day 8 opens tomorrow.") + historyV2([["07", ACTION.title, "Easy"], ...rows.slice(0, 2)]), { tabs: "today" }),
    phone("today.program-complete", T, masthead(20, 20, board(21)) + keptCard("Program complete", `All 20 days of ${PROGRAM.name}, kept.`), { tabs: "today" }),
    phone("today.no-action", T, masthead(7, 4, trackV2(7)) + stateView("", "Today's action isn't ready yet.", "Check back shortly. Your streak is safe."), { tabs: "today" }),
    phone("today.loading", T, `<div class="stack g16 pulse"><div class="between" style="align-items:flex-end"><div class="stack">${skel("120px", 14, 7)}${skel("150px", 56, 12)}</div>${skel("120px", 42, 999)}</div><div class="wt">${Array.from({ length: 5 }, () => skel("100%", 56, 14)).join("")}</div></div><div class="pulse">${skel("100%", 300, 20)}</div>`, { tabs: "today" }),
    phone("today.error", "components/state-view.tsx", stateView("error", "Couldn't load today's action.", "Your streak is safe. Try again in a moment."), { tabs: "today", mid: true, foot: btn("Try again") }),
    phone("today.no-program", "components/state-view.tsx", stateView("sparkle", "No program yet", "Finish the quiz and we'll build your first week."), { tabs: "today", mid: true, foot: btn("Finish the quiz") }),
  ].join("");
}

/** Celebrations: escalate by scale and sequence. Day → the day's own tile on paper. Week → the program's tile
 *  and the week's five tiles turning mint. Program → the night screen, the whole board, confetti. */
function celebrationsV2(dim) {
  const E = "components/events/";
  const lead = dimById(PROGRAM.primary);
  const reflect = `<div class="stack g12 b4" style="align-items:center"><span class="t-overline muted">How did that feel?</span><div class="wrap" data-group style="justify-content:center">${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div></div>`;
  // The week track with today's tile (or, for a week, all five) under a lavender cover that flips away on cue.
  const flipTrack = (day, all = false) => { let i = 0;
    return weekTrack(day, { kept: true, caption: all ? "Week 2 of 4" : `Week ${wkOf(day)} · ${PROGRAM.weeks[wkOf(day) - 1][0]}` })
      .replace(/class="ledge solid d-sm hue-green tile-piece( just)?"/g, (m, j) => (all || j ? `class="ledge solid d-sm hue-green tile-piece flipkeep${j || ""}" style="--kd:${900 + 90 * i++}ms"` : m)); };
  const celBoard = () => `<div class="board">${[1, 2, 3, 4].map((w) => `<span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, (_, i) => `<span class="ledge solid d-sm hue-green tile-piece" style="--row:${w - 1}" aria-hidden="true"><span class="face">${icon("check")}</span></span>`).join("")}`).join("")}</div>`;
  const confettiV2 = `<div class="confetti">${Array.from({ length: 54 }, (_, i) => { const d = DIMS[i % 6]; const x = (i * 37) % 100, y = (i * 53) % 30, r = (i * 47) % 180; return `<i style="left:${x}%;top:${y}%;background:var(--${d.hue}-face);transform:rotate(${r}deg);--cd:${(i % 9) * 60}ms"></i>`; }).join("")}</div>`;
  return [
    phone("celebration.action", E + "action-complete-event.tsx", `<div class="celwrap dim-${dim.id}"><i class="celring"></i>${dimTile(dim, 196)}</div>
      <div class="stack g4 center"><div class="t-display b1">Another day kept</div><div class="t-body muted b2">That's one more day of showing up for them.</div></div>
      <div class="b3">${flipTrack(7)}</div>${reflect}`, { mid: true, anim: "cel", pre: replay(), foot: btn("Continue") }),
    phone("celebration.week", E + "week-complete-event.tsx", `<div class="celwrap dim-${lead.id}"><i class="celring"></i>${dimTile(lead, 168)}</div>
      <div class="stack g4 center"><div class="t-display b1">Week 2 complete</div><div class="t-body muted b2">${PROGRAM.name}, one week deeper. Consistency is the whole trick.</div></div>
      <div class="b3">${flipTrack(10, true)}</div><div class="hrow" style="justify-content:center;gap:14px"><span class="wkbadge">W2</span><span class="t-label b4">Quality of attention, kept</span></div>`, { mid: true, anim: "cel", pre: replay(), foot: btn("Continue") }),
    phone("celebration.program", E + "program-complete-event.tsx", stage(`${confettiV2}<div class="celwrap"><span class="emblem">${icon("pair")}</span></div>
      <div class="stack g4 center"><div class="t-display b1">${PROGRAM.name}, complete</div><div class="t-body muted b2">Twenty days, every one kept. Here's how you've changed.</div></div>
      ${celBoard()}`), { cls: "stagephone", anim: "cel", pre: replay(), foot: btn("See how you've changed") }),
    phone("celebration.error", "components/state-view.tsx", stateView("error", "Couldn't load your celebration.", "Your day is still kept."), { mid: true, foot: btn("Back to Today") }),
  ].join("");
}

function profileV2() {
  const F = "app/profile.tsx";
  const sorted = [...DIMS].sort((a, b) => b.score - a.score), best = sorted[0], worst = sorted.at(-1);
  const who = (pro = true) => `<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">calum@example.com</div><span class="t-caption muted">Living together</span></div>${pro ? `<span class="propill">Pro</span>` : ""}</div>`;
  const note = (label, d, copy) => `<div class="card-flat hrow" style="gap:14px;align-items:flex-start">${tokenX(d, 40)}<div class="stack g4"><span class="t-caption muted">${label}</span><div class="t-subhead">${d.name}</div><div class="t-caption muted">${copy}</div></div></div>`;
  const reminderV2 = (on) => section("Daily reminder", `<div class="card-flat stack g12"><div class="between"><span class="t-body grow">A nudge when the day's action is still waiting.</span><span class="switch ${on ? "" : "off"}"></span></div>${on ? `<div class="wrap" data-group>${pill("Morning")}${pill("Evening", true)}${pill("Night")}</div>` : ""}</div>`);
  return [
    phone("profile.full", F, navy(who() + statTiles([["12", "Actions done"], ["4", "Day streak"], ["", "Focus", `<span class="hrow" style="gap:6px">${tokenX(dimById("presence"), 26)}<b style="font-size:17px">Presence</b></span>`]])) +
      section("Your six dimensions", `<div class="card-flat">${spider(DIMS, 300)}</div>`) +
      `<div class="stack g12">${note("Strongest", best, "Solid — but your partner can always hear it more.")}${note("Where to grow", worst, "You may have settled into assumptions about who your partner is.")}</div>${reminderV2(true)}<div class="stack">${btnOutline("Manage subscription")}${btnText("Sign out")}</div>`, { tabs: "profile" }),
    phone("profile.no-scores", F, navy(who(false) + statTiles([["—", "Actions done"], ["—", "Day streak"], ["—", "Focus"]])) + `<div class="card-flat">${stateView("sparkle", "Your six dimensions", "They appear here once you finish the quiz.", btnOutline("Take the quiz"))}</div>${reminderV2(false)}`, { tabs: "profile" }),
    phone("profile.loading", F, `<div class="pulse" style="border-radius:22px;background:var(--canvas-subtle);padding:22px 20px;display:flex;flex-direction:column;gap:16px"><div class="hrow" style="gap:14px">${skel("56px", 56, 18)}${skel("60%", 22, 8)}</div><div class="stats">${skel("100%", 76, 16)}${skel("100%", 76, 16)}${skel("100%", 76, 16)}</div></div><div class="pulse">${skel("100%", 300, 20)}</div>`, { tabs: "profile" }),
    phone("profile.error", "components/state-view.tsx", stateView("error", "Couldn't load your profile.", "Check your connection and try again."), { tabs: "profile", mid: true, foot: btn("Try again") }),
  ].join("");
}

function programsV2() {
  const weeks = weeksOf();
  const row = (name, d, sub, locked) => `<button class="ledge soft bordered hue-gray altrow ${locked ? "lockrow" : ""}" ${locked ? 'aria-disabled="true"' : ""}><span class="face">${tokenX(d, 40)}<span class="grow stack g4"><span class="t-label">${name}</span><span class="t-caption muted">${sub}</span></span>${icon(locked ? "lock" : "chev")}</span></button>`;
  return [
    phone("programs.index", "app/programs/index.tsx", `<div class="stack"><span class="t-overline muted">Programs</span><div class="t-display">Your programs</div></div><div class="stack g12">${row(PROGRAM.name, dimById("presence"), "In progress · week 2 of 4")}${row("Getting through this", dimById("resilience"), "Unlocks after Showing up fully", true)}</div>`, { tabs: "today" }),
    phone("programs.detail", "app/programs/[id].tsx", `${iconBack()}<div class="stack g4"><div class="wrap" style="gap:12px">${chip(dimById("presence"))}${chip(dimById("initiative"))}</div><div class="t-display">${PROGRAM.name}</div><div class="wrap muted" style="gap:14px;margin-top:4px">${meta()}</div></div>${miniTrack(weeks)}${pathV2(weeks)}`, { tabs: "today" }),
  ].join("");
}

/** A seeded field of drifting things for the welcome background. kind: shape | icon | token | tile | tonal.
 *  Positions are seeded, so each variation is stable between renders. */
const wrng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function wfield(kind, n, { seed = 7, min = 14, max = 60, cls = "", life = 0 } = {}) {
  const r = wrng(seed); let out = "";
  for (let i = 0; i < n; i++) {
    // Keep a quiet zone around the copy (48–70% down an 800px frame, plus drift room): nothing sits behind the type.
    const d = DIMS[i % 6], sz = Math.round(min + r() * (max - min)), x = (r() * 108 - 6).toFixed(1);
    let y; const h = (sz / 800) * 100 + 3; do { y = r() * 104 - 4; } while (y + h > 47 && y < 71);
    y = y.toFixed(1);
    const lf = life ? life * (0.7 + r() * 0.6) : 0;
    const st = `left:${x}%;top:${y}%;--w:${sz}px;--rot:${Math.round(r() * 60 - 30)}deg;--dur:${(16 + r() * 18).toFixed(1)}s;--delay:${(-r() * 20).toFixed(1)}s;--dx:${Math.round(r() * 28 - 14)}px;--dy:${Math.round(r() * 32 - 16)}px;${lf ? `--life:${lf.toFixed(1)}s;--ldelay:${(-r() * lf).toFixed(1)}s;` : ""}`;
    const sh = ["c", "sq", "pill"][Math.floor(r() * 3)];
    if (kind === "shape") out += `<i class="wf wf-${sh}" style="${st}background:var(--${d.hue}-face)"></i>`;
    else if (kind === "icon") out += `<span class="wf wf-icon" style="${st}color:var(--${d.hue}-face)">${icon(d.icon)}</span>`;
    else if (kind === "token") out += `<span class="wf" style="${st}">${tokenX(d, sz)}</span>`;
    else if (kind === "tile") out += `<span class="wf" style="${st}">${dimTile(d, sz)}</span>`;
    else out += `<i class="wf wf-${["c", "sq", "ring"][Math.floor(r() * 3)]} wf-tonal ${life ? "wf-life" : ""}" style="${st}"></i>`;
  }
  return `<div class="wfield ${cls}" aria-hidden="true">${out}</div>`;
}

/** The welcome background (chosen 2026-11-23): D6 without its colour accents. Faint periwinkle circles, squares
 *  and rings that fade in, drift and fade out on staggered cycles, so the field keeps refreshing with no dead space. */
const welcomeField = (life = 8) => wfield("tonal", 34, { seed: 9, min: 18, max: 92, life });

/** Welcome tempo, for review: the chosen field at three speeds (each shape's life from fade-in to fade-out). */
function welcomeOptionsV2() {
  const W = "components/onboarding/steps/welcome-step.tsx";
  const copy = `<div class="stack g12"><div class="t-display">Welcome to The Good Partner</div><div class="t-body muted">Six things good partners do. One small action a day to get better at them.</div></div>`;
  const foot = `${btn("Get started")}<div class="center" style="padding-top:6px">${link("Already have an account? Sign in")}</div>`;
  const art = `<div class="wart w-glow"><i class="wglow a"></i><i class="wglow b"></i><i class="wglow c"></i><img class="wlogo" src="logo.png" alt="" width="216" height="216"></div>`;
  const opt = (id, life) => phone(id, W, stage(art + copy), { cls: "stagephone wfx", foot, pre: `${welcomeField(life)}<i class="wscrim"></i>` });
  return [opt("Slow · ~12s a shape", 12), opt("Medium · ~8s a shape (on welcome)", 8), opt("Quick · ~5s a shape", 5)].join("");
}
