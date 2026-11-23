// Screens — every screen and state in the app, composed from parts.js.
// Each id matches a capture scenario (src/components/dev/capture-scenarios.tsx) where one exists.

const PROGRAM = { name: "Showing up fully", primary: "presence", supporting: "initiative", length: "4 weeks · 20 daily actions",
  weeks: [["Presence as a default", "Phone down, eyes up. Small repeatable moments where your partner has your whole attention.", "presence", "Easy"],
          ["Quality of attention", "Move from being nearby to being genuinely with them in the moments you already share.", "presence", "Easy"],
          ["Taking the lead", "Be the one who starts things — plans, conversations, contact — without waiting to be asked.", "initiative", "Moderate"],
          ["Depth and commitment", "Say the thing you would usually skip, and stay present for the answer.", "expression", "Vulnerable"]] };
const ACTION = { title: "Phone-free first 10 minutes", body: "When you or your partner comes home, put your phone face-down and leave it. Ten minutes, no checking. Be in the room together before you are anywhere else.",
  why: "Small, reliable moments of attention predict closeness better than grand gestures." };
const O = "components/onboarding/steps/";
const backNext = (next, back = "Back") => `${btnText(back)}${btn(next)}`;
const head = (title, sub = "", over = "") => `<div class="stack">${over}<div class="t-display">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>`;
const quizHead = (pct, q, hint = "") => `${bar(pct)}<div class="stack"><div class="t-heading">${q}</div>${hint ? `<div class="t-caption muted">${hint}</div>` : ""}</div>`;
const tone = (lvl) => (lvl === "Easy" ? "emerald" : lvl === "Moderate" ? "indigo" : "ink");

