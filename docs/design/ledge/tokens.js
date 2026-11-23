// Tokens — the same values as the spec's tables. Edit here and the whole page follows.

// Hue families. [face, ledge, on, soft L, soft D, soft-ledge L, soft-ledge D, ink L, ink D]
const HUES = {
  indigo: ["#818CF8","#6366F1","#1E1B4B","#C7D2FE","#312E81","#A5B4FC","#3730A3","#312E81","#E0E7FF"],
  green:  ["#4ADE80","#22C55E","#052E16","#BBF7D0","#14532D","#86EFAC","#166534","#14532D","#DCFCE7"],
  red:    ["#F87171","#EF4444","#450A0A","#FECACA","#7F1D1D","#FCA5A5","#991B1B","#7F1D1D","#FEE2E2"],
  blue:   ["#60A5FA","#3B82F6","#172554","#BFDBFE","#1E3A8A","#93C5FD","#1E40AF","#1E3A8A","#DBEAFE"],
  pink:   ["#F472B6","#EC4899","#500724","#FBCFE8","#831843","#F9A8D4","#9D174D","#831843","#FCE7F3"],
  yellow: ["#FACC15","#EAB308","#422006","#FEF08A","#713F12","#FDE047","#854D0E","#713F12","#FEF9C3"],
  lime:   ["#A3E635","#84CC16","#1A2E05","#D9F99D","#365314","#BEF264","#3F6212","#365314","#ECFCCB"],
  orange: ["#FB923C","#F97316","#431407","#FED7AA","#7C2D12","#FDBA74","#9A3412","#7C2D12","#FFEDD5"],
  teal:   ["#2DD4BF","#14B8A6","#042F2E","#99F6E4","#134E4A","#5EEAD4","#115E59","#134E4A","#CCFBF1"],
};
const GRAY = {
  light: ["#F3F4F6","#D1D5DB","#111827","#F9FAFB","#E5E7EB","#111827"],
  dark:  ["#374151","#4B5563","#F3F4F6","#1F2937","#374151","#F3F4F6"],
};
const ROLES = ["face", "ledge", "on", "soft", "soft-ledge", "ink"];
const HUE_USE = {
  indigo: "Lavender. Action: primary buttons, selection, progress, today, active tab. White label, 19px",
  green: "Mint. Completion only: the done button, kept days. Navy label",
  red: "Red. Destructive buttons only. White label, 5.7:1",
  gray: "Neutral buttons, neutral cards, unselected options",
  blue: "Presence", pink: "Expression", yellow: "Initiative", lime: "Resilience", orange: "Curiosity", teal: "Reliability",
  presence: "Presence · Cyan tile, blue shape", expression: "Expression · Red tile, orange shape", initiative: "Initiative · Orange tile, red shape", resilience: "Resilience · Purple tile, hot pink shape (white glyph)", curiosity: "Curiosity · Lime tile, green shape", reliability: "Reliability · Hot pink tile, purple shape",
};

