// Foundations and primitives pages.

function renderFoundations(scheme) {
  const neutralSw = neutrals().map(([n, l, d, use]) => { const hex = scheme === "light" ? l : d; return `<div class="sw"><i style="background:${hex}"></i><b>${n}</b><small>${hex}</small><small>${use}</small></div>`; }).join("");
  const hueRows = allHues().map((h) => {
    const r = hueRoles(h, scheme);
    const cells = ROLES.map((role) => { const fg = role === "face" || role === "ledge" ? r.on : role === "on" ? r.face : role === "ink" ? r.soft : r.ink; return `<div class="cell" style="background:${r[role]};color:${fg}">${r[role]}</div>`; }).join("");
    const a = contrast(r.on, r.face).toFixed(1), b = Math.min(contrast(r.ink, r.soft), contrast(r.ink, r["soft-ledge"])).toFixed(1);
    return `<div class="huerow"><div><b>${h}</b></div>${cells}<div class="cr">on/face ${a} · ink/soft ${b}</div></div><div class="note" style="margin:-4px 0 6px 104px">${HUE_USE[h]}</div>`;
  }).join("");
  const brandBlock = renderBrandMicro(scheme);
  const type = TYPE.map(([n, cls, specStr0, sample]) => { const specStr = TYPE_V2[n] || specStr0; return `<tr><td style="width:120px"><b>${n}</b></td><td><span class="${cls}">${sample}</span></td><td class="muted" style="width:230px;font-size:13px">${specStr}</td></tr>`; }).join("");
  const radii = [["sm", 6, "checkbox mark"], ["card", 16, "cards, options, fields"], ["button", 24, "buttons"], ["pill", 999, "chips, pills, badges"]]
    .map(([n, r, use]) => `<div class="sw" style="min-width:120px"><i style="height:64px;border-radius:${Math.min(r, 32)}px;background:var(--indigo-soft);outline:2px solid var(--indigo-face)"></i><b>${n} · ${r}</b><small>${use}</small></div>`).join("");
  const depths = [["sm", 4, "d-sm", "icon buttons"], ["control", 6, "", "buttons, options"], ["card", 10, "d-card", "content cards"]]
    .map(([n, d, cls, use]) => `<div style="width:170px"><button class="ledge solid hue-indigo ${cls}"><span class="face t-label" style="padding:14px;text-align:center">${n} · ${d}px</span></button><small class="note">${use}</small></div>`).join("");
  const spacing = [["xs", 4], ["sm", 8], ["md", 16], ["lg", 24], ["xl", 32], ["2xl", 48]].map(([n, v]) => `<div class="hrow"><span class="t-ledger" style="width:56px">${n} · ${v}</span><i style="display:block;height:12px;width:${v * 3}px;border-radius:4px;background:var(--indigo-face)"></i></div>`).join("");

  return `
  <h1 class="part" id="foundations">Foundations</h1>
  <p class="lede">Declared once in <code>src/global.css</code>, mirrored in <code>src/theme/index.ts</code>.</p>

  <h2 class="sec" id="f-colour">Colour</h2>
  <p class="lede">Navy on blush paper, white cards. Five brand colours do every job except naming a dimension; six dimension colours do only that. Each hue has six roles: <b>face</b>, <b>ledge</b> and <b>on</b> (same in light and dark), <b>soft</b>, <b>soft-ledge</b> and <b>ink</b> (flip with theme). Contrast is WCAG for the current theme; minimum 4.5.</p>
  ${brandBlock}
  <div class="panel stack g16"><div class="wrap" style="gap:12px;align-items:flex-start">${neutralSw}</div>
    <div><div class="huerow" style="border:0"><div></div>${ROLES.map((r) => `<div class="t-overline muted center">${r}</div>`).join("")}<div></div></div>${hueRows}</div></div>

  <h2 class="sec" id="f-type">Type</h2>
  <p class="lede">Gabarito, six static weights, each its own family through <code>ThemedText</code>. No weight classes.</p>
  <div class="panel"><table class="t"><tr><th>Variant</th><th>Specimen</th><th>Size / line · weight</th></tr>${type}</table></div>

  <h2 class="sec" id="f-shape">Shape, depth, spacing</h2>
  <p class="lede">Four radii. Depth is the face's height above its slab and its press travel; it scales with the object. No drop shadows. 8px grid, 20px gutter.</p>
  <div class="grid">
    <div class="spec"><header><b>Radii</b></header><div class="wrap" style="gap:16px;align-items:flex-start">${radii}</div></div>
    <div class="spec"><header><b>Depth</b><small>press each one</small></header><div class="wrap" style="gap:16px;align-items:flex-start">${depths}</div></div>
    <div class="spec"><header><b>Spacing</b><small>bars drawn at 3×</small></header><div class="stack">${spacing}</div><p class="note">Screen gutter 20. Within a group 8–16, between groups 24, between sections 32.</p></div>
  </div>

  <h2 class="sec" id="f-motion">Motion and haptics</h2>
  <p class="lede">Soft arrivals, physical presses. Reduce Motion lands on the same end state instantly. The most common press has the quietest haptic.</p>
  ${motionV2()}`;
}

