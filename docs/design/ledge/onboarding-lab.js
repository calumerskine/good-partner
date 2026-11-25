// Onboarding lab: quick mockups of four ways to break up the quiz. TEMPORARY: delete this file, its CSS and
// its HTML (and the entry in design-gp/src/content.json) once a direction ships and moves into screens-v2.js.
// Built only from parts.js primitives; the new objects (tray, plate, hand, spread, note, envelope) are in
// onboarding-lab.css. URL flags: #dark, #auto (the playable phone plays itself).

// Wrapped in a function: the reference scripts share one global scope, and names such as `top` are taken.
(() => {
const QF = "components/onboarding/steps/quiz-step.tsx";
const P = dimById("presence"), R = dimById("resilience"), C = dimById("curiosity");
const LOW = [...DIMS].sort((a, b) => a.score - b.score).slice(0, 2).map((d) => d.id);

// One line per dimension, shown on the round's plate. Draft copy: it would live in Sanity (see Build notes).
const LINES = {
  presence: "Being here, not just nearby.",
  expression: "Saying what you feel and need.",
  initiative: "Going first, without being asked.",
  resilience: "Coming back after the hard moments.",
  curiosity: "Still finding out who they are.",
  reliability: "Doing what you said you would.",
};
const BLIND = {
  presence: "Being fully present", expression: "Saying what I feel", initiative: "Making the effort",
  resilience: "Bouncing back", curiosity: "Staying curious", reliability: "Being consistent",
};
// The live quiz's twelve scored questions (Sanity, 2026-11-25), two per dimension.
const FREQ = ["Rarely", "Sometimes", "Often", "Almost always"];
const QS = {
  presence: [
    { t: "When you're with your partner, how often are you truly present, phone away?", o: FREQ },
    { t: "How often do you notice your partner seems off before they say anything?", o: FREQ },
  ],
  expression: [
    { t: "How comfortable are you sharing your feelings with your partner?", o: ["I keep most things to myself", "I share some things, not others", "I share most things openly", "Very open, it comes naturally"] },
    { t: "When you have a need or frustration, how often do you voice it directly?", o: ["Rarely, I hope they work it out", "Sometimes, when it builds up", "Usually, fairly soon", "Almost always, in the moment"] },
  ],
  initiative: [
    { t: "How often do you plan something special for your partner?", o: ["Rarely", "A few times a year", "At least once a month", "All the time, I love it"] },
    { t: "When you notice a problem between you, how often do you raise it first?", o: ["I wait for them to raise it", "Sometimes, if it gets bad", "I usually bring it up", "As soon as I notice"] },
  ],
  resilience: [
    { t: "After an argument, how quickly do you usually reconnect?", o: ["It can take days or weeks", "Usually a day or two", "Within hours", "We rarely stay distant long"] },
    { t: "How do you handle it when life outside the relationship gets stressful?", o: ["I shut down or lash out", "I manage, but it strains us", "We navigate it reasonably well", "Stress brings us closer"] },
  ],
  curiosity: [
    { t: "How often do you ask your partner meaningful questions about their dreams, fears or day?", o: ["Rarely, we mostly cover logistics", "Sometimes, when prompted", "Often, I enjoy it", "It's part of how we connect"] },
    { t: "How well do you know what excites, worries or energises them right now?", o: ["Not very well", "I know the basics", "Pretty well", "Very well, I stay up to date"] },
  ],
  reliability: [
    { t: "When you commit to something with your partner, how often do you follow through?", o: ["I over-promise and under-deliver", "I try, but life gets in the way", "Most of the time", "They can count on me completely"] },
    { t: "How consistent is your emotional availability when they need you?", o: ["Often unavailable or distracted", "It depends on my mood", "Generally available", "Consistently there for them"] },
  ],
};

// ── parts ────────────────────────────────────────────────────────────────
const deck = (left) => `<div class="lab-deck">${[2, 1, 0].map((i) => `<i style="--i:${i}"></i>`).join("")}</div>${left == null ? "" : `<span class="lab-count">${left}</span>`}`;
/** The tray: six sockets in the HUD, in round order. A token sits in each finished round's socket. */
const tray = (filled, now = filled) => `<div class="lab-tray" role="img" aria-label="${filled} of 6 rounds done">${DIMS.map((d, i) => (i < filled ? tokenX(d, 28) : `<i class="lab-sock ${i === now ? "now" : ""}"></i>`)).join("")}</div>`;
const top = (filled, now) => `<div class="hrow lab-top" style="gap:14px">${iconBack()}${tray(filled, now)}</div>`;
/** The round's plate: the dimension's tile, its name and one line. Stays for both of the round's cards. */
const plate = (d) => `<div class="lab-plate">${dimTile(d, 64)}<div class="stack g4"><div class="t-heading">${d.name}</div><div class="t-caption muted">${LINES[d.id]}</div></div></div>`;
/** A question card. In a hand of two the second card shows behind the first. */
const qCard = (d, n, of, sel = -1) => {
  const q = QS[d.id][n - 1];
  const pips = of > 1 ? `<div class="between"><span class="t-caption muted">${n} of ${of}</span><span class="lab-pips">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span></div>` : "";
  return `<div class="lab-hand">${n < of ? '<i class="lab-peek"></i>' : ""}<div class="lab-q">${pips}<div class="t-subhead">${q.t}</div><div class="stack" data-group>${q.o.map((o, i) => option(o, i === sel)).join("")}</div></div></div>`;
};
const scoresCard = (cls = "") => `<div class="card-flat stack g12"><div class="between"><span class="t-overline muted">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores ${cls}">${scoreRows(LOW)}</div></div>`;
const resultsBody = () => head("Here's what we found", "How you scored on the six things good partners do.") + scoresCard();
const seg = (labels, sel) => `<div class="lab-seg" data-group>${labels.map((l, i) => `<button class="ledge soft option hue-gray ${i === sel ? "selected" : ""}"><span class="face">${l}</span></button>`).join("")}</div>`;
const block = (label, inner) => `<div class="lab-block"><span class="t-label" style="font-weight:700">${label}</span>${inner}</div>`;
const stepper = (val, unit, max) => `<div><button data-step="-1" aria-label="Fewer ${unit}">−</button><span><b data-max="${max}">${val}</b><small>${unit}</small></span><button data-step="1" aria-label="More ${unit}">+</button></div>`;
const NOTE = "Less time on our phones in the evening. Laughing like we used to";

// ── page furniture ───────────────────────────────────────────────────────
const sec = (id, n, title, sub, lead, phones, notes, pick = false) => `<section class="lab-sec" id="${id}"><header><h2>${n} · ${title}<small>${sub}</small></h2>${pick ? '<span class="pick">Recommended</span>' : ""}</header><p class="lead">${lead}</p><div class="flow">${phones}</div>${notes}</section>`;
const notes = (left, right) => `<div class="lab-notes"><div class="panel">${left}</div><div class="panel">${right}</div></div>`;
const beats = (rows) => `<table class="lab-t"><tr><th>ms</th><th>Object</th><th>Motion</th><th>Haptic</th></tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`;
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;

function rhythm() {
  const b = (k, n = 1) => Array.from({ length: n }, () => `<i class="b ${k}"></i>`).join("");
  const gap = '<i class="b gap"></i>';
  const tok = (d) => `<i class="b tok dim-${d.id}"></i>`;
  const rows = [
    ["Today", b("draw", 17), "17 draws, all alike"],
    ["1 · Six rounds", b("draw", 3) + gap + DIMS.map((d) => b("draw") + b("turn") + tok(d)).join("") + gap + b("draw", 2), "11 draws · 6 turns · 6 tokens"],
    ["1 + 2 + 3 · the pick", b("set") + gap + DIMS.map((d) => b("draw") + b("turn") + tok(d)).join("") + gap + b("set", 2), "6 draws · 6 turns · 3 set pieces"],
    ["4 · Short quiz", b("set") + gap + DIMS.map((d) => b("draw") + tok(d)).join("") + gap + b("set", 2), "6 draws now · 6 cards later, in check-ins"],
  ];
  return `<div class="panel rhythm">${rows.map(([l, h, c]) => `<span class="rl">${l}</span><div class="beats">${h}</div><span class="rc">${c}</span>`).join("")}
    <div class="key"><span><i class="b draw"></i>a card drawn from the deck (450 ms)</span><span><i class="b turn"></i>the hand's next card comes forward (240 ms, no flight)</span><span><i class="b set"></i>a different object: the table, the spread, the note</span><span><i class="b tok dim-presence"></i>a token lands in the tray</span></div></div>`;
}

function renderLab() {
  applyTokens();
  const dis = btn("Continue", "indigo", "disabled");
  const v1 = [
    phone("play", "playable: pick an answer", "", { cls: "lab-live", pre: deck(5) + `<button class="replay lab-reset" data-lab-reset>${icon("retry")}Restart</button>`, foot: dis }),
    phone("round-opens", QF, top(0, 0) + plate(P) + qCard(P, 1, 2), { pre: deck(5), foot: dis }),
    phone("second-card", QF, top(3, 3) + plate(R) + qCard(R, 2, 2, 2), { pre: deck(2), foot: btn("Continue") }),
    phone("results.scores", "the tray lands as the score rows", resultsBody(), { pre: deck(), foot: btn("See your program") }),
  ].join("");

  const v2 = [
    phone("set-the-table", QF, `${iconBack()}<div class="stack"><div class="t-heading">First, the two of you</div><div class="t-caption muted">Three quick things, one screen.</div></div>
      ${block("You live", seg(["Together", "Apart", "Long distance"], 0))}${block("Right now it feels", seg(["Thriving", "Drifting", "Strained"], 1))}
      ${block("Together for", `<div class="lab-step">${stepper(3, "years", 60)}${stepper(4, "months", 11)}</div>`)}`, { pre: deck(6), foot: btn("Continue") }),
    phone("blind-spot.spread", QF, `${top(6, -1)}<div class="stack"><div class="t-heading">Which of these is hardest for you?</div><div class="t-caption muted">Pick one tile.</div></div>
      <div class="lab-spread" data-group>${DIMS.map((d, i) => `<button class="ledge soft option hue-gray ${i === 4 ? "selected" : ""}"><span class="face">${dimTile(d, 52)}<span class="t-label">${d.name}</span><span class="t-caption muted">${BLIND[d.id]}</span></span></button>`).join("")}</div>`, { foot: btn("Continue") }),
    phone("the-note", QF, `${top(6, -1)}<div class="stack"><div class="t-heading">In your own words, what would a better relationship look like?</div><div class="t-caption muted">Only you see this.</div></div>
      <div class="lab-note">${NOTE}<i class="caret"></i></div>`, { foot: btn("Continue") }),
  ].join("");

  const v3 = [
    phone("note.sealed", QF, `${top(6, -1)}<div class="lab-seal"><div class="stack3">${[2, 1, 0].map((i) => `<i style="--i:${i}">${i ? "" : icon("pair")}</i>`).join("")}</div>
      <div class="lab-env"><span class="wax">${icon("pair")}</span><span class="when">Opens on day 20</span></div></div>
      <div class="stack center"><div class="t-heading">Kept for day 20</div><div class="t-body muted">Your note goes under the deck. We'll deal it back when you finish.</div></div>`, { foot: btn("See what we found") }),
    phone("finale.note", "components/celebrations (program complete)", stage(`<div class="stack g12" style="margin-top:8px"><div class="t-display">20 days, every one kept</div><div class="t-body muted">${PROGRAM.name} is complete.</div></div>
      <div class="lab-back"><span class="t-overline">On day 1 you wrote</span><p>${NOTE}.</p></div><div class="t-body muted">Read it again. Then see what moved.</div>`), { cls: "stagephone", foot: btn("See how you've changed") }),
  ].join("");

  const soft = scoresCard("lab-soft").replace(/(sval">)(\d+)/g, (m, a, n) => `${a}~${Math.round(n / 10) * 10}`);
  const v4 = [
    phone("short-quiz", QF, top(4, 4) + plate(C) + qCard(C, 1, 1), { pre: deck(1), foot: dis }),
    phone("results.first-read", "components/onboarding/steps/results-step.tsx", head("A first read", "Six answers give a rough picture. It sharpens at the end of each week.") + soft, { pre: deck(), foot: btn("See your program") }),
    phone("today.week-check-in", "scenes/home/today-region.tsx", masthead(5, 5, trackV2(5, true)) +
      `<div class="lab-check"><div class="hrow">${tokenX(P, 36)}<div class="stack g4 grow"><div class="t-label" style="font-weight:700">Week 1 check-in</div><div class="t-caption muted">Two cards about Presence. About a minute.</div></div></div>${btn("Check in")}</div>
      <div class="card-flat stack g12"><span class="t-overline muted">After the check-in</span><div class="lab-delta">${tokenX(P, 28)}<span class="sbar dim-presence"><i class="was" style="width:51%"></i><i style="width:42%"></i></span><span class="up">42 → 51</span></div></div>`, { tabs: "today" }),
  ].join("");

  document.getElementById("page").innerHTML = `
  <div class="lab-pitch"><h1>Onboarding lab</h1>
    <p>The quiz is 17 cards under one bar, and 12 of them are the same four-option card. The deal is quick now, but it is still the same move 17 times. These are four ways to break it up, drawn as regions and objects of the Table. Screens as they ship today: <a class="link" href="index.html#sc-onboarding">Onboarding</a>. Motion as it ships today: <a class="link" href="feel/flows/onboarding.md">Flow: onboarding</a>.</p></div>
  <div class="lab-cols" id="goals">
    <div class="panel"><h3>The problem, in numbers</h3>${list(["<b>17</b> card draws in a row: 3 about the relationship, 12 scored, 1 blind spot, 1 open text.", "<b>12</b> scored cards share one layout. Two per dimension, but the quiz never says so.", "Sanity already has five sections. The wizard flattens them into one run under one bar.", "The open text is saved on the device and never used. The months answer is never saved."])}</div>
    <div class="panel"><h3>Design goals</h3><ol><li><b>The unit is a round, not a card.</b> Six rounds, one per dimension.</li><li><b>Teach the six before scoring them.</b> Each round shows the tile, the name and one line.</li><li><b>No added taps.</b> A round opens with its first card already dealt.</li><li><b>One reveal.</b> The tray shows which rounds are done, never a score. Scores appear once, on results.</li><li><b>A different object for a different kind of question:</b> the table, the hand, the spread, the note.</li><li><b>Nothing asked is thrown away.</b> The note comes back; the months are saved.</li><li><b>Kind.</b> No payout per round: no count-up, no confetti, no praise copy.</li></ol></div>
    <div class="panel"><h3>Animation goals</h3><ol><li><b>Repetition budget.</b> Anything seen more than six times is 300 ms or less with no landing beat.</li><li><b>Half the draws.</b> A round is one draw of two cards. The second card comes forward; it does not fly.</li><li><b>One landing per round:</b> the token in the tray (<code>spring-pop</code>, 15% at most).</li><li><b>Objects travel.</b> Deck to hand, plate to tray, tray to score rows, note to deck to finale.</li><li><b>Round changes overlap</b> and settle within 620 ms. Input stays live; a pick snaps a move to its end.</li><li><b>Haptics unchanged:</b> <code>select</code> on a pick, nothing for arrivals. The tray landing is silent.</li><li><b>Reduce Motion:</b> same end states, 100 ms fades, the token appears in its socket.</li></ol></div>
  </div>
  ${rhythm()}

  ${sec("v1", 1, "Six rounds, a token each", "re-section the quiz by dimension",
    `Each round opens with the dimension's tile on a plate and a hand of two cards, drawn from the deck as one object. Answer the first and the second comes forward. Answer the second and the tile travels to its socket in the tray, which replaces the progress bar. At results the six tokens travel down and become the score rows. <button class="labbtn" data-lab-auto>Play it for me</button>`,
    v1,
    notes(`<h4>Beats: the end of a round (ms from the auto-advance, 350 after the pick)</h4>${beats([
      ["0–200", "Answered card", "Thrown down and left, fading (<code>ease-in</code>). Today's throw, shortened", "none"],
      ["0–380", "Plate tile", "Lifts, arcs to its socket and shrinks from 64 to 28, squaring off into a disc", "none"],
      ["160–610", "Next hand", "Two cards drawn from the deck as one: today's quick draw (450, arc 24, no squash or rock). Deck count drops by one", "none"],
      ["240–480", "Next plate", "Tile and its line rise 10 px and fade in. No overshoot: it is text and a flat tile", "none"],
      ["380", "Tray socket", "Token lands: <code>spring-pop</code> from 0.55, peak 1.15. The next socket takes the dashed lavender ring", "none"],
      ["610", "Settled", "Input was live throughout; a pick before 610 snaps everything to its end", ""],
    ])}<h4 style="margin-top:8px">Beats: inside a round (first card to second)</h4>${beats([
      ["0–180", "First card", "Slides 54 px left and down, fades", "none"],
      ["0–240", "Second card", "Comes forward from its place behind (7, 10 px, 2.2°) to flat. No flight, no deck", "none"],
    ])}<h4 style="margin-top:8px">Beats: last round to results</h4>${beats([
      ["0–380", "Sixth tile", "To the tray, as above", "none"],
      ["600", "Tray", "Holds full for 220 ms", "none"],
      ["600–1220", "Six tokens", "Travel to the six score rows, 40 ms apart, 420 each. The scores card is dealt as today", "none"],
      ["1020 +80 each", "Bars", "Grow in order, then the count-up and the Start-here wash, as today (<code>reveal.barsAt</code>)", "none"],
    ])}`,
    `<h4>Why this one</h4>${list(["The felt unit drops from 17 to 6, and each round ends on a small, quiet landing.", "It teaches the vocabulary the rest of the app depends on. Results stop being six unfamiliar words.", "The results reveal is paid for by objects the user collected.", "Deck draws halve without any new mechanic to learn."])}
     <h4>Cost</h4>${list(["Sanity: six quiz sections, one per dimension, plus a one-line description per dimension.", "The HUD's bar becomes the tray; <code>quiz-progress-context</code> carries the round, not a fraction.", "<code>step-transition.ts</code> gains a <code>turn</code> move beside <code>deck</code>.", "A new carried object (tile to socket) and a six-object carry into results."])}
     <h4>Risks</h4>${list(["Eight options never share a screen: the hand shows one card at a time by design.", "The plate is a third place a dimension tile is a ground. Design rule 5 lists two.", "At font scale 1.15 the plate plus a four-option card may pass the fold on small phones."])}`), true)}

  ${sec("v2", 2, "A different object for each kind of question", "the table, the spread, the note",
    `The three relationship questions become one screen with three controls, and months becomes a years and months stepper. The blind spot becomes a spread of the six tiles. The open text becomes a note card. Pairs with 1: the flow becomes one table, six rounds, one spread and one note.`,
    v2,
    notes(`<h4>Motion</h4>${list(["<b>Set the table:</b> the three blocks rise 80 ms apart (<code>content-rise</code>). Picks use <code>select-mark</code>. No auto-advance: Continue enables when all three are set.", "<b>Stepper:</b> the numeral rolls like <code>streak-roll</code> (150 ms). Press-and-hold repeats.", "<b>Spread:</b> the six tiles are dealt 40 ms apart from the deck in tray order, 300 ms each, no landing beat. The picked tile presses and stays down in a lavender frame.", "<b>Note:</b> the card is dealt once with a 1° tilt. No autofocus: the keyboard and the deal would compete."])}`,
    `<h4>Cost</h4>${list(["<code>onboardingQuestion.type</code> gains <code>duration</code>; the stored value stays months.", "A <code>layout</code> on the quiz section: <code>table</code>, <code>hand</code>, <code>spread</code>, <code>note</code>.", "Blind-spot options already map to dimensions, so the spread needs no new data.", "<code>flattenSteps</code> keeps a <code>table</code> section as one screen instead of one per question."])}
     <h4>Risks</h4>${list(["The table screen has no auto-advance, so it is one more tap than a single auto-advancing card.", "Tile colour must not be the only cue in the spread: each tile keeps its name and phrase."])}`))}

  ${sec("v3", 3, "Seal the note", "the open text comes back on day 20",
    `After the note, an envelope is tucked under the program's deck. On day 20 the finale deals it back before "See how you've changed". Needs no AI and no new content, and it makes the quiz's last question the one the user remembers.`,
    v3,
    notes(`<h4>Beats: sealing (from Continue on the note)</h4>${beats([
      ["0–260", "Note card", "Folds to envelope size (scaleY, <code>ease-in</code>) and cross-fades to the envelope", "none"],
      ["260–700", "Envelope", "Slides under the deck from below left, turning from −14° to −6°. The deck gives 6 px (<code>spring-pop</code>)", "none"],
      ["700", "Heading", "\"Kept for day 20\" rises", "none"],
    ])}<h4 style="margin-top:8px">Beats: the finale</h4>${list(["After the emblem lands and before the CTA: the envelope is dealt from the book, opens, and the note card rests under the heading.", "No haptic of its own: <code>triumph</code> already fired on the emblem.", "A user with no note sees the finale as it is today."])}`,
    `<h4>Cost</h4>${list(["Supabase: <code>profiles.onboarding_note text</code>, written with the other answers. Row-level security already limits it to its owner.", "<code>todayPage</code>: a label for \"On day 1 you wrote\".", "Analytics already redacts <code>openText</code>."])}
     <h4>Risks</h4>${list(["A raw sentence on a celebration screen. Keep it private to the device owner: never in a notification or a share image.", "If the question becomes optional, the sealing beat is skipped as well."])}`))}

  ${sec("v4", 4, "Short quiz now, the rest later", "bolder: six cards up front, check-ins after each week",
    `One card per dimension gets the user to day 1 in about a minute. The second card for each dimension arrives in a short check-in at the end of the week that worked on it, and the score moves. This is also the feature that makes "See how you've changed" true, so it may be worth building even if the quiz stays long.`,
    v4,
    notes(`<h4>Motion</h4>${list(["Quiz: as variation 1 with a hand of one, so every card ends in a tray landing.", "First read: bars grow as today but hatched, and the numbers are rounded.", "Check-in: offered on Today after the week celebration, never as a gate. Two cards from a small deck, then the dimension's bar grows from the old value to the new one and the number rolls (<code>streak-roll</code>). T1: no haptic beyond the picks."])}`,
    `<h4>Cost</h4>${list(["Supabase: a check-ins table and a score recompute. Today <code>dimension_scores</code> is written once.", "<code>onboardingQuestion.phase</code>: <code>intake</code> or <code>checkin</code>.", "A first match made from six answers is coarser. Ties fall to config order."])}
     <h4>Risks</h4>${list(["A score that drops after a check-in needs kind copy. Never animate a loss.", "Matching quality: test with the full program set before cutting the quiz in half."])}`))}

  <section class="lab-sec" id="build"><header><h2>Build notes</h2></header>
    <div class="lab-notes">
      <div class="panel"><h4>Decided (2026-11-25)</h4>${list(["Build <b>1 + 2 + 3</b> together. 4 waits for the check-in feature.", "Tray tokens stay score-free. The scores step is the only reveal."])}
        <h4>Sanity changes for 1 + 2 + 3</h4><table class="lab-t"><tr><th>Where</th><th>Change</th></tr>
        <tr><td>quizStep</td><td>Add <code>layout</code> (<code>table | hand | spread | note</code>) and, for a hand, <code>dimension</code>. Re-author the flow as: table, six hands, spread, note.</td></tr>
        <tr><td>config.dimensions</td><td>Add a one-line <code>summary</code> for the plate.</td></tr>
        <tr><td>onboardingQuestion</td><td>Add input type <code>duration</code>. Keep every existing <code>key</code>, so scoring and the saved answers are unchanged.</td></tr>
        <tr><td>check:content</td><td>Every hand has two scored questions of its own dimension; all six dimensions have a hand; one table, one spread, one note.</td></tr>
        <tr><td>Resume</td><td>New sections mean new <code>_key</code>s, so a saved cursor from the old flow restarts the quiz. Fine before production.</td></tr></table></div>
      <div class="panel"><h4>Open questions</h4>${list(["The plate: a 64 px tile (as drawn) or a 44 px token? The tile breaks design rule 5 on purpose.", "Round order: config order, or easiest-to-answer first?", "Does the note stay required? Today an empty answer is a validation error.", "Do the tray tokens need a label for screen readers beyond \"3 of 6 rounds done\"?", "Should Continue stay in the footer during a hand, given single picks auto-advance?"])}
        <h4>Not verified</h4>${list(["A device, a real finger, VoiceOver, Reduce Motion from the OS.", "Font scale 1.15 on a 360 dp phone.", "The carry of six tokens into results on a low-end Android."])}</div>
    </div></section>`;

  resetLive();
  syncSet();
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("play"); io.unobserve(e.target); } }), { threshold: 0.4 });
  document.querySelectorAll(".lab-seal").forEach((el) => io.observe(el));
}

const syncSet = () => document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });

// ── the playable round ───────────────────────────────────────────────────
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ms = (n) => (RM ? 0 : n);
const EO = "cubic-bezier(.33,1,.68,1)", EI = "cubic-bezier(.32,0,.67,0)", ARC = "cubic-bezier(.3,.55,.25,1)";
const wait = (n) => new Promise((r) => setTimeout(r, n));
const done = (a) => a.finished.catch(() => {});
const live = { r: 0, c: 0, busy: false, timer: 0, auto: false };
const lp = () => document.querySelector("#s-play .phone");
const lb = () => lp().querySelector(".body");

function paintLive(filled = live.r) {
  const d = DIMS[live.r];
  lb().innerHTML = top(filled, live.r) + plate(d) + qCard(d, live.c + 1, 2);
  lp().querySelector(".lab-count").textContent = 5 - live.r;
}
function resetLive() {
  clearTimeout(live.timer);
  Object.assign(live, { r: 0, c: 0, busy: false, auto: false });
  const p = lp();
  p.querySelectorAll(".lab-fly").forEach((g) => g.remove());
  p.querySelector(".foot").innerHTML = btn("Continue", "indigo", "disabled");
  p.querySelector(".lab-count").hidden = false;
  paintLive();
}
/** A copy of an element, laid over it inside the phone, to move while the real layout changes beneath. */
function fly(el) {
  const p = lp().getBoundingClientRect(), r = el.getBoundingClientRect();
  const g = el.cloneNode(true);
  g.classList.add("lab-fly");
  Object.assign(g.style, { left: `${r.left - p.left}px`, top: `${r.top - p.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  lp().appendChild(g);
  return g;
}
const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];
function land(i) {
  const t = lp().querySelector(".lab-tray");
  t.outerHTML = tray(i + 1, live.r);
  lp().querySelectorAll(".lab-tray > *")[i].classList.add("pop");
}

async function advance() {
  if (live.busy || live.r > 5) return;
  live.busy = true;
  const q = lp().querySelector(".lab-q");
  if (live.c === 0) {
    // inside a round: the first card leaves, the second comes forward
    const g = fly(q);
    live.c = 1;
    paintLive();
    await Promise.all([
      done(g.animate([{ transform: "none", opacity: 1 }, { transform: "translate(-54px,22px) rotate(-6deg)", opacity: 0 }], { duration: ms(180), easing: EI, fill: "forwards" })),
      done(lp().querySelector(".lab-q").animate([{ transform: "translate(7px,10px) rotate(2.2deg)" }, { transform: "none" }], { duration: ms(240), easing: EO })),
    ]);
    g.remove();
  } else {
    // the end of a round: the card is thrown, the tile goes to its socket, the next hand is drawn
    const from = live.r, tile = lp().querySelector(".lab-plate .dtile"), t0 = tile.getBoundingClientRect();
    const gq = fly(q), gt = fly(tile);
    live.r += 1; live.c = 0;
    if (live.r < 6) paintLive(from); else lb().innerHTML = top(from, -1);
    const s = lp().querySelectorAll(".lab-tray > *")[from].getBoundingClientRect();
    const [sx, sy] = mid(s), [tx, ty] = mid(t0), dx = sx - tx, dy = sy - ty, k = s.width / t0.width;
    const moves = [
      done(gq.animate([{ transform: "none", opacity: 1 }, { transform: "translate(-70px,60px) rotate(-9deg)", opacity: 0 }], { duration: ms(200), easing: EI, fill: "forwards" })).then(() => gq.remove()),
      done(gt.animate([{ transform: "translate(0,0) scale(1)", borderRadius: "8px" }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 28}px) scale(${(1 + k) / 2})`, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(${k})`, borderRadius: "32px" }], { duration: ms(380), easing: EO, fill: "forwards" })).then(() => { gt.remove(); land(from); }),
    ];
    if (live.r < 6) {
      moves.push(done(lp().querySelector(".lab-plate").animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: ms(240), delay: ms(240), easing: EO, fill: "backwards" })));
      moves.push(done(lp().querySelector(".lab-hand").animate([{ opacity: 0, transform: "translate(170px,-300px) rotate(12deg)" }, { opacity: 1, offset: 0.12 }, { opacity: 1, transform: "none" }], { duration: ms(450), delay: ms(160), easing: ARC, fill: "backwards" })));
    }
    await Promise.all(moves);
    if (live.r > 5) await toResults();
  }
  live.busy = false;
  if (live.auto) autoPick();
}

