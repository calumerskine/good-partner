# Motion alternatives: deal, commit, celebrate, scene transitions

**Date:** 2026-11-23 · **Status:** drafts for review. Playable in a browser; nothing felt on a device.
**Why:** the first feel pass (`../effects-catalog.md`) staged the once-a-day moments as UI arrivals
("celebrate is quite bland", "deal-in looks like an old flash website", "transitions are a bit basic").
These three directions stage them as a game's scenes and objects instead. Each has a bold and a restrained
variant of all four items, a click-through of the transitions, and a spec.

| Direction | Page | Spec | The world | Its own pick |
| --- | --- | --- | --- | --- |
| **A · The Table** | `../../alt/table.html` | `table.md` | One tabletop seen from above. Screens are regions; transitions are camera pans, pushes and pulls; the card, the deck, the week track travel between regions. Camera distance is the rank of the moment: a day leans in, a week drops to the board, a program pulls out to night | Deal from the stack on day 1 and week starts, drawn from the top otherwise · press-and-stamp daily, hold-and-slam on week boundaries · the cascade in week one, the keepsake after |
| **B · Toybox** | `../../alt/toybox.html` | `toybox.md` | Every piece is a toy with a weight class. Screens are play trays: pieces crouch, hop off, the next tray drops in and bounces. Chrome stays put and wobbles from landings | Toaster on the bridge, drop daily · plunger (hold to charge, tap works) · piñata, stepping down to a smaller "plink" after day 5 · tray hop for onboarding, a sideways slide for tabs |
| **C · Diorama** | `../../alt/diorama.html` | `diorama.md` | Each screen is a pop-up set of flat layers in depth. Layers stand up from flat, fold like origami, turn like pages. One thread: the day is dealt as a card, folded into the kept tile, unfolded again as the celebration | Lift forward daily, stand-up on each week's first deal · fold and drop (stamp as Android fallback) · pop-up page · page turn, turntable tabs |

## What all three agreed on, independently

- **Vary by rarity, not just by tier.** Every direction plays its bold version on firsts and week boundaries and
  a lighter one on ordinary days. That answers "will this be tiresome by day 15".
- **Objects persist across scenes.** The card is the same object on the bridge, on Today and in the
  celebration; the tile it becomes is the one on the week track.
- **Neighbours react.** A landing nudges the masthead and week track; nothing on screen is inert.
- **Hit-stop on contact** (40–80 ms) for the commit, the one moment that changes the record.

## Recommendation (lead, reversible)

**A · The Table as the world, with B's weight.** The Table is the only direction whose staging *is* the
product's fiction (dealt a card, play it, it becomes a kept tile on a 4×5 board), so its scenes explain the
app instead of decorating it, and its camera grammar gives every screen change a reason. Take Toybox's
weight classes, squash and landing ripples as the material the Table's pieces are made of, and its piñata of
figure shapes for the week celebration. Keep Diorama's **fold (card → tile)** as a candidate for the commit if
the Table's stamp feels flat on device. Diorama on its own is the warmest of the three but leans on 3D
rotation, which is the riskiest on Android and for text legibility mid-motion.

Main cost to flag: the Table's camera moves and Diorama's turntable both want **one stage screen with its
own scene graph** (or a custom navigator) rather than expo-router's native tabs and stack. That is a
structural decision for the port plan, not a styling one.

## Not verified

Real devices, real haptics (shown as diamond markers), Reanimated or Skia performance, VoiceOver, a real
finger on the hold-to-commit. Each page was rendered and clicked through in headless Chrome with no console
errors and no `undefined`/`NaN`.
