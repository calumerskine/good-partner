// Parts — one function per primitive, returning HTML. Screens and the system pages compose these,
// so a change to a primitive here shows up everywhere it is used, as it will in the app.

const ICONS = {
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  anchor: '<circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  pair: '<circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/>',
  flip: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
};
ICONS.star = '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>';
ICONS.chev = '<polyline points="9 18 15 12 9 6"/>';
ICONS.cal = ICONS.calendar;
ICONS.lock = '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
ICONS.back = '<polyline points="15 18 9 12 15 6"/>';
ICONS.mail = '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>';

// v2 icons: Phosphor (MIT, phosphor-react-native in the app). Bold weight for UI, Fill for the six
// dimension glyphs, the star and the sparkle. Chunky and rounded, so they hold up next to Gabarito Black
// and the slabs. viewBox 256. The two-shapes mark ("pair") stays our own drawing.
const ICONS_PH = {
  leaf: "<path d=\"M223.45,40.07a8,8,0,0,0-7.52-7.52C139.8,28.08,78.82,51,52.82,94a87.09,87.09,0,0,0-12.76,49A101.72,101.72,0,0,0,46.7,175.2a4,4,0,0,0,6.61,1.43l85-86.3a8,8,0,0,1,11.32,11.32L56.74,195.94,42.55,210.13a8.2,8.2,0,0,0-.6,11.1,8,8,0,0,0,11.71.43l16.79-16.79c14.14,6.84,28.41,10.57,42.56,11.07q1.67.06,3.33.06A86.93,86.93,0,0,0,162,203.18C205,177.18,227.93,116.21,223.45,40.07Z\"/>",
  heart: "<path d=\"M240,102c0,70-103.79,126.66-108.21,129a8,8,0,0,1-7.58,0C119.79,228.66,16,172,16,102A62.07,62.07,0,0,1,78,40c20.65,0,38.73,8.88,50,23.89C139.27,48.88,157.35,40,178,40A62.07,62.07,0,0,1,240,102Z\"/>",
  zap: "<path d=\"M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z\"/>",
  shield: "<path d=\"M224,56v56c0,52.72-25.52,84.67-46.93,102.19-23.06,18.86-46,25.27-47,25.53a8,8,0,0,1-4.2,0c-1-.26-23.91-6.67-47-25.53C57.52,196.67,32,164.72,32,112V56A16,16,0,0,1,48,40H208A16,16,0,0,1,224,56Z\"/>",
  compass: "<path d=\"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm51.58,57.79-32,64a4.08,4.08,0,0,1-1.79,1.79l-64,32a4,4,0,0,1-5.37-5.37l32-64a4.08,4.08,0,0,1,1.79-1.79l64-32A4,4,0,0,1,179.58,81.79Z\"/>",
  anchor: "<path d=\"M224,144c0,38.11-27.67,45.66-49.9,51.72C149.77,202.36,136,207.31,136,232a8,8,0,0,1-16,0c0-24.69-13.77-29.64-38.1-36.28C59.67,189.66,32,182.11,32,144a8,8,0,0,1,16,0c0,24.69,13.77,29.64,38.1,36.28,11.36,3.1,24.12,6.6,33.9,14.34V128H88a8,8,0,0,1,0-16h32V82.83a28,28,0,1,1,16,0V112h32a8,8,0,0,1,0,16H136v66.62c9.78-7.74,22.54-11.24,33.9-14.34C194.23,173.64,208,168.69,208,144a8,8,0,0,1,16,0Z\"/>",
  circle: "<path d=\"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Z\"/>",
  calendar: "<path d=\"M208,28H188V24a12,12,0,0,0-24,0v4H92V24a12,12,0,0,0-24,0v4H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28ZM68,52a12,12,0,0,0,24,0h72a12,12,0,0,0,24,0h16V76H52V52ZM52,204V100H204V204Z\"/>",
  user: "<path d=\"M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z\"/>",
  check: "<path d=\"M232.49,80.49l-128,128a12,12,0,0,1-17,0l-56-56a12,12,0,1,1,17-17L96,183,215.51,63.51a12,12,0,0,1,17,17Z\"/>",
  flip: "<path d=\"M88,108H40A12,12,0,0,1,28,96V48a12,12,0,0,1,24,0V67l7.8-7.8A99.42,99.42,0,0,1,130,29.94h.56a99.38,99.38,0,0,1,69.87,28.47,12,12,0,0,1-16.78,17.16,76,76,0,0,0-106.84.63L69,84H88a12,12,0,0,1,0,24Zm128,40H168a12,12,0,0,0,0,24h19l-7.8,7.8a75.55,75.55,0,0,1-53.32,22.26h-.43a75.49,75.49,0,0,1-53.09-21.63,12,12,0,0,0-16.78,17.16,99.38,99.38,0,0,0,69.87,28.47H126a99.42,99.42,0,0,0,70.16-29.29L204,189v19a12,12,0,0,0,24,0V160A12,12,0,0,0,216,148Z\"/>",
  clock: "<path d=\"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm68-84a12,12,0,0,1-12,12H128a12,12,0,0,1-12-12V72a12,12,0,0,1,24,0v44h44A12,12,0,0,1,196,128Z\"/>",
  star: "<path d=\"M234.29,114.85l-45,38.83L203,211.75a16.4,16.4,0,0,1-24.5,17.82L128,198.49,77.47,229.57A16.4,16.4,0,0,1,53,211.75l13.76-58.07-45-38.83A16.46,16.46,0,0,1,31.08,86l59-4.76,22.76-55.08a16.36,16.36,0,0,1,30.27,0l22.75,55.08,59,4.76a16.46,16.46,0,0,1,9.37,28.86Z\"/>",
  chev: "<path d=\"M184.49,136.49l-80,80a12,12,0,0,1-17-17L159,128,87.51,56.49a12,12,0,1,1,17-17l80,80A12,12,0,0,1,184.49,136.49Z\"/>",
  lock: "<path d=\"M208,76H180V56A52,52,0,0,0,76,56V76H48A20,20,0,0,0,28,96V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V96A20,20,0,0,0,208,76ZM100,56a28,28,0,0,1,56,0V76H100ZM204,204H52V100H204Z\"/>",
  back: "<path d=\"M168.49,199.51a12,12,0,0,1-17,17l-80-80a12,12,0,0,1,0-17l80-80a12,12,0,0,1,17,17L97,128Z\"/>",
  mail: "<path d=\"M224,44H32A12,12,0,0,0,20,56V192a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A12,12,0,0,0,224,44ZM193.15,68,128,127.72,62.85,68ZM44,188V83.28l75.89,69.57a12,12,0,0,0,16.22,0L212,83.28V188Z\"/>",
  x: "<path d=\"M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z\"/>",
  warn: "<path d=\"M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,192a84,84,0,1,1,84-84A84.09,84.09,0,0,1,128,212Zm-12-80V80a12,12,0,0,1,24,0v52a12,12,0,0,1-24,0Zm28,40a16,16,0,1,1-16-16A16,16,0,0,1,144,172Z\"/>",
  offline: "<path d=\"M216.88,207.93a12,12,0,1,1-17.76,16.14L147.78,167.6a56.06,56.06,0,0,0-52.71,7.1,12,12,0,0,1-14.14-19.4,79.35,79.35,0,0,1,41.92-15.12L103.51,118.9a104.18,104.18,0,0,0-40.06,19.55,12,12,0,0,1-14.9-18.81A128.46,128.46,0,0,1,85.61,99.21l-17.31-19a151.14,151.14,0,0,0-36.68,22.28A12,12,0,1,1,16.39,83.91a175.52,175.52,0,0,1,35-22.38L39.12,48.07A12,12,0,1,1,56.88,31.93ZM128,188a16,16,0,1,0,16,16A16,16,0,0,0,128,188Zm64.55-49.55a12,12,0,0,0,14.9-18.81A127.27,127.27,0,0,0,170,99.05a12,12,0,0,0-7.87,22.67A103.62,103.62,0,0,1,192.55,138.45Zm47.06-54.54A176.33,176.33,0,0,0,128,44c-3.94,0-7.93.13-11.86.39a12,12,0,1,0,1.59,24c3.4-.23,6.86-.34,10.27-.34a152.24,152.24,0,0,1,96.38,34.46,12,12,0,1,0,15.23-18.55Z\"/>",
  sparkle: "<path d=\"M208,144a15.78,15.78,0,0,1-10.42,14.94L146,178l-19,51.62a15.92,15.92,0,0,1-29.88,0L78,178l-51.62-19a15.92,15.92,0,0,1,0-29.88L78,110l19-51.62a15.92,15.92,0,0,1,29.88,0L146,110l51.62,19A15.78,15.78,0,0,1,208,144ZM152,48h16V64a8,8,0,0,0,16,0V48h16a8,8,0,0,0,0-16H184V16a8,8,0,0,0-16,0V32H152a8,8,0,0,0,0,16Zm88,32h-8V72a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0V96h8a8,8,0,0,0,0-16Z\"/>",
  bell: "<path d=\"M225.29,165.93C216.61,151,212,129.57,212,104a84,84,0,0,0-168,0c0,25.58-4.59,47-13.27,61.93A20.08,20.08,0,0,0,30.66,186,19.77,19.77,0,0,0,48,196H84.18a44,44,0,0,0,87.64,0H208a19.77,19.77,0,0,0,17.31-10A20.08,20.08,0,0,0,225.29,165.93ZM128,212a20,20,0,0,1-19.6-16h39.2A20,20,0,0,1,128,212ZM54.66,172C63.51,154,68,131.14,68,104a60,60,0,0,1,120,0c0,27.13,4.48,50,13.33,68Z\"/>",
  trophy: "<path d=\"M232,64H208V48a8,8,0,0,0-8-8H56a8,8,0,0,0-8,8V64H24A16,16,0,0,0,8,80V96a40,40,0,0,0,40,40h3.65A80.13,80.13,0,0,0,120,191.61V216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16H136V191.58c31.94-3.23,58.44-25.64,68.08-55.58H208a40,40,0,0,0,40-40V80A16,16,0,0,0,232,64ZM48,120A24,24,0,0,1,24,96V80H48v32q0,4,.39,8ZM232,96a24,24,0,0,1-24,24h-.5a81.81,81.81,0,0,0,.5-8.9V80h24Z\"/>",
  retry: "<path d=\"M244,56v48a12,12,0,0,1-12,12H184a12,12,0,1,1,0-24H201.1l-19-17.38c-.13-.12-.26-.24-.38-.37A76,76,0,1,0,127,204h1a75.53,75.53,0,0,0,52.15-20.72,12,12,0,0,1,16.49,17.45A99.45,99.45,0,0,1,128,228h-1.37A100,100,0,1,1,198.51,57.06L220,76.72V56a12,12,0,0,1,24,0Z\"/>",
  calfill: "<path d=\"M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32Zm0,48H48V48H72v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24Z\"/>",
  userfill: "<path d=\"M230.93,220a8,8,0,0,1-6.93,4H32a8,8,0,0,1-6.92-12c15.23-26.33,38.7-45.21,66.09-54.16a72,72,0,1,1,73.66,0c27.39,8.95,50.86,27.83,66.09,54.16A8,8,0,0,1,230.93,220Z\"/>",
  pair: '<circle cx="96" cy="128" r="60" fill="none" stroke="currentColor" stroke-width="24"/><circle cx="160" cy="128" r="60" fill="none" stroke="currentColor" stroke-width="24"/>',
};
ICONS_PH.cal = ICONS_PH.calendar;
const icon = (n) => (typeof isV2 === "function" && isV2() && ICONS_PH[n] ? `<svg class="i ph" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${ICONS_PH[n]}</svg>`
  : `<svg class="i" viewBox="0 0 24 24">${ICONS[n] ?? ICONS.circle}</svg>`);

