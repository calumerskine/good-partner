# design-gp

A shareable Next.js site for **Ledge**, the Good Partner design system.

- **Source of truth stays in `docs/`.** The reference pages live in `docs/design/ledge/` and still open
  straight from disk. `npm run sync` (run automatically before `dev` and `build`) copies them into
  `public/ledge/` (gitignored), rewriting links between files into site routes. It fails if a link
  points at a file the site doesn't host. The palette and motion-direction explorations
  (`palettes.*`, `alt/`) stay in the repo and are not copied.
- **`src/content.json` is the registry.** It lists every interactive page (served by rewrite) and every
  markdown doc (rendered at `/docs/<slug>`). Add a file there to publish it.
- Markdown is read from `docs/` at build time and prerendered. A file name written in a doc, such as
  `` `../handover.md` ``, becomes a link when the site hosts that file.

| Route | Source |
| --- | --- |
| `/` | `src/app/page.tsx` |
| `/system`, `/effects` | `docs/design/ledge/{index,effects}.html` |
| `/docs/...` | the markdown listed in `src/content.json` |
| `/api/feedback` | `src/app/api/feedback/route.ts` |

```sh
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

**Lab feedback.** A lab page with `data-lab` on its `<body>` takes pinned notes
(`docs/design/ledge/lab-feedback.js`). They go through `src/app/api/feedback/route.ts` to a private Vercel
Blob store, one JSON document per lab, and `scripts/feedback.mjs` pulls them into `docs/lab-feedback/`.
`FEEDBACK_KEY` gates it (see `.env.example`); with no Blob credentials locally, notes go to `.feedback/`.
The whole pipeline is in `docs/lab-feedback/README.md`. `npm run check` runs its checks.

**Hosting.** The page routes use Next rewrites, so this needs a Node host (`next start`) or Vercel, not a
static export. On Vercel, set the project's Root Directory to `design-gp`. The build reads `../docs`,
which Vercel's checkout includes. Pages send `noindex`; anyone with the link can open them.
