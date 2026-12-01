# The Good Partner — Paywall & pricing: decisions and rationale

Nov 30, 2026 · @Valentin

## Purpose

This doc locks in the validated paywall and pricing decisions and goes with the tgp_paywalls.html mockup (4 screens). It is the reference for the next build.

Quoted copy is final and should be implemented as written. Anything marked "to verify" or "to decide" must not ship without a decision.

## Core principle

The annual subscription is the primary model; the one-shot exists as an entry door and is never presented as its equal.

- **Why subscription**: the app is built as a habit, not a cure. The spider graph evolving across programs, the transition logic and the end-of-program check-in only pay off over time.

- **Why keep the one-shot**: a cure can turn into a habit. A user who finishes a program as a one-shot becomes a qualified lead for the subscription, with proof from experience.

- **No-confusion rule**: the two options are never equivalent. The one-shot is functionally weaker (no transition logic, no continuous spider graph) and visually secondary (plain text under the main card).

- **Paywall placement**: at the end of stage 1 (actions 1 to 5), when momentum peaks: it shows when Today would open action 6. Unlocked by stage, not by days, since days off and "One more today" change how long stage 1 takes. Quiz, results and stage 1 stay free and frictionless.

## Pricing structure

Four offers, only one pushed: the annual plan, at \$34.99 during launch, then \$49.99.

| Offer                  | Price                                        | Unlocks                   | Presentation                                                          |
|------------------------|----------------------------------------------|---------------------------|-----------------------------------------------------------------------|
| Annual — launch        | \$34.99 / year                               | Everything (see gating)   | Primary option, "Early access pricing" badge                          |
| Annual — standard      | \$49.99 / year (≈ \$4.17 / month)            | Everything (see gating)   | Primary option                                                        |
| One-shot               | \$14.99 per program                          | Stages 2–4 of one program | Secondary option, plain text; can be bought again for another program |
| Upgrade after one-shot | \$35 (\$14.99 credited), then \$49.99 / year | Everything                | Screen 4 only                                                         |
| Monthly                | To set                                       | Everything                | Hidden behind "See other options"                                     |

- **Launch price**: for the first 500 users or the first 3 months (criterion to decide). No strikethrough price: we announce the upcoming increase instead.

- **One-shot credit**: a one-shot user who upgrades pays \$49.99 in total, same as a direct subscriber. Charging \$49.99 on top would feel like a penalty and make the "\$35 more" copy false.

- **No visible monthly plan**: a program lasts 4 weeks, so every monthly renewal is a natural exit point.

- **Price guardrails**: don't go below \$39.99 / year as the standard price (it signals doubt about the value). At \$14.99, two one-shots already cost \$30, so the annual plan becomes the obvious pick by the second program.

- **Benchmarks** (rough, to re-check): Paired ~\$99 / year, Lasting ~\$79 / year, Headspace ~\$70 / year. TGP sits below them, on a narrower problem.

## Feature gating

Free shows the value, one-shot confirms it on one program, the subscription makes it continuous.

| Feature                                    | Free                      | One-shot                    | Subscriber    |
|--------------------------------------------|---------------------------|-----------------------------|---------------|
| Quiz + results                             | Yes                       | Yes                         | Yes           |
| Initial spider graph                       | Yes                       | Yes                         | Yes           |
| Stage 1 of the chosen program              | Yes                       | Yes                         | Yes           |
| Stages 2–4 teaser (themes visible, locked) | Yes                       | —                           | —             |
| Stages 2–4                                 | No                        | Yes, 1 program              | Yes, all      |
| Evolving spider graph                      | During stage 1, then held | Snapshot after this program | Continuous    |
| Transition logic + check-in                | No                        | No                          | Yes           |
| Access to all 8 programs                   | No                        | No                          | Yes           |
| Recommended next program                   | No                        | Yes, as an upsell           | Yes, included |
| Program switching                          | No                        | No                          | Yes           |
| Notifications                              | During stage 1            | Yes                         | Yes           |

Transition logic is the strongest reason to subscribe and the hardest to grasp before you need it. The paywall makes it tangible through the "Personalized next program after each completion" bullet.

## Paywall anatomy

The base screen stacks seven blocks, from most emotional to most discreet; the variants (next section) only change a few of them.