/** Button, filled. opts: hue, cls ("disabled" | "loading"), */
const btn = (label, hue = "indigo", cls = "") => `<button class="ledge solid r-button btn hue-${hue} ${cls}"><span class="face t-button"><span>${label}</span></span></button>`;
const btnOutline = (label, lead = "") => `<button class="btn-outline t-button">${lead}${label}</button>`;
const btnText = (label, cls = "") => `<button class="btn-text t-button ${cls}">${label}</button>`;
const btnApple = () => `<button class="btn-apple"><span style="font-size:20px;line-height:1;margin-top:-3px">&#xF8FF;</span>Sign in with Apple</button>`;
const googleG = `<svg viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M22.5 12.2c0-.8-.1-1.500-.2-2.200H12v4.200h5.900c-.3 1.400-1 2.500-2.200 3.300v2.700h3.500c2.100-1.900 3.300-4.700 3.300-8z"/><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.700l-3.500-2.700c-1 .7-2.300 1.100-3.800 1.100-2.900 0-5.300-1.900-6.200-4.500H2.100v2.800C3.900 20.500 7.700 23 12 23z"/><path fill="#FBBC05" d="M5.800 14.100c-.2-.7-.4-1.400-.4-2.100s.1-1.400.4-2.100V7.100H2.100C1.400 8.600 1 10.200 1 12s.4 3.400 1.100 4.900l3.700-2.800z"/><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.100-3.100C17.500 2.100 15 1 12 1 7.700 1 3.900 3.500 2.100 7.100l3.700 2.800c.9-2.600 3.300-4.500 6.200-4.500z"/></svg>`;
const link = (label) => `<button class="link">${label}</button>`;

/** DimensionChip — hue + icon + name; never colour alone. */
const chip = (d) => isV2() && d ? `<span class="chip2">${tokenX(d, 22)}${d.name}</span>` : d ? `<span class="chip hue-${d.hue} t-overline">${icon(d.icon)}${d.name}</span>` : `<span class="chip hue-gray t-overline">${icon("circle")}Unknown</span>`;
const medal = (d) => `<div class="medal hue-${d.hue}">${icon(d.icon)}</div>`;

/** OptionRow — kind: "radio" | "check" */
const option = (label, sel = false, kind = "radio") => `<button class="ledge soft option hue-gray ${sel ? "selected" : ""}" data-kind="${kind}"><span class="face"><span class="marker ${kind === "check" ? "box" : ""}">${icon("check")}</span><span class="t-body">${label}</span></span></button>`;
const field = (placeholder, cls = "", value = "") => `<input class="field ${cls}" placeholder="${placeholder}" value="${value}">`;
const textarea = (placeholder, cls = "") => `<textarea class="field ${cls}" rows="4" placeholder="${placeholder}"></textarea>`;

/** Surface — a static ledge card. opts: hue, pad, extra face style, outer cls/style */
const surface = (inner, { hue = "gray", pad = 16, gap = 8, face = "", cls = "", style = "" } = {}) =>
  `<div class="ledge soft static d-card hue-${hue} ${hue === "gray" ? "bordered" : ""} ${cls}" style="${style}"><div class="face" style="padding:${pad}px;display:flex;flex-direction:column;gap:${gap}px;color:var(--content);${face}">${inner}</div></div>`;

const badge = (label, tone = "indigo", variant = "bare") => `<span class="badge t-badge tone-${tone} ${variant}">${label}</span>`;
const pill = (label, sel = false) => `<button class="pill t-label ${sel ? "selected" : ""}">${label}</button>`;
const seq = (n, total) => Array.from({ length: total }, (_, i) => `<i class="${i < n - 1 ? "past" : i === n - 1 ? "now" : ""}"></i>`).join("");
/** Progress marks. n = current day (0 → nothing started; total+1 → all kept). */
const dots = (n, total = 20) => `<div class="dots">${seq(n, total)}</div>`;
const ruler = (n, total = 20) => `<div class="ruler">${seq(n, total)}</div>`;
const bar = (pct, fillVar) => `<div class="bar" ${fillVar ? `style="--fill:var(${fillVar})"` : ""}><i style="width:${pct}%"></i></div>`;
const section = (label, inner, meta = "") => `<div class="stack g12">${label || meta ? `<div class="between"><span class="t-overline muted">${label}</span>${meta}</div>` : ""}${inner}</div>`;
const star = () => `<svg class="star" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
const tabbar = (active = "today") => `<div class="tabbar"><div class="tab ${active === "today" ? "on" : ""}"><div class="tile">${icon("calendar")}</div>Today</div><div class="tab ${active === "profile" ? "on" : ""}"><div class="tile">${icon("user")}</div>Profile</div></div>`;

/** ActionCard — the day's action as a dimension-coloured ledge card. */
const actionCard = ({ d, eyebrow = "Today's action", meta, title, body, aside, hue }) => {
  const h = hue ?? d?.hue ?? "gray";
  return surface(
    `<div class="between"><span class="t-overline ink">${eyebrow}</span>${meta ?? chip(d)}</div>
     <div class="stack"><div class="t-heading">${title}</div><div class="t-body">${body}</div></div>
     ${aside ? `<div class="aside ink"><span class="t-overline">${aside[0]}</span><span class="t-caption">${aside[1]}</span></div>` : ""}`,
    { hue: h, pad: 24, gap: 20 });
};

/** Radar chart of the six dimension scores. */
function spider(dimsList, size = 300) {
  const c = size / 2, R = size * 0.3, pt = (i, r) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const ring = (f) => dimsList.map((_, i) => pt(i, R * f).join(",")).join(" ");
  const poly = dimsList.map((d, i) => pt(i, (R * d.score) / 100).join(",")).join(" ");
  const labels = dimsList.map((d, i) => { const [x, y] = pt(i, R + 26); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" style="font:600 11px Gabarito;letter-spacing:.8px;fill:var(--spider-label, var(--muted))">${isV2() ? d.name : d.name.toUpperCase()}</text>`; }).join("");
  const spokes = dimsList.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" stroke="var(--spider-line, var(--border))" stroke-width="2"/>`; }).join("");
  const verts = dimsList.map((d, i) => { const [x, y] = pt(i, (R * d.score) / 100); return `<circle cx="${x}" cy="${y}" r="6" fill="var(--${d.hue}-face)" stroke="var(--spider-bg, var(--canvas))" stroke-width="2"/>`; }).join("");
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size}px;align-self:center"><polygon points="${ring(1)}" fill="none" stroke="var(--spider-line, var(--border))" stroke-width="2"/><polygon points="${ring(0.5)}" fill="none" stroke="var(--spider-line, var(--border))" stroke-width="2"/>${spokes}<polygon points="${poly}" fill="var(--indigo-face)" fill-opacity=".3" stroke="var(--spider-stroke, var(--indigo-ledge))" stroke-width="3" stroke-linejoin="round"/>${verts}${labels}</svg>`;
}

