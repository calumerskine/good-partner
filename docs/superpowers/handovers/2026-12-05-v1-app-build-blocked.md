---
name: v1-app-build-blocked
description: What the v1 revision app build (2026-12-05) could not do without Calum or Valentin, what was built in its place, and what each item needs. Read before a device build goes to anyone outside the team.
---

# v1 revision app build: blocked and held

Nothing here stopped a slice. Each item has a working default in the build; the item is what it
takes to replace the default. Kept current as slices land; the ledger
(`2026-12-05-v1-app-build-ledger.md`) has the running record.

## Needs Calum

| # | What | Why an agent could not | What the build does meanwhile | To clear it |
| --- | --- | --- | --- | --- |
| 1 | Round 4 replies to Valentin (six `feedback.mjs resolve` commands) | Messages in the team's name were held for you before; resolve is "on sight", after the lab is deployed | Nothing sent. The lab changes are built | Deploy the lab, then run the commands in `docs/superpowers/specs/2026-12-05-v1-revision-feedback-round-4.md`, "Ready to send" |
| 2 | `ANTHROPIC_API_KEY` as a Supabase function secret | A real secret; it must never be an `EXPO_PUBLIC_*` value or in the repo | Results shows the authored fallback analysis | `supabase secrets set ANTHROPIC_API_KEY=…` on the hosted project, then deploy `results-analysis` |
| 2a | A spend limit on the Anthropic workspace | The function is capped at 5 calls a user a day and 500 a day in all (ledger ruling 18), but a cap in code is a second line, not the first | As row 2 | Set a monthly spend limit on the workspace before the key is set |
| 3 | Real store products (App Store Connect, Play Console) | Needs the store accounts, agreements and review | The paywall runs on RevenueCat Test Store products | Create the products, attach them in RevenueCat to the offerings the paywall spec names |
| 4 | Custom SMTP for sign-in mail | Supabase's built-in mailer only reaches team addresses and is rate limited | Email sign-in works locally (Mailpit) and for team addresses | Configure SMTP on the hosted project |
| 5 | Push to `origin` | `master` is far ahead of `origin/master` and nothing was pushed tonight; pushing was not asked for | All work is local, on `feat/v1-app` and then `master` | `git push` when you have looked |
| 6 | Hosted Supabase: migration and auth config | Left for the integration step; recorded here until done | Local stack has everything | See the ledger's integration entries; `supabase config diff` first |
| 7 | **The app does not launch on iOS 27 when built with Xcode 27** | Found on the simulator on 2026-12-05: UIKit ends the app at start with "UIScene life cycle is required for apps built with this SDK". It needs a native change (the scene life cycle in the app delegate, which comes from Expo's template), not a JS one | The same build runs on iOS 26.3, where the captures were made | Check which Xcode the EAS build image uses before the next TestFlight build; move to an Expo SDK patch that adopts the scene life cycle, or add a config plugin for it, and rebuild |
| 8 | Hosted services, all of wave 4's step 3 | Ledger rulings 16 and 20: a resumed session asks before changing anything hosted | Everything runs on the local stack and the `revision` dataset as it was | Say go for: the content write to `revision` and the schema deploy; `supabase db push` and the auth config; the function deploy; the RevenueCat objects; the EAS environment |

## Needs Valentin (product)

| # | What | The default built | Where to change it |
| --- | --- | --- | --- |
| 1 | Terms and privacy URLs | Both point at the site's home page, which store review will not accept as terms or a privacy policy | `paywallPage` legal fields in Sanity `revision` |
| 2 | Real quotes for the paywall | The quotes block stays off until content exists | `paywallPage` |
| 3 | Monthly price, refund wording, launch end date | Blocks that need them stay off; no price is hardcoded | `paywallPage`, RevenueCat offering metadata |
| 4 | ~~`email_in_use` reveals whether an address has an account~~ | Dropped in the second migration (ledger ruling 23): the spike showed it has no caller | Nothing to decide |
| 5 | A deferred (Ask to Buy) purchase that lands when no paywall is up | Opens nothing; not built | Decide what the app shows when the purchase arrives later |
| 6 | Sign-out scope | This device only (`local`) | One argument in the sign-out call |
| 7 | A sealed letter opening straight after an upgrade purchase at the end of a run | As the shell review words it; not ruled | Shell review finding 21 |

## Left for a device

Each slice's spec ends with "Left for the device pass". The integration step gathers them into
`docs/release-smoke-checklist.md`.
