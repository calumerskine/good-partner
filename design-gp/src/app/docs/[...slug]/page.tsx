import GithubSlugger from "github-slugger";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocNav } from "@/components/doc-nav";
import { Markdown } from "@/components/markdown";
import { SiteBar } from "@/components/site-bar";
import { DOCS, docBySlug, readDoc } from "@/lib/docs";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return DOCS.map((d) => ({ slug: d.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const doc = docBySlug((await params).slug.join("/"));
  return { title: doc?.title };
}

/** The doc's h2s, slugged the same way rehype-slug slugs the rendered headings. */
function outline(md: string) {
  const slugger = new GithubSlugger();
  const out: { id: string; text: string }[] = [];
  let fence = false;
  for (const line of md.split("\n")) {
    if (line.startsWith("```")) fence = !fence;
    if (fence) continue;
    const m = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!m) continue;
    const text = m[2].replace(/[*_`]/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
    const id = slugger.slug(text);
    if (m[1].length === 2) out.push({ id, text });
  }
  return out;
}

export default async function DocPage({ params }: Props) {
  const slug = (await params).slug.join("/");
  const doc = docBySlug(slug);
  if (!doc) notFound();
  const md = await readDoc(doc);
  const toc = outline(md);
  return (
    <>
      <SiteBar current="/docs" />
      <div className="docs">
        <DocNav current={slug} />
        <article className="prose">
          <div className="docmeta"><span>{doc.group}</span></div>
          <Markdown source={md} from={doc.src} />
        </article>
        {toc.length > 2 && (
          <nav className="toc" aria-label="On this page">
            <h4>On this page</h4>
            {toc.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}
          </nav>
        )}
      </div>
    </>
  );
}