const confetti = (n = 46) => `<div class="confetti">${Array.from({ length: n }, (_, i) => { const h = DIMS[i % 6].hue; const x = (i * 37) % 100, y = (i * 53) % 34, r = (i * 47) % 180; return `<i style="left:${x}%;top:${y}%;background:var(--${h}-face);transform:rotate(${r}deg)"></i>`; }).join("")}</div>`;

/** Phone frame. opts: foot (html), tabs ("today" | "profile"), mid (centre body), cls, bg */
const phone = (id, file, body, { foot = "", tabs = "", mid = false, cls = "", pre = "", anim = "" } = {}) =>
  `<div class="shot" id="s-${id.replace(/[^a-z0-9]+/gi, "-")}"><header><b>${id}</b><small>${file}</small></header>
   <div class="phone ${tabs ? "tabs" : ""} ${cls}">${pre}<div class="body ${mid ? "mid" : ""} ${anim === "cel" ? "cel" : ""}" ${anim ? `data-anim="${anim}"` : ""}>${body}</div>${foot ? `<div class="foot">${foot}</div>` : ""}${tabs ? tabbar(tabs) : ""}</div></div>`;

/** A primitive's spec card. */
const spec = (name, file, inner, note = "") => `<div class="spec" id="p-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}"><header><b>${name}</b><small>${file}</small></header>${inner}${note ? `<p class="note">${note}</p>` : ""}</div>`;


// ── Direction v2 ("Tabletop") parts ─────────────────────────────────────
// Days are tiles on a board. A tile you have earned or can act on is a piece (it presses:
// tap a kept day to see what you did); a day you cannot reach yet lies flat.
const tile = (n, state) => {
  if (state === "kept" || state === "just") return `<button class="ledge solid d-sm hue-green tile-piece ${state === "just" ? "just" : ""}" ${state === "just" ? 'data-anim="pop"' : ""} aria-label="Day ${n}, kept"><span class="face">${icon("check")}</span></button>`;
  if (state === "today") return `<button class="ledge solid d-sm hue-indigo tile-piece today" aria-label="Day ${n}, today" aria-current="date"><span class="face">${n}</span></button>`;
  if (state === "next") return `<span class="tile-flat socket" aria-label="Day ${n}, opens tomorrow">${n}</span>`;
  return `<span class="tile-flat">${n}</span>`;
};
const tileState = (n, day, kept) => (n < day ? "kept" : n === day ? (kept ? "just" : "today") : n === day + 1 && kept ? "next" : "future");

/** The current week as five tiles. day: 1–20 (21 = all kept). opts.kept: today is already done. */
const weekTrack = (day, { kept = false, caption = "" } = {}) => {
  const wk = Math.min(4, Math.ceil(Math.min(day, 20) / 5)), first = (wk - 1) * 5 + 1;
  const pips = Array.from({ length: 4 }, (_, i) => `<i class="${i + 1 < wk ? "done" : i + 1 === wk ? "now" : ""}"></i>`).join("");
  return `<div class="stack g12"><div class="wt">${Array.from({ length: 5 }, (_, i) => tile(first + i, tileState(first + i, day, kept))).join("")}</div>
    <div class="between"><span class="t-caption muted">${caption || `Week ${wk} of 4`}</span><span class="pips" aria-label="Week ${wk} of 4">${pips}</span></div></div>`;
};
/** The whole program: four rows of five. Shown at program end and on the program screen. */
const board = (day, kept = false) => `<div class="board">${[1, 2, 3, 4].map((w) => `<span class="t-caption muted">W${w}</span>${Array.from({ length: 5 }, (_, i) => { const n = (w - 1) * 5 + i + 1; return tile(n, tileState(n, day, kept)); }).join("")}`).join("")}</div>`;

/** The day's action, dealt as a card. Tap flips to why it works. */
const dealtCard = (d, a, { minutes = 5, flipped = false } = {}) => {
  if (isV2()) return dealtCardV2(d, a, { minutes, flipped });
  // v1: the band is the dimension's face.
  const band = (right) => `<span class="band dim-${d.id}">${isV2() ? `<span class="bandicon">${icon(d.icon)}</span>` : `<span class="token">${icon(d.icon)}</span>`}<span class="t-label">${d.name}</span><span class="grow"></span>${right}</span>`;
  return `<div class="deal ${flipped ? "flipped" : ""}" data-anim="deal"><div class="flip">
    <button class="ledge solid d-card hue-${d.hue} card-piece front" data-flip aria-label="${a.title}. Tap for why this works.">
      <span class="face">${band(`<span class="t-caption hrow" style="gap:4px">${icon("clock")}${minutes} min</span>`)}
        <span class="cbody"><span class="t-heading">${a.title}</span><span class="t-body">${a.body}</span><span class="fliphint t-label">${icon("flip")}Why this works</span></span></span></button>
    <button class="ledge solid d-card hue-${d.hue} card-piece back" data-flip aria-label="Why this works. Tap to flip back.">
      <span class="face">${band("")}
        <span class="cbody"><span class="t-subhead">Why this works</span><span class="t-body">${a.why}</span><span class="fliphint t-label">${icon("flip")}Back to the action</span></span></span></button>
  </div></div>`;
};

/** The day number — the Today screen's one big figure. */
const dayNumeral = (n, label = "") => `<div class="stack g4">${label ? `<span class="t-label muted">${label}</span>` : ""}<div class="dayno"><span class="dayword">Day</span><span class="t-numeral">${n}</span></div></div>`;
/** The streak, as a small piece carrying the two-shapes mark. */
const streakPiece = (n) => `<button class="ledge soft bordered d-sm r-pill hue-indigo streak" aria-label="${n} day streak"><span class="face">${icon("pair")}<b>${n}</b><span>day streak</span></span></button>`;
const skel = (w, h, r = 12) => `<span class="skel" style="width:${w};height:${h}px;border-radius:${r}px"></span>`;

// ── Shared by the v2 screens and palettes.html ────────────────────────────
const LVL = { Easy: 1, Moderate: 2, Vulnerable: 3, Challenging: 3 };
const tokenX = (d, size = 32, label = "") => `<span class="tok dim-${d.id}" style="--s:${size}px" aria-hidden="true">${label || icon(d.icon)}</span>`;
const effort = (lvl) => `<span class="effort" aria-label="Effort: ${lvl}"><span class="bars">${[1, 2, 3].map((i) => `<i class="${i <= LVL[lvl] ? "on" : ""}"></i>`).join("")}</span>${lvl}</span>`;
const bestTag = () => `<span class="besttag">${icon("star")}Best match</span>`;
const dimLabel = (d) => `<span class="dimlabel dim-${d.id}"><i></i>${d.name}</span>`;
const meta = () => `<span class="metax">${icon("cal")}4 weeks</span><span class="metax">${icon("check")}20 daily actions</span>`;
const scoreRows = (lowIds, stage = false) => DIMS.map((d) => { const low = lowIds.includes(d.id);
  return `<div class="srow ${low ? "low" : ""}">${tokenX(d, 28)}<span class="t-label sname">${d.name}${low ? `<span class="lowstar" aria-label="Start here">${icon("star")}</span>` : ""}</span><span class="sbar dim-${d.id}"><i style="width:${d.score}%"></i></span><span class="t-ledger sval">${d.score}</span></div>`; }).join("");