/** Motion: one row per moment. Every motion plays once and lands on the same end state under Reduce Motion. */
const motionV2 = () => `<div class="panel"><table class="t">
    <tr><th>Moment</th><th>Motion</th><th>Haptic</th><th>Reduce Motion</th></tr>
    ${[["Press-in on any piece", "face travels to depth, 90ms ease-out; release springs back with one overshoot (damping 16, stiffness 200)", "<code>tap</code>", "snaps"],
       ["Select an option", "stays raised; the lavender frame arrives and the marker pops 0.3 → 1.25 → 1 (380ms)", "<code>select</code>", "frame and marker appear"],
       ["Quiz single-select", "auto-advance 350ms after the pick, once the marker pop has finished; the progress bar springs to its new width (380ms)", "—", "advance without the spring"],
       ["Screen content arrives", "fade + rise 12px, 250ms, 80ms stagger in reading order", "—", "appears"],
       ["Results", "score bars grow from 0 in order (600ms, 80ms stagger), numbers count up; the two start-here rows highlight after", "—", "bars at full length"],
       ["Program overview / detail", "mini-track discs pop in left to right, 90ms stagger", "—", "discs shown"],
       ["Today", "the dealt card deals in from above with a small rotation (600ms spring); today's ring pulses once on arrival, never on a loop", "—", "card in place, ring steady"],
       ["Card flip", "560ms, slight overshoot", "<code>tap</code> at the midpoint", "cross-fade"],
       ["Streak increments", "the number rolls up; the piece squashes 0.9 → 1 (400ms)", "—", "new number"],
       ["Action complete", "the day's tile drops in (spring, 200ms) · a ring in its shape colour bursts once · copy rises · today's tile flips to mint at 900ms · reflection pills at 1200ms. Settled ≤ 1.5s; tap skips to the end", "<code>press</code> → <code>success</code> at landing → <code>tap</code> on the flip", "everything shown at once, tile already mint"],
       ["Week complete", "the program's tile drops in · the week's five tiles flip mint 90ms apart · the W2 badge drops in under them. ≤ 2.5s", "<code>success</code>, then a <code>tap</code> per tile rising in intensity", "badge and mint tiles shown"],
       ["Program complete", "night screen · confetti in all six faces falls once (2.4s) · the emblem drops in at 700ms · the board assembles under it row by row from 950ms (60ms a row)", "<code>triumph</code> on the emblem", "emblem and board shown, no confetti"],
       ["Loading", "skeleton pulse, 1.4s: the only motion allowed to loop", "—", "static skeleton"]]
      .map(([m, mo, h, r]) => `<tr><td><b>${m}</b></td><td>${mo}</td><td>${h}</td><td>${r}</td></tr>`).join("")}
  </table><p class="note" style="margin-top:10px">No looping motion on idle controls. No UI shake.</p></div>`;