// ── Direction v2 — "Blush & navy" × "Category tiles" ───────────
// Chosen 2026-11-23 from palettes.html: option D's structure (blush paper, navy ink, one navy anchor card a
// screen) in option J's colours, every one sampled from the category-tile sheet or a shade of one. The full
// navy "night" screen is kept from the old Arcade direction, but only for the two bookends: welcome and
// program complete. Only what differs from v1 is listed here.
// Brand lavender #8E86E9 is the Personal care bottle. It carries a WHITE label (3.1:1), which passes only as large
// text, so the button label is 19px Bold (WCAG large = 18.66px bold). Small white text sits on the slab #5E52B0 (6.3:1).
// [face, ledge, on, soft L, soft D, soft-ledge L, soft-ledge D, ink L, ink D, (face D, ledge D)]
const HUES_V2 = {
  indigo: ["#8E86E9","#5E52B0","#FFFFFF","#BBCFFF","#242241","#98B0EB","#3D3A60","#443393","#E1E1FF"],
  green:  ["#06F3A6","#06B57A","#262C46","#E7F8EF","#002F1D","#BCE7CF","#044C32","#005638","#CEEDDC"],
  red:    ["#CC113A","#7B011E","#FFFFFF","#FEEFEF","#42131A","#FDCDCC","#632A30","#7B242D","#FEDBDA"],
  // "Category tiles" set. Faces are the sheet's tile colours, picked to stay apart from lavender and mint
  // (closest pair for colour-blind users: Orange / Lime at ΔE 7.9, deuteranopia). One recipe, in OKLCH:
  //   ledge — face −.17 L    on — the glyph: black #141414 on every face but Purple, which takes white
  //   soft  — L .965 C .022  soft-ledge — L .89 C .055  ink — L .40 (text on paper)
  //   dark soft / soft-ledge / ink — L .27 / .37 / .92
  presence:    ["#71E1F9","#31AAC1","#141414","#E4F8FC","#062C33","#B2E5F1","#1D464F","#0A515D","#C7ECF5"],
  expression:  ["#F91548","#A5012B","#141414","#FEEFEF","#421518","#FDCDCC","#632C2E","#7B242D","#FEDBDA"],
  initiative:  ["#FF9D01","#B87002","#141414","#FEF1E4","#392001","#F4D4B5","#5B3606","#663D03","#F8E0C9"],
  resilience:  ["#9330B1","#59006F","#FFFFFF","#FAEFFE","#341A3D","#EAD0F3","#51315B","#612E71","#F0DDF7"],
  curiosity:   ["#B0EA02","#83AF05","#141414","#F0F6E7","#1E2C00","#D2E2BB","#354711","#3B5002","#DEEACD"],
  reliability: ["#FE2494","#AE0062","#141414","#FEEFF3","#401527","#FACCDB","#602C40","#772549","#FCDAE5"],
};
const DIM_IDS = ["presence", "expression", "initiative", "resilience", "curiosity", "reliability"];
// Each dimension colour is a TILE: a ground (the face) with a shape on it (the figure). Figures are kept bright and
// saturated (Blue, Orange, Red, Hot pink, Green, Purple); the sheet's sage, maroon and brown were too muddy.
//   second / secondInk — the glyph drawn on the face: black, or white on Purple. Every pair ≥ 4.5:1.
//   figure — the colour of the shape the sheet drew on that tile. Decoration only, never type: it appears
//            on the dimension's own tile (the action-complete celebration, the foundations card).
const DIM_COLOUR = {
  presence:    { name: "Cyan",     secondName: "Black", second: "#141414", secondInk: "#141414", figure: "#373EE6", figureName: "Blue" },
  expression:  { name: "Red",      secondName: "Black", second: "#141414", secondInk: "#141414", figure: "#FF9D01", figureName: "Orange" },
  initiative:  { name: "Orange",   secondName: "Black", second: "#141414", secondInk: "#141414", figure: "#F91548", figureName: "Red" },
  resilience:  { name: "Purple",   secondName: "White", second: "#FFFFFF", secondInk: "#FFFFFF", figure: "#FE2494", figureName: "Hot pink" },
  curiosity:   { name: "Lime",     secondName: "Black", second: "#141414", secondInk: "#141414", figure: "#009D00", figureName: "Green" },
  reliability: { name: "Hot pink", secondName: "Black", second: "#141414", secondInk: "#141414", figure: "#9330B1", figureName: "Purple" },
};
// The brand micro-palette: five colours and white. Everything that is not a dimension is one of these.
// [name, light, dark, role]
const BRAND_V2 = [
  ["Navy", "#262C46", "#262C46", "Ink, the anchor card, the night screen (welcome, program complete)."],
  ["Lavender", "#8E86E9", "#8E86E9", "Act, chosen for you, today. White label, 19px Bold."],
  ["Periwinkle", "#BBCFFF", "#242241", "Lavender's wash: lowest scores, the streak."],
  ["Mint", "#06F3A6", "#06F3A6", "Done: kept days and the done button only."],
  ["Blush", "#FEF5F7", "#0C0F1A", "Paper: every reading screen."],
];
// The table: blush paper with true-white cards and navy ink. Dark flips to a navy-black paper.
const GRAY_V2 = {
  light: ["#FFFFFF","#E3D0D5","#262C46","#FFFFFF","#E3D0D5","#262C46"],
  dark:  ["#2D3245","#191D2D","#F8F1F3","#191D2D","#2D3245","#F8F1F3"],
};
// [name, light, dark, use, css vars]
const NEUTRALS_V2 = [
  ["canvas", "#FEF5F7", "#0C0F1A", "paper: blush", ["canvas"]],
  ["canvas-subtle", "#F6EAED", "#131624", "recessed areas, skeletons", ["canvas-subtle"]],
  ["card", "#FFFFFF", "#191D2D", "cards and pieces on the paper", ["card", "surface"]],
  ["card-ledge", "#E3D0D5", "#2D3245", "neutral slab and piece outline", ["card-ledge"]],
  ["content", "#262C46", "#F8F1F3", "text: navy", ["content"]],
  ["muted", "#575D72", "#ABB0C5", "secondary text", ["muted"]],
  ["border / track", "#F0E4E7", "#262A3C", "dividers, empty tiles, bar tracks", ["border", "track"]],
  ["border-strong", "#D8C5CA", "#3C4155", "unselected radio ring, path line", ["border-strong"]],
  ["accent", "#443393", "#B7B5FC", "lavender text: links, start here", ["accent"]],
  ["accent-soft", "#E8EEFE", "#302D55", "lavender wash", ["accent-soft"]],
  ["stage", "#262C46", "#262C46", "navy: the anchor card and the night screen", ["stage", "navy"]],
  ["stage-2", "#343B58", "#343B58", "raised things on navy", ["stage-2"]],
  ["stage-muted", "#BBCFFF", "#BBCFFF", "secondary text on navy (8.8:1)", ["stage-muted"]],
  ["stage-track", "#49516F", "#49516F", "bar tracks and empty tiles on navy", ["stage-track"]],
  ["success", "#056643", "#61ECAE", "done text", ["success"]],
  ["success-soft", "#D2FAE4", "#083724", "done wash", ["success-soft"]],
  ["danger", "#CC113A", "#F8767C", "validation text", ["danger"]],
];
const isV2 = () => document.body.dataset.dir === "v2";
const neutrals = () => (isV2() ? NEUTRALS_V2 : NEUTRALS);