const altRow = (o) => `<button class="ledge soft bordered hue-gray altrow"><span class="face">${tokenX(dimById("resilience"), 36)}<span class="grow stack g4"><span class="t-label">Getting through this</span><span class="t-caption muted">Or start with Resilience and Expression</span></span>${icon("chev")}</span></button>`;


// ── v2 screen kit ─────────────────────────────────────────────────────────
/** The stage: deep indigo, full-bleed at the top of a screen. Big moments sit on it. */
const stage = (inner, cls = "") => `<div class="stage ${cls}">${inner}</div>`;
const table = (inner) => `<div class="on-table">${inner}</div>`;
/** Back lives top-left as an icon, so the footer holds one action. */
const iconBack = () => `<button class="iconbtn" aria-label="Back">${icon("back")}</button>`;
/** Quiz progress: back + a chunky bar. */
const quizTop = (pct) => `<div class="hrow" style="gap:14px">${iconBack()}<div class="qbar grow"><i style="width:${pct}%"></i></div></div>`;
/** A reflection the user chose ("How did that feel?") — words, never colour-coded. */
const feel = (w) => `<span class="feel">${w}</span>`;
const historyV2 = (rows) => section("Kept so far", `<div class="card-flat hist">${rows.map(([n, t, w]) => `<div class="hrow"><span class="t-ledger muted">${n}</span><span class="t-body grow ell">${t}</span>${feel(w)}</div>`).join("")}</div>`);
/** A check list on the stage or the table. */
const ticks = (items) => `<div class="stack g12">${items.map((t) => `<div class="hrow"><span class="tickdot">${icon("check")}</span><span class="t-body">${t}</span></div>`).join("")}</div>`;
const statTiles = (v) => `<div class="stats">${v.map(([val, l, tok]) => `<div class="stat">${tok ?? `<b>${val}</b>`}<span>${l}</span></div>`).join("")}</div>`;
const keptCard = (title, body) => `<div class="card-flat hrow" style="gap:16px"><span class="token-lg hue-green" aria-hidden="true">${icon("check")}</span><div class="stack g4"><div class="t-heading">${title}</div><div class="t-body muted">${body}</div></div></div>`;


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


// ── v2: states, the kept-day sheet, celebrations ─────────────────────────────
/** The two-shapes mark, large: the illustration for every empty, error and offline state. */
const markArt = (kind = "") => `<div class="markart ${kind}" aria-hidden="true"><i></i><i></i>${kind ? `<span class="markbadge">${icon(kind === "offline" ? "offline" : kind === "error" ? "warn" : "sparkle")}</span>` : ""}</div>`;
/** StateView: mark, one line of copy (plus an optional second), one action. Empty, error, offline. */
const stateView = (kind, title, line, action) => `<div class="stateview">${markArt(kind)}<div class="stack g4"><div class="t-heading">${title}</div>${line ? `<div class="t-body muted">${line}</div>` : ""}</div>${action || ""}</div>`;
/** A dimension's tile, as on the sheet: its colour as ground, its shape in the figure colour, the glyph in black or white. */
const dimTile = (d, size = 220, { anim = false } = {}) => `<div class="dtile dim-${d.id}" style="--t:${size}px" ${anim ? 'data-anim="celebrate"' : ""}><i class="dfig"></i><i class="dfig2"></i><span class="dglyph">${icon(d.icon)}</span><i class="dring"></i></div>`;
/** Kept-day review: tapping a kept tile opens this sheet. Read-only. */
const keptSheet = (d, { day, title, feelWord, date }) => `<div class="sheet-scrim"></div><div class="sheet" role="dialog" aria-label="Day ${day}"><i class="grabber"></i>
  <div class="between"><span class="t-overline muted">Day ${day} · ${date}</span><button class="iconbtn" aria-label="Close">${icon("x")}</button></div>
  <div class="hrow" style="gap:14px;align-items:flex-start">${tokenX(d, 44)}<div class="stack g4"><div class="t-heading">${title}</div><span class="dimlabel dim-${d.id}"><i></i>${d.name}</span></div></div>
  <div class="card-flat stack g4" style="background:var(--canvas)"><span class="t-caption muted">How it felt</span><span class="t-label">${feelWord}</span></div>
  <span class="hrow t-caption muted" style="gap:6px"><span class="tickdot sm">${icon("check")}</span>Kept</span></div>`;
/** Replay control for the reference only: re-runs a celebration's sequence. */
const replay = () => `<button class="replay" data-replay>${icon("retry")}Replay</button>`;

/** DealtCard, v2 (chosen 2026-11-23, option D). Front: the day's action as Today's one navy anchor, its
 *  dimension a disc breaking the top-right corner. Back: "why this works" on a white card with a spine in the
 *  dimension's colour, framed and slabbed in navy so both sides read as one object. */
const dealtCardV2 = (d, a, { minutes = 5, flipped = false } = {}) => {
  const meta = `<span class="t-caption hrow" style="gap:4px">${icon("clock")}${minutes} min</span>`;
  return `<div class="deal ${flipped ? "flipped" : ""}" data-anim="deal"><div class="flip">
    <button class="ledge solid d-card hue-gray card-piece front dealt-navy dim-${d.id}" data-flip aria-label="${a.title}. Tap for why this works."><span class="face"><i class="afig"></i><span class="cbody">
      <span class="hrow" style="gap:10px">${tokenX(d, 36)}<span class="t-label">${d.name}</span></span>
      <span class="t-heading">${a.title}</span><span class="t-body">${a.body}</span>
      <span class="between altfoot"><span class="fliphint t-label">${icon("flip")}Why this works</span>${meta}</span></span></span></button>
    <button class="ledge solid d-card hue-gray card-piece back dealt-spine dim-${d.id}" data-flip aria-label="Why this works. Tap to flip back."><span class="face"><span class="cbody">
      <span class="hrow" style="gap:10px">${tokenX(d, 28)}<span class="t-label muted">Why this works</span></span>
      <span class="whyline">${a.why}</span>
      <span class="t-caption muted">${d.name} · ${a.title}</span>
      <span class="fliphint t-label">${icon("flip")}Back to the action</span></span></span></button>
  </div></div>`;
};


// ── v1 revision parts (2026-12-01) ───────────────────────────────────────────
// What docs/superpowers/specs/2026-12-01-v1-revision-design.md adds: a program is 20 actions in four stages, so
// position is the stage and its five numbered tiles (feedback round 2: the owner's drawing of Today); the action
// card loses its dimension on the front; a day has four states. Each part takes its copy as arguments: the words
// live in the CMS, never here.
ICONS_PH.note = "<path d=\"M229.66,58.34l-32-32a8,8,0,0,0-11.32,0l-96,96A8,8,0,0,0,88,128v32a8,8,0,0,0,8,8h32a8,8,0,0,0,5.66-2.34l96-96A8,8,0,0,0,229.66,58.34ZM124.69,152H104V131.31l64-64L188.69,88ZM200,76.69,179.31,56,192,43.31,212.69,64ZM224,128v80a16,16,0,0,1-16,16H48a16,16,0,0,1-16-16V48A16,16,0,0,1,48,32h80a8,8,0,0,1,0,16H48V208H208V128a8,8,0,0,1,16,0Z\"/>";
ICONS_PH.swap = "<path d=\"M228.49,175.51a12,12,0,0,1,0,17l-32,32a12,12,0,0,1-17-17L191,196H40a12,12,0,0,1,0-24H191l-11.52-11.51a12,12,0,0,1,17-17Zm-201-95a12,12,0,0,0,0,17l32,32a12,12,0,0,0,17-17L65,101H216a12,12,0,0,0,0-24H65L76.49,65.49a12,12,0,0,0-17-17Z\"/>";
ICONS_PH.minus = "<path d=\"M228,128a12,12,0,0,1-12,12H40a12,12,0,0,1,0-24H216A12,12,0,0,1,228,128Z\"/>";
ICONS_PH.plus = "<path d=\"M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z\"/>";

/** Intensity as three bars, everywhere. The word appears only on the onboarding program screen (FB 8). */
const effortBars = (lvl, word = "") => `<span class="effort ebars" role="img" aria-label="Intensity: ${lvl}"><span class="bars">${[1, 2, 3].map((i) => `<i class="${i <= ({ easy: 1, moderate: 2, vulnerable: 3 })[lvl] ? "on" : ""}"></i>`).join("")}</span>${word}</span>`;
/** An action's meta row: "5 min · On your own" and the bars. The same on the card, tomorrow's card and the sheet. */
const metaRow = (text, intensity) => `<span class="metarow t-meta"><span>${text}</span>${effortBars(intensity)}</span>`;
/**
 * One stage's five tiles: the same component on Today and on the program screen (FB 7). The number on a tile is the
 * action's number in the program, so stage 2 reads 6 to 10 (FB 8). tiles: [{ n, state: done|current|later, act }].
 * A done tile opens that action's sheet. size "lg" is Today's, as the owner drew it: every tile is a piece, the
 * current one ringed. just: the newest done tile lands, once (the reward that was the dot's pulse).
 */
