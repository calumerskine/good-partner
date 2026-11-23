import { readFile } from "node:fs/promises";
import { join } from "node:path";
import content from "@/content.json";

export type Doc = (typeof content.docs)[number];
export type Page = (typeof content.pages)[number];

export const DOCS: Doc[] = content.docs;
export const PAGES: Page[] = content.pages;
export const GROUPS = ["Design", "Motion"] as const;

/** Repo root: the site lives in design-gp/, the docs one level up. */
const ROOT = join(process.cwd(), "..");

export const docBySlug = (slug: string) => DOCS.find((d) => d.slug === slug);
export const pageByHref = (href: string) => PAGES.find((p) => p.href === href);

/** Only called while prerendering (every doc route is static), so nothing needs tracing into the server output. */
export async function readDoc(doc: Doc) {
  return readFile(join(/* turbopackIgnore: true */ ROOT, doc.src), "utf8");
}
