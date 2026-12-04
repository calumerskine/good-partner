---
name: design-system
description: The design system — system-font type scale, colour tokens, the card style, the 8px grid and 20px gutter, pinned CTAs, RulerProgress, celebration motion, and CMS-driven visualStyle. Read before writing or restyling any UI.
---

# Design System

Clean and modern: warm neutral canvas, hairline rules rather than drop shadows, 12px-rounded
controls. `src/global.css` is the source of truth for anything rendered with a
`className`; `src/theme/index.ts` mirrors the same hexes for APIs that can't take a class
(Skia, lucide, `ActivityIndicator`, the ruler ticks). **Edit both together** — and that is no
longer only a convention: `theme/tokens.check.mjs` asserts every hex in `Colors` against the
matching `--color-*`, and that every light token has a `-dark` counterpart. It was written
after finding the spider graph drawing itself in its own hardcoded `#1C1917`, a shade off the
real content ink.

**One typeface: the system font** (SF Pro on iOS, Roboto on Android). No font files are
bundled and no `font-*` family class exists — hierarchy is size and weight alone, set by the
`ThemedText` variants:
- Headings — `display` / `heading` / `subhead` / `numeral`: bold, negative letter-spacing
  that grows with size.
- Body — `body` / `caption` (1.5 line height) and `label` (semibold, for a name or a
  control's label).
- Small labels — `overline` / `statusBadge`: uppercase with slight positive tracking.
  `ledgerNumber` uses tabular figures so a column of days aligns.
- `button` — bold, sentence case.

That list is the whole vocabulary. Replaced the Instrument Serif / Gabarito / Space Mono
three-role system on 2026-09-26. Don't reintroduce a variant or a custom face; if a size is
missing, the question is usually which role the text belongs to.

**Colour.** Neutrals are one warm family; **indigo (`accent`) is the only cool note** and is
reserved for progress, status and selection. The primary CTA is ink (`primary`), never the accent — the
two must not compete. `success` is completion only, so "done" never reads as "in progress".
`danger` is validation errors only, and is the system's one red — a raw `text-red-500` has no
dark pair and no checked contrast, so there is a token instead.
Both accents have checked light/dark pairs at AA; the brand `#4F46E5` is only 3.2:1 on the
dark canvas, which is why `accent-dark` is lifted rather than reused.

**Spacing.** Vertical gaps sit on the **8px grid** (`--spacing-*` / `Spacing`: 8, 16, 24,
32). Every screen gets a **20px horizontal gutter** from `Screen` (`ScreenGutter`) — don't
pass `x` unless a screen genuinely needs something else.

**Pinned CTAs.** A screen's main action goes in `Screen`'s `footer` prop, which pins it
below the scrolling content at the gutter and clear of the home indicator. `ScreenShell`,
the paywall, celebrations, `StateView` and Today all route through it. One exception, from the
v1 revision (lab feedback round 3): Today's **Done** state pins nothing. Its buttons follow the
score in the scrolling page, so they never cover it, and one line for tomorrow closes the page.

**Controls.** Buttons are full width, 52px tall, `rounded-card` (12px), bold centred label.
Anything you choose or type into — quiz options, paywall plans, `Surface`, text fields —
uses `cardClasses(active)` from `components/ui/card.ts`: 12px radius, 16px padding,
`bg-card` (`#F9F9F9`) and a 1px border. Selected/focused takes the border to **2px accent**
(padding drops 1px so nothing shifts).

**Pages are ruled blocks, not stacks of cards** — `<Section label>` (hairline rule +
overline) is the sectioning device, and `Surface` is the exception for when the job is to
compare several things as discrete objects (the results step's program cards).

**The signature is `RulerProgress`** — one tick per day, past days in ink, today in the
accent, week ends taller. A percentage bar answers "how much is left"; this answers "which
days you kept", which is the actual subject. Tick state is pure and covered by
`ruler-ticks.check.mjs`.

**Celebration motion escalates with the tier, one gesture at a time:** completing an action
grows one tick, finishing a week flares its five ticks in sequence, finishing a program draws
every tick on the ruler. The program tier also washes the screen in the accent gradient — the
single sanctioned break from ink-on-paper restraint, earned by being rare by construction (it
fires once per program, not once per day).

**CMS-driven styling.** Sanity can override the look per item — `visualStyle` on an action
(accent / card tint), `progressStyle` on `todayPage`, and
`config.badgeStyles` mapping tag values to badge tone and shape. Everything routes through
`src/utils/theme/visual-style.ts`, which resolves a **fixed named vocabulary** — never raw
hex, because a hand-typed colour has no dark-mode counterpart and nothing stops it landing at
1.8:1. Unknown values fall back to the house style rather than rendering `text-undefined`;
that is the trust boundary, and it is covered by `visual-style.check.mjs`. Adding an option in
the Studio means adding it here too, or it silently does nothing.

