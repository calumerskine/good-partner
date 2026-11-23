// Map a file reference made inside one source file to the site route that hosts it.
// Shared by scripts/sync-ledge.mjs (links in the reference pages) and the markdown
// renderer (file names written in docs). Plain JS so both Node and Next can import it.
import { posix } from "node:path";
import content from "../content.json" with { type: "json" };

/** Where the reference lives in the repo; docs often name files relative to it. */
export const LEDGE_DIR = "docs/design/ledge";

const BY_SRC = new Map([
  ...content.pages.map((p) => [p.src, p.href]),
  ...content.docs.map((d) => [d.src, `/docs/${d.slug}`]),
]);

/**
 * @param {string} from repo-relative path of the file the reference appears in
 * @param {string} ref  the reference as written: "../handover.md", "feel/alternatives/", "effects.html#x"
 * @returns {string | null} the site route, or null when the file is not hosted
 */
export function routeFor(from, ref) {
  const [path, hash] = ref.split("#");
  if (!path || /^[a-z]+:/i.test(path) || path.startsWith("/")) return null;
  const bases = [posix.dirname(from), ".", LEDGE_DIR];
  for (const base of bases) {
    let p = posix.normalize(posix.join(base, path));
    if (path.endsWith("/")) p = posix.join(p, "README.md");
    const href = BY_SRC.get(p);
    if (href) return hash ? `${href}#${hash}` : href;
  }
  return null;
}