/** Roles for one hue in one scheme → { face, ledge, on, soft, "soft-ledge", ink } */
function hueRoles(hue, scheme, v2 = isV2()) {
  if (hue === "gray") { const g = v2 ? GRAY_V2 : GRAY; return Object.fromEntries(ROLES.map((r, i) => [r, g[scheme][i]])); }
  const v = (v2 && HUES_V2[hue]) || HUES[hue];
  const vals = scheme === "light" ? [v[0], v[1], v[2], v[3], v[5], v[7]] : [v[9] ?? v[0], v[10] ?? v[1], v[2], v[4], v[6], v[8]];
  return Object.fromEntries(ROLES.map((r, i) => [r, vals[i]]));
}
const ALL_HUES_V1 = [...Object.keys(HUES).slice(0, 3), "gray", ...Object.keys(HUES).slice(3)];
const allHues = () => (isV2() ? ["indigo", "green", "red", "gray", ...DIM_IDS] : ALL_HUES_V1);

const NEUTRALS = [
  ["canvas", "#FFFFFF", "#030712", "screen background"],
  ["canvas-subtle", "#F3F4F6", "#111827", "recessed areas"],
  ["card", "#F9FAFB", "#1F2937", "neutral face, fields"],
  ["card-ledge", "#E5E7EB", "#374151", "neutral slab, card border"],
  ["content", "#111827", "#F3F4F6", "text"],
  ["muted", "#4B5563", "#9CA3AF", "secondary text"],
  ["border / track", "#E5E7EB", "#374151", "dividers, progress track"],
  ["border-strong", "#D1D5DB", "#4B5563", "unselected radio ring"],
  ["accent", "#4F46E5", "#A5B4FC", "indigo text: links, streak"],
  ["accent-soft", "#E0E7FF", "#312E81", "indigo wash"],
  ["success", "#15803D", "#4ADE80", "done text"],
  ["success-soft", "#DCFCE7", "#14532D", "done wash"],
  ["danger", "#DC2626", "#F87171", "validation text"],
];

