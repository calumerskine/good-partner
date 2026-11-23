import Link from "next/link";
import { DocNav } from "@/components/doc-nav";
import { SiteBar } from "@/components/site-bar";
import { DOCS, GROUPS } from "@/lib/docs";

export const metadata = { title: "Docs" };

export default function DocsIndex() {
  return (
    <>
      <SiteBar current="/docs" />
      <div className="docs">
        <DocNav />
        <main className="docs-index">
          <h1>Docs</h1>
          <p>Rules, tokens and motion specs.</p>
          <div className="doclist" style={{ gridTemplateColumns: "1fr" }}>
            {GROUPS.map((g) => (
              <section key={g}>
                <h3>{g}</h3>
                {DOCS.filter((d) => d.group === g).map((d) => (
                  <Link key={d.slug} href={`/docs/${d.slug}`}><b>{d.title}</b>{d.blurb && <span>{d.blurb}</span>}</Link>
                ))}
              </section>
            ))}
          </div>
        </main>
      </div>
    </>
  );
}