| \#  | Block              | Validated copy                                                                     | Role                                                          |
|-----|--------------------|------------------------------------------------------------------------------------|---------------------------------------------------------------|
| 1   | Headline           | "You've already started becoming a better partner." / "Keep going."                | Anchor in momentum and identity, not in the purchase          |
| 2   | Current program    | "\[Program name\]" — "Stage 2 of 4 is ready for you"                               | Personalize: they unlock the rest of *their* program          |
| 3   | Main card (annual) | "Most popular" badge, price + note, 5 bullets, CTA "Continue my program"           | The obvious choice, accent border                             |
| 4   | One-shot           | "Or just finish this program: \$14.99" / "Stages 2–4 only. One program at a time." | The hesitant choice, without closing the door to buying again |
| 5   | Reassurance        | "Cancel anytime · No commitment after year one · 7-day refund if it's not for you" | Remove perceived risk (commitment, renewal, regret)           |
| 6   | Social proof       | 2 quotes (see copy rules)                                                          | Validate the effect and the solo approach                     |
| 7   | Other options      | "See other options" (text link)                                                    | Discreet access to monthly                                    |

The 5 main-card bullets, in this order:

1.  Complete this program (Stages 2–4) — answers the immediate intent

2.  All 8 programs, unlocked — opens the long view

3.  Your spider graph evolves with every program — makes progress visible

4.  Personalized next program after each completion — transition logic, in human words

5.  New actions added every week — sells LTV: the library never runs out

## The 4 screens

One component, four variants: which screen shows depends on what the user has already seen or bought.

![paywall routing · 4 screens, 2 decisions](media/paywall/media/image1.png)

paywall routing · 4 screens, 2 decisions

Screen 4 is the strongest conversion moment: the user has proof from experience and the math works in their favor.

| Screen         | Trigger                                                                 | Headline                                                            | Lever                      | Specifics                                                                                                                                                                                                                                                                                                                                                                  |
|----------------|-------------------------------------------------------------------------|---------------------------------------------------------------------|----------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1 · Launch     | End of stage 1, launch pricing on                                       | "You've already started becoming a better partner." / "Keep going." | Real urgency               | "Early access pricing" badge; "\$34.99 / year"; note "Increases to \$49.99 after launch. Lock it in now."                                                                                                                                                                                                                                                                  |
| 2 · Standard   | End of stage 1, after launch                                            | Same as screen 1                                                    | Ongoing value              | "\$49.99 / year"; note "Less than a coffee a month."; quotes block                                                                                                                                                                                                                                                                                                         |
| 3 · Return     | Saw the paywall without converting and comes back, days to months later | "You came back." / "That says something."                           | Recognition and continuity | "Your program is still here. Stage 2 is waiting."; mini spider graph "Your baseline is saved" / "Nothing resets. Pick up exactly where you left off."; bullets to decide                                                                                                                                                                                                   |
| 4 · Upgrade    | One-shot completed, next program recommended                            | "You finished. And it showed." / "Your next program is ready."      | Explicit math and momentum | Recommended program + dynamic rationale; box "You've already put \$14.99 in. Upgrade to full access for \$35 more: all 8 programs for the price of one year."; "\$35.00 today" / "Then \$49.99/year from next renewal."; bullet 1 "This program, unlocked immediately"; CTA "Upgrade for \$35 today"; "Or continue one program at a time: \$14.99"; no "See other options" |
| 0 · Soft offer | Done state of action 1, once (day 0)                                    | "That's one. Want the whole program?"                               | Day 0 intent               | Screen 1 or 2 body at the same price, no extra discount; "Not now, keep going for free" plainly under the CTA; a purchase skips the action 6 paywall                                                                                                                                                                                                                       |

## Copy rules and rejected options

Warm and encouraging tone, concrete benefits over postures, and never assume a crisis.

- **Cover all three states**: thriving, drifting and in-difficulty users see the same paywall. No line may assume a rough patch.

- **Benefits, not postures**: every bullet promises something you can check in the app.

- **No fake strikethrough price**: a crossed-out price only appears if it was actually charged.

- **No artificial countdown**: the launch urgency is real, so we just state it.

- **No monthly-equivalent price as the headline** on the annual plan; "Less than a coffee a month" stays a note.

- **No "upgrade to premium"** on screens 1 to 3: the user was trying the app, not on a lower tier. On screen 4, "Upgrade" is fair: they bought a one-shot.