function onboarding(dim) {
  if (isV2()) return onboardingV2(dim);
  const sorted = [...DIMS].sort((a, b) => a.score - b.score), [w1, w2] = sorted;
  const scoreRow = (d) => `<div class="hrow"><span class="t-label" style="width:96px">${d.name}</span><div class="grow">${bar(d.score, `--${d.hue}-face`)}</div><span class="t-ledger muted" style="width:62px;text-align:right">${d.score} / 100</span></div>`;
  const programCard = (name, d, reason, tag, tagTone, primary) => surface(
    `<div class="between">${badge(tag, tagTone, "soft")}${chip(d)}</div><div class="stack g4"><div class="t-heading">${name}</div><div class="t-body">${reason}</div><div class="t-overline ink">${PROGRAM.length}</div></div>
     <div class="stack g4" style="margin-top:4px">${btn("Choose this program", primary ? "indigo" : "gray")}${btnText("Preview")}</div>`, { hue: d.hue, pad: 20, gap: 12 });
  const week = ([theme, outcome, dimId, lvl], i) => surface(`<div class="between"><span class="t-ledger ink">0${i + 1}</span><span class="wrap">${badge(lvl, tone(lvl), "soft")}${chip(dimById(dimId))}</span></div><div class="t-subhead">${theme}</div><div class="t-caption">${outcome}</div>`, { hue: dimById(dimId).hue, gap: 6 });

  return [
    phone("welcome", O + "welcome-step.tsx", `<div class="stack g24" style="align-items:center;padding-top:56px"><img src="logo.png" alt="" width="176" height="176"><div class="t-display center">Welcome to The Good Partner</div><div class="t-body muted center">Your secret weapon for being better in relationships</div></div>`,
      { foot: `${btn("Get started")}<div class="center" style="padding-top:6px">${link("Already have an account? Sign in")}</div>` }),
    phone("quiz-preamble", O + "quiz-step.tsx", head("Let's get to know you better", "These questions will help shape your relationship profile and what areas to work on") + `<div>${badge("4–6 minutes", "muted", "soft")}</div>`, { foot: backNext("Continue") }),
    phone("quiz-select_one", O + "quiz-step.tsx", quizHead(20, "What is your living situation?") + `<div class="stack" data-group>${option("Together", true)}${option("Long distance relationship")}${option("Living apart")}</div>`, { foot: backNext("Continue") }),
    phone("quiz-select_many", O + "quiz-step.tsx", quizHead(45, "Which of these do you want more of?", "Choose all that apply.") + `<div class="stack" data-group="many">${option("Feeling heard", true, "check")}${option("Time that's just ours", true, "check")}${option("Less tension at home", false, "check")}${option("More affection", false, "check")}</div>`, { foot: backNext("Continue") }),
    phone("quiz-number", O + "quiz-step.tsx", quizHead(60, "How many years have you been together?") + field("Enter a number", "focus", "6"), { foot: backNext("Continue") }),
    phone("quiz-text", O + "quiz-step.tsx", quizHead(80, "What's one thing you wish your partner knew?") + `<div class="stack">${textarea("Write a few words…", "error")}<span class="t-caption danger">Please enter a response.</span></div>`, { foot: backNext("Continue") }),
    phone("results", O + "results-step.tsx", head("Here's what we found", "Here is how you scored, and the program built around your lowest areas.") +
      section("Your scores", surface(DIMS.map(scoreRow).join(""), { gap: 14 })) +
      section("Where to start", surface(`<div class="t-body"><b>${w1.name} (${w1.score})</b> and <b>${w2.name} (${w2.score})</b> are your lowest scores. <b>${PROGRAM.name}</b> is the program built around them.</div><div class="t-caption ink">Your ${w1.name.toLowerCase()} score suggests you've settled into assumptions about who your partner is.</div>`, { hue: w1.hue })) +
      section("Your program", `<div class="stack g16">${programCard(PROGRAM.name, dimById("presence"), "Works Presence, your lowest score, with Initiative.", "Best match", "indigo", true)}${programCard("Getting through this", dimById("resilience"), "Built around Resilience and Expression.", "Alternative", "muted", false)}</div>`)),
    phone("program-overview", O + "program-overview-step.tsx", head(PROGRAM.name, "This is what you'll be working on next", `<span class="t-overline muted">Your program</span>`) + `<div class="stack g12">${PROGRAM.weeks.map(week).join("")}</div>`, { foot: backNext("Create account &amp; start week 1") }),
    phone("account-creation", O + "account-creation-step.tsx", head("Create your account", "Get started") + `<div class="stack">${btnApple()}${btnOutline("Sign in with Google", googleG)}<div class="t-caption muted center" style="padding:2px 0 8px">or</div>${btnOutline("Sign up with email")}</div><div class="center">${link("Already have an account? Sign in")}</div>`),
    phone("account-creation.email", O + "account-creation-step.tsx", head("Create your account", "Get started") + `<div class="stack g12">${field("Email", "", "calum@example.com")}${field("Password (6+ characters)", "focus")}<span class="t-caption danger">Connection problem. Check your network and try again.</span>${btn("Create account")}</div><div class="center">${link("Already have an account? Sign in")}</div>`),
    phone("trial", O + "paywall-step.tsx", head("Your first week is on us", "Start your 7-day free trial. Cancel anytime.") + timeline() + `<span class="t-caption muted">No card needed today.</span>`, { foot: backNext("Start my free week") }),
    phone("bridge", O + "bridge-step.tsx", `<div class="stack"><div>${chip(w1)}</div><div class="t-display">One action a day. Starting now.</div></div><div class="stack">${dots(0)}<span class="t-overline muted">${PROGRAM.length}</span></div>` +
      surface(`<span class="t-overline muted">Why this one</span><span class="t-body">${w1.name} was your lowest score at ${w1.score}. ${PROGRAM.name} opens on it — day one is 5 minutes.</span>`) +
      actionCard({ d: w1, eyebrow: "Day 01", meta: badge("Easy", "emerald", "soft"), title: ACTION.title, body: ACTION.body }), { foot: backNext("Commit to day 1") }),
  ].join("");
}

