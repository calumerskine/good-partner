---
name: lab-feedback
description: How notes pinned to a lab page (the v1 revision lab first) are stored, pulled into the repo, turned into a spec round and answered. Read when asked to collect, assemble or spec Valentin's lab feedback, when resolving a thread, or when adding feedback to another lab.
---

# Lab feedback

A lab page on the design site can take notes. The product owner pins them to the thing he means: a
still, a line of copy, a section, the live phone in a particular state. This file is the pipeline
from those pins to a spec, and back to him.

```
lab page ──pins──▶ /api/feedback ──▶ private Blob store, one JSON document per lab
                                          │
             feedback.mjs pull ◀──────────┘
                     │
   docs/lab-feedback/<lab>/inbox.json + digest.md      (committed: a round is a diff)
                     │
   an agent sorts each thread ──▶ docs/superpowers/specs/YYYY-MM-DD-<lab>-feedback-round-N.md
                     │
   feedback.mjs reply / resolve ──▶ the answer shows on his pin
```

## Where everything is

| Thing | Where |
| --- | --- |
| The layer on the page | `docs/design/ledge/lab-feedback.js`, `.css`. Lab-agnostic |
| The record and its rules | `design-gp/src/lib/feedback/model.mjs` (types in `model.d.mts`) |
| The store and the route | `design-gp/src/lib/feedback/store.ts`, `design-gp/src/app/api/feedback/route.ts` |
| The digest | `design-gp/src/lib/feedback/digest.mjs` |
| The CLI | `design-gp/scripts/feedback.mjs` |
| Checks | `npm run check` in `design-gp/` (the record, the retry, the digest) |
| A lab's pulled notes | `docs/lab-feedback/<lab>/inbox.json` and `digest.md`. Generated: never edit, pull again |

The key that lets a browser or the CLI in is `FEEDBACK_KEY`, a server env var on the Vercel project
`good-partner-ds`. It is never in the repo. Locally: `vercel env pull design-gp/.env.local` from the
repo root.

## For Calum

- **The reviewer's link:** `https://good-partner-ds.vercel.app/lab/v1-revision#fb=<FEEDBACK_KEY>&as=Valentin`.
  The key and the name are stored in his browser and removed from the address bar. Your own link is
  the same with `as=Calum`. Without the link the lab shows one **Feedback** button in its toolbar,
  which takes the link (or the key alone) and a name; nothing can be read or written without the key.
- **The launch questions page** (2026-12-09) is a lab too: `/lab/launch-questions`, what is still Valentin's
  to decide before the stores. Each question is a card with a fixed id (`q-…`), so a note keeps its place when
  the words change. Same key, so his browser is already let in. Collect with
  `node design-gp/scripts/feedback.mjs pull launch-questions`; a `Change` or a plain note on a card is his
  answer, `Agreed` or a section sign-off means the default written on the card stands.
- **Rotating the key:** change `FEEDBACK_KEY` on Vercel and redeploy. Old links then say "This feedback
  link is no longer valid", and the notes are untouched.
- **Working on the layer locally:** `FEEDBACK_KEY=dev npm run dev` in `design-gp/`, open
  `http://localhost:3000/lab/v1-revision#fb=dev&as=Calum`. With no Blob credentials in `.env.local`
  notes go to `design-gp/.feedback/<lab>.json` (gitignored); with them, to the real store.
- **Another lab:** add `data-lab="<slug>"` to its `<body>` (the slug of its `/lab/<slug>` route in
  `design-gp/src/content.json`), link `lab-feedback.css`, and load `lab-feedback.js` after the lab's own
  script. A lab with a live phone can set `globalThis.LAB_CONTEXT = () => ({ label, state })` so a note
  on the phone records what it was showing; without it the note is still kept.

## What a note is

A thread is a root note and its replies. The root carries:

- **who and what:** `author`, `body`, and an optional `verdict`: `agreed`, `change` or `question`.
- **where:** `anchor.kind` is `shot` (a still, `key` is its element id, `label` its name such as
  `today.waiting`), `item` (a list line or a section's lead paragraph), `live` or `panel` (the Play it
  phone or its controls), `sec` (a section) or `page`. `anchor.sec` is the section's id, which is also
  its jump link: `/lab/v1-revision#states`.
