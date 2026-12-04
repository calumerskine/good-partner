# Lab feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Valentin can pin notes and comments on anything in the v1 revision lab, they are stored, and an agent can pull them as a digest, turn them into a spec round and answer him in place.

**Architecture:** A lab-agnostic browser layer (`lab-feedback.js`) pins threads to the lab's own landmarks (a section, a still, a list item, the live phone in a named state). It talks to one route handler in `design-gp`, which keeps one JSON document per lab in a private Vercel Blob store, written with an ETag check so two writers cannot lose each other's note. A CLI pulls that document into the repo as `inbox.json` and `digest.md`, and writes replies and resolutions back so the reviewer sees them on the pin.

**Tech Stack:** Plain browser JS and CSS in `docs/design/ledge/` (as every lab is); Next.js 16 route handler; `@vercel/blob` 2.9 (private store, `ifMatch`); Node 24 scripts and `node --test` checks. No new framework.

**Spec:** this document. The request was "a feedback mechanism so Valentin can add notes and comments inline; figure out a way of storing these, then integrate them into a pipeline so another agent can assemble and spec", with the how delegated. The design section below is the spec.

## Design

### Approaches considered

| Where the notes live | For | Against | |
| --- | --- | --- | --- |
| **Private Vercel Blob behind the site's own route** | First-party to the host the lab already runs on; private; isolated from content; conditional writes | A custom pull script (wanted anyway, for the digest) | **Chosen** |
| Sanity `revision` dataset | Agents can already query it; a Studio view for free | Both datasets are public, so notes on an unreleased product and its pricing would be world-readable; the project is at its two-dataset limit, so they would sit in the content that is later promoted to production; needs a project-wide editor token on the site | Rejected |
| Supabase | Already in the repo | It is the app's user database; an anonymous insert policy on it for a web lab is the wrong blast radius | Rejected |
| Vercel Toolbar comments | Nothing to build; the Vercel MCP can read threads | Valentin needs a paid team seat; pins are tied to DOM selectors the lab re-renders; it cannot record which simulated state the live phone was in | Rejected |

### What the reviewer gets

- A link that sets him up in one click: `…/lab/v1-revision#fb=<key>&as=Valentin`. The key and name go to `localStorage` and leave the URL. Without a key the lab is exactly what it is today.
- **Comment** in the toolbar (or the `C` key) turns the pointer into a pin: hovering outlines what would be pinned, a click opens a composer there. The click does not operate the lab. `Esc` leaves.
- A note is free text, with an optional verdict: **Agreed**, **Change**, **Question**.
- **Sign off** on every section header: one click records "Agreed" for the section, which the pipeline reads as "ready to build".
- Numbered pins sit where they were placed. A pin opens its thread: replies, edit and delete for the author, Resolve or Reopen.
- A note on the live phone records the simulated state it was made in (the label, who the user is, the clock, the words on screen) and its pin shows only when the phone is in that state again.
- **Notes** in the toolbar opens a drawer: every thread in page order, filter by open or addressed. A thread whose landmark no longer exists stays in the drawer with its quote.

### The record

One document per lab, `lab-feedback/<lab>.json`: `{ v: 1, lab, comments: Comment[] }`.

```ts
type Comment = {
  id: string;                    // "c_" + 10 base36 chars
  parent: string | null;         // a reply names its thread's root
  author: string;                // 1..40 chars
  body: string;                  // 0..4000 chars; may be empty only with a verdict
  verdict: "agreed" | "change" | "question" | null;
  anchor: Anchor | null;         // null on a reply
  quote: string;                 // the words clicked, 0..300 chars
  context: { label: string; state?: Record<string, unknown>; text?: string } | null; // live phone only
  build: string;                 // the deployment the note was made on
  createdAt: string; editedAt?: string;   // ISO
  status: "open" | "addressed" | "declined";  // roots only; replies carry "open"
  resolution: { by: string; at: string; note: string; ref: string } | null;
};
type Anchor = {
  sec: string; secTitle: string; secIndex: number;   // the .lab-sec it sits in ("" / -1 above the first)
  kind: "shot" | "item" | "live" | "panel" | "sec" | "page";
  key: string;                   // shot: element id; item: slug of its first words; else ""
  label: string;                 // human: "today.waiting", "For Valentin: The blind spot still takes 15…"
  x: number; y: number;          // 0..1 within the landmark
};
```