function renderPrimitives() {
  const anatomy = `<div class="anat"><button class="ledge solid r-button btn hue-indigo d-card"><span class="face t-button"><span>Face</span></span></button>
    <span class="tag" style="top:22px">← face (hue-face)</span><span class="tag" style="top:62px">← slab (hue-ledge)</span></div>`;
  return `
  <h1 class="part" id="primitives">Primitives</h1>
  <p class="lede">Each block with its states. The path is its file in <code>good-partner/src/</code>. Pieces press; options and pills select.</p>
  <div class="grid">
    ${spec("Ledge", "components/ui/ledge.tsx", `${anatomy}
      <h5>Solid · soft · selected · disabled · static</h5>
      <div class="stack">
        <button class="ledge solid hue-indigo"><span class="face t-label" style="padding:14px">Solid — a call to action</span></button>
        <button class="ledge soft bordered hue-gray"><span class="face t-label" style="padding:14px">Soft — a choice</span></button>
        <button class="ledge soft option selected hue-gray"><span class="face t-label" style="padding:14px">Selected — raised, lavender frame</span></button>
        <button class="ledge solid hue-indigo disabled"><span class="face t-label" style="padding:14px">Disabled — no travel</span></button>
        <div class="ledge soft static d-card hue-gray"><div class="face t-label" style="padding:14px">Static — flat, no slab</div></div>
      </div>`, "<b>A slab means it presses.</b> Slab two shades down, 2px outline in the slab colour, lit top edge (a 2px View in RN, not a shadow).")}

    ${spec("Button", "components/ui/button.tsx", `
      <h5>Filled — primary · success · destructive · neutral</h5>
      <div class="stack">${btn("Continue")}${btn("Mark as done", "green")}${btn("Delete account", "red")}${btn("Preview", "gray")}</div>
      <h5>States — disabled · loading · wrapped label</h5>
      <div class="stack">${btn("Disabled", "indigo", "disabled")}${btn("Loading", "indigo", "loading")}${btn("Create account &amp; start week 1")}</div>
      <h5>Outline · text</h5>
      <div class="stack">${btnOutline("Sign up with email")}${btnText("Back")}${btnText("Delete account", "danger")}</div>`,
      "Only filled has a slab. One primary per screen. Success: completing the day's action only.")}

    ${spec("Social sign-in", "components/ui/apple-button.tsx · google-button.tsx", `<div class="stack">${btnApple()}${btnOutline("Sign in with Google", googleG)}${btn("Then a ledge button")}</div>`,
      "Apple's button is native, no slab; 6px bottom margin.")}

    ${spec("OptionRow", "components/onboarding/inputs/option-row.tsx", `
      <h5>Radio (select one)</h5><div class="stack" data-group>${option("Living together")}${option("Long distance", true)}${option("An answer long enough that it has to wrap onto a second line of text")}</div>
      <h5>Checkbox (select many)</h5><div class="stack" data-group="many">${option("Listening without fixing", true, "check")}${option("Planning time together", false, "check")}${option("Saying what I need", true, "check")}</div>`,
      "Selected: white piece, lavender frame and slab, filled marker that pops once. Marker shape is the non-colour cue.")}

    ${spec("Field", "components/onboarding/inputs/field.ts", `
      <div class="stack">${field("Email")}${field("Email", "focus", "calum@example.com")}${field("Password (6+ characters)", "error", "abc")}<span class="t-caption danger">Password must be at least 6 characters.</span>${field("Enter a number")}${textarea("Write a few words…")}</div>`,
      "Empty · focused · error · number · multiline. No slab. Focus uses the selection colour.")}

    ${spec("NavyCard", "components/ui/navy-card.tsx", `${stage(`<span class="t-overline muted">With Pro</span>${ticks(["A new action every day", "Every program, unlocked"])}`, "navycard")}
      <div class="card-flat stack g4"><div class="t-subhead">White card</div><div class="t-caption muted">Everything else on paper.</div></div>`,
      "The anchor: one a screen at most, for what is about you (recommended program, paywall pitch, identity). The stage component with <code>variant=\"card\"</code>: 22px radius, navy-2 slab. No tinted cards.")}

    ${spec("DimensionChip · Token · Tile", "components/ui/dimension-token.tsx", `<div class="wrap" style="gap:14px">${DIMS.map(chip).join("")}</div><div class="wrap" style="gap:10px">${DIMS.map((d) => tokenX(d, 40)).join("")}</div><div class="wrap" style="gap:10px">${DIMS.map((d) => dimTile(d, 72)).join("")}</div>`,
      "Token (disc + glyph) and name, always together. The <b>tile</b>: the dimension's colour with its shape; only on its own celebration.")}

    ${spec("Pill", "components/ui/pill.tsx", `<div class="wrap" data-group>${pill("Easy", true)}${pill("Insightful")}${pill("Challenging")}</div><div class="wrap" data-group>${pill("Morning")}${pill("Evening", true)}${pill("Night")}</div>`, "Small single-choice sets: reflections, reminder times.")}

    ${spec("Section · HistoryLogRow", "components/ui/section.tsx · history-log-row.tsx", historyV2([["06", "Ask one real question", "Insightful"], ["05", "Phone-free first 10 minutes", "Easy"], ["04", "Name one thing you noticed", "Challenging"]]), "Label and space, no hairline. Reflection in plain words, no badge.")}

    ${spec("Tab bar", "components/tab-bar.tsx", `<div style="border-radius:16px;overflow:hidden;outline:1px solid var(--border)">${tabbar("today")}</div><div style="border-radius:16px;overflow:hidden;outline:1px solid var(--border)">${tabbar("profile")}</div>`, "Active tab: lavender tile, white glyph. The bar owns the bottom safe area.")}

    ${spec("PaywallTimeline", "components/paywall/paywall-timeline.tsx", timeline())}
    ${spec("Plan option", "components/paywall/paywall-screen.tsx", `<div class="stack" data-group>${plan("Annual", "Only $6.66 / month", "$79.99", "Save 33%", true)}${plan("Monthly", "", "$9.99")}</div>`, "A bordered ledge, selected like any option.")}
    ${spec("ReminderCard", "components/reminder-card.tsx", reminder())}
    ${spec("SpiderGraph", "components/onboarding/spider-graph.tsx", spider(DIMS, 280), "Lavender shape on a neutral web; vertices in dimension colours. Draws out from the centre, 700ms.")}
    ${spec("Link", "components/ui/link.tsx", `<div class="wrap" style="gap:20px">${link("Already have an account? Sign in")}${link("Restore purchase")}</div>`)}
    ${spec("StateView", "components/state-view.tsx", `<div class="stack g24">${stateView("error", "Couldn't load today's action.", "Your streak is safe. Try again in a moment.", btn("Try again"))}${stateView("offline", "You're offline.", "We'll catch up when you're back.")}${stateView("sparkle", "No program yet", "Finish the quiz and we'll build your first week.")}</div>`,
      "Empty, error and offline: the two-shapes mark with a badge (warning, wifi, sparkle), one line, one action. The action pins to the footer.")}
    ${v2Primitives()}
    ${spec("Celebration marks", "components/events/*", `<div class="hrow" style="gap:18px;align-items:center">${dimTile(DIMS[1], 96)}<span class="wkbadge">W2</span><div style="padding:8px;border-radius:20px;background:var(--stage)"><span class="emblem" style="width:84px;height:84px">${icon("pair")}</span></div></div>`,
      "Day: the dimension's tile. Week: the mint week badge. Program: the lavender emblem on the night screen, with confetti.")}
  </div>`;
}

