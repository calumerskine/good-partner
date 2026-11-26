// Bridge board lab: the commit screen ("Your first action", components/onboarding/steps/bridge-step.tsx) as it is,
// and as docs/superpowers/plans/2026-11-26-bridge-board.md changes it: no "19 left" under the deck, no
// "Week 1 of 4" caption, no Board chip, and the board itself drawn under the card. TEMPORARY: delete this file, its
// CSS and its HTML (and the entries in index.html and design-gp/src/content.json) once the plan ships and
// screens-v2.js's bridge is redrawn. Copy is the app's (Copy.bridge, Copy.today). URL flag: #dark.

(() => {
const d = dimById(PROGRAM.primary);
const WEEKS = PROGRAM.weeks.map(([theme, outcome], i) => ({ week: i + 1, theme, outcome, firstDay: i * 5 + 1 }));
const DAYS = WEEKS.length * 5;

// ── pieces ────────────────────────────────────────────────────────────────
const deck = (count) => `<div class="bb-deck" aria-label="${count === null ? "" : `${DAYS - 1} cards left in the deck`}"><i></i><i></i><i></i>${count === null ? "" : `<span class="bb-count"><b>${count}</b> left</span>`}</div>`;
const cut = (label, html, cls = "") => `<div class="bb-cut ${cls}" data-cut="${label}">${html}</div>`;
const head = () => `<div class="stack g12">${dimLabel({ ...d, name: `Targeting ${d.name}` })}<div class="t-display">Your first action</div></div>`;
const tiles = () => `<div class="wt">${[1, 2, 3, 4, 5].map((n) => tile(n, tileState(n, 1, false))).join("")}</div>`;
const pips = () => `<span class="pips">${WEEKS.map((w) => `<i class="${w.week === 1 ? "now" : ""}"></i>`).join("")}</span>`;
const boardChip = () => `<span class="bb-chip">${pips()}Board</span>`;
const insight = () => `<div class="card-flat stack g4"><span class="t-label">Why this one</span><span class="t-body muted">${d.name}, your lowest score: ${d.score}.</span></div>`;
const rise = (i, html) => `<div data-rise style="--i:${i}">${html}</div>`;

/** The board as BoardRegion draws it, less the diary (nothing is kept yet): the header, then each week's theme
 *  line above its row. Week 1 is `now` and carries its outcome; the weeks ahead read plain, or as Today's chips. */
const boardBlock = () => `<section class="bb-board" aria-label="The board">
  <div class="bb-board-head"><span class="t-overline muted">The board</span><span class="t-caption muted">${WEEKS.length} weeks · ${DAYS} daily actions</span></div>
  <div class="bb-weeks">${WEEKS.map((w) => `<div class="bb-week">
    <div class="bb-line">${w.week === 1
      ? `<span class="now"><i></i>${w.theme} · now</span><span class="t-caption muted">${w.outcome}</span>`
      : `<span class="plain"><span>${w.theme}</span><span>Day ${w.firstDay}</span></span><span class="chipline"><button class="bb-fchip" aria-label="Week ${w.week}, ${w.theme}. Opens on day ${w.firstDay}.">${w.theme}${icon("chev")}</button></span>`}</div>
    <div class="board"><span class="t-caption muted">W${w.week}</span>${[1, 2, 3, 4, 5].map((i) => { const n = (w.week - 1) * 5 + i; return tile(n, tileState(n, 1, false)); }).join("")}</div>
  </div>`).join("")}</div></section>`;

const bridgePhone = (id, title, cap, body) => `<div class="shot"><header><b>${title}</b><small>${id}</small></header>
  <div class="phone bb-phone play" data-phone><div class="body">${body}</div><div class="foot">${btn("Start day 1")}</div></div>
  <p class="bb-cap">${cap}</p><div><button class="labbtn" data-replay>Replay arrival</button></div></div>`;

// ── the three phones ──────────────────────────────────────────────────────
const before = () => bridgePhone("bridge-step.tsx · today", "Before", "As shipped. The three marked pieces go: the deck's count, the week caption, and the inert Board chip (it only exists so the carried track matches Today's height).",
  `<div class="bb-top">${iconBack()}${cut("19 left", deck(DAYS - 1), "top")}</div>` +
  rise(0, head()) +
  rise(1, `<div class="stack g12">${tiles()}<div class="between">${cut("caption", `<span class="t-caption muted">Week 1 of ${WEEKS.length}</span>`)}${cut("board chip", boardChip())}</div></div>`) +
  rise(3, dealtCard(d, ACTION)) +
  rise(4, insight()));

const afterA = () => bridgePhone("bridge-step.tsx · recommended", "After — card, reason, board", "Recommended. The card keeps its reason beside it; the board is the last thing on the table, under the fold, a scroll away. The deck is still there and still gives the card — it just doesn't count.",
  `<div class="bb-top">${iconBack()}${deck(null)}</div>` +
  rise(0, head()) +
  rise(1, tiles()) +
  rise(3, dealtCard(d, ACTION)) +
  rise(4, insight()) +
  rise(5, boardBlock()));

const afterB = () => bridgePhone("bridge-step.tsx · alternative", "After — card, board, reason", "Alternative: the board straight under the card, the reason last. Reads as 'here is today, here is the month' — but the reason ends up two scrolls from the card it explains.",
  `<div class="bb-top">${iconBack()}${deck(null)}</div>` +
  rise(0, head()) +
  rise(1, tiles()) +
  rise(3, dealtCard(d, ACTION)) +
  rise(4, boardBlock()) +
  rise(5, insight()));

// ── hand-off ──────────────────────────────────────────────────────────────
const handoff = () => `<div class="bb-hand">
  <div class="panel card-flat"><span class="t-overline muted">Bridge · the track it carries</span><div class="bb-carried">${tiles()}</div><span class="t-caption muted">Tiles only now — no caption row.</span></div>
  <div class="arrow">→</div>
  <div class="panel card-flat"><div class="between"><span class="t-overline muted">Today · where it lands</span>${deck(null)}</div><div class="stack g12"><div class="bb-carried">${tiles()}</div><div class="between"><span class="t-caption muted">Week 1 · ${WEEKS[0].theme}</span>${boardChip()}</div></div><span class="t-caption muted">Only the tile row is the carry slot; the caption row and the Board piece are Today's own and are simply there under the flight. Today's deck, top right, no longer counts.</span></div>
</div>`;

// ── page ──────────────────────────────────────────────────────────────────
const list = (items) => `<ul>${items.map((t) => `<li>${t}</li>`).join("")}</ul>`;
function renderLab() {
  applyTokens();
  document.getElementById("page").innerHTML = `
  <div class="lab-pitch">
    <h1>The commit screen shows the whole program, not a button to it</h1>
    <p>"Your first action" loses three bits of chrome — the deck's <b>19 left</b>, <b>Week 1 of 4</b> and the inert <b>Board</b> chip — and gains the board itself under the card: four weeks, each theme over its five tiles, day 1 lit. Nothing on it presses except the card and Start day 1.</p>
    <div class="lab-cols">
      <div class="panel"><h3>Goes</h3>${list(["The deck's count pill, here and on Today (the deck stays, and still deals).", "The week caption under the tiles.", "The inert Board chip beside it."])}</div>
      <div class="panel"><h3>Comes</h3>${list(["The board under the card: <i>The board</i> overline, <i>4 weeks · 20 daily actions</i>, then a theme line and a row per week.", "Week 1 reads <b>now</b> with its outcome; weeks 2–4 read plain with the day they open.", "Rises last in the arrival (index 5), after the reason."])}</div>
      <div class="panel"><h3>Stays</h3>${list(["The 5-tile track — it's what flies to Today.", "Today's week caption and Board piece. (Today's deck loses its count too — see the hand-off.)", "Copy is Today's board copy, read from the todayPage the bridge already fetches. No new CMS fields; five old ones are deleted."])}</div>
    </div>
  </div>

  <section class="lab-sec" id="compare"><header><h2>Before / after <small>390 × 844, body scrolls like ScreenShell</small></h2><span class="pick">Pick: middle</span></header>
    <p class="lead">Tap a card to flip it. "Full length" in the toolbar unrolls each phone so the whole board is visible at once; "Weeks ahead → Chips" shows Today's future-week chips instead of plain lines.</p>
    <div class="bb-row">${before()}${afterA()}${afterB()}</div>
  </section>

  <section class="lab-sec" id="handoff"><header><h2>Hand-off to Today <small>table-flow</small></h2></header>
    <p class="lead">The bridge's track and card are carried onto Today on "Start day 1". The copy is drawn at the bridge's box and scaled to Today's — so today the bridge keeps an inert Board chip purely to match heights. With the caption row gone, the fix is to carry <b>just the tile row</b> on both ends.</p>
    ${handoff()}
  </section>

  <section class="lab-sec" id="gaps"><header><h2>Decisions</h2></header>
    <div class="lab-notes">
      <div class="panel card-flat"><h4>Made (change any of them)</h4>${list([
        "<b>Order: card → reason → board.</b> The reason explains the card, so it stays next to it.",
        "<b>Weeks ahead are plain, not chips.</b> A chip opens the future-week sheet on Today; on the bridge that's a second thing to press beside the commit, and its summaries fetch is Today's. Toggle to compare.",
        "<b>Header is an overline, not a display title.</b> One display per screen: <i>Your first action</i>.",
        "<b>W1's row repeats the track above.</b> Kept: the track is the hero (it flies to Today), the board is the map. Dropping either breaks one of those.",
      ])}</div>
      <div class="panel card-flat"><h4>Settled</h4>${list([
        "Today loses its deck count and keeps its week caption.",
        "Unread CMS fields are deleted outright, stored values too: the bridge's <code>weekCaption</code>, <code>deckLabel</code>, <code>deckA11yLabel</code>, and todayPage's <code>deckLabel</code>, <code>deckA11yLabel</code>.",
      ])}</div>
    </div>
  </section>`;
  syncSet();
}

const syncSet = () => document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) { const [k, v] = set.dataset.set.split(":"); document.body.dataset[k] = v; return syncSet(); }
  const f = e.target.closest("[data-flip]");
  if (f) return f.closest(".deal").classList.toggle("flipped");
  const rp = e.target.closest("[data-replay]");
  if (rp) { const ph = rp.closest(".shot").querySelector("[data-phone]"); ph.classList.remove("play"); ph.querySelector(".body").scrollTop = 0; void ph.offsetWidth; ph.classList.add("play"); }
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
if (location.hash.includes("full")) document.body.dataset.fold = "off";
renderLab();
})();