function paywall() {
  if (isV2()) return paywallV2();
  const P = "components/paywall/paywall-screen.tsx";
  const top = head("Invest in your relationship", "Your free week is done. Keep the daily loop going.");
  const features = surface(["A new action every day, matched to you", "All six dimensions, tracked over time", "Every program, unlocked"].map((f, i) => `<div class="hrow" style="padding:10px 0;${i ? "border-top:2px solid var(--border)" : ""}"><span class="t-body">${f}</span></div>`).join(""), { gap: 0, face: "padding-top:6px;padding-bottom:6px" });
  const plans = `<div class="stack" data-group>${plan("Annual", "Only $6.66 / month", "$79.99", "Save 33%", true)}${plan("Monthly", "", "$9.99")}</div>`;
  const links = (dismiss) => `<div class="stack g12" style="align-items:center">${link("Restore purchase")}<div class="wrap" style="gap:24px">${link("Terms of Service")}${link("Privacy Policy")}</div>${dismiss ? link("Not now") : ""}</div>`;
  const foot = (label) => `${btn(label)}<span class="t-caption muted center">Billed through the App Store. Cancel anytime in Settings.</span>`;
  return [
    phone("paywall.prompt", P, top + features + plans + links(true), { foot: foot("Continue") }),
    phone("paywall.gate", P, top + features + plans + `<span class="t-caption danger">Purchase failed. Please try again.</span>` + links(false), { foot: foot("Continue") }),
    phone("paywall.nothing-to-sell", P, top + surface(`<span class="t-body">Plans aren't available right now.</span><span class="t-caption muted">Check your connection and try again — you can keep going in the meantime.</span>`) + links(false), { foot: foot("Continue") }),
  ].join("");
}

function today(dim) {
  if (isV2()) return todayV2(dim);
  const T = "app/today.tsx";
  const mast = (day, streak) => `<div class="stack"><div class="between"><span class="daypill t-label">Day ${day}</span>${streak ? `<span class="t-overline accent">${streak} days running</span>` : ""}</div><div class="t-heading">${PROGRAM.name}</div></div>`;
  const prog = (n, cap) => `<div class="stack">${dots(n)}<span class="t-overline muted">${cap}</span></div>`;
  const history = (rows) => section("Kept so far", surface(rows.map(([n, t, b, tn], i) => `<div class="hrow" style="padding:10px 0;${i ? "border-top:2px solid var(--border)" : ""}"><span class="t-ledger muted">${n}</span><span class="t-body grow" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t}</span>${badge(b, tn)}</div>`).join(""), { gap: 0, face: "padding-top:6px;padding-bottom:6px" }));
  const rows = [["06", "Ask one real question", "Insightful", "indigo"], ["05", "Put the kettle on for two", "Easy", "emerald"], ["04", "Name one thing you noticed", "Challenging", "ink"]];
  const card = (eyebrow) => actionCard({ d: dim, eyebrow, title: ACTION.title, body: ACTION.body, aside: ["Why this matters", ACTION.why] });
  return [
    phone("today.first-run", T, mast(1) + prog(1, "Week 1 · Presence as a default · 5 min") + card(`Primary focus · ${dim.name}`), { tabs: "today", foot: `${btn("Begin day 1", "green")}<span class="t-caption muted">Your first mark lands when you complete this.</span>` }),
    phone("today.mid-streak", T, mast(7, 4) + prog(7, "Week 2 · Quality of attention · 5 min") + card("Today's action") + history(rows), { tabs: "today", foot: btn("Mark as done", "green") }),
    phone("today.done", T, mast(7, 5) + prog(8, "7 of 20 kept") + surface(`<div class="t-heading">Kept for today</div><div class="t-body ink">Day 8 opens tomorrow</div>${star()}`, { hue: "green", pad: 24, style: "margin-right:6px" }) + `<div style="height:6px"></div>` + history([["07", ACTION.title, "Easy", "emerald"], ...rows.slice(0, 2)]), { tabs: "today" }),
    phone("today.program-complete", T, mast(20, 20) + prog(21, "20 of 20 kept") + surface(`<div class="t-heading">Program complete</div><div class="t-body ink">Every day of ${PROGRAM.name}, kept. That's what showing up looks like.</div>`, { hue: "green", pad: 24 }), { tabs: "today" }),
    phone("today.no-action", T, mast(7, 4) + prog(7, "Week 2 · Quality of attention") + surface(`<div class="t-subhead">Today's action isn't available right now.</div><div class="t-body muted">Check back shortly.</div>`, { pad: 20 }), { tabs: "today" }),
    phone("today.loading", T, `<span class="t-overline muted center">Loading…</span>`, { tabs: "today", mid: true }),
    phone("today.error", "components/state-view.tsx", `<div class="stack"><div class="t-heading">Couldn't load today's action.</div><div class="t-body muted">Please try again.</div></div>`, { tabs: "today", mid: true, foot: btn("Try again") }),
    phone("today.no-program", "components/state-view.tsx", `<div class="stack"><div class="t-heading">No active program — complete onboarding to get started</div></div>`, { tabs: "today", mid: true }),
  ].join("");
}