/** The tray becomes the score rows: each token travels from its socket to its row. */
async function toResults() {
  await wait(ms(220));
  const p = lp(), from = [...p.querySelectorAll(".lab-tray .tok")].map((e) => e.getBoundingClientRect());
  lb().innerHTML = resultsBody();
  p.querySelector(".foot").innerHTML = btn("See your program");
  p.querySelector(".lab-count").hidden = true;
  const rows = [...p.querySelectorAll(".srow")];
  const moves = rows.flatMap((row, i) => {
    const tok = row.querySelector(".tok"), [ax, ay] = mid(from[i]), [bx, by] = mid(tok.getBoundingClientRect());
    return [
      done(tok.animate([{ transform: `translate(${ax - bx}px,${ay - by}px)` }, { transform: "none" }], { duration: ms(420), delay: ms(i * 40), easing: EO, fill: "backwards" })),
      done(row.querySelector(".sname").animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(200), delay: ms(260 + i * 40), fill: "backwards" })),
      done(row.querySelector(".sval").animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(200), delay: ms(900 + i * 80), fill: "backwards" })),
      done(row.querySelector(".sbar i").animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: ms(600), delay: ms(420 + i * 80), easing: EO, fill: "backwards" })),
    ];
  });
  rows.forEach((row) => { row.querySelector(".sbar i").style.transformOrigin = "left"; });
  moves.push(done(lb().firstElementChild.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: ms(250), easing: EO })));
  await Promise.all(moves);
  live.auto = false;
}

function autoPick() {
  if (!live.auto || live.r > 5) return;
  live.timer = setTimeout(() => { const o = lp().querySelectorAll(".lab-q .option"); o[(live.r + live.c * 2) % o.length]?.click(); }, RM ? 300 : 560);
}

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) {
    const [k, v] = set.dataset.set.split(":");
    document.body.dataset[k] = v;
    return syncSet();
  }
  if (e.target.closest("[data-lab-reset]")) return resetLive();
  if (e.target.closest("[data-lab-auto]")) { resetLive(); live.auto = true; lp().scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" }); return autoPick(); }
  const st = e.target.closest("[data-step]");
  if (st) { const b = st.parentElement.querySelector("b"); b.textContent = Math.max(0, Math.min(+b.dataset.max, +b.textContent + +st.dataset.step)); return; }
  const pick = e.target.closest("[data-group] > *");
  if (!pick) return;
  [...pick.parentElement.children].forEach((c) => c.classList.toggle("selected", c === pick));
  if (pick.closest(".lab-live") && !live.busy && live.r < 6) { clearTimeout(live.timer); live.timer = setTimeout(advance, RM ? 150 : 350); }
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
renderLab();
if (location.hash.includes("auto")) { live.auto = true; autoPick(); }
})();