const timeline = () => surface([["Today", "Everything opens", "All six dimensions and a daily action, free."], ["Day 5", "Week one complete", "Five actions kept. Your first week is done."], ["Day 7", "Your call", "Subscribe to keep going, or stop there. We won't charge you without asking."]]
  .map(([l, t, b], i, a) => `<div class="hrow" style="align-items:stretch;gap:14px"><div style="display:flex;flex-direction:column;align-items:center;width:14px"><i style="width:14px;height:14px;border-radius:999px;background:var(--indigo-face);flex:none;margin-top:4px"></i>${i < a.length - 1 ? `<i style="width:2px;flex:1;background:var(--track);margin:4px 0"></i>` : ""}</div><div class="stack g4" style="padding-bottom:${i < a.length - 1 ? 16 : 0}px"><span class="t-overline muted">${l}</span><span class="t-label">${t}</span><span class="t-caption muted">${b}</span></div></div>`).join(""), { gap: 0 });
const plan = (title, sub, price, tag = "", sel = false) => `<button class="ledge soft option hue-gray ${sel ? "selected" : ""}"><span class="face" style="align-items:flex-start;justify-content:space-between"><span class="stack g4"><span class="t-label">${title}</span>${sub ? `<span class="t-caption muted">${sub}</span>` : ""}</span><span class="stack g4" style="align-items:flex-end">${tag ? badge(tag, "indigo") : ""}<span class="t-ledger">${price}</span></span></span></button>`;
const reminder = (on = true) => section("Daily reminder", surface(`<div class="between"><span class="t-body muted grow">A nudge when the day's action is still waiting.</span><span class="switch ${on ? "" : "off"}"></span></div>${on ? `<div class="wrap" data-group>${pill("Morning")}${pill("Evening", true)}${pill("Night")}</div>` : ""}`, { gap: 12 }));