function celebrations(dim) {
  if (isV2()) return celebrationsV2(dim);
  const E = "components/events/";
  const reflect = section("How did that feel?", `<div class="wrap" data-group>${pill("Easy")}${pill("Insightful")}${pill("Challenging")}</div>`);
  return [
    phone("celebration.action", E + "action-complete-event.tsx", medal(dim) + dots(8) + `<div class="stack"><div class="t-display">Another day kept</div><div class="t-body muted">That's one more day of showing up for them.</div></div>` + reflect, { mid: true, foot: btn("Continue") }),
    phone("celebration.week", E + "week-complete-event.tsx", `<div class="dots" style="gap:10px">${Array.from({ length: 5 }, () => `<i class="past" style="width:28px;height:28px"></i>`).join("")}</div>` + dots(11) + `<div class="stack"><div class="t-display">Week 2 complete</div><div class="t-body muted">${PROGRAM.name}, one week deeper. Consistency is the whole trick.</div></div>`, { mid: true, foot: btn("Continue") }),
    phone("celebration.program", E + "program-complete-event.tsx", dots(21) + `<div class="stack"><div class="t-display">${PROGRAM.name} complete</div><div class="t-body muted">Every day of it, done. Take a look at how your profile has shifted.</div></div>`, { mid: true, cls: "wash", pre: confetti(), foot: btn("Done") }),
    phone("celebration.error", "components/state-view.tsx", `<div class="stack"><div class="t-heading">Couldn't load your celebrations.</div></div>`, { mid: true, foot: btn("Back to Today") }),
  ].join("");
}

function profile() {
  if (isV2()) return profileV2();
  const F = "app/profile.tsx";
  const sorted = [...DIMS].sort((a, b) => b.score - a.score), best = sorted[0], worst = sorted.at(-1);
  const who = `<div class="stack g4"><div class="between"><span class="t-overline muted">Profile</span>${badge("Pro", "indigo", "soft")}</div><div class="t-subhead">calum@example.com</div><div class="t-overline muted">Living together</div></div>`;
  const stats = (v) => surface(`<div class="between" style="align-items:flex-start">${[[v[0], "Actions done"], [v[1], "Day streak"], [v[2], "Focus"]].map(([val, l], i) => `<div class="stack g4"><span class="t-subhead ${i === 1 ? "accent" : ""}">${val}</span><span class="t-overline muted">${l}</span></div>`).join("")}</div>`);
  const note = (label, d, copy) => surface(`<div class="between"><span class="t-overline ink">${label}</span>${chip(d)}</div><div class="t-subhead">${d.name}</div><div class="t-caption">${copy}</div>`, { hue: d.hue, gap: 6 });
  return [
    phone("profile.full", F, who + stats(["12", "4", "Presence"]) + section("Your six dimensions", surface(`<span class="t-caption muted">Your identity profile. It shows your growth since you started, relative to your baseline.</span>${spider(DIMS, 300)}`, { gap: 4 })) +
      `<div class="stack g12">${note("Strongest", best, "is solid, but your partner can always hear it more")}${note("Where to grow", worst, "suggests you've settled into assumptions about who your partner is")}</div>` + reminder(true) + `<div class="stack">${btnOutline("Manage subscription")}${btnText("Sign out")}</div>`, { tabs: "profile" }),
    phone("profile.no-scores", F, who + stats(["—", "—", "—"]) + section("Your six dimensions", surface(`<span class="t-body muted">Your scores appear here once you finish the quiz.</span>`, { pad: 20 })) + reminder(false), { tabs: "profile" }),
    phone("profile.loading", F, `<span class="t-overline muted center">Loading…</span>`, { tabs: "profile", mid: true }),
    phone("profile.error", "components/state-view.tsx", `<div class="stack"><div class="t-heading">Couldn't load your profile.</div><div class="t-body muted">Please try again.</div></div>`, { tabs: "profile", mid: true, foot: btn("Try again") }),
  ].join("");
}

