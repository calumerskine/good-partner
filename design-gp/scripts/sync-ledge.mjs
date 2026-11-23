// Copy the Ledge reference (docs/design/ledge) into public/ledge so Next can serve it,
// rewriting the links between files into site routes. The source stays openable straight
// from disk; only this copy is rewritten. Fails loudly if a link has no route.
import { cpSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname, posix, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { routeFor, LEDGE_DIR } from "../src/lib/routes.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SRC = join(ROOT, LEDGE_DIR);
const DEST = join(ROOT, "design-gp", "public", "ledge");

rmSync(DEST, { recursive: true, force: true });
// Markdown is rendered by the app from the source; feel/ holds only markdown.
// The palette and motion-direction explorations stay in the repo but are not published.
const UNPUBLISHED = ["alt", "palettes.html", "palettes.css", "palettes.js"];
cpSync(SRC, DEST, {
  recursive: true,
  filter: (p) => {
    const parts = relative(SRC, p).split(sep);
    return !p.endsWith(".md") && !p.endsWith(".DS_Store") && !parts.includes("feel") && !UNPUBLISHED.includes(parts[0]);
  },
});

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const missing = [];
let links = 0, assets = 0;

for (const file of walk(DEST)) {
  if (!/\.(html|js)$/.test(file)) continue;
  const rel = relative(DEST, file).split(sep).join("/");        // e.g. alt/table.js
  const repoPath = posix.join(LEDGE_DIR, rel);
  let s = readFileSync(file, "utf8");
  const before = s;
  // The brand on the system page goes to the site's home.
  s = s.replace(/href="index\.html" data-home/g, 'href="/" data-home');
  // Links to other pages and docs.
  s = s.replace(/href="([^"$:#][^"$:]*\.(?:html|md)(?:#[^"]*)?|[^"$:#][^"$:]*\/)"/g, (m, ref) => {
    const href = routeFor(repoPath, ref);
    if (!href) { missing.push(`${rel}: ${ref}`); return m; }
    links++; return `href="${href}"`;
  });
  // Assets (stylesheets, scripts, images) become absolute, so pages work at any route.
  s = s.replace(/(href|src)="([^"$:#/][^"$:]*\.(?:css|js|png|svg|jpg|ttf))"/g, (m, attr, ref) => {
    assets++; return `${attr}="/ledge/${posix.normalize(posix.join(posix.dirname(rel), ref))}"`;
  });
  if (s !== before) writeFileSync(file, s);
}

if (missing.length) {
  console.error(`sync-ledge: ${missing.length} link(s) have no route. Add the file to src/content.json:\n  ` + missing.join("\n  "));
  process.exit(1);
}
console.log(`sync-ledge: copied ${LEDGE_DIR} → public/ledge (${links} links, ${assets} assets rewritten)`);
