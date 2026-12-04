// v1 revision lab, the paywall and the sealed letter: design §11 and the owner's docs/product/specs/paywall-and-pricing.md
// on screen. TEMPORARY, and it goes with the lab (see v1-revision-lab.js). It is the lab's third slice in its own
// file: the lab calls R1_OFFER once with the helpers the halves share, and gets back the two full screens. They are
// drawn over the Today user (`s`), whose routing, purchases and stills stay in v1-revision-lab.js.
//
// As everywhere in the lab, no line of copy is typed here: it is `R.paywall`, from the CMS. Which variant a showing
// is, and which blocks it carries, are LOOP's (paywallVariant, paywallBlocks). Two things are written here because
// the app gets them from somewhere the lab cannot reach: STORE, the prices the store would return, and QUOTES,
// stand-ins for beta feedback that does not exist yet. Both are marked as stand-ins wherever they show.

function R1_OFFER(K) {
const { R, L, fmt, act, esc, mainBtn, ctaBtn, linkBtn, tag, programOf, entitlementsOf, scoredDims, nextList } = K;
const P = R.paywall, B = P.body, V = P.variants, SL = P.sealedLetter;
const F = { paywall: "components/paywall/paywall-screen.tsx", letter: "components/paywall/sealed-letter.tsx (new)" };
const nameOf = (id) => R.dimensions.find((d) => d.id === id).name;

// Prices are never in the app or the CMS: copy carries a token and the store fills it with its own localised
// string (design §11.2). These are the paywall doc's figures, standing in for the store.
const STORE = { launch: "$34.99", standard: "$49.99", oneShot: "$14.99", upgrade: "$35" };
// The quotes block renders only while the CMS list holds real ones, and it holds none. These two cannot be
// mistaken for a testimonial: they are here so the block's place and weight can be judged.
const QUOTES = [
  { quote: "A real beta tester’s words go here, with their consent.", attribution: "First name, how long together" },
  { quote: "A second one, from someone who did the program on their own.", attribution: "First name, their situation" },
];

/** After a finished program: the one recommended next, and its one reason (data-model §4.6, on today's scores). The
 *  same ranking as the next-program screen, in the state the user was last in: there is no check-in here. */
function nextProgram(s, scores) {
  const { ranked } = nextList(s, scores);
  return ranked[0] ? { program: ranked[0], reason: L.programReason({ program: ranked[0], state: s.rel, ranked, scores, copy: R.today.programScreen, nameOf }) } : null;
}

function paywall(s, d) {
  const u = s.ui, variant = u.variant, v = V[variant], e = entitlementsOf(s);
  const quotes = s.offer.quotes ? QUOTES : B.quotes ?? [];
  const blocks = L.paywallBlocks({ variant, launch: s.launch, offering: s.offer, quotes, holdsOneShot: (e.programs ?? []).includes(s.programId) });
  const credit = blocks.pricing === "upgrade", active = V[s.launch ? "launch" : "standard"]; // the offering in force lends its badge and note
  const prices = { annual: STORE[s.launch ? "launch" : "standard"], standardAnnual: STORE.standard, oneShot: STORE.oneShot, upgradePrice: STORE.upgrade };
  const fill = (tpl) => fmt(tpl, prices), figure = (tpl) => fmt(tpl, Object.fromEntries(Object.entries(prices).map(([k, p]) => [k, `<b>${p}</b>`])));
  const stage = Math.max(2, Math.min(4, Math.ceil((s.run.completions.length + 1) / 5)));
  const next = variant === "upgrade" ? nextProgram(s, d.scores) : null;

  const about = variant === "return" ? baselineR1({ eyebrow: programOf(s).name, title: v.baselineTitle, body: v.baselineBody, graph: spiderR1(scoredDims(d.scores), { size: 84, labels: false }) })
    : variant === "upgrade" ? (next ? programChipR1({ name: next.program.name, line: next.reason }) : "")
    // One action into stage 1, "Stage 2 of 4 is ready" is not yet true: the soft offer has a line of its own.
    : programChipR1({ name: programOf(s).name, line: variant === "soft" ? B.programChipSoft : fmt(B.programChip, { n: stage }), stage });
  const bullets = variant === "upgrade" ? [V.upgrade.firstBullet, ...B.bullets.slice(1)] : B.bullets;
  const plan = credit ? planCardR1({ badge: B.popularBadge, price: figure(v.price), note: fill(v.priceNote), bullets })
    : planCardR1({ badge: active.badge ?? B.popularBadge, price: figure(B.annualPrice), note: fill(active.priceNote), bullets });
  const oneShot = variant === "upgrade" ? (next ? oneShotR1({ label: fill(v.oneShot), act: act("buy", "oneshot") }) : "") : oneShotR1({ label: fill(B.oneShot), note: B.oneShotNote, act: act("buy", "oneshot") });
  const proof = blocks.quotes ? `<div class="stack g12">${quotes.map(quoteR1).join("")}${s.offer.quotes ? `<div class="stubnote">${tag("stub")}<span>Placeholders, so the block can be judged. It stays hidden until the CMS holds real quotes.</span></div>` : ""}</div>` : "";
  const other = blocks.otherOptions ? `<div class="r1links">${linkBtn(B.otherOptions, act("otherOptions"))}</div>` : "";

  return { file: F.paywall, cls: `full ${u.fx === "screen" ? "fx-screen" : ""}`,
    body: `${closeTopR1(act("closeOffer"))}${offerHeadR1(v.headline, v.subhead ?? "", fmt(v.line ?? "", { n: stage }))}${about}${blocks.mathsBox ? mathsBoxR1(fill(v.mathsBox)) : ""}
      ${plan}${oneShot}${proof}${other}${legalRowR1([R.paywall.legal.restore, R.paywall.legal.terms, R.paywall.legal.privacy])}`,
    foot: `${mainBtn(credit ? fill(v.cta) : B.cta, act("buy", "premium"))}${buyCaptionR1([credit ? "" : fill(B.annualPrice), ...B.reassurance])}
      ${blocks.dismiss ? `<div class="r1links">${linkBtn(v.dismiss, act("closeOffer"))}</div>` : ""}` };
}

function letter(s) {
  const u = s.ui, text = s.letter.text;
  // Sealed: the envelope alone, then Today. A press anywhere goes on at once.
  if (u.screen === "sealed") return { file: F.letter, cls: "full bare", mid: true, foot: "",
    body: `<div ${act("letterDone")}>${envelopeR1(SL.envelope, { cls: u.fx === "seal" ? "fx-seal" : "", note: esc(text) })}</div>` };
  return { file: F.letter, cls: `full ${u.fx === "screen" ? "fx-screen" : ""}`,
    body: `${stepHeadR1(SL.title, SL.body)}${noteCardR1({ id: "letterfield", value: esc(text), limit: SL.limit, label: SL.title })}${letterMetaR1({ privacy: SL.privacy, count: `${text.length} / ${SL.limit}`, id: "lettercount" })}`,
    foot: `${ctaBtn(SL.cta, act("seal"), L.letterOk(text, SL.limit))}<div class="r1links">${linkBtn(SL.skip, act("skipLetter"))}</div>` };
}

const screen = (s, d) => (s.ui.screen === "paywall" ? paywall(s, d) : letter(s));
/** The screen in words, for a note pinned to the live phone. */
const idOf = (s) => (s.ui.screen === "paywall" ? `paywall (${s.ui.variant})` : s.ui.screen === "sealed" ? "sealed letter · sealed" : "sealed letter");

return { screen, idOf, nextProgram, STORE, limit: SL.limit };
}
