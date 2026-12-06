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
| 2 | `ANTHROPIC_API_KEY` as a Supabase function secret | A real secret; it must never be an `EXPO_PUBLIC_*` value or in the repo | Results shows the authored fallback analysis. With no key, nothing the user wrote goes to a model | **Not before the notice in product row 8 exists** (final review I4, ledger ruling 32). Then `supabase secrets set ANTHROPIC_API_KEY=…` on the hosted project, and deploy `results-analysis`. Watch the first real calls: the model's time against the app's 4 s limit has never been measured |
| 2a | A spend limit on the Anthropic workspace | The function is capped at 5 calls a user a day and 500 a day in all (ledger ruling 18), but a cap in code is a second line, not the first | As row 2 | Set a monthly spend limit on the workspace before the key is set |
| 3 | Real store products (App Store Connect, Play Console) | Needs the store accounts, agreements and review | The paywall runs on RevenueCat Test Store products | Create the products, attach them in RevenueCat to the offerings the paywall spec names |
| 4 | Custom SMTP for sign-in mail. **A precondition for any tester outside the team, not a default** (final review) | Supabase's built-in mailer only reaches team addresses and is rate limited | Email sign-in works locally (Mailpit) and for team addresses. An outsider who chooses email is let in and never gets the code, so their account can never be confirmed or signed in to from another device | Configure SMTP on the hosted project before the first outside build |
| 5 | Push to `origin` | `master` is far ahead of `origin/master` and nothing was pushed tonight; pushing was not asked for | All work is local, on `feat/v1-app` and then `master` | `git push` when you have looked |
| 6 | Hosted Supabase: migration and auth config | Left for the integration step; recorded here until done | Local stack has everything | See the ledger's integration entries; `supabase config diff` first. After the push, and after each Supabase auth upgrade, run the two-guest claim case against a hosted scratch project (review 19 M9): the trigger that refuses an unarmed claim matches the one update the auth server writes today, and would stop refusing without a word if a later server split it in two. Also confirm there that `postgres` may create a trigger on `auth.users` and read and delete `auth.sessions` |
| 7 | **The app does not launch on iOS 27 when built with Xcode 27** | Found on the simulator on 2026-12-05: UIKit ends the app at start with "UIScene life cycle is required for apps built with this SDK". It needs a native change (the scene life cycle in the app delegate, which comes from Expo's template), not a JS one | The same build runs on iOS 26.3, where the captures were made | Check which Xcode the EAS build image uses before the next TestFlight build; move to an Expo SDK patch that adopts the scene life cycle, or add a config plugin for it, and rebuild |
| 8 | Hosted services, all of wave 4's step 3 | Ledger rulings 16 and 20: a resumed session asks before changing anything hosted | Everything runs on the local stack and the `revision` dataset as it was | Say go for: the content write to `revision` and the schema deploy; `supabase db push` and the auth config; the function deploy; the RevenueCat objects; the EAS environment |
| 9 | **Revoke the Sanity write token that is in `origin`'s history** (final review I3) | Commits `bee46bd` and `9e0c968`, both on `origin/master`, hold an `sk…` token; it was removed from the tree later, which does not unpublish it. Revoking is a change to a hosted service, and whether it is still live could not be checked | Anyone who can read the repository can rewrite every line, URL and program the app shows | Sanity manage → API → Tokens: delete it, and make a new one for the import script if needed. Rewriting history does not help |
| 10 | Session replay for outside testers | PostHog's replay starts whenever `EXPO_PUBLIC_POSTHOG_KEY` is set, with no choice for the user; recordings, the PostHog person and the RevenueCat customer survive account deletion | As built | Decide before the first outside build; it belongs on the App Privacy label either way |
| 11 | Sign in with Apple: deleting an account must revoke the Apple token (guideline 5.1.1(v)) | `delete_account()` removes the user and revokes nothing; revoking needs Apple's key on a server | Deletion works; the token is left | A server-side revoke (an edge function with the Apple key) before App Store review |
| 12 | The EAS environment | A production build with no RevenueCat key ships with every stage free and no paywall, silently. `.env.local` also holds `SUPABASE_DB_PASSWORD` and a local Supabase URL, so `eas env:push production --path .env.local` (as `CLAUDE.md` words it) would upload both | Local builds only | Push from a separate file that holds only the `EXPO_PUBLIC_*` values for that environment, and check the RevenueCat key is in it |
| 13 | Hosted auth: anonymous sign-ins have no captcha and `[remotes.production]` pins no rate limits | Hosted configuration | A script minting guests grows `auth.users` and can use up the day's 500 analysis calls, so every new user sees the fallback | Turn on captcha for anonymous sign-ins and set rate limits before the key is set |
| 14 | `supabase/seed.sql` must never run against the hosted project | It makes two users with a known password | Local only | `supabase db push` without the seed; never `--include-seed` on the remote |
| 15 | Your uncommitted edit to `CLAUDE.md` in the main checkout | The merge to `master` changes `CLAUDE.md` too (the docs pass kept off the lines you changed), and git stops on a file with local edits | The branch is ready to merge | Commit it or set it aside, then merge |
| 16 | The local Supabase stack runs from the `v1-app` worktree | It was restarted there on 2026-12-06 after its gateway died with the `v1-db` worktree | Works | After the merge: `supabase stop`, then `supabase start` from the main checkout, before `v1-app` is removed |
| 17 | The Docker VM's data disk wants a filesystem check | The machine's disk filled on 2026-12-06 and Colima's two disks took write errors. A restart of the VM brought everything back, but the kernel still reports the data disk as "mounted with errors, running e2fsck is recommended". The same VM holds the containers of your other projects, so checking it is not this build's to do | The local stack runs and `check:db` and `check:auth` pass. If the local database ever misbehaves, `supabase db reset` rebuilds it from the migrations and the seed | With the VM stopped, run `e2fsck` on the data disk (or delete and recreate the Colima VM if nothing in it needs keeping) |

## Needs Valentin (product)

| # | What | The default built | Where to change it |
| --- | --- | --- | --- |
| 1 | Terms and privacy URLs | Both point at the site's home page, which store review will not accept as terms or a privacy policy | `paywallPage` legal fields in Sanity `revision` |
| 2 | Real quotes for the paywall | The quotes block stays off until content exists | `paywallPage` |
| 3 | Monthly price, refund wording, launch end date | Blocks that need them stay off; no price is hardcoded | `paywallPage`, RevenueCat offering metadata |
| 4 | ~~`email_in_use` reveals whether an address has an account~~ | Dropped in the second migration (ledger ruling 23): the spike showed it has no caller | Nothing to decide |
| 5 | A deferred (Ask to Buy) purchase that lands when no paywall is up | Opens nothing; not built | Decide what the app shows when the purchase arrives later |
| 6 | ~~Sign-out scope~~ | Settled as both (ledger ruling 30): sign-out is this device, and Me offers "sign out of other devices" | Nothing to decide; the words of the new action are his |
| 7 | A sealed letter opening straight after an upgrade purchase at the end of a run | As the shell review words it; not ruled | Shell review finding 21 |
| 8 | **Telling the user their answers go to an AI service** (final review I4; Apple guideline 5.1.2(i)) | Nothing is said, and there is no choice. The free-text step says only "This helps us personalise your program". Not built: the words and the form of the choice are his. Nothing goes to a model until the key is set (Calum's row 2), which waits for this | One line on the free-text step or before Results, and a way to decline (a decline shows the authored fallback, which exists). The privacy policy names Anthropic, PostHog and RevenueCat |
| 9 | Landing in an account one did not set up | A user who signs in to an address that already has a run enters it, and the answers just given are set aside without a word (ruling 22) | A line on screen when that happens (final review, on ruling 22) |
| 10 | The words of the claim by code | Fallback wording written by the builder for: entering the code from Me, using a different address, signing out of other devices, the mail, which now carries a code and no link, the account step's line ("We'll email you a 6-digit code. No password to remember.", which the app shows only once the dataset is written), and the line for a confirmation whose answer was lost ("That address is confirmed. Sign in with a code.") | The new fields in Sanity `revision`; `supabase/templates/email-change.html` |

## Left for a device

Each slice's spec ends with "Left for the device pass". The integration step gathers them into
`docs/release-smoke-checklist.md`.