- **No exhaustive feature list**: an emotional moment shouldn't turn into a cold comparison.

- **Quotes**: the ones in the mockup are drafted placeholders, not real feedback. They must not ship as real testimonials; replace them with genuine beta feedback (with consent) before launch, or drop the block.

| Rejected option                                          | Why                                                              |
|----------------------------------------------------------|------------------------------------------------------------------|
| "Built to last — not just this rough patch"              | Assumes a crisis; excludes thriving and drifting users           |
| "For the relationship you're still building" and similar | Postures, not benefits                                           |
| "Always a next action. Never a blank page."              | Weak metaphor; replaced by a concrete LTV benefit                |
| "No renewal" under the one-shot                          | Closes the door to buying another program                        |
| ~~\$49.99~~ \$34.99 at launch                            | Fake strikethrough: \$49.99 was never charged                    |
| Charging \$49.99 on top of the one-shot                  | Feels like a penalty; "\$35 more" would be false                 |
| Monthly on the main screen                               | Churn window at the end of every program                         |
| One-shot at \$7.99 or \$24.99                            | Too low cheapens the annual plan; too high makes it less obvious |

## Build specs

The paywall is a single component driven by user state and a server config; three mechanics depend on the app stores and must be verified before development.

**Dynamic data injected into the component**

- Current program name and the stage being unlocked

- Active price (launch or standard), read from a server config, never hardcoded

- Recommended program + its rationale line (screen 4), from the transition logic

- Spider graph snapshot (screen 3)

**Product rules**

- **Nothing resets**: spider graph baseline, current program and stage 1 progress are kept indefinitely for non-converted users. Screen 3 promises this explicitly.

- **End of launch pricing**: switched by config (subscriber count or date), no app update needed.

- **Early access subscribers**: "Lock it in now" promises \$34.99 is kept at renewal. To confirm; otherwise change the copy.

- **One-shot**: one purchase per program, buyable again for each new program (one product per program, or a consumable tied to the selected program).

- **Displayed price**: always the active price, including on screen 3 during launch.

- **Users who don't pay**: daily notifications stop after stage 1 and a short purchase sequence replaces them (days 1, 3, 7 and 30, plus one notice before launch pricing ends), detailed in the feedback doc, item 26. Anything about price goes only to users who ticked "Also tell me about offers": App Store guideline 4.5.4 requires an explicit opt-in and a way to opt out for promotional pushes.

**To verify (stores and legal)**

- **\$14.99 credit (screen 4)**: this is not native proration between a one-time purchase and a subscription. Options to validate: a targeted subscription offer (promotional offers or offer codes on Apple, developer-determined offers on Google Play) or web checkout. The "\$35 more" copy depends on it.

- **"7-day refund"**: on iOS, in-app purchase refunds are handled by Apple, not the developer. Validate or rephrase.

- **"No commitment after year one"**: the annual plan auto-renews; the line could read as "no renewal". Validate or rephrase.

- **Currency**: the mockup is in USD. Prices need localizing (EUR in particular) through store price tiers.

## Open questions and A/B test

Nine decisions remain before going live; a single A/B test is planned for launch.

- [ ] End of launch pricing: first 500 users or first 3 months

- [ ] Monthly price and content of the "See other options" screen

- [ ] Screen 3: drop the 5 bullets (original spec) or keep them (current mockup)

- [ ] One-shot: gating excludes the check-in, but screen 4 shows a recommendation. Proposal: recommendation based on the lowest spider graph dimension, without the 3 check-in questions

- [ ] Feasibility of the \$14.99 credit on App Store and Google Play, or web checkout

- [ ] Sign-off on "7-day refund" and "No commitment after year one"

- [ ] Early access price kept at renewal

- [ ] Localized price grid (EUR and others)

- [ ] Real beta quotes, or remove the social proof block

- [ ] Hard paywall against freemium: freemium at launch for the sake of feedback, A/B test once there is traffic

The "New actions added every week" cadence is validated; it is a content production commitment the roadmap has to hold.

| Variant | Headline                                            | Lever               |
|---------|-----------------------------------------------------|---------------------|
| A       | "You've already started becoming a better partner." | Identity            |
| B       | "Stage 2 is ready for you"                          | Behavioral momentum |

Metrics to track: paywall → paid conversion rate, annual share of conversions, and one-shot → annual upgrade rate on screen 4.