### The pipeline

1. `node design-gp/scripts/feedback.mjs pull v1-revision` writes `docs/lab-feedback/v1-revision/inbox.json` (the raw document, committed, so a round is a diff) and `digest.md` (open threads by section in page order, then sign-offs, addressed, declined).
2. An agent follows `docs/lab-feedback/README.md`: sort each open thread into copy, rule, look or question; write `docs/superpowers/specs/YYYY-MM-DD-<lab>-feedback-round-N.md` with a row per thread id; ask what is unclear with `feedback.mjs reply`.
3. When the change is visible in the deployed lab: `feedback.mjs resolve … --note … --ref …`. The pin turns to a tick with the note. Valentin can reopen it.

## Global Constraints

- Lab code stays plain script files in `docs/design/ledge/`, openable from disk. Opened from `file:` the feedback layer does nothing.
- `lab-feedback.js` and `.css` are lab-agnostic: no v1-revision name in them. A lab opts in with `data-lab="<slug>"` on `<body>` and two tags.
- Nothing in the lab's own DOM is rewritten except one button appended to each `.lab-sec > header`. Pins, the composer and the drawer live in an overlay.
- The existing checks stay green: `node --test docs/design/ledge/v1-revision-loop.check.mjs`, `node docs/design/ledge/v1-revision-lab.smoke.cjs`, `npm run build` and `npm run typecheck` in `design-gp/`.
- No em dash in any UI string. Feedback furniture uses Ledge tokens (`--canvas`, `--card`, `--border-strong`, `--indigo-face`, `--green-soft`, Gabarito) so light and dark both work.
- No secret in the repo or the bundle: `FEEDBACK_KEY` is a server env var; the browser gets it only from the link.
- Production deploy only on Calum's word (handover rule).

## Review Focus

1. Two people post within the same second: both notes are kept (the conditional write retries). Check in Task 1.
2. The lab changed after a note was made, so its landmark is gone: the thread still appears in the drawer and the digest with its quote. Checks in Tasks 3 and 4.
3. No key, a wrong key, or `FEEDBACK_KEY` unset on the server: the lab renders as before and the API answers 401 or 503 without touching the store. Check in Task 2.
4. A body with markup (`<script>`, `"`, `&`): shown as text in the pin, the drawer and the digest. Checks in Tasks 3 and 4.
5. An oversized or malformed payload (5,000 characters, an unknown verdict, a reply to a missing thread, an unknown lab): 400 and the store untouched. Check in Task 1.

---

### Task 1: The record and its rules

**Files:**
- Create: `design-gp/src/lib/feedback/model.mjs`, `design-gp/src/lib/feedback/model.d.mts`
- Test: `design-gp/scripts/feedback.check.mjs`

**Interfaces (produces):**
- `LIMITS = { body: 4000, quote: 300, author: 40, text: 1500, stateBytes: 4000, comments: 2000 }`
- `emptyDoc(lab): Doc`
- `validLab(slug: string, labs: string[]): boolean`
- `addComment(doc, input, meta: { id, now, build }): { doc, comment }`; throws `FeedbackError(400, message)`
- `patchComment(doc, id, patch, meta: { now }): { doc, comment }`; patch keys: `body`, `verdict`, `status`, `resolution`; 404 when missing
- `removeComment(doc, id): { doc }`; removing a root removes its replies
- `update(driver: { read(): Promise<{ doc, etag }>, write(doc, etag): Promise<boolean> }, fn, tries = 5): Promise<result>`; `write` returning `false` means the ETag moved; `update` re-reads and re-applies
- `class FeedbackError extends Error { status: number }`