const TYPE = [
  ["display", "t-display", "36 / 40 · Bold · −0.5", "Here's what we found"],
  ["heading", "t-heading", "24 / 30 · Bold", "Phone-free first 10 minutes"],
  ["subhead", "t-subhead", "20 / 26 · SemiBold", "Presence as a default"],
  ["numeral", "t-numeral", "64 / 68 · Black · −1", "07"],
  ["body", "t-body", "16 / 24 · Regular", "Be in the room together before you are anywhere else."],
  ["label", "t-label", "16 / 22 · Medium", "Living together"],
  ["caption", "t-caption", "14 / 20 · Regular", "Billed through the App Store."],
  ["overline", "t-overline", "12 / 16 · SemiBold · caps +0.8", "Your scores"],
  ["statusBadge", "t-badge", "12 / 16 · Bold · caps +0.8", "Best match"],
  ["ledgerNumber", "t-ledger", "14 / 20 · SemiBold · tabular", "42 / 100"],
  ["button", "t-button", "16 / 20 · Bold · caps +1.6", "Continue"],
];

// v2 type changes: sentence-case labels, a heavier display, an 18px sentence-case button.
const TYPE_V2 = { display: "40 / 44 · ExtraBold · −1", heading: "24 / 30 · ExtraBold · −0.3", overline: "14 / 20 · SemiBold · sentence case", button: "19 / 24 · Bold · sentence case", numeral: "64 / 64 · Black · −2 · the day number on Today" };

const DIMS = [
  { id: "presence", name: "Presence", hue: "blue", icon: "leaf", score: 42 },
  { id: "expression", name: "Expression", hue: "pink", icon: "heart", score: 68 },
  { id: "initiative", name: "Initiative", hue: "yellow", icon: "zap", score: 55 },
  { id: "resilience", name: "Resilience", hue: "lime", icon: "shield", score: 71 },
  { id: "curiosity", name: "Curiosity", hue: "orange", icon: "compass", score: 38 },
  { id: "reliability", name: "Reliability", hue: "teal", icon: "anchor", score: 60 },
];
DIMS.forEach((d) => (d.v1hue = d.hue));
const dimById = (id) => DIMS.find((d) => d.id === id);

// WCAG contrast
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Inject the hue variables (and, in v2, the neutrals) for the current direction. Re-run on toggle.
function applyTokens() {
  DIMS.forEach((d) => (d.hue = isV2() ? d.id : d.v1hue)); // v2 dimensions own their families
  let css = "";
  for (const [scheme, sel] of [["light", "body"], ["dark", 'body[data-theme="dark"]']]) {
    css += sel + "{";
    for (const h of allHues()) for (const [r, v] of Object.entries(hueRoles(h, scheme))) css += `--${h}-${r}:${v};`;
    if (isV2()) for (const [, l, d, , vars] of NEUTRALS_V2) for (const v of vars) css += `--${v}:${scheme === "light" ? l : d};`;
    css += "}";
  }
  for (const h of allHues()) css += `.hue-${h}{` + ROLES.map((r) => `--${r}:var(--${h}-${r});`).join("") + "}";
  // On navy, a face that would vanish lifts to its dark-scheme face (none do; tokens on navy wear a rim instead).
  if (isV2()) for (const id of DIM_IDS) if (HUES_V2[id][9]) css += `.stage{--${id}-face:${HUES_V2[id][9]};}`;
  // .dim-* — a dimension's colours for tokens, bars and labels (shared with palettes.html).
  for (const d of DIMS) css += `.dim-${d.id}{--d-face:var(--${d.hue}-face);--d-tint:var(--${d.hue}-soft);--d-edge:var(--${d.hue}-soft-ledge);--d-ink:var(--${d.hue}-ink);--d-glyph:var(--${d.hue}-on);${isV2() && DIM_COLOUR[d.id] ? `--d-second:${DIM_COLOUR[d.id].second};--d-second-ink:${DIM_COLOUR[d.id].secondInk};--d-figure:${DIM_COLOUR[d.id].figure};--d-ledge:var(--${d.hue}-ledge);` : ""}}`;
  let el = document.getElementById("tokens-css");
  if (!el) el = document.head.appendChild(Object.assign(document.createElement("style"), { id: "tokens-css" }));
  el.textContent = css;
}
