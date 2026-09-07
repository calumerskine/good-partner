---
name: design-system
description: The editorial design system — ink on warm paper, the three type roles, colour tokens, the 8px grid, RulerProgress, celebration motion, and CMS-driven visualStyle. Read before writing or restyling any UI.
---

# Design System

Editorial, not app-chrome: **ink on warm paper**, separated by hairline rules rather than
drop shadows. `src/global.css` is the source of truth for anything rendered with a
`className`; `src/theme/index.ts` mirrors the same hexes for APIs that can't take a class
(Skia, lucide, `ActivityIndicator`, the ruler ticks). **Edit both together** — and that is no
longer only a convention: `theme/tokens.check.mjs` asserts every hex in `Colors` against the
matching `--color-*`, and that every light token has a `-dark` counterpart. It was written
after finding the spider graph drawing itself in its own hardcoded `#1C1917`, a shade off the
real content ink.

**Three type roles, never mixed within a role** (`ThemedText` variants):
- `font-editorial` (Instrument Serif) — the words a person *feels*: the action's name, the
  day numeral, a celebration. Single weight, ~20px and up; it has no bold and thins out small.
  → `displaySerif` / `headingSerif` / `subheadSerif` / `numeralSerif`
- `font-gabarito` — everything a person reads or operates.
  → `bodySans` / `captionSans` / `labelSans` / `button`, plus `headingSans` for the CMS's
  serif-vs-sans override (deliberately a step *below* `headingSerif`: bold sans at 34px shouts)
- `font-space-mono` — everything a person *counts*: day numbers, durations, status tags.
  → `labelMono` / `statusBadge` / `ledgerNumber`

That list is the whole vocabulary. A second, older scale (`subtitle`, `cardTitle`, `small`,
`smallBold`, `eyebrow`, `title`, `link`, `code`) ran alongside it until 2026-07-30 and is
**deleted** — every screen but Today was still on it, which is why the app read as two
different products. Don't reintroduce a variant; if a size is missing, the question is
usually which of the three roles the text belongs to.

**Colour.** Neutrals are one warm family; **indigo (`accent`) is the only cool note** and is
reserved for progress and status. The primary CTA is ink (`primary`), never the accent — the
two must not compete. `success` is completion only, so "done" never reads as "in progress".
`danger` is validation errors only, and is the system's one red — a raw `text-red-500` has no
dark pair and no checked contrast, so there is a token instead.
Both accents have checked light/dark pairs at AA; the brand `#4F46E5` is only 3.2:1 on the
dark canvas, which is why `accent-dark` is lifted rather than reused.

**8px grid** (`--spacing-*` / `Spacing`) and near-square radii (`rounded-sm` / `rounded-card`
/ `rounded-pill`).

**Pages are ruled blocks, not stacks of cards** — `<Section label>` (hairline rule + mono
eyebrow) is the sectioning device, and `Surface` is the exception for when the job is to
compare several things as discrete objects (the results step's program cards). Selection is
marked by a **border going to ink**, never by a tint: a fill on warm paper is a shade off the
canvas, which is what the quiz options used to do.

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
(accent / card tint / serif-vs-sans heading), `progressStyle` on `todayPage`, and
`config.badgeStyles` mapping tag values to badge tone and shape. Everything routes through
`src/utils/theme/visual-style.ts`, which resolves a **fixed named vocabulary** — never raw
hex, because a hand-typed colour has no dark-mode counterpart and nothing stops it landing at
1.8:1. Unknown values fall back to the house style rather than rendering `text-undefined`;
that is the trust boundary, and it is covered by `visual-style.check.mjs`. Adding an option in
the Studio means adding it here too, or it silently does nothing.

