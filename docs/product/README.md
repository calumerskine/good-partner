# docs/

Product specs and content for The Good Partner, as of 1 December 2026.

**Start with `START-HERE.md`.** It holds the build plan: 33 tasks in order, each pointing to the file and section it comes from.

## Rules

1. Work on one task of the build plan at a time.
2. Read only the files and sections that task points to.
3. If two files disagree, `specs/feedback.pdf` wins, and its newest item wins.
4. Don't build anything listed as open (the "Open" section of the feedback doc, or "Open questions" in a spec). Ask Valentin instead.
5. Use UI copy exactly as written in the specs. No em dashes in UI copy.

## What's where

```text
docs/
├── START-HERE.md                      build plan, read first
├── specs/
│   ├── feedback.pdf                   every decision (items 1 to 27), bugs, open items. Wins any conflict
│   ├── feedback.txt                   plain-text copy of the PDF, for search
│   ├── onboarding-spec.md             Welcome to first action, soft offer, paywall triggers, sealed letter
│   ├── today-spec.md                  Today screen, daily loop, swaps, notifications v2
│   ├── paywall-and-pricing.md         prices, gating, paywall screens and copy
│   └── media/                         diagrams used by the specs
├── content/
│   ├── action_library_v4.xlsx         all actions (source for the CMS)
│   ├── program_sequences_v3.docx/.md  8 programs × 20 actions, every variant
│   ├── program_swaps_v1.xlsx          backup + alternate for every slot
│   ├── core_loop_architecture_v2.1.docx/.md   engine rules (predates feedback items 16 to 27)
│   └── csv/                           one CSV per spreadsheet tab, for quick reading
└── screens/                           the 51 screens of the 26 Nov build, numbered #1 to #51
```

The `.md` and `.csv` files are copies made for reading. If one differs from its `.docx` or `.xlsx`, the `.docx`/`.xlsx` is the original.

The live versions of the specs are Claude docs owned by Valentin. This folder is a snapshot from 1 December 2026; ask him for a fresh export if a decision has changed since.
