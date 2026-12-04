// v1 revision lab, notifications in full: design §10 on a lock screen. TEMPORARY, and it goes with the lab (see
// v1-revision-lab.js). It is the lab's sixth slice in its own file: the lab calls R1_NOTIFY once with the helpers the
// halves share, and gets back the lock-screen still, the table of every notification and the five-week strips.
//
// A notification is the system's, not the app's: what is drawn here is a lock screen, in the system's type and on a
// wallpaper, so its styles are the lab's own (v1-revision-lab.css) and nothing in ledge.css changes for this slice.
// The words are the CMS's, as everywhere in the lab: the daily three are `R.today.notifications`, the purchase
// sequence is `R.paywall.reminders`. When each one goes out, to whom, and what a tap opens are LOOP's
// (notificationPlan, sequenceAnchor, purchaseSequence, notificationOpens); the lab hands over real plans and real
// months of a simulated user, and this file only draws them.

function R1_NOTIFY(K) {
const { R, C, L, fmt, act, tag, dateOf, longDate } = K;
const N = C.notifications, P = R.paywall.reminders;
const APP = "The Good Partner";
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const COPY = { morning: N.morning, reminder: N.reminder, evening: N.evening, stillHere: N.stillHere, day1: P.day1, day3: P.day3, day7: P.day7, day30: P.day30, launchEnding: P.launchEnding };
const SEQUENCE = L.SEQUENCE.map(([type]) => type);
const isSequence = (type) => SEQUENCE.includes(type) || type === "launchEnding";
/** The line on the lock screen. Only the price notice has a blank to fill. */
const textOf = (n) => fmt(COPY[n.type], { date: n.date ? longDate(L.msOfKey(n.date)) : "" });

// The lab's own words for each one: its name, who gets it, and what a tap opens. None of this is app copy.
const NAME = { morning: "Morning", reminder: "Remind me", evening: "Evening", stillHere: "The last line", day1: "Day 1", day3: "Day 3", day7: "Day 7", day30: "Day 30, the last", launchEnding: "Price notice" };
const WHO = {
  morning: "Everyone with an action open that day",
  reminder: "Whoever picked a time under “Later today”",
  evening: "Whoever said “I’m on it” more than an hour before, and set no reminder",
  stillHere: "Whoever has not opened the app for two weeks",
  day1: "Finished stage 1, never paid", day3: "Finished stage 1, never paid", day7: "Finished stage 1, never paid", day30: "Finished stage 1, never paid",
  launchEnding: "The same people, only if they ticked offers",
};
const WHEN = {
  morning: "The morning time: the next 5 days an action is open, then every other day up to day 13",
  stillHere: "The fifteenth morning after the app was last used, once. Then nothing",
  reminder: "The time they picked, while the action is still Active",
  evening: "The evening time, on a day the action is still Active",
  day1: "The morning after action 5", day3: "Three mornings after action 5", day7: "Seven mornings after action 5", day30: "Thirty mornings after action 5",
  launchEnding: "Three mornings before launch pricing ends, once",
};
const OPENS = {
  today: { morning: "Today, on the action that has just opened.", reminder: "Today, on the action they said they were on.", evening: `Today. “${N.eveningDidIt}” opens the Feedback; “${N.eveningNotToday}” closes the day without opening the app.`, stillHere: "Today, on the action that is still waiting." },
  paywall: { day1: "The paywall: Launch or Standard the first time it is seen, Return on any later day.", launchEnding: "The paywall, at the price that is about to end." },
  return: "The paywall as Return: “You came back.”",
};
const opensOf = (type) => { const to = L.notificationOpens(type); return to === "return" ? OPENS.return : OPENS[to][type]; };
const opensShort = (type) => ({ today: "Today", paywall: "the paywall", return: "Return" })[L.notificationOpens(type)];

// ── the lock screen ──────────────────────────────────────────────────────
const note = (n, when = "now") => `<div class="lk-note"><span class="lk-icon"><img src="logo.png" alt=""></span><div class="lk-text"><div class="lk-row"><b>${APP}</b><span>${when}</span></div><p>${textOf(n)}</p></div></div>`;
/** One notification, on the lock screen at the minute it arrives. expanded: held down, with its two actions. */
function lockShot({ id, kind = "new", n, expanded = false, who = WHO[n.type] }) {
  const d = new Date(n.at);
  const actions = expanded ? `<div class="lk-actions"><span>${N.eveningDidIt}</span><span>${N.eveningNotToday}</span></div>` : "";
  return `<div class="shot lockshot" id="s-${id.replace(/[^a-z0-9]+/gi, "-")}"><header><b>${id}${tag(kind)}</b><small>${dateOf(n.at)} · ${L.clockOf(n.at)} · ${who}</small></header>
    <div class="lockphone ${expanded ? "held" : ""}"><div class="lk-date">${WEEKDAYS[d.getUTCDay()]} ${longDate(n.at)}</div><div class="lk-clock">${L.clockOf(n.at)}</div>
      <div class="lk-stack">${note(n)}${actions}</div><i class="lk-bar"></i></div>
    <p class="lk-opens"><b>A tap opens</b> ${opensOf(n.type)}</p></div>`;
}

// ── every notification, in one table ─────────────────────────────────────
const table = () => `<table class="lab-t nf-all"><tr><th>Notification</th><th>It says</th><th>Arrives</th><th>Goes to</th><th>A tap opens</th></tr>
  ${Object.keys(COPY).map((type) => `<tr class="${isSequence(type) ? "seq" : ""}"><td>${NAME[type]}</td><td>“${textOf({ type, date: type === "launchEnding" ? "2026-12-20" : null })}”</td><td>${WHEN[type]}</td><td>${WHO[type]}</td><td>${opensOf(type)}</td></tr>`).join("")}</table>`;

// ── five weeks of one phone ──────────────────────────────────────────────
// A strip is one user: a cell a day, what arrived that day above the line, what they did under it.
const CHIP = { morning: "M", reminder: "R", evening: "E", stillHere: "L", day1: "1", day3: "3", day7: "7", day30: "30", launchEnding: "$" };
const chip = (type) => `<i class="cal-chip ${isSequence(type) ? (type === "launchEnding" ? "price" : "seq") : type}" title="${NAME[type]}">${CHIP[type]}</i>`;
const DID = { done: ["did", "✓", "An action done"], two: ["did", "✓✓", "Two actions done"], paid: ["paid", "paid", "Bought"], locked: ["lock", "·", "Locked out"], end: ["did", "20", "Action 20: the program is finished"] };
function strip({ title, sub, days }) {
  const cells = days.map(({ date, notes, did }) => { const d = new Date(L.msOfKey(date)), monday = d.getUTCDay() === 1;
    return `<div class="cal-day ${monday ? "wk" : ""} ${notes.length ? "has" : ""}"><span class="cal-date">${WEEKDAYS[d.getUTCDay()][0]}<b>${d.getUTCDate()}</b></span><span class="cal-in">${notes.map((n) => chip(n.type)).join("")}</span><span class="cal-did">${did.map((k) => `<i class="${DID[k][0]}" title="${DID[k][2]}">${DID[k][1]}</i>`).join("")}</span></div>`; }).join("");
  const total = days.reduce((n, d) => n + d.notes.length, 0);
  return `<div class="cal-strip"><div class="cal-who"><b>${title}</b><span>${sub}</span><span class="cal-n">${total} in five weeks</span></div><div class="cal-days">${cells}</div></div>`;
}
const legend = () => `<div class="cal-legend">${[["morning", "Morning"], ["reminder", "Remind me"], ["evening", "Evening"], ["stillHere", "The last line, after two weeks away"], ["day1", "A purchase reminder, by its day"], ["launchEnding", "The price notice"]].map(([t, l]) => `<span>${chip(t)}${l}</span>`).join("")}<span><i class="did">✓</i>An action done that day</span><span><i class="paid">paid</i>Bought that day</span></div>`;
const calendar = (people) => `<div class="cal">${legend()}${people.map(strip).join("")}</div>`;

// ── beside the live phone ────────────────────────────────────────────────
/** One line of the panel's lock screen: delivered, or still to come. tap: the press that opens it, on the newest. */
function banner(n, when, { tap = false, actions = "" } = {}) {
  return `<div class="banner ${when}"><span class="t-meta">${when === "due" ? "Scheduled" : "Delivered"} · ${dateOf(n.at)} ${L.clockOf(n.at)} · ${NAME[n.type]} · opens ${opensShort(n.type)}</span><b>${textOf(n)}</b>${actions}
    ${tap ? `<span class="nf-row"><button class="nf-pill" ${act("tapNote", n.type)}>Tap it</button></span>` : ""}</div>`;
}

return { textOf, lockShot, table, calendar, banner, isSequence, NAME, opensOf };
}
