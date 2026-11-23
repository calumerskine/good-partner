# Motion

How the app answers the user: presses, screen changes, arrivals, celebrations, timings and haptics. Every value
is a starting range to tune on a device.

## Read order

| # | File | Holds | Read it when |
| --- | --- | --- | --- |
| 1 | `feel-profile.md` | The anchor, four feel words, two signatures, UI presence, the T0–T4 intensity ladder, budgets, sound, Reduce Motion and haptics policy | Settling "should this move more?" |
| 2 | `effects-catalog.md` | Duration, curve, spring, stagger and haptic tokens; the `Motion` constant; every named effect with its timeline, haptic, skip and Reduce Motion form; the screen-transition map | Building anything that moves. Cite effects by name |
| 3 | `flows/onboarding.md` | Beat sheets from welcome to the first Today, plus the paywall | Building the wizard and step shell |
| 4 | `flows/today.md` | The daily loop: nine states, deal, flip, mark as done, kept-day sheet, resume, day rollover | Building Today and the celebration host |
| 5 | `flows/celebrations-profile.md` | Week and program complete, chaining, the arrival guard, Profile entry | Building the celebrations and Profile |

`../effects.html` plays each effect at its timing, with replay and a Reduce Motion toggle.

## Rules across the flows

- Welcome: a drifting glow plus a come-and-go field of faint shapes (`welcome-ambient`). The only loop besides the skeleton.
- Results: a scores step, then a program step.
- Day 1 is dealt on the bridge with `deal-in`; "Commit to day 1" stores `lastDealtDay = 1`. Today's first open shows the card in place with `content-rise`, never dealt twice.
- Celebrations cover the tab bar: a root `Stack`, the celebration a `transparentModal` with `animation: "none"`. Reanimated draws the fades.
- The streak piece and today's tile are static.
- A dimmed Continue still presses and runs validation.
- Arrival guard: 150 ms on a chained week, 400 ms on the finale. The finale's CTA appears at 1240 ms.
- One completion's events play in rank order: action, week, program. Day 20 enqueues only `program_complete`.

## Open questions

| # | Question | Default |
| --- | --- | --- |
| 1 | Lowest supported device? Sets confetti count, the 34-shape welcome field and the glow | 2019-class iPhone, mid-range Android |
| 2 | Welcome tempo: Slow 12 s, Medium 8 s or Quick 5 s? | Medium |
| 3 | An in-app haptics switch beyond the OS setting? | None |
| 4 | Streak milestone celebrations (7 / 30 / 100)? | Never |
| 5 | No UI sound? | No sound |
| 6 | Where do "Finish the quiz" (Today, no program) and "Take the quiz" (Profile, no scores) lead? | Button shown, destination open |
| 7 | Does day 20 get a reflection? | No; follows the trigger |
| 8 | After the finale, which program do Today and Profile read? | Lifetime stats on Profile; Today reads the completed program |
| 9 | Where do "now" scores come from for the spider's baseline → now? | Plain `spider-draw` |
| 10 | Does the splash logo sit where the 216 px welcome logo sits? | Yes |