- [ ] Write `feedback.check.mjs` with `node:test`: a root is stored trimmed with `status: "open"`; an empty body is refused without a verdict and accepted with `"agreed"`; 4,001 characters, an unknown verdict, a bad anchor kind, `x: 1.4`, a reply to a missing parent and a reply to a reply are each a 400 that leaves `doc` unchanged; `patchComment` sets `editedAt` on a body change only, and `status: "addressed"` requires a `resolution.note`; `removeComment` on a root takes its replies; `update` with a driver whose first `write` returns `false` ends with both writers' comments present; `update` gives up with a 409 after `tries`.
- [ ] Run `node --test design-gp/scripts/feedback.check.mjs`: fails, module missing.
- [ ] Implement `model.mjs` and its `.d.mts`.
- [ ] Run again: passes.
- [ ] Commit.

### Task 2: The store and the route

**Files:**
- Create: `design-gp/src/lib/feedback/store.ts`, `design-gp/src/app/api/feedback/route.ts`, `design-gp/.env.example`
- Modify: `design-gp/.gitignore` (`.feedback/`), `.vercelignore` (`/design-gp/.feedback`, `/design-gp/.env*`), `design-gp/package.json` (`"check": "node --test scripts/feedback.check.mjs"`)

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `GET /api/feedback?lab=` → `{ comments, build }`; `POST` `{ lab, author, body, verdict, anchor, quote, context, parent }` → `{ comment }` 201; `PATCH` `{ lab, id, ...patch }` → `{ comment }`; `DELETE ?lab=&id=` → `{ ok: true }`. Header `x-feedback-key`. Errors are `{ error }` with the status.
- `store.ts`: `driverFor(lab)`. Blob driver when `BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID` is set: `get(path, { access: "private", useCache: false })`, `put(path, json, { access: "private", contentType: "application/json", addRandomSuffix: false, ifMatch: etag })` (first write: `allowOverwrite: false`); `BlobPreconditionFailedError` and an already-exists error both return `false`. File driver otherwise, and only when `VERCEL` is unset: `design-gp/.feedback/<lab>.json`, ETag = sha1 of the bytes.
- Labs allowed: the `/lab/<slug>` routes in `src/content.json`.
- Auth: `timingSafeEqual` against `FEEDBACK_KEY`; unset → 503 `"Feedback is not set up"`.
- `build`: `VERCEL_GIT_COMMIT_SHA` (7 chars) → `VERCEL_DEPLOYMENT_ID` → `"local"`.

- [ ] Implement both files.
- [ ] `npm run typecheck` and `npm run build` in `design-gp/`: clean.
- [ ] `FEEDBACK_KEY=dev npm run dev`, then by `curl`: no key → 401; `lab=nope` → 400; POST a root → 201 and `.feedback/v1-revision.json` holds it; POST 5,000 characters → 400 and the file is unchanged; PATCH and DELETE round-trip. Without `FEEDBACK_KEY` → 503.
- [ ] Commit.

### Task 3: The layer in the lab

**Files:**
- Create: `docs/design/ledge/lab-feedback.js`, `docs/design/ledge/lab-feedback.css`
- Modify: `docs/design/ledge/v1-revision-lab.html` (`data-lab="v1-revision"`, the two tags after `v1-revision-lab.js`), `docs/design/ledge/v1-revision-lab.js` (set `globalThis.LAB_CONTEXT`), `docs/design/ledge/v1-revision-onboarding.js` (export `idOf`), `docs/design/ledge/v1-revision-lab.smoke.cjs` (assert `LAB_CONTEXT().label` in onboarding and on Today)