const stageTilesR1 = (tiles, { size = "", total = 20, just = false } = {}) => {
  const lg = size === "lg", last = tiles.filter((t) => t.state === "done").at(-1);
  return `<div class="wt ${lg ? "lg" : ""}">${tiles.map((t) => t.state === "done" ? `<button class="ledge solid d-sm hue-green tile-piece ${just && t === last ? "just" : ""}" ${t.act ?? ""} aria-label="Action ${t.n} of ${total}, done"><span class="face">${icon("check")}</span></button>`
    : t.state === "current" ? `<span class="ledge solid d-sm hue-indigo tile-piece today ${lg ? "inert" : "static"}" role="img" aria-label="Action ${t.n} of ${total}, today's" aria-current="step"><span class="face">${t.n}</span></span>`
    : lg ? `<span class="ledge soft d-sm hue-gray tile-piece later inert" role="img" aria-label="Action ${t.n} of ${total}"><span class="face">${t.n}</span></span>`
    : `<span class="tile-flat" role="img" aria-label="Action ${t.n} of ${total}">${t.n}</span>`).join("")}</div>`;
};
/**
 * Today's header, as the owner drew it (feedback round 2): the program as a pill that opens the program screen, the
 * stage as the screen's title, its intent, and the stage's five tiles. No action number and no weekly count.
 * The same in every state of Today. fx "fx-arrive": it rises once, in reading order, the tiles as one block.
 * fx "beat" (or "beat short"): Did it has just landed, and the newest tile turns mint on the card's beat, not before.
 */
const todayHeadR1 = ({ program, programAct = "", title, intent, tiles, total = 20, just = false, fx = "" }) => `
  <div class="r1head ${fx}"><button class="ledge soft d-sm hue-gray progpill" ${programAct}><span class="face"><span class="ell">${program}</span>${icon("chev")}</span></button>
    <div class="stack g8"><h3 class="t-today">${title}</h3><p class="t-body muted">${intent}</p></div>
    ${stageTilesR1(tiles, { size: "lg", total, just })}</div>`;
/** The piece cut off by the top right corner of Today. Decoration: it never presses, moves or changes. */
const todayCornerR1 = () => `<i class="r1corner" aria-hidden="true"></i>`;

/**
 * The action card, v1 revision. Front: the action and nothing about its dimension (FB 1). Back: why it works,
 * the dimension and the sources. state: waiting | active | closed. copy: { flip, back, badge, reminder, closed }.
 */
const actionCardR1 = (a, d, { state = "waiting", flipped = false, reminder = "", meta = "", copy = {}, fx = "" } = {}) => state === "closed"
  // Closed: nothing lost, nothing pressing. One flat card, so it cannot be flipped or pushed until the morning.
  ? `<div class="restcard"><span class="t-subhead">${a.t}</span><span class="t-body closedline">${copy.closed}</span>${meta}</div>`
  : `<div class="deal r1card is-${state} ${flipped ? "flipped" : ""} ${fx}"><div class="flip">
    <button class="ledge solid d-card hue-gray card-piece front dealt-navy" data-flip aria-label="${a.t}. Tap for why this works."><span class="face"><i class="afig plain"></i><span class="cbody">
      ${state === "active" ? `<span class="hrow" style="gap:10px"><span class="onit">${icon("check")}${copy.badge}</span>${reminder ? `<span class="remind t-meta">${icon("bell")}${reminder}</span>` : ""}</span>` : ""}
      <span class="t-subhead">${a.t}</span><span class="t-body">${a.b}</span>
      <span class="between altfoot">${meta}<span class="fliphint t-meta">${icon("flip")}${copy.flip}</span></span></span></span></button>
    <button class="ledge solid d-card hue-gray card-piece back dealt-spine dim-${d.id}" data-flip aria-label="Why this works. Tap to flip back."><span class="face"><span class="cbody">
      <span class="hrow" style="gap:10px">${tokenX(d, 28)}<span class="t-meta">${copy.flip} · ${d.name}</span></span>
      <span class="t-body whybody">${a.why}</span>
      ${a.src ? `<span class="t-meta srcline">${a.src.split(";")[0].trim()}${a.src.split(";").length > 1 ? ` <b>+${a.src.split(";").length - 1}</b>` : ""}</span>` : ""}
      <span class="fliphint t-meta">${icon("flip")}${copy.back}</span></span></span></button>
  </div></div>`;

/** The pieces that leave the stamp when Did it lands (feedback round 3, §3): each on its own angle, up and out from
 *  the stamp ring, then a short drop. Mint, white and the accent, never a dimension's colour: dimension colour stays
 *  out of the daily flow. Scattered the same every time, like `confettiR1`. They never take a press. */
const burstR1 = (n = 24) => { const sc = (i, k) => { const x = Math.sin(i * k + k) * 43758.5453; return x - Math.floor(x); };
  const HUES = ["var(--green-face)", "var(--green-ledge)", "var(--indigo-face)", "var(--green-ledge)", "#FFFFFF", "var(--indigo-face)"];
  // The stamp sits at the card's left, so the fan opens up and to the right, over the header's tiles and across the
  // card. A piece that would leave the phone on the left flies a shorter way on the same angle.
  return `<span class="r1burst" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const a = ((-128 + (i / (n - 1)) * 150 + (sc(i, 12.9898) - .5) * 14) * Math.PI) / 180;
    let far = 80 + sc(i, 78.233) * 100; if (Math.cos(a) * far < -52) far = -52 / Math.cos(a);
    return `<i style="--x:${(Math.cos(a) * far).toFixed(0)}px;--y:${(Math.sin(a) * far).toFixed(0)}px;--r:${Math.round(sc(i, 37.719) * 540 - 270)}deg;--s:${(1 + sc(i, 4.1414) * .5).toFixed(2)};background:${HUES[i % HUES.length]}"></i>`; }).join("")}</span>`; };
/** The same card, stamped: it lies flat and turns mint. The celebration line is the reward (FB 14).
 *  fx "fx-stamp" plays the beat of Did it once (feedback round 3, §3): the card lifts, slams flat and turns mint, the
 *  check drops in, a ring and a burst leave the stamp, and the line arrives. beat "short" is the day's second
 *  completion: the slam and the check, no ring and no burst. hold: every animation of the beat paused part-way,
 *  for a still. Without fx the card is at rest. */
const doneCardR1 = (a, { line, status, fx = "", beat = "full", hold = false } = {}) => `
  <div class="donecard ${fx} ${fx && beat === "short" ? "short" : ""} ${hold ? "fx-hold" : ""}" role="status"><span class="stampring">${icon("check")}</span>${fx === "fx-stamp" && beat === "full" ? `<i class="stampwave" aria-hidden="true"></i>${burstR1()}` : ""}
    <div class="stack g4 doneline"><span class="t-meta">${status}</span><span class="t-subhead">${line}</span></div>
    <span class="t-meta donetitle">${a.t}</span></div>`;

/** Stage 2 behind the paywall: readable, not openable. One button, no other controls (design §8.5). */
const lockedCardR1 = ({ stage, intent, cta, act = "" }) => `
  <div class="lockcard"><span class="lockdisc">${icon("lock")}</span>
    <div class="stack g4"><span class="t-subhead">${stage}</span><span class="t-body muted">${intent}</span></div>
    <button class="ledge solid r-button btn hue-indigo" ${act}><span class="face t-button"><span>${cta}</span></span></button></div>`;

/** Tomorrow, as one line on the page ground (feedback round 3, §4): when the next action arrives, and nothing about
 *  the action. No card, no stage, no meta row: the header already says where the user is. It closes the Done page,
 *  under the buttons. The whole line is one button, 44 pt tall, that opens the morning time. aria: what a screen reader says in place of the short label. */
const nextLineR1 = ({ label, act = "", aria = "" }) => `<button class="nextline t-meta" ${aria ? `aria-label="${aria}"` : ""} ${act}>${label}</button>`;

/** A bottom sheet in the phone. */
const sheetR1 = (title, inner, { sub = "", close = "", fx = "rise" } = {}) => `<div class="sheet-scrim" ${close}></div>
  <div class="sheet r1sheet ${fx}" role="dialog" aria-label="${title.replace(/<[^>]+>/g, "")}"><i class="grabber"></i>
    <div class="stack g4"><div class="t-subhead">${title}</div>${sub ? `<div class="t-body muted">${sub}</div>` : ""}</div>${inner}</div>`;

