---
name: v1-revision-round-4-report
description: Short report on building round 4 of Valentin's lab feedback (2026-12-05): what changed, where, the checks, and what is left for Calum (deploy, then the six resolves).
---

# Round 4: report

Spec: `docs/superpowers/specs/2026-12-05-v1-revision-feedback-round-4.md`. Branch `feat/v1-round4`.

## Done

- **Free block** now reads "Complete 5 actions to get through Stage 1, one a day, at your own pace."
  (`todayPage.programScreen.freeBlock`; old line moved by `SUPERSEDED`).
- **First Today** has no intro line. `todayPage.position.firstTimeIntro` left the schema and is in
  `RETIRED` (unset from `revision`). His "word in onboarding" is read as the new free block.
- **Done's order:** card, score, note, tomorrow's line, then the button section, which closes the
  page (`.r1tail` takes `margin-top: auto`). On the 844 pt live phone with a two-line celebration,
  One more today starts at the fold, which his round 3 note asked for.
- **Soft offer** waits 4 s: `paywallPage.variants.soft.waitSeconds` (number, default 4, 1 to 30),
  read through `LOOP.softOfferWait`, fallback `LOOP.SOFT_OFFER_WAIT` = 4000.
- `c_86b9160025` and `c_b06f33abda`: no change.
- Standing docs: design §8.1, §8.3, §8.6, §9, §11.3, §12, §17 calls 36 and 46 to 49; data-model
  §2.4 and §3.1; traceability §6.9; the lab handover's "Round 4".

## CMS (`revision` only)

Dry run, then `APPLY=1` (transaction `lKqDzsYlHtb2ygXHAdVIpx`), then the export. A second dry run
plans nothing. The export's diff is exactly the three values above.

## Checks

All pass: the loop check (56), the smoke run, `revision-sources.check.mjs`, studio `tsc` and
`sanity schema validate`, `design-gp` `npm run check`, `typecheck` and `build`, and
`good-partner` `npm run check:content` with only its 8 known failures.

## Left for Calum

1. Deploy the lab (`cd design-gp && npm run build`, then `vercel deploy --prod --yes`).
2. Run the round's "Ready to send" commands (six resolves), then pull and commit the record.
3. Valentin's own specs (`today-spec.md`, `onboarding-spec.md`) still carry the old two lines.