/** Primitives: the board track, the dealt card, the streak piece. */
const v2Primitives = () => `
    ${spec("WeekTrack · Board", "components/ui/week-track.tsx", `
      <h5>This week — day 1 · day 7 · day 7 kept</h5><div class="stack g16">${weekTrack(1)}${weekTrack(7)}${weekTrack(7, { kept: true })}</div>
      <h5>Whole program — the board</h5>${board(21)}`,
      "One tile a day. Kept: mint with a check, tap to review. Today: lavender, ring pulses once on arrival. Tomorrow: dashed socket. The rest lie flat. The full board shows at program end.")}
    ${spec("DealtCard", "components/ui/dealt-card.tsx", `<div class="stack g16">${dealtCard(DIMS[0], ACTION, { minutes: 5 })}${dealtCard(DIMS[0], ACTION, { minutes: 5, flipped: true })}</div>`,
      "Front: the day's action on Today's navy anchor, the dimension disc breaking the top-right corner. Tap flips to <i>why this works</i>: white, a spine in the dimension's colour, navy frame and slab. One sentence, 22 ExtraBold.")}
    ${spec("KeptDaySheet", "components/kept-day-sheet.tsx", `<div style="position:relative;height:330px;border-radius:24px;overflow:hidden;outline:1px solid var(--border)">${keptSheet(DIMS[0], { day: 6, title: "Ask one real question", feelWord: "Insightful", date: "Tue 18 Nov" })}</div>`,
      "From a kept tile: read-only sheet with the action, dimension, reflection and date.")}
    ${spec("Icons", "phosphor-react-native", `<div class="wrap" style="gap:14px;font-size:0">${["leaf", "heart", "zap", "shield", "compass", "anchor"].map((n) => `<span style="display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--canvas)">${icon(n).replace('class="i ph"', 'class="i ph" style="width:24px;height:24px"')}</span>`).join("")}</div>
      <div class="wrap" style="gap:14px">${["calendar", "user", "check", "chev", "back", "lock", "clock", "mail", "flip", "x", "warn", "offline", "bell", "star", "sparkle", "pair"].map((n) => `<span style="display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--canvas)">${icon(n).replace('class="i ph"', 'class="i ph" style="width:24px;height:24px"')}</span>`).join("")}</div>`,
      "Phosphor. <b>Fill</b>: dimension glyphs, star, sparkle. <b>Bold</b>: every UI icon. The two-shapes mark is custom: streak, avatar, emblem, states.")}
    ${spec("StreakPiece · DayNumeral", "app/today.tsx", `<div class="between" style="align-items:flex-end">${dayNumeral(7)}${streakPiece(4)}</div>`,
      "The numeral is the screen's one big figure. The streak is a small raised piece with the two-shapes mark.")}
`;