/** A line that answers what the user just did, in place. Ledge has no floating toast. */
const noticeR1 = (text) => `<div class="notice t-meta" role="status">${text}</div>`;

/** A time the user steps to in quarter hours, or taps and types on the number pad (feedback round 2): the morning
 *  time, the evening time, a custom reminder. `typed` are the attributes that commit what was typed. */
const timeStepR1 = (label, { minus = "", plus = "", typed = "" } = {}) => `<div class="tstep"><button class="iconbtn" aria-label="Earlier" ${minus}>${icon("minus")}</button>${typed
  ? `<input class="t-display clockinput" inputmode="numeric" maxlength="5" autocomplete="off" value="${label}" aria-label="Time, on the 24-hour clock" ${typed}>` : `<span class="t-display">${label}</span>`}<button class="iconbtn" aria-label="Later" ${plus}>${icon("plus")}</button></div>`;

/**
 * The spider graph, v1 revision: one chart on Results, the Me tab and Today (FB 7, 19, 25).
 * opts: size; labels (names around it); scores (print each score at its point); ghost ({id: score}, the starting
 * point as a dashed outline); step ({ id, from, to }: that point steps outward with a green pulse); draw (animate in);
 * mark ({ id, label }: the one Start here marker, a ring on that point and a flag by its name, FB 3).
 * gains ({ id: "+6" }: what a score has grown by since the start, beside it in the gain's green, FB 25).
 */
function spiderR1(dimsList, { size = 300, labels = true, scores = false, ghost = null, step = null, draw = false, mark = null, gains = null } = {}) {
  const c = size / 2, R = size * (labels ? 0.3 : 0.42), pt = (i, r) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const poly = (val) => dimsList.map((d, i) => pt(i, (R * val(d)) / 100).map((n) => n.toFixed(1)).join(",")).join(" ");
  const ring = (f) => dimsList.map((_, i) => pt(i, R * f).join(",")).join(" ");
  const line = `stroke="var(--spider-line, var(--border))" stroke-width="${labels ? 2 : 1.5}"`;
  const spokes = dimsList.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" ${line}/>`; }).join("");
  const dot = labels ? 6 : 4;
  const verts = dimsList.map((d, i) => { const [x, y] = pt(i, (R * d.score) / 100); const moved = step && step.id === d.id;
    return `${moved ? `<circle class="sp-ring" cx="${x}" cy="${y}" r="${dot}" fill="none" stroke="var(--green-ledge)" stroke-width="3"/>` : ""}<circle class="${moved ? "sp-moved" : ""}" cx="${x}" cy="${y}" r="${dot}" fill="${moved ? "var(--green-face)" : `var(--${d.hue}-face)`}" stroke="var(--spider-bg, var(--card))" stroke-width="2" style="transform-origin:${x}px ${y}px"/>`; }).join("");
  const text = !labels ? "" : dimsList.map((d, i) => { const [x, y] = pt(i, R + (scores ? 34 : 26));
    return `<text x="${x}" y="${y - (scores ? 8 : 0)}" text-anchor="middle" dominant-baseline="middle" style="font:500 12px Gabarito;fill:var(--spider-label, var(--muted))">${d.name}</text>${scores ? `<text ${step && step.id === d.id ? 'class="sp-movedscore" ' : ""}x="${x}" y="${y + 9}" text-anchor="middle" dominant-baseline="middle" style="font:800 15px Gabarito;fill:var(--spider-ink, var(--content))">${d.score}${gains?.[d.id] ? `<tspan class="sp-gain" dx="5" style="font:700 13px Gabarito;fill:var(--success)">${gains[d.id]}</tspan>` : ""}</text>` : ""}`; }).join("");
  const flag = !mark ? "" : dimsList.map((d, i) => { if (d.id !== mark.id) return "";
    // The flag sits outside the name: above it on the upper three points, under the score on the lower three.
    const [x, y] = pt(i, R + 34), [vx, vy] = pt(i, (R * d.score) / 100), up = i === 0 || i === 1 || i === 5, w = 30 + mark.label.length * 6.6;
    return `<circle class="sp-markring" cx="${vx}" cy="${vy}" r="${dot + 5}" fill="none" stroke="var(--indigo-face)" stroke-width="3"/>
      <g class="sp-mark" transform="translate(${x.toFixed(1)},${(y + (up ? -31 : 33)).toFixed(1)})"><rect x="${-w / 2}" y="-11" width="${w}" height="22" rx="11" fill="var(--indigo-ledge)"/>
        <polygon transform="translate(${-w / 2 + 8},-7) scale(.58)" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="#fff"/>
        <text x="${-w / 2 + 25}" y="1" dominant-baseline="middle" style="font:700 12px Gabarito;fill:#fff">${mark.label}</text></g>`; }).join("");
  const from = step ? poly((d) => (d.id === step.id ? step.from : d.score)) : "";
  return `<svg class="spider-r1 ${draw ? "sp-draw" : ""}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="max-width:100%;height:auto;align-self:center;overflow:visible" role="img" aria-label="Your six dimensions: ${dimsList.map((d) => `${d.name} ${d.score}`).join(", ")}">
    <polygon points="${ring(1)}" fill="none" ${line}/><polygon points="${ring(0.5)}" fill="none" ${line}/>${spokes}
    ${ghost ? `<polygon points="${poly((d) => ghost[d.id])}" fill="none" stroke="var(--spider-ghost, var(--muted))" stroke-width="2" stroke-dasharray="4 5" stroke-linejoin="round"/>` : ""}
    ${step ? `<polygon class="sp-from" points="${from}" fill="var(--indigo-face)" fill-opacity=".3" stroke="var(--spider-stroke, var(--indigo-ledge))" stroke-width="${labels ? 3 : 2}" stroke-linejoin="round"/>` : ""}
    <polygon class="sp-shape" points="${poly((d) => d.score)}" fill="var(--indigo-face)" fill-opacity=".3" stroke="var(--spider-stroke, var(--indigo-ledge))" stroke-width="${labels ? 3 : 2}" stroke-linejoin="round" style="transform-origin:${c}px ${c}px"/>
    ${verts}${text}${flag}</svg>`;
}

/** One stage of the program screen: the same row everywhere (FB 7, 8). tiles: [{ n, state: done|current|later, act }].
 *  cls "preview" is the onboarding form: a locked stage stays fully readable, only its tiles step back. */
const stageRowR1 = ({ label, intent, intensity, word = "", tiles, locked = false, cls = "" }) => `
  <section class="stagerow ${locked ? "locked" : ""} ${cls}"><div class="between"><span class="t-subhead">${locked ? `<span class="rowlock">${icon("lock")}</span>` : ""}${label}</span>${effortBars(intensity, word)}</div>
    <p class="t-body muted">${intent}</p>
    ${stageTilesR1(tiles)}</section>`;

// ── v1 revision parts: onboarding (2026-12-01) ───────────────────────────────
// Design §7: eleven steps, one main button each. These are the pieces the steps share. Copy is an argument.

/** The welcome decoration (FB 27): the six dimensions as tokens on the six points of the graph, around the logo.
 *  Nothing drifts. On arrival the outline draws and the tokens land in turn (cls "fx-in"); then it rests. */
function welcomeRingR1({ size = 330, token = 40, cls = "" } = {}) {
  const c = size / 2, R = c - token / 2 - 4, pt = (i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [c + R * Math.cos(a), c + R * Math.sin(a)]; };
  return `<div class="wring ${cls}" style="--s:${size}px;--t:${token}px" aria-hidden="true"><svg viewBox="0 0 ${size} ${size}"><polygon pathLength="1" points="${DIMS.map((_, i) => pt(i).map((n) => n.toFixed(1)).join(",")).join(" ")}"/></svg>
    ${DIMS.map((d, i) => { const [x, y] = pt(i); return `<span class="wrtok" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--i:${i}">${tokenX(d, token)}</span>`; }).join("")}</div>`;
}
/** The top row of a step: Back on the left, "N left" on the right. Either may be absent. */
const stepTopR1 = ({ back = "", left = "" } = {}) => `<div class="steptop">${back ? `<button class="iconbtn" aria-label="Back" ${back}>${icon("back")}</button>` : "<span></span>"}${left ? `<span class="leftcount t-meta">${left}</span>` : ""}</div>`;
/** A step's title and the line under it. One title per screen. */
const stepHeadR1 = (title, sub = "") => `<div class="stack"><h3 class="t-display">${title}</h3>${sub ? `<p class="t-body muted">${sub}</p>` : ""}</div>`;
/** Three choices side by side, one picked: the setup screen's two questions fit one screen this way.
 *  options: [{ label, selected, act }]. The tick says "picked" without relying on colour. */