- **the words clicked:** `quote`. For copy feedback this is the line he means.
- **for the live phone:** `context.label` (for example `today · active · action 2 · sheet later`),
  `context.state` (program, profile, access, the simulated clock) and `context.text` (the words that
  were on the phone). Use these to reproduce the screen: pick the preset or answers that give that
  state in Play it.
- **when:** `createdAt`, and `build`, the deployment the note was made on. A note made on an older
  build may be about something that has since changed: check before acting on it.
- **status:** `open`, `addressed` or `declined`, with a `resolution` when closed.

A **sign-off** is the "Sign off this section" button: `verdict: agreed`, `anchor.kind: sec`,
`anchor.key: signoff`, no words. It means the section is right **as shown on that build**.

## A round, step by step

1. **Pull.** From the repo root:
   `node design-gp/scripts/feedback.mjs pull v1-revision`
   Read `docs/lab-feedback/v1-revision/digest.md`. Threads marked `NEW` arrived since the last pull.
2. **Look at each place.** Open the lab at the section, or find the still's renderer: a still's label is
   the first argument of its `shot(...)` call in `v1-revision-lab.js` or `v1-revision-onboarding.js`.
   Do not spec from the words alone when the note is about how something looks.
3. **Sort each open thread** into exactly one of:

   | Kind | It is about | Lands in |
   | --- | --- | --- |
   | Copy | Words on a screen | The CMS field: its `initialValue` in `studio-gp/schemaTypes/`, then the import and the export (the handover's loop). Record the exact new wording |
   | Rule | When something happens, who sees what, a number | The design and data-model specs, then `v1-revision-loop.js` with a check |
   | Look | Layout, order, a component, motion | The lab's renderers and `ledge.css`; `docs/design-system.md` rules apply |
   | Question | He is asking, or the note cannot be acted on as written | A reply (step 5). It stays open |
   | Not this lab | A later slice, the app build, something already decided | Say so in a reply, then `resolve --status declined` with the reason and where it is tracked |

4. **Write the round** as `docs/superpowers/specs/YYYY-MM-DD-<lab>-feedback-round-N.md`:
   - a table with one row per thread: id, section, his words in short, kind, the decision, where it lands;
   - under it, each change in enough detail to build, with exact copy;
   - **Conflicts:** any note that contradicts a Resolved item in `docs/product/specs/feedback.txt` or
     another note. See the rule below;
   - **Signed off:** the sections he agreed, with the build, and whether this round changes them (a
     changed section needs his sign-off again: say so in a reply on a thread in that section).
5. **Ask what is unclear,** one question per thread, answerable in a phrase:
   `node design-gp/scripts/feedback.mjs reply v1-revision <id> "Remove the 15 points, or soften them to 8?"`
   He sees it on the pin and in Notes. Pull again later for the answer.
6. **Build the changes in the lab** (see `docs/superpowers/handovers/2026-12-01-v1-revision-lab.md`),
   run its checks, and deploy when Calum says.
7. **Close each thread once he can see the change on the deployed lab:**
   `node design-gp/scripts/feedback.mjs resolve v1-revision <id>,<id> --note "The Waiting button now reads Start." --ref "round 1 §2, commit abc1234"`
   The note is written for him: what he will now see, not what was done to the code.
8. **Pull once more and commit** `inbox.json`, `digest.md` and the round together.

## Rules

- **Whose word it is.** Valentin owns the product. A note from him is a decision for exactly what it
  says. A note from anyone else is input: it goes in the round as a proposal, not as decided.
- **Against `feedback.txt`.** His own rule is that the feedback doc wins and the newest item wins. A lab
  note is newer than the 1 December docs, so it stands for what it explicitly states. It does not
  silently reverse a Resolved item: list both under Conflicts in the round and ask him on the thread
  which he means. Nothing under "Open" in his docs becomes decided because a note brushes against it.
- **A sign-off is not a note.** It closes nothing and is never resolved. It is the evidence that a
  section can be built.
- **Resolve on sight, not on spec.** `addressed` means the change is on the deployed lab. A thread whose
  change is specified but not yet built stays open; reply with where it is specified if he may wonder.
- **Never** delete a note, edit `inbox.json` or `digest.md` by hand, resolve a Question without its
  answer written in the round, or put the key in a file that is committed.
- He can reopen anything. A reopened thread keeps the last answer; read the reply that came with it.