/** The brand micro-palette, then each dimension as its tile. */
function renderBrandMicro(scheme) {
  const dark = scheme === "dark";
  const share = [["Blush", 56], ["White", 24], ["Navy", 11], ["Lavender", 5], ["Periwinkle", 2], ["Mint", 2]];
  const hexOf = (n) => (n === "White" ? (dark ? "#191D2D" : "#FFFFFF") : BRAND_V2.find((b) => b[0] === n)[dark ? 2 : 1]);
  const navyHex = BRAND_V2[0][1];
  const tiles = BRAND_V2.map(([n, l, d, role]) => { const hex = dark ? d : l; const fg = contrast("#141414", hex) >= contrast(navyHex, hex) && contrast("#141414", hex) >= contrast("#FFFFFF", hex) ? "#141414" : contrast("#FFFFFF", hex) >= contrast(navyHex, hex) ? "#FFFFFF" : navyHex;
    return `<div class="btile"><div class="bface" style="background:${hex};color:${fg}"><b>${n}</b><small>${hex}</small></div><p class="note">${role}</p></div>`; }).join("");
  const bar = `<div class="bshare">${share.map(([n, w]) => `<i style="flex:${w};background:${hexOf(n)}" title="${n} ${w}%"></i>`).join("")}</div>
    <div class="note">Share of a typical screen: blush ${share[0][1]}%, white ${share[1][1]}%, navy ${share[2][1]}%, lavender ${share[3][1]}%, periwinkle and mint ${share[4][1]}% each. Dimension colour on top, never a field.</div>`;
  const paper = NEUTRALS_V2[0][dark ? 2 : 1], card = NEUTRALS_V2[2][dark ? 2 : 1];
  const posters = DIMS.map((d) => {
    const v = HUES_V2[d.id], c = DIM_COLOUR[d.id];
    const [face, ledge, , tint, tintD, edge, edgeD, ink, inkD] = v;
    const inkC = dark ? inkD : ink, tintC = dark ? tintD : tint;
    const roles = [["face", face], ["ledge", ledge], ["glyph", c.second], ["figure", c.figure], ["tint", tintC], ["edge", dark ? edgeD : edge], ["ink", inkC]];
    return `<div class="dimposter dim-${d.id}">
      <div class="tilehead">${dimTile(d, 96)}<div><b>${c.name}</b><small>${d.name} · ${c.figureName} shape · ${c.secondName.toLowerCase()} glyph</small></div></div>
      <div class="pramp">${roles.map(([r, h]) => `<span><i style="background:${h}"></i><small>${r}</small><small>${h}</small></span>`).join("")}</div>
      <div class="hrow" style="gap:8px">${tokenX(d, 34)}<span class="band dim-${d.id} pband"><span class="bandicon">${icon(d.icon)}</span><span class="t-label">${d.name}</span></span><span class="pchip" style="background:${tintC};color:${inkC}">${d.name}</span></div>
      <div class="note mono">glyph/face ${contrast(c.second, face).toFixed(1)} · face/navy ${contrast(face, navyHex).toFixed(1)} · face/card ${contrast(face, card).toFixed(1)} · ink/paper ${contrast(inkC, paper).toFixed(1)}</div></div>`; }).join("");
  return `<div class="panel stack g16">
    <div><b class="t-subhead">Brand micro-palette</b><p class="note">Five colours and white, for every role except a dimension. White on lavender is 3.1:1: 19px Bold labels only. Small white text sits on <code>#5E52B0</code> (6.3:1).</p></div>
    <div class="bgrid">${tiles}</div>${bar}</div>
  <div class="panel stack g16" style="margin-top:16px">
    <div><b class="t-subhead">Dimension tiles</b><p class="note"><b>Face</b>: the dimension's colour. <b>Figure</b>: its shape, decoration only, on its own celebration. Ledge (face −0.17), tint (0.965), edge (0.89) and ink (0.40) in OKLCH lightness. <b>Glyph</b>: black, white on Purple; ≥ 4.5:1. Text on paper uses the dimension's <b>ink</b>. On navy and in dark, tokens wear a white rim.</p></div>
    <div class="pgrid">${posters}</div></div>`;
}