const segR1 = (label, options) => `<div class="stack g8"><span class="t-overline">${label}</span><div class="seg3" role="radiogroup" aria-label="${label}">${options.map((o) =>
  `<button class="ledge soft option hue-gray segopt ${o.selected ? "selected" : ""}" role="radio" aria-checked="${!!o.selected}" ${o.act ?? ""}><span class="face"><span class="segtick">${icon("check")}</span><span class="t-label">${o.label}</span></span></button>`).join("")}</div></div>`;
/** A number the user steps to, or taps and types on the number pad (feedback round 2): years, months. It greys out
 *  at a bound and cannot leave it. `typed` are the attributes that commit what was typed. `focus` draws the field
 *  mid-edit for a still: its content selected, as it is when the number pad opens. */
const numStepR1 = ({ value, unit, minus = "", plus = "", atMin = false, atMax = false, typed = "", focus = false, cls = "" }) => `<div class="numstep ${cls} ${focus ? "typing" : ""}"><button class="iconbtn" aria-label="Fewer ${unit}" ${minus} ${atMin ? "disabled" : ""}>${icon("minus")}</button>
  <span class="numval">${focus ? `<b class="t-display numinput"><mark>${value}</mark></b>` : typed ? `<input class="t-display numinput" inputmode="numeric" pattern="[0-9]*" maxlength="2" autocomplete="off" value="${value}" aria-label="${unit}" ${typed}>` : `<b class="t-display numinput">${value}</b>`}<span class="t-meta">${unit}</span></span><button class="iconbtn" aria-label="More ${unit}" ${plus} ${atMax ? "disabled" : ""}>${icon("plus")}</button></div>`;
/** The six dimensions as pieces that select, and one line about the one picked (the intro, feedback round 2).
 *  dims: [{ id, name, description, ... }]. It asks nothing: it is the one place the six words can be learned. */
const dimPickerR1 = ({ dims, selected, act = () => "", fx = "" }) => { const cur = dims.find((d) => d.id === selected) ?? dims[0];
  return `<div class="card-flat dimpicker"><div class="sixgrid" role="radiogroup">${dims.map((d) => `<button class="dimpick ${d.id === cur.id ? "selected" : ""}" role="radio" aria-checked="${d.id === cur.id}" ${act(d.id)}>${tokenX(d, 44)}<span>${d.name}</span></button>`).join("")}</div>
    <div class="dimline ${fx}" aria-live="polite"><span class="t-label">${cur.name}</span><p class="t-body muted">${cur.description}</p></div></div>`; };
/** The program's one reason, in a card of its own under the title, with the dimension it is built on (round 2).
 *  The first place the program is explained, now that Results is about the person. */
const reasonCardR1 = ({ dim, reason }) => `<div class="card-flat reasoncard">${tokenX(dim, 40)}<p class="t-body">${reason}</p></div>`;
/** One question, one plain card. No plate, no hand of two, no tray (design §7). fx: "next" | "back" | "". */
const questionCardR1 = (title, options, fx = "") => `<div class="qcard r1q ${fx ? `fx-${fx}` : ""}"><h3 class="t-subhead">${title}</h3><div class="stack" role="radiogroup">${options}</div></div>`;
/** The free text: a lined field, no envelope. */
const linedFieldR1 = ({ id, placeholder, value = "", limit = 500 }) => `<textarea class="field linedfield" id="${id}" maxlength="${limit}" placeholder="${placeholder}">${value}</textarea>`;
/** The analysis on Results: a skeleton while it is written, then two or three sentences. */
const analysisR1 = (text, { fx = "" } = {}) => text
  ? `<div class="analysis ${fx}"><p class="t-body">${text}</p></div>`
  : `<div class="analysis pulse" aria-busy="true" aria-label="Writing your analysis">${skel("100%", 14, 7)}${skel("94%", 14, 7)}${skel("62%", 14, 7)}</div>`;
/** The free stage 1 block of the program screen's onboarding form. */
const freeBlockR1 = (text) => `<p class="freeblock">${text}</p>`;
/** A program in the "See other programs" list: its name and its one reason. With `dim` the row is a piece in its
 *  program's primary dimension (round 2): the dimension's face, its deep edge, and its ink for everything on it.
 *  The colour says what the program is built on; the order is still the ranking. */
const programRowR1 = ({ name, reason, act = "", dim = null }) => dim
  ? `<button class="ledge solid option progrow dimrow dim-${dim.id}" ${act}><span class="face">${icon(dim.icon)}<span class="grow stack g4"><span class="t-label">${name}</span><span class="t-meta">${reason}</span></span>${icon("chev")}</span></button>`
  : `<button class="ledge soft option hue-gray progrow" ${act}><span class="face"><span class="grow stack g4"><span class="t-label">${name}</span><span class="t-meta">${reason}</span></span>${icon("chev")}</span></button>`;
/** Sign-in buttons with their label from the CMS. */
const appleBtnR1 = (label, act = "") => `<button class="btn-apple" ${act}><span style="font-size:20px;line-height:1;margin-top:-3px">&#xF8FF;</span>${label}</button>`;
const googleBtnR1 = (label, act = "") => `<button class="btn-outline t-button" ${act}>${googleG}${label}</button>`;
const orLineR1 = (label) => `<div class="orline t-meta"><i></i>${label}<i></i></div>`;

// ── v1 revision parts: the paywall and the sealed letter (2026-12-02) ────────
// Design §11: one screen, five variants, then the letter once. Copy is an argument; a price arrives already filled.

/** A full screen's top row: its own close, top left. */
const closeTopR1 = (act = "") => `<div class="steptop"><button class="iconbtn" aria-label="Close" ${act}>${icon("x")}</button></div>`;
/** The paywall's header: the headline is the screen's one title, the second line carries the accent. */
const offerHeadR1 = (headline, sub = "", line = "") => `<div class="stack offerhead"><h3 class="t-display">${headline}</h3>${sub ? `<p class="t-subhead offersub">${sub}</p>` : ""}${line ? `<p class="t-body muted">${line}</p>` : ""}</div>`;
/** Whose program this is about: its name and one line. stage (1 to 4) adds four pips, the ones before it done. */
const programChipR1 = ({ name, line, stage = 0 }) => `<div class="progchip"><div class="stack g4 grow"><span class="t-label">${name}</span><span class="t-meta">${line}</span></div>
  ${stage ? `<span class="sdots" role="img" aria-label="Stage ${stage} of 4">${[1, 2, 3, 4].map((n) => `<i class="${n < stage ? "done" : n === stage ? "current" : ""}"></i>`).join("")}</span>` : ""}</div>`;
/** Return's proof that nothing was lost: the user's own graph, small, beside two lines. */
const baselineR1 = ({ eyebrow = "", title, body, graph }) => `<div class="baseline">${graph}<div class="stack g4 grow">${eyebrow ? `<span class="t-meta">${eyebrow}</span>` : ""}<span class="t-label">${title}</span><span class="t-meta">${body}</span></div></div>`;
/** The upgrade's sum, said once in a quiet box. */
const mathsBoxR1 = (text) => `<p class="mathsbox">${text}</p>`;
/** The pitch: the screen's one navy anchor. It lies flat, since the button that buys it is pinned in the foot.
 *  price is HTML with the figure in <b>. */
const planCardR1 = ({ badge = "", price, note = "", bullets = [] }) => `<div class="plancard">${badge ? `<span class="plantab">${badge}</span>` : ""}
  <div class="stack g4"><span class="planprice">${price}</span>${note ? `<span class="t-meta">${note}</span>` : ""}</div>
  <ul class="planlist">${bullets.map((b) => `<li>${icon("check")}<span>${b}</span></li>`).join("")}</ul></div>`;
/** The lesser offer: plain text under the pitch, never a second card. */
const oneShotR1 = ({ label, note = "", act = "" }) => `<div class="oneshot"><button ${act}>${label}</button>${note ? `<span class="t-meta">${note}</span>` : ""}</div>`;
/** Social proof. Rendered only when the CMS holds real quotes. */
const quoteR1 = ({ quote, attribution }) => `<figure class="quote"><blockquote class="t-body">${quote}</blockquote><figcaption class="t-meta">${attribution}</figcaption></figure>`;
/** What the main button buys, under it: the price and the reassurance on one line. */
const buyCaptionR1 = (parts) => `<p class="t-meta center buycap">${parts.filter(Boolean).join(" · ")}</p>`;
/** Restore and the legal links: the last thing on the screen, as small as text links go. */
const legalRowR1 = (labels) => `<div class="legalrow">${labels.map((l) => `<button class="t-meta">${l}</button>`).join("")}</div>`;