function programs() {
  if (isV2()) return programsV2();
  const item = (n, name, d, locked) => `<button class="ledge soft d-card hue-${d.hue} ${locked ? "disabled" : ""}"><span class="face" style="padding:16px;display:flex;flex-direction:column;gap:6px;color:var(--content)"><span class="between"><span class="t-ledger ink">${n}</span>${chip(d)}</span><span class="t-subhead">${name}</span><span class="t-overline ink">4 weeks${locked ? " · unlocks after program 1" : ""}</span></span></button>`;
  const week = ([theme, outcome, dimId, lvl], i) => surface(`<div class="between"><span class="t-ledger ink">Week ${i + 1}</span>${badge(lvl, tone(lvl), "soft")}</div><div class="t-subhead">${theme}</div><div class="t-caption">${outcome}</div>`, { hue: dimById(dimId).hue, gap: 6 });
  return [
    phone("programs.index", "app/programs/index.tsx", `<div class="stack"><span class="t-overline muted">Programs</span><div class="t-heading">2 programs</div></div><div class="stack g12">${item("01", PROGRAM.name, dimById("presence"))}${item("02", "Getting through this", dimById("resilience"), true)}</div>`, { tabs: "today" }),
    phone("programs.detail", "app/programs/[id].tsx", `<div class="stack"><div class="wrap">${chip(dimById("presence"))}${chip(dimById("initiative"))}</div><div class="t-display">${PROGRAM.name}</div></div>` + section("The plan", `<div class="stack g12">${PROGRAM.weeks.map(week).join("")}</div>`, `<span class="t-overline muted">4 weeks</span>`), { tabs: "today" }),
  ].join("");
}

function renderScreens(dim) {
  const flow = (id, title, lede, html) => `<h2 class="sec" id="${id}">${title}</h2><p class="lede">${lede}</p><div class="flow">${html}</div>`;
  return `<h1 class="part" id="screens">Screens</h1>
  <p class="lede">Every screen and state, in flow order. Frames show the whole scroll; on a device the footer stays pinned.</p>
  ${flow("sc-onboarding", "Onboarding", "Welcome → quiz → results (scores, then program) → program overview → account → trial → bridge. Welcome is a night screen. Back is a top-left icon; every footer holds one action.", onboarding(dim))}
  ${flow("sc-welcome", "Welcome tempo", "Faint periwinkle shapes fade in, drift and fade out behind the glow. Three lifespans; welcome uses Medium. Reduce Motion: the field holds still.", welcomeOptionsV2())}
  ${flow("sc-paywall", "Paywall", "The week-one prompt can be dismissed; the hard gate cannot. With nothing to sell, the user passes.", paywall())}
  ${flow("sc-today", "Today", "One job: the day's action. Masthead: day number, streak, this week's tiles. The action is a dealt card; tap to flip. The only mint button in the app.", today(dim))}
  ${flow("sc-celebrations", "Celebrations", "Day: its tile drops in. Week: the program's tile, five days turn mint. Program: the night screen, the full board, confetti. <b>Replay</b> runs a frame again.", celebrations(dim))}
  ${flow("sc-profile", "Profile", "Stats, the six dimensions, strongest and weakest, the reminder.", profile())}`;
}

const QUESTIONS = [
  ["Welcome tempo", "Medium (~8s a shape), Slow or Quick. See <a class=\"link\" href=\"#sc-welcome\">Welcome tempo</a>."],
];
const renderQuestions = () => `<h1 class="part" id="questions">Open questions</h1><div class="panel stack g16">${QUESTIONS.map(([q, a]) => `<div class="q"><b>${q}</b><span class="muted">${a}</span></div>`).join("")}</div>`;
