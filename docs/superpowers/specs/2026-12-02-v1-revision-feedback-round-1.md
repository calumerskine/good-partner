---
name: v1-revision-feedback-round-1
description: Round 1 of notes pinned to the v1 revision lab (pulled 2026-12-02). One thread, from Calum, on Welcome's decoration. Read when resolving thread c_11fb9373a7 or changing the Welcome screen's art.
---

# v1 revision lab: feedback round 1

Pulled 2026-12-02 08:06 UTC (`docs/lab-feedback/v1-revision/digest.md`). One thread, no sign-offs.

| Id | Section | The note, in short | Kind | Decision | Lands in |
| --- | --- | --- | --- | --- | --- |
| `c_11fb9373a7` | Play it, `onboarding · welcome` | Calum: the floating icons are not great, but something should decorate the screen | Look | Proposal, built: the drifting glyphs are replaced by a ring of the six dimension tokens around the logo | `welcomeRingR1` in `parts.js`, `.wring` in `ledge.css`, design §7 step 1 |

## 1. Welcome: the ring

The note is Calum's, so it is input and not a product decision. It is a matter of look, which is his
to steer, and it does not touch a Resolved item: Valentin's item 27 asks that Welcome show the six
dimension symbols, and it still does.

**Before.** Six bare glyphs drifted across the night ground on a loop, at different sizes and
opacities. They read as debris: nothing tied them to each other or to the logo, and the loop never
settled.

**After.**

- The logo stands where it did. Around it is the hexagon of the profile graph, as a thin line, with
  the six dimension tokens (the coloured coins used on the intro and Results) on its six points, in
  the graph's own order.
- On arrival the hexagon draws once and the tokens drop onto their points one after another, about
  a second in all. Then the screen is still. Welcome is no longer a screen that loops.
- With Reduce Motion the ring and tokens are simply there.
- The first thing a new user sees is now the same figure they get back on Results, empty.

`wfield` in `parts.js` lost its `glyph` kind, which nothing else used.

## Conflicts

None. Design §7 step 1 said the glyphs drift and that Welcome is "the one screen allowed to loop";
that line is rewritten to match. Raised with Valentin in the lab's "For Valentin" section under
"decide by looking".

## Signed off

No section is signed off, so nothing needs signing again.

## Status

Built on `feat/v1-revision` with slice 3. **The thread stays open** until the lab is deployed; then:

`node design-gp/scripts/feedback.mjs resolve v1-revision c_11fb9373a7 --note "The drifting symbols are gone. The six dimensions now sit on the six points of the graph, around the logo, and arrive once." --ref "round 1 §1"`