/** The note card (from the quiz it left): lined card stock with one squared corner. Here it is the field itself. */
const noteCardR1 = ({ id, value = "", limit = 160, label = "" }) => `<div class="notecard letter"><textarea id="${id}" maxlength="${limit}" aria-label="${label}">${value}</textarea></div>`;
/** Under the note card: who can read it, and the room left. */
const letterMetaR1 = ({ privacy, count, id = "" }) => `<div class="between lettermeta"><span class="t-meta hrow">${icon("lock")}${privacy}</span><span class="t-meta" ${id ? `id="${id}"` : ""}>${count}</span></div>`;
/** The sealed envelope: card stock, a darker flap, the label, and a seal that is a slab disc pressed in and kept
 *  down. cls "fx-seal" plays the sealing once: the note goes in, the envelope lands, the seal is pressed. */
const envelopeR1 = (label, { cls = "", note = "" } = {}) => `<div class="sealscene ${cls}">${note ? `<div class="notecard letterghost" aria-hidden="true">${note}</div>` : ""}
  <div class="envelope" role="img" aria-label="${label}"><span class="ledge solid d-sm r-pill hue-indigo static selected envseal"><span class="face">${icon("pair")}</span></span><span class="t-overline muted when">${label}</span></div></div>`;

// ── v1 revision parts: the end of a program (2026-12-02) ─────────────────────
// Design §12: the program moment on the night screen, the sealed letter opened, the next program. Copy is an argument.

/** Confetti for a once-per-program moment: one fall in the six dimension faces, each piece on its own delay. */
const confettiR1 = (n = 54) => { const sc = (i, k) => { const x = Math.sin(i * k + k) * 43758.5453; return x - Math.floor(x); }; // scattered, and the same every time
  return `<div class="confetti r1confetti" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i style="left:${(sc(i, 12.9898) * 100).toFixed(1)}%;top:${(sc(i, 78.233) * 34 - 8).toFixed(1)}%;background:var(--${DIMS[i % 6].hue}-face);--cd:${Math.round(sc(i, 37.719) * 560)}ms"></i>`).join("")}</div>`; };
/** The four stages, done: what took the board's place on the program moment. Each lands in turn. */
const stageSealsR1 = (labels) => `<div class="stageseals" role="img" aria-label="${labels.length} stages done">${labels.map((l, i) => `<span class="sseal" style="--i:${i}"><span class="tickdot">${icon("check")}</span><span>${l}</span></span>`).join("")}</div>`;
/** The completion bonus, read as progress (FB 25): the dimension by name, where it was and where it is. */
const bonusR1 = ({ name, from, to }) => `<div class="bonusline"><span class="t-meta muted">${name}</span><span class="delta"><span class="was">${from}</span><span class="arrow">→</span><span class="now">${to}</span></span></div>`;
/** The program moment, on the night screen: the stages done, the graph with the bonus landed, then the one title
 *  and the count of days under it, as on Welcome. cls "fx-moment" plays it once; without it the scene is at rest. */
const programMomentR1 = ({ eyebrow, seals, graph, bonus, title, stats, cls = "" }) => stage(`${confettiR1()}
  <div class="stack g12"><span class="t-overline muted">${eyebrow}</span>${seals}</div>
  <div class="momentgraph">${graph}${bonus}</div>
  <div class="stack g8 momenttitle"><h3 class="t-display">${title}</h3><span class="t-meta muted">${stats}</span></div>`, `endscene ${cls}`);
/** The sealed letter, back at action 20: the envelope the user sealed, waiting to be opened. A press on it opens it
 *  too. cls "fx-back" lands it. */
const letterBackR1 = ({ label, act = "", cls = "" }) => stage(`<div class="letterback ${cls}" role="button" tabindex="0" ${act}>${envelopeR1(label)}</div>`, "endscene letterscene mid");
/** The letter, opened: the note out of its envelope, under the day it was written and the question it answered.
 *  cls "fx-open" lets the envelope go and brings the note out of it. */
const letterOpenR1 = ({ date, title, text, privacy, cls = "" }) => stage(`<div class="stack g8"><span class="t-overline muted">${date}</span><h3 class="t-display">${title}</h3></div>
  <div class="openscene ${cls}"><div class="envelope ghostenv" aria-hidden="true"></div><div class="notecard letter read"><p>${text}</p></div></div>
  <span class="t-meta muted hrow lettermeta">${icon("lock")}${privacy}</span>`, "endscene letterscene");

/** The recommended next program: the screen's one navy anchor. It lies flat, since Start is pinned in the foot.
 *  stages: [{ label, intensity }]: the four stage lines, with the bars and no word. */
const nextPickR1 = ({ name, reason, meta, stages, cls = "" }) => `<div class="plancard nextpick ${cls}"><div class="stack g8"><span class="t-subhead">${name}</span><span class="pickreason">${reason}</span><span class="t-meta">${meta}</span></div>
  <ul class="picklist">${stages.map((s) => `<li><span>${s.label}</span>${effortBars(s.intensity)}</li>`).join("")}</ul></div>`;
/** A program the state allows that is not open yet: flat, since it cannot be pressed. */
const lockedRowR1 = ({ name, label }) => `<div class="lockedrow" aria-disabled="true"><span class="rowlock">${icon("lock")}</span><span class="grow stack g4"><span class="t-label">${name}</span><span class="t-meta">${label}</span></span></div>`;
/** Today, resting on a finished program: the Done card's shape, for the whole program. */
const finishedCardR1 = ({ program, line, stats }) => `<div class="donecard" role="status"><span class="stampring">${icon("check")}</span>
  <div class="stack g4"><span class="t-meta">${program}</span><span class="t-subhead">${line}</span></div><span class="t-meta donetitle">${stats}</span></div>`;

// ── v1 revision parts: the Me tab (2026-12-02) ───────────────────────────────
// Design §13. Paper for reading, and who this is as the screen's one navy anchor.

/** Three facts on the identity card. tiles: [{ value (html: a number in <b>, or a token and a name), label, wide }]. */
const statTilesR1 = (tiles) => `<div class="stats stats-r1">${tiles.map((t) => `<div class="stat ${t.wide ? "wide" : ""}"><span class="statval">${t.value}</span><span>${t.label}</span></div>`).join("")}</div>`;
/** Who this is: the account, the identity line ("Living together · 6 years"), the plan, and the stat tiles. */
const identityR1 = ({ account, line = "", pro = "", stats = "" }) => stage(`<div class="hrow" style="gap:14px"><span class="avatar">${icon("pair")}</span><div class="stack g4 grow"><div class="t-subhead ell">${account}</div>${line ? `<span class="t-meta">${line}</span>` : ""}</div>${pro ? `<span class="propill">${pro}</span>` : ""}</div>${stats}`, "navycard mecard");
/** Something worth knowing that is not an alarm: an email still to confirm. One line, one quiet way to act on it. */
const quietRowR1 = ({ glyph = "mail", text, link = "", act = "", done = "" }) => `<div class="quietrow"><span class="qicon">${icon(glyph)}</span><div class="stack g4 grow"><span class="t-label">${text}</span>${done ? `<span class="t-meta" role="status">${done}</span>` : link ? `<button class="link" ${act}>${link}</button>` : ""}</div></div>`;
/** Under the graph: the dashed outline, named. */
const ghostLegendR1 = (label) => `<span class="ghostlegend t-meta"><i></i>${label}</span>`;
/** What the scores say, a line each: Strongest, Where to grow, the blind spot. rows: [{ dim, label, line }]. Flat. */
const insightsR1 = (rows) => `<div class="card-flat insights">${rows.map((r) => `<div class="insight">${tokenX(r.dim, 36)}<div class="stack g4 grow"><span class="t-meta">${r.label}</span><span class="t-label">${r.line}</span></div></div>`).join("")}</div>`;
/** A setting that opens its own sheet: what it is, what it does, its value now. It presses, so it is a piece. */
const settingRowR1 = ({ label, sub = "", value = "", act = "" }) => `<button class="ledge soft option hue-gray setrow" ${act}><span class="face"><span class="stack g4 grow"><span class="t-label">${label}</span>${sub ? `<span class="t-meta">${sub}</span>` : ""}</span><span class="setval">${value}</span>${icon("chev")}</span></button>`;
/** A setting that is on or off. The switch is the control; the row is flat. `off` is when it cannot be changed here. */
const switchRowR1 = ({ label, on = false, off = false, act = "" }) => `<button class="switchrow ${off ? "inert" : ""}" role="switch" aria-checked="${on}" ${off ? 'aria-disabled="true"' : ""} ${act}><span class="t-label grow">${label}</span><span class="switch ${on ? "" : "off"}"></span></button>`;