**Interfaces:**
- Consumes: the route of Task 2.
- Produces: `globalThis.LAB_CONTEXT(): { label: string, state: object }`. Labels: `onboarding · <idOf>` with ` · sheet <name>` when one is open; `today · <waiting|active|closed|done|locked|complete|pending> · action <n>` with ` · program screen` and ` · sheet <name>`. `state`: program name, profile, living, rel, access, the clock, actions done.
- Landmark rules, nearest first from the click: `.shot[id]` → shot (label from its `header b`, tags stripped); `#live` → live; `#panel` → panel; `li` or `.lead` inside a `.lab-sec` → item (key: slug of the first 60 characters); `.lab-sec` → sec; else page.

- [ ] Add `LAB_CONTEXT` and the smoke assertions; run the smoke check: passes.
- [ ] Build the layer: boot and key intake; toolbar group; comment mode with hover outline; composer; pins in a document-positioned overlay, re-placed on resize, on `ResizeObserver(#page)` and after any click; thread popover; sign-off buttons; drawer. Every user string through one `esc()`.
- [ ] `npm run build` in `design-gp/`: sync passes (no unrouted link).
- [ ] In a real browser against `npm run dev`: open with `#fb=dev&as=Valentin`; the hash is cleaned; pin a still, a For Valentin item and the live phone mid-quiz; move the phone on and back and see its pin leave and return; reply, edit, delete, resolve, reopen; sign off a section; post `<script>alert(1)</script> "x" & y` and see it as text; reload and see everything again; dark theme; open without the key and with a wrong key and see the plain lab. Screenshot each.
- [ ] Commit.

### Task 4: The pipeline

**Files:**
- Create: `design-gp/src/lib/feedback/digest.mjs`, `design-gp/scripts/feedback.mjs`, `docs/lab-feedback/README.md`
- Modify: `design-gp/scripts/feedback.check.mjs`, `CLAUDE.md` (a row in "Read on demand"), `design-gp/README.md`, `docs/superpowers/handovers/2026-12-01-v1-revision-lab.md` (its "ask Calum for feedback" step becomes "pull it")

**Interfaces:**
- `digest(doc, { url, pulledAt, previousIds }): string` (markdown). Sections in order: Open (grouped by `secIndex`, each thread: id, verdict, author, date, build, where, the quote, the body as a blockquote, the live context, replies), Signed off, Addressed, Declined. A thread not in `previousIds` is marked `NEW`.
- CLI: `pull <lab>`, `reply <lab> <id> <text> [--as <name>]`, `resolve <lab> <id[,id]> --note <text> [--ref <text>] [--status addressed|declined]`. Flags: `--local` (`http://localhost:3000`), `--url`. Reads `FEEDBACK_KEY` and `FEEDBACK_URL` from the environment or `design-gp/.env.local`; default URL `https://good-partner-ds.vercel.app`.

- [ ] Add digest checks: page order; `NEW` marking; a root with a reply; a sign-off lands under Signed off and not Open; a body of `<script>` stays inside its blockquote, line by line; an orphan (unknown `sec`) is still listed.
- [ ] Implement, run the checks, then `pull --local` against the notes made in Task 3 and read the digest; `reply` and `resolve` one and see both on the pin in the browser.
- [ ] Write the runbook and the doc rows.
- [ ] Commit (the sample `docs/lab-feedback/v1-revision/` output from local test notes is not committed).

### Task 5: Provision

- [ ] `vercel blob create-store good-partner-lab-feedback --access private`, connected to `good-partner-ds` in all environments.
- [ ] `FEEDBACK_KEY` (32 random bytes, base64url) in production, preview and development; `vercel env pull design-gp/.env.local`.
- [ ] `npm run dev` now uses the Blob driver: POST, GET and DELETE one note by `curl` against the real store.
- [ ] Stop. Production deploy (`npm run build` in `design-gp/`, then `vercel deploy --prod --yes` from the worktree root) and the link for Valentin wait for Calum.
